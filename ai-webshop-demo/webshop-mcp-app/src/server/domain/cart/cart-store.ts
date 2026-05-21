import type { CartLine } from "./cart.types.ts";

const shoppingCarts = new Map<string, CartLine[]>();

function normalizeUserName(userName: string): string {
  return userName.trim();
}

export function requireMcpUserName(userName: string): string {
  const trimmed = normalizeUserName(userName);
  if (!trimmed) {
    throw new Error("Benutzername darf nicht leer sein.");
  }
  return trimmed;
}

export function getOrCreateCartLines(userName: string): CartLine[] {
  const key = requireMcpUserName(userName);
  let lines = shoppingCarts.get(key);
  if (!lines) {
    lines = [];
    shoppingCarts.set(key, lines);
  }
  return lines;
}

export function getCartLines(userName: string): CartLine[] {
  return shoppingCarts.get(requireMcpUserName(userName)) ?? [];
}

export function deleteCart(userName: string): void {
  shoppingCarts.delete(requireMcpUserName(userName));
}

export function newLineId(): string {
  return `ln_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
