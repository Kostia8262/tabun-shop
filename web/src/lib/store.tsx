"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { applyLiveMeta, applyLiveStock, getProduct, type Size } from "./catalog";
import { GIFT_MAX_PER_ORDER, GIFTS_ON, isGiftAmount, type GiftLine } from "./gift-meta";

export type CartLine = { slug: string; size: Size; qty: number };
type LastAdded = { slug: string; size: Size } | null;
export type Account = { phone: string; name: string | null; email: string | null; city: string | null; branch: string | null; npCityRef: string | null; npWhRef: string | null };

type Store = {
  ready: boolean;
  cart: CartLine[];
  favorites: string[];
  add: (slug: string, size: Size) => void;
  setQty: (slug: string, size: Size, qty: number) => void;
  remove: (slug: string, size: Size) => void;
  undoRemove: () => void;
  removed: CartLine | null;
  changeSize: (slug: string, from: Size, to: Size) => void;
  moveToFavorites: (slug: string, size: Size) => void;
  account: Account | null;
  refreshAccount: () => Promise<void>;
  clear: () => void;
  gifts: GiftLine[];                        // подарункові сертифікати — окремо від курток: без розміру й складу
  addGift: (g: Omit<GiftLine, "id">) => boolean;
  removeGift: (id: string) => void;
  giftsTotal: number;
  toggleFavorite: (slug: string) => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  lastAdded: LastAdded;
  count: number;
  subtotal: number;                         // лише куртки (від нього — безкоштовна доставка й промокод)
  stockVersion: number; // змінюється, коли підтягнулись живі залишки — компоненти з useStore() перемальовуються
};

