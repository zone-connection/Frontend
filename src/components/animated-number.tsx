import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type AnimatedNumberFormat = "number" | "currency" | "percent";

const DURATION_MS = 1000;

function fractionDigits(value: number, format: AnimatedNumberFormat) {
  if (format === "currency") return 2;
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return 0;
  const text = rounded.toString();
  const dot = text.indexOf(".");
  return dot < 0 ? 0 : text.length - dot - 1;
}

export function formatAnimatedNumber(
  value: number,
  format: AnimatedNumberFormat,
  digits: number,
) {
  const safe = Number.isFinite(value) ? value : 0;
  if (format === "currency") {
    return safe.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  }
  const body = safe.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return format === "percent" ? `${body}%` : body;
}

function easeOut(progress: number) {
  return 1 - (1 - progress) ** 3;
}

export function AnimatedNumber({
  value,
  format = "number",
  className,
}: {
  value: number;
  format?: AnimatedNumberFormat;
  className?: string;
}) {
  const digits = fractionDigits(value, format);
  const nodeRef = useRef<HTMLSpanElement>(null);
  const displayed = useRef(0);
  const seen = useRef(false);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const node = nodeRef.current;
    if (!node) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;

    const finish = (next: number) => {
      displayed.current = next;
      setShown(next);
    };

    const animateTo = (target: number) => {
      if (reduced) {
        finish(target);
        return;
      }
      const from = seen.current ? displayed.current : 0;
      const startedAt = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / DURATION_MS);
        const current = from + (target - from) * easeOut(progress);
        displayed.current = current;
        setShown(current);
        if (progress < 1) frame = requestAnimationFrame(tick);
        else finish(target);
      };
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tick);
    };

    if (reduced || seen.current) {
      seen.current = true;
      animateTo(value);
      return () => cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen.current = true;
        observer.disconnect();
        animateTo(value);
      },
      { threshold: 0.2 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return (
    <span ref={nodeRef} className={cn("tabular-nums", className)}>
      {formatAnimatedNumber(shown, format, digits)}
    </span>
  );
}
