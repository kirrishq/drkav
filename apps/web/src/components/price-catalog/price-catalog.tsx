"use client";

import type { PriceCatalogEntry, PriceCatalogSection } from "@drkav/content-contracts";
import { ConsultationTrigger, Tabs, buttonVariants, cn } from "@drkav/ui";

import { fallbackPriceCatalog } from "@/content/price-catalog-fallback";

function PriceList({ entries }: { entries: readonly PriceCatalogEntry[] }) {
  const inpatientPattern = /^Стационар(?:\s|\(|$)/i;
  const removedAdditionalServicePatterns = [
    ["Одноместное размещение в палате", /^Одноместное размещение в палате(?:\s|\(|$)/i],
    ["Услуги личной медсестры", /^Услуги личной медсестры(?:\s|\(|$)/i],
    ["Заселение в клинику накануне вечером", /^Заселение в клинику накануне вечером(?:\s|\(|$)/i],
  ] as const;

  const visibleEntries = entries.filter((entry) => !removedAdditionalServicePatterns.some(([, pattern]) => pattern.test(entry.name)));

  return <ul className="price-catalog__list">{visibleEntries.map((entry) => {
    const isInpatient = inpatientPattern.test(entry.name);
    const name = isInpatient ? "Стационар" : entry.name;
    const price = isInpatient ? "25 000 ₽ в сутки" : entry.price;

    return <li className="price-catalog__item" key={entry.name}><div><h3 className="card-title price-catalog__item-name">{name}</h3>{entry.description ? <p className="price-catalog__item-description">{entry.description}</p> : null}</div>{price ? <p className="price-catalog__item-value">{price}</p> : null}</li>;
  })}</ul>;
}

function ConsultationCallout() {
  return <div className="price-catalog__callout"><p>Запишитесь на консультацию, если у вас возникли вопросы</p><ConsultationTrigger className={cn(buttonVariants({ size: "sm", variant: "primary" }))}>Записаться</ConsultationTrigger></div>;
}

function PriceSection({ accent, entries, title }: { accent?: string; entries: readonly PriceCatalogEntry[]; title: string }) {
  return <section className="price-catalog__section"><h2 className="type-h2 price-catalog__heading">{title}{accent ? <span> {accent}</span> : null}</h2><div className="price-catalog__panel"><PriceList entries={entries} /><ConsultationCallout /></div></section>;
}

type PriceCatalogProps = {
  sections?: readonly PriceCatalogSection[];
  womenNote?: string;
};

const fallbackWomenGroups = fallbackPriceCatalog.sections
  .filter((section) => section.kind === "women-tab")
  .map((section) => ({ id: section.key, label: section.title, entries: section.entries }));

function fallbackStandaloneEntries(key: string): readonly PriceCatalogEntry[] {
  return fallbackPriceCatalog.sections.find((section) => section.key === key)?.entries ?? [];
}

export function PriceCatalog({ sections, womenNote }: PriceCatalogProps = {}) {
  const womenGroups = fallbackWomenGroups.map((fallbackGroup) => {
    const cmsSection = sections?.find(
      (section) => section.key === fallbackGroup.id && section.kind === "women-tab",
    );

    return cmsSection?.entries.length === fallbackGroup.entries.length
      ? { id: cmsSection.key, label: cmsSection.title, entries: cmsSection.entries }
      : fallbackGroup;
  });
  const getStandalone = (key: string) => {
    const fallbackEntries = fallbackStandaloneEntries(key);
    const cmsSection = sections?.find(
      (section) => section.key === key && section.kind === "standalone",
    );

    return cmsSection?.entries.length === fallbackEntries.length
      ? cmsSection.entries
      : fallbackEntries;
  };
  const menSection = sections?.find((section) => section.key === "men");
  const rfSection = sections?.find((section) => section.key === "rf");
  const additionalSection = sections?.find((section) => section.key === "additional");
  const tabs = womenGroups.map((group) => ({ content: <div className="price-catalog__panel"><PriceList entries={group.entries} /><ConsultationCallout /></div>, id: group.id, label: group.label }));

  return <div className="price-catalog">
    <section className="price-catalog__section">
      <h2 className="type-h2 price-catalog__heading">Стоимость операций для <span>женщин</span></h2>
      <p className="price-catalog__note">{womenNote ?? fallbackPriceCatalog.womenNote}</p>
      <Tabs ariaLabel="Разделы стоимости операций для женщин" defaultTabId={womenGroups[0]?.id ?? "abdomen"} items={tabs} />
    </section>
    <PriceSection accent={menSection?.accent ?? "мужчин"} entries={getStandalone("men")} title={menSection?.title ?? "Стоимость операций для"} />
    <PriceSection accent={rfSection?.accent ?? "RF-лифтинга Morpheus 8"} entries={getStandalone("rf")} title={rfSection?.title ?? "Стоимость"} />
    <PriceSection accent={additionalSection?.accent ?? "оплачивается"} entries={getStandalone("additional")} title={additionalSection?.title ?? "Дополнительно"} />
  </div>;
}
