export interface CartLineSnapshot {
  description: string;
  brand: string | null;
  unitText: string;
  unitPrice: number;
  imageUrl: string;
}

export interface CartLine {
  lineId: string;
  articleNumber: string;
  quantity: number;
  snapshot: CartLineSnapshot;
}

export interface CartLinePublic {
  lineId: string;
  articleNumber: string;
  quantity: number;
  description: string;
  brand: string | null;
  unitText: string;
  unitPrice: number;
  lineTotal: number;
  imageUrl: string;
}

export interface CartOverviewPayload {
  userName: string;
  lines: CartLinePublic[];
  lineCount: number;
  subtotalChf: number;
}
