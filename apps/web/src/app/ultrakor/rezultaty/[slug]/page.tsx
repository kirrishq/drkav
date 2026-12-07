import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ConsultationTrigger } from "@drkav/ui";

import { UltrakorPortfolioVideo } from "@/components/ultrakor-portfolio-video";
import { createContentRepository } from "@/content/content-repository";

type UltrakorCasePageProps = { params: Promise<{ slug: string }> };

async function getUltrakorCase(slug: string) {
  const cases = await createContentRepository().getUltrakorCases();
  return cases.find((item) => item.slug === slug) ?? null;
}

export async function generateMetadata({ params }: UltrakorCasePageProps): Promise<Metadata> {
  const { slug } = await params;
  const ultrakorCase = await getUltrakorCase(slug);

  if (!ultrakorCase) {
    return { robots: { index: false, follow: false } };
  }

  return {
    title: `${ultrakorCase.title} — Ультракор`,
    description: "Фотографии и видео результата мужской липоскульптуры по методике Ультракор.",
    alternates: { canonical: `/ultrakor/rezultaty/${ultrakorCase.slug}` },
    robots: { index: false, follow: true },
  };
}

export default async function UltrakorCasePage({ params }: UltrakorCasePageProps) {
  const { slug } = await params;
  const ultrakorCase = await getUltrakorCase(slug);

  if (!ultrakorCase) notFound();

  return (
    <main className="ultrakor-case-detail">
      <section className="ultrakor__section ultrakor-case-detail__section">
        <div className="ultrakor__inner">
          <nav className="ultrakor-case-detail__breadcrumbs" aria-label="Хлебные крошки">
            <Link href="/ultrakor">Ультракор</Link>
            <span aria-hidden="true">›</span>
            <Link href="/ultrakor#ultrakor-portfolio-title">Примеры до/после</Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">{ultrakorCase.title}</span>
          </nav>

          <header className="ultrakor-case-detail__header">
            <p className="ultrakor__eyebrow">Результаты методики Ультракор</p>
            <h1 className="ultrakor__heading">{ultrakorCase.title}</h1>
            <p>Фото и видео до и после</p>
          </header>

          <div className="ultrakor-case-detail__media">
            <UltrakorPortfolioVideo
              alt={`${ultrakorCase.title}: до операции`}
              imageSrc={ultrakorCase.beforeImage.url}
              label="До"
              videoSrc={ultrakorCase.beforeVideo}
            />
            <UltrakorPortfolioVideo
              alt={`${ultrakorCase.title}: после операции`}
              imageSrc={ultrakorCase.afterImage.url}
              label="После"
              videoSrc={ultrakorCase.afterVideo}
            />
          </div>

          <section className="ultrakor-case-detail__placeholder" aria-labelledby="ultrakor-case-description-title">
            <h2 className="ultrakor__heading" id="ultrakor-case-description-title">Описание кейса</h2>
            <p>Подробная информация об этом результате появится здесь позже.</p>
          </section>

          <div className="ultrakor-case-detail__actions">
            <ConsultationTrigger className="ultrakor__button ultrakor__button--solid">Записаться на консультацию</ConsultationTrigger>
            <Link className="ultrakor__button ultrakor__button--outline" href="/ultrakor#ultrakor-portfolio-title">Все примеры</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
