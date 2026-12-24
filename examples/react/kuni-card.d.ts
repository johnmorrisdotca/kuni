import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "kuni-card": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & { code?: string; fields?: string; size?: string; lang?: string; theme?: string };
      "kuni-picker": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & { country?: string; state?: string; city?: string; first?: string; countries?: string; fields?: string; required?: boolean; disabled?: boolean; lang?: string; theme?: string };
    }
  }
}
