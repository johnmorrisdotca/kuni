"""Read the country and withdrawn items from Wikimedia's dated multistream bulk dump.

The accompanying index maps titles to compressed block offsets. Read it as a
stream, request only blocks that contain wanted titles, and emit only those
items. The combined dump and its index are the Wikimedia-published files.
"""

import argparse
import bz2
import hashlib
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET

USER_AGENT = "kuni-data/0.1 (https://github.com/johnmorrisdotca/kuni)"
CODE_PROPERTIES = {"P156", "P297", "P298", "P299", "P571", "P576", "P773", "P984", "P1366"}


def request(url, **headers):
    return urllib.request.urlopen(
        urllib.request.Request(url, headers={"User-Agent": USER_AGENT, **headers}), timeout=90
    )


def select_blocks(lines, wanted):
    """An offset ends at the next distinct offset, including unselected blocks."""
    blocks = []
    found = set()
    previous = None
    titles = set()
    for line in lines:
        offset, _, title = line.rstrip(b"\r\n").split(b":", 2)
        if offset != previous:
            if titles:
                blocks.append((int(previous), int(offset) - 1, titles))
                titles = set()
                if found == wanted:
                    return blocks
            previous = offset
        if title in wanted:
            titles.add(title)
            found.add(title)
    if titles:
        raise ValueError("The last index block has no end offset")
    return blocks


def read_block(payload, titles, properties):
    xml = bz2.decompress(payload)
    items = {}
    for match in re.finditer(rb"<page>\s*<title>(Q\d+)</title>.*?</page>", xml, re.S):
        title = match[1]
        if title not in titles:
            continue
        page = ET.fromstring(match[0])
        content = page.find("revision/text")
        if page.find("redirect") is not None:
            items[title.decode()] = None
            continue
        if content is None or content.text is None:
            raise ValueError(f"Page has no entity content: {title!r}")
        item = json.loads(content.text)
        if item["id"].encode() != title:
            raise ValueError(f"Wrong item in page: {title!r}")
        items[item["id"]] = {
            "id": item["id"],
            "labels": {key: value for key, value in (item.get("labels") or {}).items() if key in {"en", "ja"}},
            "claims": {key: value for key, value in (item.get("claims") or {}).items() if key in properties},
        }
    if {title.decode() for title in titles} != items.keys():
        raise ValueError("Indexed block did not contain every listed item")
    return items


def read_blocks(url, blocks, properties=CODE_PROPERTIES):
    # The server serves multipart byte ranges. Each part is one complete bzip2
    # member, so only one compressed and decompressed member is held at a time.
    merged = []
    for start, end, titles in blocks:
        if merged and merged[-1][1] + 1 == start:
            first, _, earlier = merged.pop()
            merged.append((first, end, earlier | titles))
        else:
            merged.append((start, end, titles))
    blocks = merged
    range_header = "bytes=" + ",".join(f"{start}-{end}" for start, end, _ in blocks)
    with request(url, Range=range_header) as response:
        if response.status != 206:
            raise ValueError(f"Expected 206 for dump byte ranges, got {response.status}")
        if len(blocks) == 1:
            start, end, titles = blocks[0]
            check_range(response.headers["Content-Range"], start, end)
            return read_block(response.read(end - start + 1), titles, properties)

        boundary = response.headers.get_boundary()
        if boundary is None:
            raise ValueError("Expected a multipart dump response")
        marker = b"--" + boundary.encode()
        items = {}
        for start, end, titles in blocks:
            line = response.readline()
            while line in (b"\r\n", b"\n"):
                line = response.readline()
            if line.rstrip() != marker:
                raise ValueError("Missing dump range boundary")
            headers = {}
            while (line := response.readline()) not in (b"\r\n", b"\n"):
                name, value = line.decode().split(":", 1)
                headers[name.lower()] = value.strip()
            check_range(headers["content-range"], start, end)
            items.update(read_block(response.read(end - start + 1), titles, properties))
        return items


def check_range(value, start, end):
    if value is None or re.fullmatch(rf"bytes {start}-{end}/\d+", value) is None:
        raise ValueError(f"Unexpected Content-Range: {value}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("day")
    parser.add_argument("wanted")
    parser.add_argument("--index", help="local index archive, verified against Wikimedia's published SHA-1")
    parser.add_argument("--facts", action="store_true", help="keep the properties needed by the facts snapshot")
    parser.add_argument("--mirror", action="store_true", help="read dump bytes from Umeå University's Wikimedia mirror")
    args = parser.parse_args()
    if re.fullmatch(r"\d{4}-\d\d-\d\d", args.day) is None:
        raise ValueError("The dump date must be YYYY-MM-DD")
    tag = args.day.replace("-", "")
    folder = f"wikidatawiki/{tag}/"
    archive = f"wikidatawiki-{tag}-pages-articles-multistream"
    root = "https://dumps.wikimedia.org/"
    index_url = root + folder + archive + "-index.txt.bz2"
    url = root + folder + archive + ".xml.bz2"
    mirror = "https://ftp.acc.umu.se/mirror/wikimedia.org/dumps/" + folder + archive + ".xml.bz2"
    with open(args.wanted, encoding="utf-8") as file:
        wanted = {item.encode() for item in json.load(file)}
    if args.index:
        with request(root + folder + f"wikidatawiki-{tag}-sha1sums.txt") as response:
            hashes = dict((name, digest) for digest, name in (line.decode().split() for line in response))
        with open(args.index, "rb") as file:
            if hashlib.file_digest(file, "sha1").hexdigest() != hashes[archive + "-index.txt.bz2"]:
                raise ValueError("Local index differs from the published Wikimedia index")
        index = open(args.index, "rb")
    else:
        index = request(index_url)
    with index, bz2.BZ2File(index) as lines:
        blocks = select_blocks(lines, wanted)
    print(f"Selected {len(blocks)} indexed bzip2 blocks, {sum(end - start + 1 for start, end, _ in blocks) / 1e6:.1f} MB.", file=sys.stderr)
    properties = (
        {"P36", "P47", "P297", "P300", "P463", "P576", "P625", "P1082", "P1622", "P1814", "P2046"}
        if args.facts else CODE_PROPERTIES
    )
    items = {item.decode(): None for item in wanted}
    read = 0
    for offset in range(0, len(blocks), 12):
        extracted = read_blocks(mirror if args.mirror else url, blocks[offset:offset + 12], properties)
        items.update(extracted)
        read += len(extracted)
        print(f"Read {read}/{len(wanted)} requested items.", file=sys.stderr)
    output = {"source": url, "index": index_url, "read": args.day, "items": items}
    if args.mirror:
        output["mirror"] = mirror
    json.dump(output, sys.stdout, ensure_ascii=False)
    print()


if __name__ == "__main__":
    main()
