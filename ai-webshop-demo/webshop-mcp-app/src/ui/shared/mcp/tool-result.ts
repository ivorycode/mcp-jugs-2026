export interface ToolResultLike {
  isError?: boolean;
  structuredContent?: Record<string, unknown>;
  content?: Array<{ type: string; text?: unknown }>;
}

export interface OrderConfirmation {
  userName: string;
  orderId: string;
  subtotalChf: number | null;
}

export function getOrderConfirmationFromToolResult(result: ToolResultLike): OrderConfirmation | null {
  if (result.isError) {
    return null;
  }

  const structuredContent = result.structuredContent;
  if (
    !structuredContent ||
    typeof structuredContent.orderId !== "string" ||
    typeof structuredContent.userName !== "string"
  ) {
    return null;
  }

  return {
    userName: structuredContent.userName,
    orderId: structuredContent.orderId,
    subtotalChf: typeof structuredContent.subtotalChf === "number" ? structuredContent.subtotalChf : null,
  };
}
