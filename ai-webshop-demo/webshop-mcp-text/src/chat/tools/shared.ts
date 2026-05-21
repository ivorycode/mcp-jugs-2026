import { z } from "zod";

export const optionalUserNameSchema = z
  .string()
  .optional()
  .describe("Benutzername; wenn nicht angegeben oder leer: `guest`.");

export function asTextResult(payload: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(payload) }],
  };
}

export function asErrorTextResult(message: string) {
  return {
    isError: true,
    content: [{ type: "text" as const, text: message }],
  };
}

export function createMockOrderId(): string {
  return `MOCK-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
