import { useEffect, useMemo, useRef, useState } from "react";
import { createDeferredService } from "./deferredService.js";
import { afterPublicPaint } from "./afterPublicPaint.js";
import { loadFirebaseBackend } from "../../firebaseResources/loadBackend.js";
import { createPublicIdentityActions } from "./identityActions.js";

// recallAccount: a page's own way to bring back an account before a new one is
// created. Pass a stable function.
export function usePublicIdentity({ recallAccount } = {}) {
  const [Runtime, setRuntime] = useState(null);
  const mounted = useRef(true);
  const [service] = useState(() => createDeferredService(async () => {
    const module = await import("./IdentityRuntime.jsx");
    if (mounted.current) setRuntime(() => module.default);
  }));
  const methods = useMemo(() => {
    const keyLock = (work) =>
      navigator.locks ? navigator.locks.request("piyali-public-identity", work) : work();
    return createPublicIdentityActions(service, localStorage, keyLock, recallAccount);
  }, [service, recallAccount]);
  useEffect(() => {
    mounted.current = true;
    const cancel = afterPublicPaint(() => {
      void service.ready().catch((error) => console.warn("Could not prepare Nostr", error));
      void loadFirebaseBackend().catch((error) => console.warn("Could not prepare Firebase", error));
    });
    return () => { mounted.current = false; cancel(); };
  }, [service]);
  return { ...methods, identityRuntime: Runtime ? <Runtime publish={service.publish} /> : null };
}
