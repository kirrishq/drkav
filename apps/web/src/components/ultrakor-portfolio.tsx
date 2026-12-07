import { UltrakorPortfolioVideo } from "@/components/ultrakor-portfolio-video";
import type { UltrakorCase } from "@drkav/content-contracts";
import Link from "next/link";

import { fallbackUltrakorCases } from "@/content/ultrakor-cases-fallback";

export function UltrakorPortfolio({ cases = fallbackUltrakorCases }: { cases?: readonly UltrakorCase[] }) {
  return (
    <section className="ultrakor__section ultrakor-portfolio" aria-labelledby="ultrakor-portfolio-title">
      <div className="ultrakor__inner">
        <h2 className="ultrakor__heading" id="ultrakor-portfolio-title">Примеры до/после</h2>
        {cases.map((item) => <article className="ultrakor-portfolio__case" key={item.title}>
          <div className="ultrakor-portfolio__images">
            <UltrakorPortfolioVideo alt={`${item.title}: до операции`} imageSrc={item.beforeImage.url} label="До" videoSrc={item.beforeVideo} />
            <UltrakorPortfolioVideo alt={`${item.title}: после операции`} imageSrc={item.afterImage.url} label="После" videoSrc={item.afterVideo} />
          </div>
          <div className="ultrakor-portfolio__content">
            <h3>{item.title}</h3>
            <p>{item.description}</p>
            <Link className="ultrakor__button ultrakor__button--outline" href={`/ultrakor/rezultaty/${item.slug}`}>Подробнее</Link>
          </div>
        </article>)}
      </div>
    </section>
  );
}
