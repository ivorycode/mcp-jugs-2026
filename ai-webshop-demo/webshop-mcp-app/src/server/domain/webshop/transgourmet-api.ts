import { Buffer } from "node:buffer";
import type { CartLineSnapshot } from "../cart/cart.types.ts";
import type { ApiArticle, ApiArticleDetailPayload, ApiIcon, ApiSearchPayload, ProductCard } from "./webshop.types.ts";

const SEARCH_URL = "https://web.transgourmet.ch/de/webshop/resources/articles/search";
const USER_AGENT = "MCP-Webshop-App (Demo)";
const MAX_PRODUCT_RESULTS = 10;
const WEB_ORIGIN = "https://web.transgourmet.ch";

function resolveMediaUrl(imgSrc: string): string {
  if (imgSrc.startsWith("http://") || imgSrc.startsWith("https://")) {
    return imgSrc;
  }
  const pathName = imgSrc.startsWith("/") ? imgSrc : `/${imgSrc}`;
  return `${WEB_ORIGIN}${pathName}`;
}

function isEcoscoreIcon(icon: ApiIcon): boolean {
  return (
    icon.id.toLowerCase().startsWith("ecoscore") || icon.imgSrc.toLowerCase().includes("/ecoscore/")
  );
}

function resolveIconImgUrl(icon: ApiIcon): string {
  if (!isEcoscoreIcon(icon)) {
    return resolveMediaUrl(icon.imgSrc);
  }

  const { imgSrc } = icon;
  if (imgSrc.startsWith("http://") || imgSrc.startsWith("https://")) {
    try {
      const url = new URL(imgSrc);
      if (url.hostname.includes("transgourmet.ch")) {
        return `${WEB_ORIGIN}${url.pathname}${url.search}${url.hash}`;
      }
    } catch {
      return imgSrc;
    }
    return imgSrc;
  }

  const pathName = imgSrc.startsWith("/") ? imgSrc : `/${imgSrc}`;
  return `${WEB_ORIGIN}${pathName}`;
}

const MAX_INLINE_SVG_BYTES = 256 * 1024;

async function svgUrlToDataUrlIfApplicable(imgUrl: string): Promise<string> {
  if (!/\.svg(?:[?#]|$)/i.test(imgUrl)) {
    return imgUrl;
  }

  try {
    const response = await fetch(imgUrl, {
      headers: {
        Accept: "image/svg+xml,application/xml;q=0.9,*/*;q=0.8",
        "User-Agent": USER_AGENT,
      },
    });

    if (!response.ok) {
      return imgUrl;
    }

    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > MAX_INLINE_SVG_BYTES) {
      return imgUrl;
    }

    return `data:image/svg+xml;base64,${bytes.toString("base64")}`;
  } catch {
    return imgUrl;
  }
}

async function inlineSvgIconsInProducts(products: ProductCard[]): Promise<ProductCard[]> {
  return Promise.all(
    products.map(async (product) => ({
      ...product,
      icons: await Promise.all(
        product.icons.map(async (icon) => ({
          ...icon,
          imgUrl: await svgUrlToDataUrlIfApplicable(icon.imgUrl),
        })),
      ),
    })),
  );
}

export function productImageUrl(celumId: number): string {
  return `https://webshop.transgourmet.ch/shop/productimages/article/${celumId}.jpg`;
}

function mapArticle(article: ApiArticle): ProductCard {
  const packParts = [
    article.sellAmount > 0 ? String(article.sellAmount) : null,
    article.sellUnit,
    article.unitText,
  ].filter(Boolean);
  const packLabel = packParts.join(" · ") || article.unitText;

  const pricePerPack =
    typeof article.pricePerSellUnit === "number" && !Number.isNaN(article.pricePerSellUnit)
      ? new Intl.NumberFormat("de-CH", { style: "currency", currency: "CHF" }).format(article.pricePerSellUnit)
      : "";

  let comparisonLabel: string | null = null;
  if (article.hasComparisonPrice && article.comparisonPrice != null) {
    const comparisonPrice = new Intl.NumberFormat("de-CH", { style: "currency", currency: "CHF" }).format(
      article.comparisonPrice,
    );
    comparisonLabel = `${comparisonPrice} / ${article.comparisonPriceUnit} ${article.comparisonPriceUnitText}`;
  }

  return {
    articleNumber: article.articleNumber,
    description: article.description,
    brand: article.brand ?? null,
    unitText: article.unitText,
    price: article.price,
    oldPrice: article.oldPrice,
    isAction: article.isAction,
    actionPrice: article.actionPrice,
    normalPrice: article.normalPrice,
    imageUrl: productImageUrl(article.celumId),
    ecoScore: article.ecoScore,
    icons: (article.icons ?? []).map((icon) => ({ title: icon.title, imgUrl: resolveIconImgUrl(icon) })),
    packLabel,
    pricePerPackLabel: pricePerPack ? `Pack: ${pricePerPack}` : "",
    comparisonLabel,
    unavailable: Boolean(article.showCurrentlyNotAvailableMessage),
  };
}

function roundChf(value: number): number {
  return Math.round(value * 100) / 100;
}

function effectiveUnitPrice(article: ApiArticle): number {
  return article.isAction && article.actionPrice != null ? article.actionPrice : article.price;
}

export function snapshotFromArticle(article: ApiArticle): CartLineSnapshot {
  return {
    description: article.description,
    brand: article.brand ?? null,
    unitText: article.unitText,
    unitPrice: roundChf(effectiveUnitPrice(article)),
    imageUrl: productImageUrl(article.celumId),
  };
}

export async function fetchArticleDetail(articleNumber: string): Promise<ApiArticle> {
  const normalizedArticleNumber = articleNumber.trim();
  if (!normalizedArticleNumber) {
    throw new Error("Artikelnummer fehlt.");
  }

  const url = new URL(`/de/webshop/resources/articles/${encodeURIComponent(normalizedArticleNumber)}/detail`, WEB_ORIGIN);
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": USER_AGENT,
    },
  });

  if (!response.ok) {
    throw new Error(`Artikel-Detail fehlgeschlagen (${response.status}): ${normalizedArticleNumber}`);
  }

  const data = (await response.json()) as ApiArticleDetailPayload;
  if (!data.article) {
    throw new Error(`Artikel nicht gefunden: ${normalizedArticleNumber}`);
  }

  return data.article;
}

export async function searchProducts(searchTerm: string): Promise<{
  searchTerm: string;
  totalCount: number;
  products: ProductCard[];
}> {
  const normalizedSearchTerm = searchTerm.trim();
  const url = new URL(SEARCH_URL);
  url.searchParams.set("searchTerm", normalizedSearchTerm);

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": USER_AGENT,
    },
  });

  if (!response.ok) {
    throw new Error(`Suche fehlgeschlagen: ${response.status}`);
  }

  const data = (await response.json()) as ApiSearchPayload;
  const articles = data.searchResponse?.articles ?? [];
  const totalCount =
    typeof data.searchResponse?.totalCount === "number" ? data.searchResponse.totalCount : articles.length;
  const products = await inlineSvgIconsInProducts(articles.slice(0, MAX_PRODUCT_RESULTS).map(mapArticle));

  return {
    searchTerm: normalizedSearchTerm,
    totalCount,
    products,
  };
}
