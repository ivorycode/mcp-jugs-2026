export const mainResourceUri = "ui://web-shop/web-shop-mcp-app.html";
export const cartResourceUri = "ui://web-shop/web-shop-cart-mcp-app.html";

export const uiResourceMeta = {
  csp: {
    connectDomains: ["https://web.transgourmet.ch"],
    resourceDomains: [
      "https://web.transgourmet.ch",
      "https://webshop.transgourmet.ch",
      "https://webpreview.transgourmet.ch",
    ],
  },
} as const;
