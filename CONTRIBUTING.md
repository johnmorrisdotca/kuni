# Contributing

Thank you for helping. Bug reports, ideas, corrections to the Japanese and pull
requests are all welcome.

This first part is the same in every package of the family. It is the master
text kept in
[johnmorrisdotca/.github](https://github.com/johnmorrisdotca/.github/blob/main/CONTRIBUTING.md),
copied unchanged into `scripts/community/CONTRIBUTING.md`, and a test holds
this file to that copy. What is particular to the package follows it, under
the heading "Particular to" and the package's name.

## Before you start

Open an issue first for anything bigger than a typo, so that we can agree on the
shape before you spend time on it. Taking part follows the
[Code of Conduct](CODE_OF_CONDUCT.md); report a security concern privately, as
[SECURITY.md](SECURITY.md) says.

## Making a change

```sh
pnpm install
pnpm check          # lint, types and tests: the same as CI
pnpm test:package   # pack it as npm does, install it in an empty project, import every entry
pnpm site           # build the demo into ./site, as GitHub Pages publishes it
```

The package's own further commands (its browser tests, its command line, its
data scripts) are listed under its own heading below.

## House rules, shared by every package of the family

- **No runtime dependencies.** Development dependencies are for tests, builds and
  documentation only.
- **The core is pure.** Every function in it returns new values and never
  changes what it was given.
- **Test what you change.** Tests sit beside the code they test. A rule you
  change has a test that would have caught it.
- **Words a person reads come in English and Japanese.** If you cannot write the
  Japanese, say so in the pull request and someone will.
- **Option values and names are kebab case.**
- **Art and sound are CC0 or public domain only**, checked at the source and
  credited. Data and word lists may be under another licence that lets them be
  shipped, with its notice kept in `NOTICE.md`. No GPL or LGPL code.
- **Needs Node 24 or later.**
- **A README table, example or count that a test holds to the code** changes
  together with the code.
