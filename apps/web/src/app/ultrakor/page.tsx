import { ConsultationTrigger } from "@drkav/ui";
import Image from "next/image";
import { UltrakorSectionNavigation } from "@/components/ultrakor-section-navigation";
import { UltrakorResults } from "@/components/ultrakor-results";
import { UltrakorModelSection } from "@/components/ultrakor-model-section";
import { UltrakorIndications } from "@/components/ultrakor-indications";
import { UltrakorPortfolio } from "@/components/ultrakor-portfolio";
import { UltrakorDoctor } from "@/components/ultrakor-doctor";
import { UltrakorSafety } from "@/components/ultrakor-safety";
import { UltrakorPricing } from "@/components/ultrakor-pricing";
import { UltrakorConsultation } from "@/components/ultrakor-consultation";
import { UltrakorKnowledge } from "@/components/ultrakor-knowledge";
import { UltrakorQuestions } from "@/components/ultrakor-questions";
import { createContentRepository } from "@/content/content-repository";
import { getUltrakorOperationByZone, getUltrakorOperationCatalog } from "@/content/ultrakor-operations";
import { ultrakorZones } from "@/content/ultrakor-zones";
import { getUltrakorMinimumPriceLabel } from "@/content/ultrakor-pricing";

export default async function UltrakorPage() {
  const repository = createContentRepository();
  const [ultrakorCases, operationCatalog, faqPage, priceCatalog] = await Promise.all([
    repository.getUltrakorCases(),
    getUltrakorOperationCatalog(),
    repository.getStaticPage("ultrakor"),
    repository.getPriceCatalog(),
  ]);
  const extraPrices = priceCatalog?.sections.find(section => section.key === "additional")?.entries;
  const anesthesiaPrices = extraPrices?.filter(entry => entry.name.startsWith("Наркоз")).map(entry => entry.price).filter(Boolean).join(" / ");
  const hospitalPrice = extraPrices?.find(entry => entry.name === "Стационар")?.price;
  const faqSection = faqPage?.contentSections.find(section => section.sectionKey === "ultrakor-faq");
  const faq = faqSection?.type === "faq" ? faqSection : undefined;
  const operations = await Promise.all(
    operationCatalog.map(operation => getUltrakorOperationByZone(operation.zoneSlug)),
  );
  const priceLabels: Record<string, string> = {};
  const pricingCards = operationCatalog.flatMap((catalogOperation, index) => {
    const operation = operations[index];
    const zone = ultrakorZones.find(item => item.slug === catalogOperation.zoneSlug);
    const priceLabel = operation
      ? getUltrakorMinimumPriceLabel(operation.prices)
      : getUltrakorMinimumPriceLabel([]);
    const imageSrc = operation?.heroImage?.url ?? zone?.imageSrc;

    if (!priceLabel || !imageSrc) return [];
    priceLabels[catalogOperation.zoneSlug] = priceLabel;

    return [{
      slug: operation?.zoneSlug ?? catalogOperation.zoneSlug,
      title: operation?.breadcrumbLabel ?? operation?.heading ?? catalogOperation.heading,
      price: priceLabel,
      imageSrc,
      imageAlt: operation?.heroImage?.alternativeText ?? operation?.breadcrumbLabel ?? operation?.heading ?? catalogOperation.heading,
      href: operation?.canonicalPath ?? catalogOperation.canonicalPath,
    }];
  });
  return (
    <main>
      <section className="ultrakor__hero" aria-labelledby="ultrakor-title">
        <div className="ultrakor__hero-copy">
          <p className="ultrakor__hero-eyebrow">Мужская липоскульптура<br /> от хирурга Коробова А.В.</p>
          <h1 className="ultrakor__display" id="ultrakor-title"><span className="ultrakor__word-ultra">Ультра</span><span className="ultrakor__word-kor">кор</span></h1>
          <div className="ultrakor__hero-description">
            <p className="ultrakor__hero-lead">Собранное и атлетичное тело<br />{" "}<span className="ultrakor__accent">с естественным эффектом</span></p>
            <p>Индивидуальная методика для мужчин,<br />{" "}которым <span className="ultrakor__accent">важно скорректировать</span><br />{" "}пропорции тела, <span className="ultrakor__accent">подчеркнуть рельеф</span><br />{" "}и получить <span className="ultrakor__accent">прогнозируемый результат</span><br />{" "}с медицинским сопровождением.</p>
            <ConsultationTrigger className="ultrakor__button ultrakor__button--solid">Записаться на консультацию</ConsultationTrigger>
          </div>
        </div>
        <div className="ultrakor__hero-model"><Image alt="Модель с атлетичным мужским телосложением" fill priority sizes="(max-width: 700px) 80vw, 30vw" src="/images/ultrakor/hero-model.png" /></div>
      </section>

      <UltrakorSectionNavigation />

      <UltrakorResults cases={ultrakorCases} />
      <UltrakorModelSection priceLabels={priceLabels} />

      <UltrakorIndications />
      <UltrakorPortfolio cases={ultrakorCases} />
      <UltrakorDoctor />
      <UltrakorSafety />
      <UltrakorPricing cards={pricingCards} anesthesiaPrice={anesthesiaPrices} hospitalPrice={hospitalPrice} />
      <UltrakorConsultation />
      <UltrakorKnowledge hospitalPrice={hospitalPrice} />
      <UltrakorQuestions heading={faq?.heading} items={faq?.items.map(item => ({ title: item.question, blocks: [{ paragraphs: item.answer.split(/\n\s*\n/) }] }))} />
    </main>
  );
}
