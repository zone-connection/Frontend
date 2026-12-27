const HOLD_MS = 180;
const DRAG_THRESHOLD_PX = 4;

const INTERACTIVE_SELECTOR = [
  "button",
  "a",
  "input",
  "textarea",
  "select",
  "label",
  "summary",
  "[role='button']",
  "[role='checkbox']",
  "[role='menuitem']",
  "[role='option']",
  "[role='tab']",
  "[contenteditable='true']",
  "[data-no-table-drag]",
].join(",");

type DragSession = {
  pointerId: number;
  scroller: HTMLElement;
  startX: number;
  startScroll: number;
  lastX: number;
  holding: boolean;
  moved: boolean;
  holdTimer: number;
  previousTouchAction: string;
};

function findTableScroller(start: EventTarget | null): HTMLElement | null {
  if (!(start instanceof HTMLElement)) return null;
  const table = start.closest("table");
  if (!table) return null;

  let node: HTMLElement | null = table.parentElement;
  while (node && node !== document.body) {
    const overflowX = window.getComputedStyle(node).overflowX;
    if (
      (overflowX === "auto" || overflowX === "scroll" || overflowX === "overlay") &&
      node.scrollWidth > node.clientWidth + 1
    ) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

function suppressNextClick() {
  const stop = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    window.removeEventListener("click", stop, true);
  };
  window.addEventListener("click", stop, true);
  window.setTimeout(() => window.removeEventListener("click", stop, true), 0);
}

/** Clique não move a tabela. Segurar e arrastar move; soltar encerra. */
export function bindTableDragScroll() {
  let session: DragSession | null = null;

  const clearSession = (suppressClick: boolean) => {
    if (!session) return;
    window.clearTimeout(session.holdTimer);
    session.scroller.style.touchAction = session.previousTouchAction;
    session.scroller.classList.remove("table-drag-scrolling");
    document.body.classList.remove("table-drag-scrolling");
    session = null;
    if (suppressClick) suppressNextClick();
  };

  const stop = (pointerId: number) => {
    if (!session || session.pointerId !== pointerId) return;
    clearSession(session.holding && session.moved);
  };

  const onPointerOver = (event: PointerEvent) => {
    const scroller = findTableScroller(event.target);
    if (!scroller) return;
    scroller.classList.add("table-can-drag");
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (session) return;
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.closest(INTERACTIVE_SELECTOR)) return;

    const scroller = findTableScroller(target);
    if (!scroller) return;
    scroller.classList.add("table-can-drag");

    const pointerId = event.pointerId;
    const holdTimer = window.setTimeout(() => {
      if (!session || session.pointerId !== pointerId) return;
      session.holding = true;
      session.startX = session.lastX;
      session.startScroll = session.scroller.scrollLeft;
      session.scroller.style.touchAction = "none";
      session.scroller.classList.add("table-drag-scrolling");
      document.body.classList.add("table-drag-scrolling");
    }, HOLD_MS);

    session = {
      pointerId,
      scroller,
      startX: event.clientX,
      startScroll: scroller.scrollLeft,
      lastX: event.clientX,
      holding: false,
      moved: false,
      holdTimer,
      previousTouchAction: scroller.style.touchAction,
    };

    try {
      target.setPointerCapture(pointerId);
    } catch {
      // O navegador pode recusar a captura; os listeners da janela seguem o gesto.
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!session || session.pointerId !== event.pointerId) return;
    session.lastX = event.clientX;
    if (!session.holding) return;

    const dx = event.clientX - session.startX;
    if (!session.moved) {
      if (Math.abs(dx) < DRAG_THRESHOLD_PX) return;
      session.moved = true;
    }
    event.preventDefault();
    const max = Math.max(0, session.scroller.scrollWidth - session.scroller.clientWidth);
    session.scroller.scrollLeft = Math.min(
      max,
      Math.max(0, session.startScroll - dx),
    );
  };

  const onPointerUp = (event: PointerEvent) => {
    stop(event.pointerId);
  };

  const onTouchMove = (event: TouchEvent) => {
    if (!session?.holding) return;
    event.preventDefault();
  };

  const onWindowBlur = () => {
    if (!session) return;
    clearSession(session.holding && session.moved);
  };

  window.addEventListener("pointerover", onPointerOver);
  window.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove, { passive: false });
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  window.addEventListener("blur", onWindowBlur);

  return () => {
    if (session) clearSession(false);
    window.removeEventListener("pointerover", onPointerOver);
    window.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("blur", onWindowBlur);
    document.body.classList.remove("table-drag-scrolling");
  };
}