- **The page's header, footer and look, and the family's list in the README, come
  from [`@johnmorrisdotca/kazoku-ui`](https://github.com/johnmorrisdotca/kazoku-ui).**
  No copy is kept here. A change to one of them is made there, and reaches this
  package with its next kazoku-ui version. What is the package's own goes in its
  own stylesheet, `demo/<name>.css`, and its page builder, `scripts/site.ts`.
- **The list of the family in the README is made, not written.**
  `pnpm exec kazoku-family-readme` writes it between its markers.
- **The files the packages still share are the same in every one**:
  `scripts/release-notes.mjs`, the files in `scripts/community/`, and
  `family.test.js` (in `src/`). Do not edit one here. To change one, change
  it in every repository at once and record the new hash in `family.test.js`.
- **The workflows are the family's too.** `ci.yml` runs `pnpm check`, the demo's
  browser tests and the packed package on Linux, macOS and Windows; `pages.yml`
  is the same text in every package. A package adds jobs of its own after those.

## Pull requests

One change per pull request. Say what changed and how you checked it, and add a
line to `CHANGELOG.md` under **Unreleased**: for a change a user would notice,
and for one to the repository alone.

## Releasing

Maintainers bump the version in `package.json` (and in `src/version.ts`, where
the package has one), move *Unreleased* to the new version in `CHANGELOG.md`,
dated, push, wait for CI and tag `vX.Y.Z`, the same as `package.json`'s version.
The Release workflow (`.github/workflows/release.yml`) checks and builds the
package, attaches the tarball to a GitHub release and publishes it to npm by
trusted publishing, with provenance and no token. A version already on npm is
not published again.

## Particular to Kuni

Bug reports and ideas go in the [issues](https://github.com/johnmorrisdotca/kuni/issues). Kuni needs Node 24 or
later to build, because its data scripts are TypeScript that Node runs as it is.

### Commands

Kuni’s site builder is `scripts/site.ts`. Node 24 runs the repository’s TypeScript scripts directly.
Kuni のサイトは `scripts/site.ts` でビルドします。リポジトリの TypeScript スクリプトは Node 24 で直接実行できます。

The shared docs generator checks real imports and guide examples. `pnpm docs:make` refreshes the country-resource catalogue, the original language reference and the demo strings. `node scripts/build-data.ts --docs-only` refreshes stored examples from the committed data.
共通のドキュメント生成ツールは実際のインポートとガイドの例を検証します。`pnpm docs:make` は国別リソース一覧、現地語のリファレンス、デモの文言を更新します。`node scripts/build-data.ts --docs-only` はコミット済みのデータを使って保存済みの例を更新します。

```sh
pnpm check            # lint, types, build, tests (sizes included) and the packed package
pnpm test:demo        # build the demo and play it in a real browser
pnpm data             # rebuild src/data/ from data-sources/ and node_modules (no network)
pnpm data:names     # rebuild src/names/ and src/data/names/ alone, from node_modules (no network; `pnpm data` runs it too)
pnpm data:subdivision-names  # rebuild the nine subdivision name entries and their report (also run by pnpm data)
pnpm data:report      # the coverage, and docs/ja-gaps.md
pnpm data:fetch       # download the CLDR and IANA inputs again (network)
pnpm data:wikidata    # take a new Wikidata snapshot of the names (network)
pnpm data:facts       # take a new Wikidata snapshot of the facts and the bodies' dates (network)
pnpm data:cities      # take a new Wikidata snapshot of the cities, and Natural Earth's populated places (network; by hand, one query at a time, about half an hour)
pnpm data:record-ids  # at a release: record every city id the release has, in data-sources/city-ids.json (commit it); the build then refuses a release that loses one without an alias in data-sources/city-id-aliases.json
pnpm docs:make        # rewrite docs/strings-ja.md after changing a word of the demo
```

### The data

Every file under `src/data/`, `src/subdivisions/`, `src/subdivision-facts/` and `src/cities/` (the tier and country entries) is written by
`scripts/build-data.ts`; never edit one by hand. A wrong name or figure is fixed at its source (Unicode CLDR, or
Wikidata, which takes edits from anyone) and comes in with the next snapshot, or, when it is something only this
package says, in `scripts/data-config.ts`, `scripts/facts-config.ts` or `scripts/groupings-config.ts`, with the
reason beside it.
`pnpm data` run twice leaves the tree as it was.

- **A name no source has stays `null`.** Never an English name copied into `ja`, and never a transliteration
  made up for the occasion.
- **CLDR wins** where CLDR and Wikidata disagree; `docs/disagreements.md` lists those for a reader of
  Japanese to judge, and a correction belongs in CLDR.
- **A change in which Japanese names are missing** fails the tests until it is accepted on purpose with
  `pnpm data:report --accept`, which rewrites `data-sources/expected-ja-gaps.json`. Say in the pull request
  which names arrived or went.
- **A fact no source has is `null`, and the gap is a decision.** A country without a population, a capital or a
  driving side, or with no land border, is listed in `FACT_GAPS` (`scripts/facts-config.ts`) with the reason; the
  build stops on a gap nobody has explained. A land border is kept only when Natural Earth's outlines confirm
  Wikidata's statement, or when `BORDERS_ADDED` says why it is a border on land.
- **A grouping says what it follows.** A body's members are its own published list with its address and the day
  it was read; an informal grouping names the definition it follows and, in `note`, where definitions disagree.
- **New inputs are pinned**: a file is recorded in `data-sources/sources.json` with its address, date and
  SHA-256, and its licence is added to `NOTICE.md`. No share-alike or GPL data (ODbL, CC BY-SA, GPL).

A change to what a lookup answers is a change to every page that asks it. A new answer to something that was
`null` is a minor version; a different answer to something that was answered is a major one.

### Releasing Kuni

The family's release steps above, plus one for the cities: before the release commit, run `pnpm data:record-ids` and commit
`data-sources/city-ids.json`, so that every city id the release has is recorded. From then on `pnpm data` refuses a build
that loses one of them without an entry in `data-sources/city-id-aliases.json` (the id of the city it was merged into, or
`null` where it was removed), and an id a page stored keeps answering.
