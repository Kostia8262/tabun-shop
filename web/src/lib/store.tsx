"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { applyLiveStock, getProduct, type Size } from "./catalog";

export type CartLine = { slug: string; size: Size; qty: number };
type LastAdded = { slug: string; size: Size } | null;

type Store = {
  ready: boolean;
  cart: CartLine[];
  favorites: string[];
  add: (slug: string, size: Size) => void;
  setQty: (slug: string, size: Size, qty: number) => void;
  remove: (slug: string, size: Size) => void;
  clear: () => void;
  toggleFavorite: (slug: string) => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  lastAdded: LastAdded;
  count: number;
  subtotal: number;
  stockVersion: number; // змінюється, коли підтягнулись живі залишки — компоненти з useStore() перемальовуються
};

const Ctx = createContext<Store | null>(null);
const CART_KEY = "tabun_cart_v1";
const FAV_KEY = "tabun_fav_v1";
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
  const [cartOpen, setCartOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<LastAdded>(null);
  const [stockVersion, setStockVersion] = useState(0);

  // Живі залишки: при завантаженні й коли вкладка знову стає активною.
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/stock", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((map) => {
          if (!alive || !map) return;
          applyLiveStock(map);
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
      .map((l) => {
        const p = getProduct(l?.slug);
        const left = p && p.stock[l.size as Size] ? p.stock[l.size as Size] : 0;
        return p && left > 0 ? { slug: l.slug, size: l.size, qty: Math.max(1, Math.min(Math.floor(Number(l.qty)) || 1, MAX_QTY, left)) } : null;
      })
      .filter((l): l is CartLine => !!l);
    setCart(saved);
    setFavorites(read<string[]>(FAV_KEY, []).filter((s) => getProduct(s)));
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
  }, [favorites, ready]);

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
    setCart((c) => c.filter((l) => !(l.slug === slug && l.size === size)));
  }, []);

  const clear = useCallback(() => setCart([]), []);

  const toggleFavorite = useCallback((slug: string) => {
    setFavorites((f) => (f.includes(slug) ? f.filter((s) => s !== slug) : [...f, slug]));
  }, []);

  const value = useMemo<Store>(() => {
    const count = cart.reduce((n, l) => n + l.qty, 0);
    const subtotal = cart.reduce((n, l) => n + (getProduct(l.slug)?.price ?? 0) * l.qty, 0);
    return { ready, cart, favorites, add, setQty, remove, clear, toggleFavorite, cartOpen, setCartOpen, lastAdded, count, subtotal, stockVersion };
  }, [ready, cart, favorites, add, setQty, remove, clear, toggleFavorite, cartOpen, lastAdded, stockVersion]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore поза StoreProvider");
  return v;
}
