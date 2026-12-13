import { useEffect, useState, useSyncExternalStore } from "react";

// The app's Bitcoin wallet, loaded only once the village needs it. One
// hydration per account serves both the wallet panel and the sats sent with XP.
let storeModule;
const loadStore = () => storeModule ||= import("../../hooks/useNostrWalletStore.js")
  .then((module) => module.default)
  .catch((error) => {
    storeModule = null;
    throw error;
  });

let hydration = null;
let hydratedFor = "";

// Resolves to the wallet, null when the account has none yet, or undefined
// when the account's keys couldn't connect.
export function hydrateVillageWallet(npub) {
  if (!npub) return Promise.resolve(undefined);
  if (hydration && hydratedFor === npub) return hydration;
  const switching = Boolean(hydratedFor) && hydratedFor !== npub;
  hydratedFor = npub;
  hydration = (async () => {
    const store = await loadStore();
    if (switching) store.getState().resetState?.();
    if (!(await store.getState().init())) return undefined;
    return store.getState().initWallet();
  })().catch((error) => {
    console.warn("Could not load the Bitcoin wallet", error);
    hydration = null;
    return undefined;
  });
  return hydration;
}

const EMPTY = {};
const noSubscription = () => () => {};
const emptySnapshot = () => EMPTY;

// The wallet store's live state for the purse panel: the store itself once
// loaded, and its state (empty until then).
export function useVillageWalletStore() {
  const [store, setStore] = useState(null);
  useEffect(() => {
    let alive = true;
    loadStore().then((loaded) => {
      if (alive) setStore(() => loaded);
    }, (error) => console.warn("Could not load the Bitcoin wallet", error));
    return () => {
      alive = false;
    };
  }, []);
  const state = useSyncExternalStore(store?.subscribe || noSubscription, store?.getState || emptySnapshot,
    emptySnapshot);
  return { store, state };
}

// Like the app: every XP award sends one sat to the chosen recipient, when
// the wallet holds one.
export async function sendVillageSat(npub, recipient) {
  await hydrateVillageWallet(npub);
  const store = await loadStore();
  const { cashuWallet, walletBalance, sendOneSatToNpub } = store.getState();
  if (!cashuWallet || !(Number(walletBalance) >= 1)) return false;
  return sendOneSatToNpub(recipient || undefined);
}
