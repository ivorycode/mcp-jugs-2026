import { extractTextFromContentBlock } from "../../../cart-model";
import type { ToolResultLike } from "../shared/mcp/tool-result.ts";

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
  ecoScore: { id: number; text: string } | null;
  icons: { title: string; imgUrl: string }[];
  packLabel: string;
  pricePerPackLabel: string;
  comparisonLabel: string | null;
  unavailable: boolean;
}

export interface SearchPayload {
  searchTerm: string;
  totalCount?: number;
  products: ProductCard[];
}

function isSearchPayload(value: unknown): value is SearchPayload {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    typeof (value as SearchPayload).searchTerm === "string" &&
    Array.isArray((value as SearchPayload).products)
  );
}

function parseSearchPayloadJson(raw: string): SearchPayload | null {
  let source = raw.trim();
  const fence = /^```(?:json)?\s*\n?([\s\S]*?)\n?```$/m.exec(source);
  if (fence) {
    source = fence[1].trim();
  }

  try {
    const parsed = JSON.parse(source) as unknown;
    return isSearchPayload(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function getSearchPayloadFromToolResult(result: ToolResultLike): SearchPayload | null {
  if (result.isError) {
    return null;
  }

  const structuredContent = result.structuredContent;
  if (structuredContent && isSearchPayload(structuredContent)) {
    return structuredContent;
  }

  const textBlocks = result.content?.filter((block) => block.type === "text") ?? [];
  for (const block of textBlocks) {
    const raw = extractTextFromContentBlock(block);
    if (!raw) {
      continue;
    }

    const parsed = parseSearchPayloadJson(raw);
    if (parsed) {
      return parsed;
    }
  }

  return null;
}
