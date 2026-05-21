import { deleteCart, getCartLines, getOrCreateCartLines, newLineId, requireMcpUserName } from "./cart-store.ts";
import type { CartLine, CartLinePublic, CartOverviewPayload } from "./cart.types.ts";
import { fetchArticleDetail, snapshotFromArticle } from "../webshop/transgourmet-api.ts";

function roundChf(value: number): number {
  return Math.round(value * 100) / 100;
}

function cartLineToPublic(line: CartLine): CartLinePublic {
  const lineTotal = roundChf(line.snapshot.unitPrice * line.quantity);
  return {
    lineId: line.lineId,
    articleNumber: line.articleNumber,
    quantity: line.quantity,
    description: line.snapshot.description,
    brand: line.snapshot.brand,
    unitText: line.snapshot.unitText,
    unitPrice: line.snapshot.unitPrice,
    lineTotal,
    imageUrl: line.snapshot.imageUrl,
  };
}

function cartSubtotal(lines: CartLine[]): number {
  return roundChf(lines.reduce((sum, line) => sum + line.snapshot.unitPrice * line.quantity, 0));
}

export function getCartOverviewPayload(userName: string): CartOverviewPayload {
  const normalizedUserName = requireMcpUserName(userName);
  const lines = getCartLines(normalizedUserName);

  return {
    userName: normalizedUserName,
    lines: lines.map(cartLineToPublic),
    lineCount: lines.length,
    subtotalChf: cartSubtotal(lines),
  };
}

export async function addItemsToCart(
  userName: string,
  items: Array<{ articleNumber: string; quantity: number }>,
): Promise<CartOverviewPayload & { added: Array<{ lineId: string; articleNumber: string; quantity: number }> }> {
  const normalizedUserName = requireMcpUserName(userName);
  const lines = getOrCreateCartLines(normalizedUserName);
  const added: Array<{ lineId: string; articleNumber: string; quantity: number }> = [];

  for (const item of items) {
    const article = await fetchArticleDetail(item.articleNumber);
    const line: CartLine = {
      lineId: newLineId(),
      articleNumber: article.articleNumber,
      quantity: item.quantity,
      snapshot: snapshotFromArticle(article),
    };
    lines.push(line);
    added.push({
      lineId: line.lineId,
      articleNumber: line.articleNumber,
      quantity: line.quantity,
    });
  }

  return {
    ...getCartOverviewPayload(normalizedUserName),
    added,
  };
}

export function removeCartLines(
  userName: string,
  options: { lineId?: string; articleNumber?: string },
): CartOverviewPayload & { removedLineIds: string[] } {
  const normalizedUserName = requireMcpUserName(userName);
  const lines = getCartLines(normalizedUserName);
  const removedLineIds: string[] = [];

  if (options.lineId) {
    const lineIndex = lines.findIndex((line) => line.lineId === options.lineId);
    if (lineIndex >= 0) {
      removedLineIds.push(lines[lineIndex]!.lineId);
      lines.splice(lineIndex, 1);
    }
  } else if (options.articleNumber) {
    const normalizedArticleNumber = options.articleNumber.trim();
    for (let index = lines.length - 1; index >= 0; index -= 1) {
      if (lines[index]!.articleNumber === normalizedArticleNumber) {
        removedLineIds.push(lines[index]!.lineId);
        lines.splice(index, 1);
      }
    }
  }

  if (lines.length === 0) {
    deleteCart(normalizedUserName);
  }

  return {
    ...getCartOverviewPayload(normalizedUserName),
    removedLineIds,
  };
}

export function finalizeCart(userName: string): {
  userName: string;
  orderId: string;
  finalizedAt: string;
  lines: CartLinePublic[];
  subtotalChf: number;
} | null {
  const normalizedUserName = requireMcpUserName(userName);
  const lines = getCartLines(normalizedUserName);

  if (lines.length === 0) {
    return null;
  }

  const payload = {
    userName: normalizedUserName,
    orderId: `MOCK-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    finalizedAt: new Date().toISOString(),
    lines: lines.map(cartLineToPublic),
    subtotalChf: cartSubtotal(lines),
  };

  deleteCart(normalizedUserName);

  return payload;
}
