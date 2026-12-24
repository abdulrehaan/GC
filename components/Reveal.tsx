"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type Props = { children: ReactNode; className?: string; delay?: number; from?: string };

/** Fades content in as it scrolls into view. Without JavaScript it is simply visible. */
export function Reveal({ children, className, delay = 0, from }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || element.getBoundingClientRect().top < window.innerHeight) return;

    element.dataset.reveal = "hidden";
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Also show it if a fast jump has already passed it
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        element.dataset.reveal = "shown";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      delete element.dataset.reveal;
    };
  }, []);

  return (
    <div ref={ref} className={className} style={{ "--delay": `${delay}ms`, "--from": from } as CSSProperties}>
      {children}
    </div>
  );
}
