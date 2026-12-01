"use client";

import type { PriceCatalogEntry, PriceCatalogSection } from "@drkav/content-contracts";
import { ConsultationTrigger, Tabs, buttonVariants, cn } from "@drkav/ui";

import { fallbackPriceCatalog } from "@/content/price-catalog-fallback";

function PriceList({ entries }: { entries: readonly PriceCatalogEntry[] }) {
  return <ul className="price-catalog__list">{entries.map((entry) => <li className="price-catalog__item" key={entry.name}><div><h3 className="card-title price-catalog__item-name">{entry.name}</h3>{entry.description ? <p className="price-catalog__item-description">{entry.description}</p> : null}</div>{entry.price ? <p className="price-catalog__item-value">{entry.price}</p> : null}</li>)}</ul>;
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

export function PriceCatalog({ sections, womenNote }: PriceCatalogProps = {}) {
  const resolvedSections = sections?.length ? sections : fallbackPriceCatalog.sections;
  const womenGroups = resolvedSections.filter(section => section.kind === "women-tab").map(section => ({id:section.key,label:section.title,entries:section.entries}));
  const tabs = womenGroups.map((group) => ({ content: <div className="price-catalog__panel"><PriceList entries={group.entries} /><ConsultationCallout /></div>, id: group.id, label: group.label }));

  return <div className="price-catalog">
    <section className="price-catalog__section">
      <h2 className="type-h2 price-catalog__heading">Стоимость операций для <span>женщин</span></h2>
      <p className="price-catalog__note">{womenNote ?? fallbackPriceCatalog.womenNote}</p>
      <Tabs ariaLabel="Разделы стоимости операций для женщин" defaultTabId={womenGroups[0]?.id ?? "abdomen"} items={tabs} />
    </section>
    {resolvedSections.filter(section => section.kind === "standalone").map(section => <PriceSection key={section.key} accent={section.accent} entries={section.entries} title={section.title} />)}
  </div>;
}