const Ctx = createContext<Store | null>(null);
const CART_KEY = "tabun_cart_v1";
const FAV_KEY = "tabun_fav_v1";
const GIFT_KEY = "tabun_gift_v1";
const MAX_QTY = 5;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [gifts, setGifts] = useState<GiftLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<LastAdded>(null);
  const [stockVersion, setStockVersion] = useState(0);
  const [removed, setRemoved] = useState<CartLine | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [synced, setSynced] = useState(false); // дані кабінету підтягнуто — далі зміни зберігаємо на сервер

  // Кабінет: після входу кошик і обране обʼєднуються з тими, що збережені в профілі (з інших пристроїв).
  const refreshAccount = useCallback(async () => {
    const j = await fetch("/api/account/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (!j) return;
    setAccount(j.customer);
    if (j.customer) {
      setCart((c) => {
        const out = [...c];
        for (const l of (j.cart || []) as CartLine[]) {
          if (!getProduct(l.slug)) continue;
          const i = out.findIndex((x) => x.slug === l.slug && x.size === l.size);
          if (i === -1) out.push({ slug: l.slug, size: l.size, qty: Math.min(l.qty, MAX_QTY) });
          else out[i] = { ...out[i], qty: Math.max(out[i].qty, Math.min(l.qty, MAX_QTY)) };
        }
        return out;
      });
      setFavorites((f) => [...new Set([...f, ...((j.favorites || []) as string[]).filter((s) => getProduct(s))])]);
    }
    setSynced(!!j.customer);
  }, []);

  // Живі залишки: при завантаженні й коли вкладка знову стає активною.
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/stock", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (!alive || !j || typeof j !== "object") return;
          // Новий формат — { stock, meta, flags }; старий (до 24.12.2026) — плоска карта залишків.
          const wrapped = typeof j.stock === "object" && j.stock !== null;
          applyLiveStock(wrapped ? j.stock : j);
          if (wrapped && j.meta && typeof j.meta === "object") applyLiveMeta(j.meta, j.flags);
          setStockVersion((v) => v + 1);
          setCart((c) => c.map((l) => ({ ...l, qty: Math.min(l.qty, getProduct(l.slug)?.stock[l.size] ?? 0) })).filter((l) => l.qty > 0));
        })
        .catch(() => {});
    load();
    const onVis = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    const saved = read<CartLine[]>(CART_KEY, [])
      // Залишки тут ще стартові з catalog.ts — за ними не відсіюємо: справжні прийдуть із /api/stock і обріжуть кошик там.
      .map((l) => {
        const p = getProduct(l?.slug);
        return p && l.size in p.stock ? { slug: l.slug, size: l.size, qty: Math.max(1, Math.min(Math.floor(Number(l.qty)) || 1, MAX_QTY)) } : null;
      })
      .filter((l): l is CartLine => !!l);
    setCart(saved);
    setFavorites(read<string[]>(FAV_KEY, []).filter((s) => getProduct(s)));
    setGifts(!GIFTS_ON ? [] : read<GiftLine[]>(GIFT_KEY, []) // вимкнено — старі сертифікати з кошика прибираємо
     .filter((g) => g && typeof g.id === "string" && isGiftAmount(Number(g.amount))).slice(0, GIFT_MAX_PER_ORDER));
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
  }, [favorites, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem(GIFT_KEY, JSON.stringify(gifts));
  }, [gifts, ready]);
  useEffect(() => {
    if (ready) refreshAccount();
  }, [ready, refreshAccount]);
  useEffect(() => {
    if (!synced) return;
    const t = setTimeout(() => {
      fetch("/api/account/sync", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ cart, favorites }) }).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [cart, favorites, synced]);

  const add = useCallback((slug: string, size: Size) => {
    const p = getProduct(slug);
    if (!p || p.stock[size] <= 0) return;
    setCart((c) => {
      const i = c.findIndex((l) => l.slug === slug && l.size === size);
      if (i === -1) return [...c, { slug, size, qty: 1 }];
      const next = [...c];
      next[i] = { ...next[i], qty: Math.min(next[i].qty + 1, Math.min(MAX_QTY, p.stock[size])) };
      return next;
    });
    setLastAdded({ slug, size });
    setCartOpen(true);
  }, []);

  const setQty = useCallback((slug: string, size: Size, qty: number) => {
    const p = getProduct(slug);
    if (!p) return;
    const q = Math.max(1, Math.min(qty, MAX_QTY, p.stock[size]));
    setCart((c) => c.map((l) => (l.slug === slug && l.size === size ? { ...l, qty: q } : l)));
  }, []);

  const remove = useCallback((slug: string, size: Size) => {
    setCart((c) => {
      const l = c.find((x) => x.slug === slug && x.size === size);
      if (l) setRemoved(l);
      return c.filter((x) => x !== l);
    });
  }, []);

  const undoRemove = useCallback(() => {
    setRemoved((r) => {
      if (r) setCart((c) => (c.some((l) => l.slug === r.slug && l.size === r.size) ? c : [...c, r]));
      return null;
    });
  }, []);

  // Інший розмір тієї ж куртки: якщо такий рядок уже є — складаємо кількість.
  const changeSize = useCallback((slug: string, from: Size, to: Size) => {
    const p = getProduct(slug);
    if (!p || from === to || p.stock[to] <= 0) return;
    setCart((c) => {
      const cur = c.find((l) => l.slug === slug && l.size === from);
      if (!cur) return c;
      const rest = c.filter((l) => l !== cur);
      const same = rest.find((l) => l.slug === slug && l.size === to);
      const max = Math.min(MAX_QTY, p.stock[to]);
      if (same) return rest.map((l) => (l === same ? { ...l, qty: Math.min(l.qty + cur.qty, max) } : l));
      return c.map((l) => (l === cur ? { slug, size: to, qty: Math.min(cur.qty, max) } : l));
    });
  }, []);

  const moveToFavorites = useCallback((slug: string, size: Size) => {
    setFavorites((f) => (f.includes(slug) ? f : [...f, slug]));
    setCart((c) => c.filter((l) => !(l.slug === slug && l.size === size)));
  }, []);

  const clear = useCallback(() => {
    setCart([]);
    setGifts([]);
  }, []);

  // Сертифікат — у кошик і відкрити його. false — уже максимум сертифікатів в одному замовленні.
  const addGift = useCallback((g: Omit<GiftLine, "id">) => {
    if (!GIFTS_ON || gifts.length >= GIFT_MAX_PER_ORDER || !isGiftAmount(g.amount)) return false;
    setGifts((list) => [...list, { ...g, id: Math.random().toString(36).slice(2, 10) }]);
    setLastAdded(null);
    setCartOpen(true);
    return true;
  }, [gifts.length]);
  const removeGift = useCallback((id: string) => setGifts((list) => list.filter((g) => g.id !== id)), []);

  const toggleFavorite = useCallback((slug: string) => {
    setFavorites((f) => (f.includes(slug) ? f.filter((s) => s !== slug) : [...f, slug]));
  }, []);

  const value = useMemo<Store>(() => {
    const count = cart.reduce((n, l) => n + l.qty, 0) + gifts.length;
    const subtotal = cart.reduce((n, l) => n + (getProduct(l.slug)?.price ?? 0) * l.qty, 0);
    const giftsTotal = gifts.reduce((n, g) => n + g.amount, 0);
    return { ready, cart, favorites, add, setQty, remove, undoRemove, removed, changeSize, moveToFavorites, account, refreshAccount, clear, gifts, addGift, removeGift, giftsTotal, toggleFavorite, cartOpen, setCartOpen, lastAdded, count, subtotal, stockVersion };
  }, [ready, cart, favorites, add, setQty, remove, undoRemove, removed, changeSize, moveToFavorites, account, refreshAccount, clear, gifts, addGift, removeGift, toggleFavorite, cartOpen, lastAdded, stockVersion]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore поза StoreProvider");
  return v;
}
