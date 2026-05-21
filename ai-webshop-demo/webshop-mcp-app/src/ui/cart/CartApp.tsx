import { useApp } from "@modelcontextprotocol/ext-apps/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CartOverview } from "../../../cart-model";
import { formatChf, getCartOverviewFromToolResult } from "../../../cart-model";
import styles from "../../../cart-ui.module.css";
import { WebShopCartView } from "../../../WebShopCartView";
import { configureMcpApp } from "../shared/mcp/configure-mcp-app.ts";
import { getOrderConfirmationFromToolResult } from "../shared/mcp/tool-result.ts";

export function CartApp() {
  const skipInitialCartRefresh = useRef(true);
  const [userName, setUserName] = useState("guest");
  const [cart, setCart] = useState<CartOverview | null>(null);
  const [cartBusy, setCartBusy] = useState(false);
  const [cartMessage, setCartMessage] = useState<string | null>(null);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [lastOrderTotal, setLastOrderTotal] = useState<number | null>(null);

  const { app, error: connectError } = useApp({
    appInfo: { name: "Transgourmet Webshop Warenkorb", version: "1.0.0" },
    capabilities: {},
    onAppCreated: (createdApp) => {
      configureMcpApp(createdApp, {
        onToolInput: (params) => {
          const nextUserName = params.arguments?.userName;
          if (typeof nextUserName === "string" && nextUserName.trim()) {
            setUserName(nextUserName.trim());
          }
        },
        onToolResult: (result) => {
          const cartData = getCartOverviewFromToolResult(result);
          if (cartData) {
            setUserName(cartData.userName);
            setCart(cartData);
            setCartMessage(null);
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

  return (
    <main className={styles.main}>
      <div className={styles.mainHeader}>
        <h2 className={`${styles.heading} ${styles.headingBrand}`}>Transgourmet Webshop</h2>
        <p className={styles.userDisplay}>
          <span className={styles.userDisplayLabel}>username</span>
          <span className={styles.userDisplayValue}>{cart?.userName || userName}</span>
        </p>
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

      <WebShopCartView
        cart={cart}
        cartBusy={cartBusy}
        cartMessage={cartMessage}
        onRemoveLine={(lineId) => void removeLine(lineId)}
        onFinalize={() => void finalizeOrder()}
        emptyCartMessage="Noch keine Artikel in diesem Warenkorb."
      />
    </main>
  );
}
