import Image from "next/image";
import Link from "next/link";

import type { StaticPageCardItem } from "@drkav/content-contracts";
import { VideoCard } from "@drkav/ui";

const fallbackHighlights: readonly StaticPageCardItem[] = [
  {
    description: "Практическое обучение для пластических хирургов: мастер-классы, стажировки, менторство и работа в операционной.",
    href: "/obo-mne/neshkola",
    linkLabel: "Подробнее о НеШколе",
    title: "Обучение для пластических хирургов",
  },
  {
    description: "Роман о жизни и работе пластического хирурга — о человеческих историях, которые остаются за пределами операционной.",
    href: "/obo-mne/book",
    linkLabel: "Подробнее о книге",
    title: "«Боль двенадцати женщин» — роман о жизни и работе пластического хирурга",
  },
  {
    description: "Интервью Ксении Собчак о липосакции, опыте звёзд и безопасности пластической хирургии.",
    linkLabel: "Смотреть интервью",
    title: "Интервью Ксении Собчак",
    href: "/obo-mne/smi",
  },
] as const;

const fallbackMedia: readonly { imageSrc: string; imageAlt: string; videoSrc?: string }[] = [
  { imageSrc: "/images/education/neschool.png", imageAlt: "Пластический хирург во время операции" },
  { imageSrc: "/images/book/book-mockup.png", imageAlt: "Книга «Боль двенадцати женщин» в руках" },
  { imageSrc: "/images/media-videos/sobchak.jpg", imageAlt: "Интервью доктора Коробова у Ксении Собчак", videoSrc: "/media/39799ed5839c-drkav-media/sobchak.mp4" },
] as const;

export function HomeEditorialHighlights({ cards, heading }: { cards?: readonly StaticPageCardItem[]; heading?: string }) {
  const hasCmsCards = Boolean(cards?.length);
  const sourceCards = hasCmsCards ? cards! : fallbackHighlights;
  const resolvedHighlights = sourceCards.map((card, index) => ({
    ...card,
    imageAlt: card.image?.alternativeText ?? (!hasCmsCards ? fallbackMedia[index]?.imageAlt : undefined) ?? card.title,
    imageSrc: card.image?.url ?? (!hasCmsCards ? fallbackMedia[index]?.imageSrc : undefined),
    linkLabel: card.linkLabel,
    videoSrc: card.video ?? (!hasCmsCards ? fallbackMedia[index]?.videoSrc : undefined),
    webmSrc: card.webm,
  }));

  return (
    <section aria-labelledby="home-editorial-highlights-title" className="home-editorial-highlights">
      <div className="home-editorial-highlights__heading">
        <h2 className="type-h2 home-editorial-highlights__title" id="home-editorial-highlights-title">{heading ?? "Ещё о докторе и его проектах"}</h2>
      </div>
      <div className="home-editorial-highlights__grid">
        {resolvedHighlights.map((highlight) => {
          if (highlight.videoSrc && highlight.imageSrc) {
            return (
              <article className="home-editorial-highlights__card" key={highlight.title}>
                <VideoCard
                  className="home-editorial-highlights__video"
                  description={highlight.description ?? ""}
                  fullCard
                  posterAlt={highlight.imageAlt}
                  posterSrc={highlight.imageSrc}
                  title={highlight.title}
                  videoSrc={highlight.videoSrc}
                  webmSrc={highlight.webmSrc}
                  year=""
                />
              </article>
            );
          }

          return (
            <Link className="home-editorial-highlights__card focus-ring" href={highlight.href} key={highlight.title}>
              {highlight.imageSrc ? (
                <figure className="home-editorial-highlights__image">
                  <Image alt={highlight.imageAlt} fill loading="lazy" sizes="(min-width: 64rem) 33vw, (min-width: 40rem) 50vw, 100vw" src={highlight.imageSrc} />
                </figure>
              ) : null}
              <div className="home-editorial-highlights__content">
                <div className="type-h3 home-editorial-highlights__card-title">{highlight.title}</div>
                <p className="home-editorial-highlights__description">{highlight.description}</p>
                <span className="home-editorial-highlights__read-more">{highlight.linkLabel ?? "Подробнее"}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
