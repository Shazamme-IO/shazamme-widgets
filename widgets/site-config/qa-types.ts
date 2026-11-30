export interface Fault {
  rule: string;
  element: string;
  detail: string;
}

export interface Exempt {
  carouselPeek: number;
  thirdParty: number;
  checkboxLabel: number;
}

export interface ButtonStats {
  total: number;
  failing: number;
}

export interface WidthResult {
  width: number;
  faults: Fault[];
  exempt: Exempt;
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
