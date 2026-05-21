import { roundChf } from "./api.ts";
import type { CartLine, CartLineSnapshot, CartOverviewPayload, PublicCartLine } from "./types.ts";

const shoppingCarts = new Map<string, CartLine[]>();

function requireUserName(userName: string): string {
  const normalizedUserName = normalizeUserName(userName);
  if (!normalizedUserName) {
    throw new Error("Benutzername darf nicht leer sein.");
  }
  return normalizedUserName;
}

function newLineId(): string {
  return `ln_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function cartLineToPublic(line: CartLine): PublicCartLine {
  const { snapshot } = line;
  return {
    lineId: line.lineId,
    articleNumber: line.articleNumber,
    quantity: line.quantity,
    description: snapshot.description,
    brand: snapshot.brand,
    unitText: snapshot.unitText,
    unitPrice: snapshot.unitPrice,
    lineTotal: roundChf(snapshot.unitPrice * line.quantity),
    imageUrl: snapshot.imageUrl,
  };
}

function cartSubtotal(lines: CartLine[]): number {
  return roundChf(lines.reduce((sum, line) => sum + line.snapshot.unitPrice * line.quantity, 0));
}

function getOrCreateCartLines(userName: string): CartLine[] {
  const key = requireUserName(userName);
  let lines = shoppingCarts.get(key);
  if (!lines) {
    lines = [];
    shoppingCarts.set(key, lines);
  }
  return lines;
}

export function normalizeUserName(userName: string): string {
  return userName.trim();
}

export function resolveMcpUserName(userName: string | undefined): string {
  const trimmed = (userName ?? "").trim();
  return trimmed || "guest";
}

export function addCartLine(input: {
  userName: string;
  articleNumber: string;
  quantity: number;
  snapshot: CartLineSnapshot;
}): CartLine {
  const lines = getOrCreateCartLines(input.userName);
  const line: CartLine = {
    lineId: newLineId(),
    articleNumber: input.articleNumber,
    quantity: input.quantity,
    snapshot: input.snapshot,
  };
  lines.push(line);
  return line;
}

export function removeCartLine(userName: string, lineId: string): string[] {
  const key = normalizeUserName(userName);
  const lines = shoppingCarts.get(key);
  const removedLineIds: string[] = [];

  if (!lines?.length) {
    return removedLineIds;
  }

  const lineIndex = lines.findIndex((line) => line.lineId === lineId);
  if (lineIndex >= 0) {
    removedLineIds.push(lines[lineIndex]!.lineId);
    lines.splice(lineIndex, 1);
  }

  if (lines.length === 0) {
    shoppingCarts.delete(key);
  }

  return removedLineIds;
}

export function removeCartLinesByArticleNumber(userName: string, articleNumber: string): string[] {
  const key = normalizeUserName(userName);
  const lines = shoppingCarts.get(key);
  const removedLineIds: string[] = [];

  if (!lines?.length) {
    return removedLineIds;
  }

  const normalizedArticleNumber = articleNumber.trim();
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    if (lines[i]!.articleNumber === normalizedArticleNumber) {
      removedLineIds.push(lines[i]!.lineId);
      lines.splice(i, 1);
    }
  }

  if (lines.length === 0) {
    shoppingCarts.delete(key);
  }

  return removedLineIds;
}

export function getCartOverviewPayload(userName: string): CartOverviewPayload {
  const key = normalizeUserName(userName);
  const lines = shoppingCarts.get(key) ?? [];
  return {
    userName: key,
    lines: lines.map(cartLineToPublic),
    lineCount: lines.length,
    subtotalChf: cartSubtotal(lines),
  };
}

export function clearCart(userName: string): void {
  shoppingCarts.delete(normalizeUserName(userName));
}
