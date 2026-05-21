import { useApp } from "@modelcontextprotocol/ext-apps/react";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  type CartOverview,
  formatChf,
  getCartOverviewFromToolResult,
} from "../../../cart-model";
import styles from "../../../cart-ui.module.css";
import { WebShopCartView } from "../../../WebShopCartView";
import { configureMcpApp } from "../shared/mcp/configure-mcp-app.ts";
import { getOrderConfirmationFromToolResult } from "../shared/mcp/tool-result.ts";
import { type ProductCard, type SearchPayload, getSearchPayloadFromToolResult } from "./search-result.ts";

function articleCatalogUrl(articleNumber: string): string {
  const articleId = encodeURIComponent(articleNumber.trim());
  return `https://web.transgourmet.ch/de/webshop/catalog/article/${articleId}`;
}

function formatUnitLine(product: ProductCard): string {
  const parts = [product.packLabel, product.pricePerPackLabel, product.comparisonLabel].filter(Boolean) as string[];
  return parts.join(" · ");
}

function CartIcon() {
  return (
    <svg
      className={styles.cartIconSvg}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  );
}

function ProductWithCartActions({
  product,
  disabled,
  onAdd,
}: {
  product: ProductCard;
  disabled: boolean;
  onAdd: (articleNumber: string, quantity: number) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const displayPrice = product.isAction && product.actionPrice != null ? product.actionPrice : product.price;
  const showStrikePrice = product.isAction && product.oldPrice > 0 && product.oldPrice > displayPrice;
  const unitLine = formatUnitLine(product);

  return (
    <article className={styles.cardWrap}>
      <div className={styles.imageCol}>
        <div className={styles.imageWrap}>
          <img className={styles.image} src={product.imageUrl} alt="" loading="lazy" />
        </div>
      </div>

      <div className={styles.cardBody}>
        <div className={styles.badgeRow}>
          <span className={styles.articlePill} title="Artikelnummer">
            {product.articleNumber}
          </span>
          {product.icons.length > 0 ? (
            <div className={styles.iconsRow}>
              {product.icons.slice(0, 6).map((icon) => (
                <img
                  key={`${product.articleNumber}-${icon.title}-${icon.imgUrl}`}
                  className={styles.icon}
                  src={icon.imgUrl}
                  alt={icon.title}
                  title={icon.title}
                  loading="lazy"
                />
              ))}
            </div>
          ) : null}
          {product.isAction ? <span className={`${styles.badge} ${styles.badgeSale}`}>Aktion</span> : null}
          {product.ecoScore ? <span className={styles.badgeEco}>{product.ecoScore.text}</span> : null}
        </div>
        {product.brand ? <div className={styles.brand}>{product.brand}</div> : null}
        <h3 className={styles.title}>{product.description}</h3>
        {unitLine ? <div className={styles.unitMeta}>{unitLine}</div> : null}
        {product.unavailable ? <div className={styles.unavailable}>Derzeit nicht verfügbar</div> : null}
      </div>

      <div className={styles.cardRight}>
        <div className={styles.cardPriceBlock}>
          <div className={styles.priceRow}>
            <span className={styles.price}>{formatChf(displayPrice)}</span>
            {showStrikePrice ? <span className={styles.oldPrice}>{formatChf(product.oldPrice)}</span> : null}
          </div>
        </div>
        <div className={styles.cardRightBottom}>
          <label className={styles.qtyRow} htmlFor={`qty-${product.articleNumber}`}>
            <span className={styles.qtyRowLabel}>Menge</span>
            <input
              id={`qty-${product.articleNumber}`}
              className={styles.qtyInput}
              type="number"
              min={1}
              step={1}
              value={quantity}
              onChange={(event) => setQuantity(Math.max(1, Number.parseInt(event.target.value, 10) || 1))}
              disabled={disabled || product.unavailable}
            />
          </label>
          <div className={styles.cardButtonRow}>
            <a
              className={styles.detailsButton}
              href={articleCatalogUrl(product.articleNumber)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Details
            </a>
            <button
              type="button"
              className={styles.addCartButton}
              disabled={disabled || product.unavailable}
              onClick={() => onAdd(product.articleNumber, quantity)}
              aria-label="In den Warenkorb"
              title="In den Warenkorb"
            >
              <CartIcon />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function WebShopSearchView({
  query,
  onQueryChange,
  onSubmit,
  loading,
  error,
  payload,
  addToCartDisabled,
  onAddToCart,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  loading: boolean;
  error: string | null;
  payload: SearchPayload | null;
  addToCartDisabled: boolean;
  onAddToCart: (articleNumber: string, quantity: number) => void;
}) {
  const [showAllSearchResults, setShowAllSearchResults] = useState(false);

  useEffect(() => {
    setShowAllSearchResults(false);
  }, [payload?.searchTerm]);

  const visibleProducts =
    payload && !showAllSearchResults ? payload.products.slice(0, 3) : payload?.products ?? [];

  return (
    <div className={styles.viewPanel} role="tabpanel" aria-label="Produktsuche">
      <form className={styles.searchRow} onSubmit={onSubmit}>
        <input
          className={styles.searchInput}
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="z. B. Milch, Kaffee, Tomaten"
          enterKeyHint="search"
          autoComplete="off"
        />
        <button className={styles.searchButton} type="submit" disabled={loading || !query.trim()}>
          {loading ? "…" : "Suchen"}
        </button>
      </form>

      {error ? <div className={styles.error}>{error}</div> : null}

      {payload ? (
        <p className={styles.meta}>
          {(payload.totalCount ?? payload.products.length)}{" "}
          {(payload.totalCount ?? payload.products.length) === 1 ? "Ergebnis" : "Ergebnisse"} für
          &ldquo;{payload.searchTerm}&rdquo;
        </p>
      ) : null}

      {payload && payload.products.length === 0 ? (
        <p className={styles.empty}>Keine Artikel gefunden. Versuchen Sie einen anderen Suchbegriff.</p>
      ) : null}

      {payload && payload.products.length > 0 ? (
        <>
          <div className={styles.grid}>
            {visibleProducts.map((product) => (
              <ProductWithCartActions
                key={product.articleNumber}
                product={product}
                disabled={addToCartDisabled}
                onAdd={onAddToCart}
              />
            ))}
          </div>
          {payload.products.length > 3 && !showAllSearchResults ? (
            <div className={styles.showMoreRow}>
              <button
                type="button"
                className={styles.detailsButton}
                onClick={() => setShowAllSearchResults(true)}
              >
                render more
              </button>
            </div>
          ) : null}
        </>
      ) : null}

      {!payload && !loading && !error ? (
        <p className={styles.empty}>
          Geben Sie einen Suchbegriff ein, oder öffnen Sie dieses Tool im Assistenten mit einer Abfrage.
        </p>
      ) : null}
    </div>
  );
}

export function SearchApp() {
  const skipInitialCartRefresh = useRef(true);
  const [query, setQuery] = useState("");
  const [payload, setPayload] = useState<SearchPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userName, setUserName] = useState("guest");
  const [cart, setCart] = useState<CartOverview | null>(null);
  const [cartBusy, setCartBusy] = useState(false);
  const [cartMessage, setCartMessage] = useState<string | null>(null);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [lastOrderTotal, setLastOrderTotal] = useState<number | null>(null);
  const [activeView, setActiveView] = useState<"search" | "cart">("search");

  const { app, error: connectError } = useApp({
    appInfo: { name: "Transgourmet Webshop", version: "1.0.0" },
    capabilities: {},
    onAppCreated: (createdApp) => {
      configureMcpApp(createdApp, {
        onToolInput: (params) => {
          const searchTerm = params.arguments?.searchTerm;
          if (typeof searchTerm === "string" && searchTerm.trim()) {
            setQuery(searchTerm.trim());
          }

          const nextUserName = params.arguments?.userName;
          if (typeof nextUserName === "string" && nextUserName.trim()) {
            setUserName(nextUserName.trim());
          }
        },
        onToolResult: (result) => {
          const searchData = getSearchPayloadFromToolResult(result);
          if (searchData) {
            setPayload(searchData);
            setQuery(searchData.searchTerm);
            setError(null);
            setLoading(false);
            return;
          }

          const cartData = getCartOverviewFromToolResult(result);
          if (cartData) {
            setUserName(cartData.userName);
            setCart(cartData);
            setCartMessage(null);
            setActiveView("cart");
            setLoading(false);
            setCartBusy(false);
            return;
          }

          const orderConfirmation = getOrderConfirmationFromToolResult(result);
          if (orderConfirmation) {
            setLastOrderId(orderConfirmation.orderId);
            setLastOrderTotal(orderConfirmation.subtotalChf);
            if (orderConfirmation.userName.trim()) {
              setUserName(orderConfirmation.userName.trim());
            }
            setCart({
              userName: orderConfirmation.userName,
              lines: [],
              lineCount: 0,
              subtotalChf: 0,
            });
            setCartMessage(null);
          }

          setLoading(false);
          setCartBusy(false);
        },
      });
    },
  });

  const refreshCart = useCallback(async () => {
    if (!app || !userName.trim()) {
      return;
    }

    setCartBusy(true);
    setCartMessage(null);
    try {
      const result = await app.callServerTool({
        name: "web-shop-cart-get",
        arguments: { userName: userName.trim() },
      });
      const overview = getCartOverviewFromToolResult(result);
      if (overview) {
        setCart(overview);
      } else if (result.isError) {
        setCartMessage("Warenkorb konnte nicht geladen werden.");
      }
    } catch (errorValue) {
      console.error(errorValue);
      setCartMessage("Warenkorb konnte nicht geladen werden.");
    } finally {
      setCartBusy(false);
    }
  }, [app, userName]);

  useEffect(() => {
    if (app && userName.trim()) {
      if (skipInitialCartRefresh.current) {
        skipInitialCartRefresh.current = false;
        return;
      }
      void refreshCart();
    }
  }, [app, userName, refreshCart]);

  const addToCart = useCallback(
    async (articleNumber: string, quantity: number) => {
      if (!app || !userName.trim()) {
        return;
      }

      setCartBusy(true);
      setCartMessage(null);
      try {
        const result = await app.callServerTool({
          name: "web-shop-cart-add",
          arguments: {
            userName: userName.trim(),
            items: [{ articleNumber, quantity }],
          },
        });
        const overview = getCartOverviewFromToolResult(result);
        if (overview) {
          setCart(overview);
          setActiveView("cart");
        } else if (result.isError) {
          setCartMessage("Artikel konnte nicht hinzugefügt werden.");
        }
      } catch (errorValue) {
        console.error(errorValue);
        setCartMessage("Artikel konnte nicht hinzugefügt werden.");
      } finally {
        setCartBusy(false);
      }
    },
    [app, userName],
  );

  const removeLine = useCallback(
    async (lineId: string) => {
      if (!app || !userName.trim()) {
        return;
      }

      setCartBusy(true);
      setCartMessage(null);
      try {
        const result = await app.callServerTool({
          name: "web-shop-cart-remove",
          arguments: { userName: userName.trim(), lineId },
        });
        const overview = getCartOverviewFromToolResult(result);
        if (overview) {
          setCart(overview);
          setActiveView("cart");
        }
      } catch (errorValue) {
        console.error(errorValue);
        setCartMessage("Zeile konnte nicht entfernt werden.");
      } finally {
        setCartBusy(false);
      }
    },
    [app, userName],
  );

  const finalizeOrder = useCallback(async () => {
    if (!app || !userName.trim()) {
      return;
    }

    setCartBusy(true);
    setCartMessage(null);
    try {
      const result = await app.callServerTool({
        name: "web-shop-cart-finalize",
        arguments: { userName: userName.trim() },
      });
      if (result.isError) {
        setCartMessage("Bestellung konnte nicht abgeschlossen werden (evtl. leerer Warenkorb).");
        setCartBusy(false);
        return;
      }

      const orderConfirmation = getOrderConfirmationFromToolResult(result);
      if (orderConfirmation) {
        setLastOrderId(orderConfirmation.orderId);
        setLastOrderTotal(orderConfirmation.subtotalChf);
      }

      await refreshCart();
    } catch (errorValue) {
      console.error(errorValue);
      setCartMessage("Bestellung konnte nicht abgeschlossen werden.");
    } finally {
      setCartBusy(false);
    }
  }, [app, userName, refreshCart]);

  const runSearch = useCallback(
    async (searchTerm: string) => {
      if (!app || !searchTerm.trim()) {
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const result = await app.callServerTool({
          name: "web-shop-search",
          arguments: { searchTerm: searchTerm.trim() },
        });
        const data = getSearchPayloadFromToolResult(result);
        if (!data) {
          throw new Error("Ungültige Antwort");
        }
        setPayload(data);
      } catch (errorValue) {
        console.error(errorValue);
        setError("Suche fehlgeschlagen. Bitte erneut versuchen.");
      } finally {
        setLoading(false);
      }
    },
    [app],
  );

  const handleSubmit = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      void runSearch(query);
    },
    [query, runSearch],
  );

  if (connectError) {
    return (
      <div className={styles.error}>
        <strong>Fehler:</strong> {connectError.message}
      </div>
    );
  }

  if (!app) {
    return <div className={styles.loading}>Verbindung wird hergestellt …</div>;
  }

  const cartCount = cart?.lineCount ?? 0;

  return (
    <main className={styles.main}>
      <div className={styles.mainHeader}>
        <div className={styles.mainHeaderTop}>
          <h2 className={`${styles.heading} ${styles.headingBrand}`}>Transgourmet Webshop</h2>
          <p className={styles.userDisplay}>
            <span className={styles.userDisplayLabel}>username</span>
            <span className={styles.userDisplayValue}>{cart?.userName || userName}</span>
          </p>
          <div className={`${styles.viewTabs} ${styles.viewTabsHeader}`} role="tablist" aria-label="Ansicht wechseln">
            <button
              type="button"
              role="tab"
              aria-selected={activeView === "search"}
              className={`${styles.viewTab} ${activeView === "search" ? styles.viewTabActive : ""}`}
              onClick={() => setActiveView("search")}
            >
              Suche
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === "cart"}
              className={`${styles.viewTab} ${activeView === "cart" ? styles.viewTabActive : ""}`}
              onClick={() => setActiveView("cart")}
            >
              Warenkorb
              {cartCount > 0 ? (
                <span className={styles.viewTabBadge} aria-hidden>
                  {cartCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </div>

      {lastOrderId ? (
        <div className={styles.orderBannerContainer} role="status">
          <div className={styles.orderBannerBody}>
            <strong>Bestellung abgeschickt (Mock)</strong>
            <span>
              Referenz: <strong>{lastOrderId}</strong>
            </span>
            {lastOrderTotal !== null ? (
              <span>
                Betrag: <strong>{formatChf(lastOrderTotal)}</strong>
              </span>
            ) : null}
          </div>
          <button
            type="button"
            className={styles.orderBannerCloseButton}
            onClick={() => {
              setLastOrderId(null);
              setLastOrderTotal(null);
            }}
            aria-label="Bestätigung schliessen"
          >
            ×
          </button>
        </div>
      ) : null}

      {activeView === "search" ? (
        <WebShopSearchView
          query={query}
          onQueryChange={setQuery}
          onSubmit={handleSubmit}
          loading={loading}
          error={error}
          payload={payload}
          addToCartDisabled={cartBusy || !userName.trim()}
          onAddToCart={addToCart}
        />
      ) : (
        <WebShopCartView
          cart={cart}
          cartBusy={cartBusy}
          cartMessage={cartMessage}
          onRemoveLine={(lineId) => void removeLine(lineId)}
          onFinalize={() => void finalizeOrder()}
        />
      )}
    </main>
  );
}
