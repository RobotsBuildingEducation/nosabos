import { useCallback, useRef, useSyncExternalStore } from "react";

// Matches Chakra UI v2 default theme breakpoints (base: 0, sm: 30em/480px,
// md: 48em/768px, lg: 62em/992px, xl: 80em/1280px, 2xl: 96em/1536px).
export const BREAKPOINT_QUERIES = {
  sm: "(min-width: 30em)",
  md: "(min-width: 48em)",
  lg: "(min-width: 62em)",
  xl: "(min-width: 80em)",
  "2xl": "(min-width: 96em)",
};

const ORDERED_BREAKPOINTS = ["base", "sm", "md", "lg", "xl", "2xl"];

// Module-level singleton cache: one MediaQueryList listener per unique query
// shared across all mounted components.
const mediaStoreCache = new Map();

export function getMediaQueryStore(query, fallback = false) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return null;
  }

  let entry = mediaStoreCache.get(query);
  if (entry) return entry;

  const mql = window.matchMedia(query);
  const listeners = new Set();
  let matches = Boolean(mql.matches);
  let attached = false;

  const handleChange = (event) => {
    const nextMatches =
      typeof event?.matches === "boolean" ? event.matches : Boolean(mql.matches);
    if (nextMatches === matches) return;
    matches = nextMatches;
    listeners.forEach((listener) => listener());
  };

  const attach = () => {
    if (attached) return;
    attached = true;
    matches = Boolean(mql.matches);
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", handleChange);
    } else if (typeof mql.addListener === "function") {
      mql.addListener(handleChange);
    }
  };

  const detach = () => {
    if (!attached || listeners.size > 0) return;
    attached = false;
    if (typeof mql.removeEventListener === "function") {
      mql.removeEventListener("change", handleChange);
    } else if (typeof mql.removeListener === "function") {
      mql.removeListener(handleChange);
    }
  };

  entry = {
    subscribe(listener) {
      listeners.add(listener);
      attach();
      return () => {
        listeners.delete(listener);
        detach();
      };
    },
    getSnapshot() {
      return Boolean(mql.matches);
    },
    getServerSnapshot() {
      return Boolean(fallback);
    },
  };

  mediaStoreCache.set(query, entry);
  return entry;
}

const NOOP_SUBSCRIBE = () => () => {};

/**
 * Subscribe to a single CSS media query using a shared `matchMedia` listener
 * via `useSyncExternalStore`. Unlike Chakra's `useBreakpointValue`, components
 * ONLY re-render when THIS exact query flips `true <-> false` — never on
 * unrelated breakpoints (like `xl` or `2xl`).
 *
 * Passing `enabled = false` detaches the subscription while a keep-alive
 * surface is hidden and immediately returns the live match when re-enabled.
 */
export function useMediaBreakpoint(query, fallback = false, enabled = true) {
  const store = getMediaQueryStore(query, fallback);
  const frozenRef = useRef(
    store ? store.getSnapshot() : Boolean(fallback),
  );

  const subscribe = useCallback(
    (onStoreChange) => {
      if (!enabled || !store) return () => {};
      return store.subscribe(onStoreChange);
    },
    [enabled, store],
  );

  const getSnapshot = useCallback(() => {
    if (!store) return Boolean(fallback);
    if (!enabled) return frozenRef.current;
    const live = store.getSnapshot();
    frozenRef.current = live;
    return live;
  }, [enabled, fallback, store]);

  const getServerSnapshot = useCallback(() => Boolean(fallback), [fallback]);

  return useSyncExternalStore(
    enabled ? subscribe : NOOP_SUBSCRIBE,
    getSnapshot,
    getServerSnapshot,
  );
}

/**
 * True when viewport width >= Chakra `md` breakpoint (48em / 768px).
 */
export function useIsDesktop(fallback = false, enabled = true) {
  return useMediaBreakpoint(BREAKPOINT_QUERIES.md, fallback, enabled);
}

/**
 * Resolve a breakpoint map (e.g. `{ base: 90, sm: 110, md: 140, lg: 180 }`)
 * while subscribing ONLY to the breakpoints actually defined in the map.
 * Crossing an unreferenced breakpoint (e.g. `xl` at 1280px) triggers ZERO
 * React re-renders.
 */
const tierStoreCache = new Map();

export function getTierStore(activeKeys) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return null;
  }

  const cacheKey = activeKeys.join(",");
  let entry = tierStoreCache.get(cacheKey);
  if (entry) return entry;

  const queryStores = activeKeys.map((key) => ({
    key,
    store: getMediaQueryStore(BREAKPOINT_QUERIES[key], false),
  }));

  const computeKey = () => {
    let resolved = "base";
    for (let i = 0; i < queryStores.length; i += 1) {
      const { key, store } = queryStores[i];
      if (store && store.getSnapshot()) {
        resolved = key;
      }
    }
    return resolved;
  };

  const listeners = new Set();
  let currentKey = computeKey();
  let unsubs = null;

  const handleAnyChange = () => {
    const nextKey = computeKey();
    if (nextKey === currentKey) return;
    currentKey = nextKey;
    listeners.forEach((listener) => listener());
  };

  const attach = () => {
    if (unsubs) return;
    currentKey = computeKey();
    unsubs = queryStores
      .filter((item) => item.store)
      .map((item) => item.store.subscribe(handleAnyChange));
  };

  const detach = () => {
    if (!unsubs || listeners.size > 0) return;
    unsubs.forEach((unsub) => unsub());
    unsubs = null;
  };

  entry = {
    subscribe(listener) {
      listeners.add(listener);
      attach();
      return () => {
        listeners.delete(listener);
        detach();
      };
    },
    getSnapshot() {
      return unsubs ? currentKey : computeKey();
    },
    getServerSnapshot() {
      return "base";
    },
  };

  tierStoreCache.set(cacheKey, entry);
  return entry;
}

export function resolveResponsiveValue(values, activeKey, fallback) {
  if (!values || typeof values !== "object") return fallback;
  const targetIdx = ORDERED_BREAKPOINTS.indexOf(activeKey);
  for (let i = Math.max(0, targetIdx); i >= 0; i -= 1) {
    const key = ORDERED_BREAKPOINTS[i];
    if (values[key] !== undefined) {
      return values[key];
    }
  }
  return fallback;
}

export function useResponsiveValue(values, { fallback, enabled = true } = {}) {
  const activeKeys = ORDERED_BREAKPOINTS.filter(
    (key) => key !== "base" && values && values[key] !== undefined,
  );
  const store = activeKeys.length > 0 ? getTierStore(activeKeys) : null;
  const frozenKeyRef = useRef(store ? store.getSnapshot() : "base");

  const subscribe = useCallback(
    (onStoreChange) => {
      if (!enabled || !store) return () => {};
      return store.subscribe(onStoreChange);
    },
    [enabled, store],
  );

  const getSnapshot = useCallback(() => {
    if (!store) return "base";
    if (!enabled) return frozenKeyRef.current;
    const live = store.getSnapshot();
    frozenKeyRef.current = live;
    return live;
  }, [enabled, store]);

  const getServerSnapshot = useCallback(() => "base", []);

  const matchedKey = useSyncExternalStore(
    enabled ? subscribe : NOOP_SUBSCRIBE,
    getSnapshot,
    getServerSnapshot,
  );

  return resolveResponsiveValue(values, matchedKey, fallback);
}

/**
 * Test-only helper to clear cached MediaQueryList stores between unit tests.
 */
export function __resetMediaBreakpointStoresForTests() {
  mediaStoreCache.clear();
  tierStoreCache.clear();
}
