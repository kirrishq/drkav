"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { UltrakorSkipArrow } from "@/components/ultrakor-arrow";

type UltrakorPricingCard = {
  slug: string;
  title: string;
  price: string;
  imageSrc: string;
  imageAlt: string;
  href: string;
};

const included = [
  "Сама операция",
  "Дополнительная онлайн или очная консультация",
  "Разъяснения, ведение пациента до и после операции",
  "Контроль гемоглобина в стационаре после операции",
  "Контроль послеоперационного реабилитационного периода (очно в клинике или дистанционно через мессенджеры или директ)",
  "Послеоперационные осмотры (запись обязательна)",
  "Плановые осмотры в 1, 3 и 6 мес (запись обязательна)",
  "Выдача всех рекомендаций",
  "Контроль состояния пациента после операции",
  "Набор медикаментов на первые 3 дня после выписки (чтобы не ходить в аптеку)",
];

const additional = [
  "Компрессионное белье и чулки в зависимости от вида операции",
  "Предоперационное обследование и анализы",
  "Перевязки после выписки из стационара",
  "Стоимость липосакции для аспирации жира для липофилинга оплачивается отдельно",
];

function OfferRow({ title, items }: { title: string; items: readonly string[] }) {
  const [open, setOpen] = useState(false);
  return <section className={`ultrakor-pricing__offer${open ? " is-open" : ""}`}>
    <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
      <span>{title}</span><span aria-hidden="true">+</span>
    </button>
    <div className="ultrakor-pricing__offer-content" aria-hidden={!open}>
      <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>
  </section>;
}

function tiltCard(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  card.style.setProperty("--card-rotate-x", `${(0.5 - (event.clientY - bounds.top) / bounds.height) * 7}deg`);
  card.style.setProperty("--card-rotate-y", `${((event.clientX - bounds.left) / bounds.width - 0.5) * 7}deg`);
}

export function UltrakorPricing({ cards, anesthesiaPrice, hospitalPrice }: { cards: readonly UltrakorPricingCard[]; anesthesiaPrice?: string; hospitalPrice?: string }) {
  const gridRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || !("IntersectionObserver" in window)) return;
    const media = window.matchMedia("(hover: none), (pointer: coarse)");
    const timers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
    const clear = (card: HTMLElement) => {
      clearTimeout(timers.get(card));
      timers.delete(card);
      card.removeAttribute("data-viewport-active");
    };
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const card = entry.target as HTMLElement;
        clear(card);
        if (!media.matches || !entry.isIntersecting) return;
        // Give the neutral state time to appear before the active treatment.
        timers.set(card, setTimeout(() => {
          card.setAttribute("data-viewport-active", "true");
          timers.delete(card);
        }, 450));
      });
    }, { rootMargin: "-35% 0px -35% 0px", threshold: 0 });
    const elements = Array.from(grid.querySelectorAll<HTMLElement>(".ultrakor-pricing__card"));
    elements.forEach(card => observer.observe(card));
    const reset = () => elements.forEach(clear);
    media.addEventListener("change", reset);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", reset);
      reset();
    };
  }, [cards]);
  return <section className="ultrakor__section ultrakor-pricing" aria-labelledby="ultrakor-pricing-title">
    <div className="ultrakor__inner">
      <h2 className="ultrakor__heading" id="ultrakor-pricing-title">Стоимость</h2>
      <div className="ultrakor-pricing__offer-note ultrakor-pricing__offer-note--intro">
        <p>Не является публичной офертой. Цены, указанные на сайте являются ориентировочными. Стоимость операции рассчитывается доктором в индивидуальном порядке после консультации любого формата. Операция на всех этапах проходит лично Артём Владимирович Коробов.</p>
      </div>
      <div className="ultrakor-pricing__prices" ref={gridRef}>
        {cards.map((card) => (
          <article className="ultrakor-pricing__card" key={card.slug} onPointerMove={tiltCard} onPointerLeave={event => {
            event.currentTarget.style.removeProperty("--card-rotate-x");
            event.currentTarget.style.removeProperty("--card-rotate-y");
          }}>
            <svg className="ultrakor-pricing__card-border" aria-hidden="true"><rect x="1" y="1" width="calc(100% - 2px)" height="calc(100% - 2px)" rx="2" /><rect className="ultrakor-pricing__card-pulse" x="1" y="1" width="calc(100% - 2px)" height="calc(100% - 2px)" rx="2" pathLength="100" /></svg>
            <a className="ultrakor-pricing__card-link" href={card.href} aria-label={`Подробнее: ${card.title}`} />
            <Image
              alt={card.imageAlt}
              className={`ultrakor-pricing__card-image${card.slug === "zhivot" ? " ultrakor-pricing__card-image--abdomen" : ""}`}
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 701px) 50vw, 100vw"
              src={card.imageSrc}
            />
            <div className="ultrakor-pricing__card-content">
              <h3>{card.title}</h3>
              <p>{card.price}</p>
              <span aria-hidden="true" className="ultrakor__button ultrakor__button--outline">
                Подробнее <UltrakorSkipArrow /><span className="sr-only">: {card.title}</span>
              </span>
            </div>
          </article>
        ))}
      </div>
      <div className="ultrakor-pricing__offer-note ultrakor-pricing__offer-note--after-prices">
        <p>Внимание! Доктор Коробов также может помочь в коррекции неудовлетворительных результатов операций, которые были выполнены другими хирургами в других клиниках. Стоимость в таких случаях рассчитывается индивидуально и, как правило, составляет +30%.</p>
      </div>
      <div className="ultrakor-pricing__offers">
        <OfferRow title="Что входит в стоимость?" items={included} />
        <OfferRow title="Дополнительно оплачивается" items={[`Наркоз — ${anesthesiaPrice || "стоимость уточняется на консультации"}`, `Стационар — ${hospitalPrice || "25 000 ₽ в сутки"}`, ...additional]} />
      </div>
    </div>
  </section>;
}
