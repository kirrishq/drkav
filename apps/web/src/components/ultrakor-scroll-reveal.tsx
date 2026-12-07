"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const selector = [
  ".ultrakor__hero-copy > p",
  ".ultrakor__word-ultra",
  ".ultrakor__word-kor",
  ".ultrakor__hero-description > *",
  ".ultrakor__hero-model",
  ".ultrakor__inner > *",
  ".ultrakor-results__card",
  ".ultrakor-pricing__card",
  ".ultrakor-portfolio__case",
  ".operation-hero__content > *",
  ".operation-content__section",
  ".ultrakor-zone__context",
  ".ultrakor-zone__consultation",
  ".ultrakor-zone__zones",
].join(",");

/** Opacity alone preserves sticky model positioning and native anchor scrolling. */
export function UltrakorScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".ultrakor");
    if (!root || !("IntersectionObserver" in window)) return;

    const elements = new Set<HTMLElement>();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        (entry.target as HTMLElement).dataset.ultrakorReveal = entry.isIntersecting ? "visible" : "hidden";
      });
    }, { threshold: 0, rootMargin: "-24px 0px" });

    function register() {
      if (!root) return;
      const candidates = Array.from(root.querySelectorAll<HTMLElement>(selector))
        .filter(element => !element.closest(".ultrakor-model-section, .ultrakor-header, .ultrakor-anchor-nav"));
      // Fade a card's content or its container, never both at once.
      const targets = candidates.filter(element => !candidates.some(other => other !== element && element.contains(other)));
      const current = new Set(targets);
      elements.forEach(element => {
        if (!current.has(element)) {
          observer.unobserve(element);
          delete element.dataset.ultrakorReveal;
          elements.delete(element);
        }
      });
      targets.forEach(element => {
        if (elements.has(element)) return;
        elements.add(element);
        const rect = element.getBoundingClientRect();
        element.dataset.ultrakorReveal = rect.top < window.innerHeight - 24 && rect.bottom > 24 ? "visible" : "hidden";
        observer.observe(element);
      });
    }

    let frame = 0;
    const mutations = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(register);
    });
    register();
    mutations.observe(root, { subtree: true, childList: true });
    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      observer.disconnect();
      elements.forEach(element => { delete element.dataset.ultrakorReveal; });
    };
  }, [pathname]);

  return null;
}
