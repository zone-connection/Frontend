import { useEffect, useRef } from "react";

/** Repete um carregamento enquanto a aba está visível, sem disparar no mount. */
export function useVisiblePoll(callback: () => void, ms = 5000) {
  const saved = useRef(callback);
  saved.current = callback;

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      saved.current();
    };
    const timer = window.setInterval(tick, ms);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [ms]);
}
