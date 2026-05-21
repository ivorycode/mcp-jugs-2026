export interface ApiIcon {
  id: string;
  imgSrc: string;
  title: string;
}

export interface ApiEcoScore {
  id: number;
  text: string;
}

export interface ApiArticle {
  articleNumber: string;
  description: string;
  brand?: string | null;
  unitText: string;
  price: number;
  oldPrice: number;
  isAction: boolean;
  actionPrice: number | null;
  normalPrice: number;
  showAction: boolean;
  celumId: number;
  ecoScore: ApiEcoScore | null;
  icons: ApiIcon[];
  sellAmount: number;
  sellUnit: string | null;
  pricePerSellUnit: number;
  hasComparisonPrice: boolean;
  comparisonPrice: number | null;
  comparisonPriceUnitText: string;
  comparisonPriceUnit: number;
  showCurrentlyNotAvailableMessage?: boolean;
}

export interface ApiSearchPayload {
  searchResponse?: { articles?: ApiArticle[]; totalCount?: number };
}

export interface ApiArticleDetailPayload {
  article?: ApiArticle;
}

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

export interface PublicCartLine {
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
  lines: PublicCartLine[];
  lineCount: number;
  subtotalChf: number;
}

export interface ProductCard {
  articleNumber: string;
  description: string;
  brand: string | null;
  unitText: string;
  price: number;
  oldPrice: number;
  isAction: boolean;
  actionPrice: number | null;
  normalPrice: number;
  imageUrl: string;
  ecoScore: ApiEcoScore | null;
  icons: { title: string; imgUrl: string }[];
  packLabel: string;
  pricePerPackLabel: string;
  comparisonLabel: string | null;
  unavailable: boolean;
}
