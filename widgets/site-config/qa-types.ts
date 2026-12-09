export interface Fault {
  rule: string;
  element: string;
  detail: string;
  // Internal only: the measured element, used to drop duplicates. Never leaves the page (see stripNodes).
  node?: Element;
}

export interface Exempt {
  carouselPeek: number;
  thirdParty: number;
  checkboxLabel: number;
}

// Counted but not failed: listed per width beside `exempt`.
export interface Listed {
  footerSmallTap: number;
}

export interface ButtonStats {
  total: number;
  failing: number;
}

export interface WidthResult {
  width: number;
  faults: Fault[];
  exempt: Exempt;
  listed: Listed;
  buttons: ButtonStats;
}

export interface QaPayload {
  v: 1;
  run: string;
  token: string;
  origin: string;
  base: string;
  pages: string[];
  widths: number[];
}

export interface MeasureCtx {
  doc: Document;
  win: Window;
}
