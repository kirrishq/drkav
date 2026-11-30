import { AboutSubpageLayout } from "@/components/about-page/about-subpage-layout";
import { AboutRelatedPages } from "@/components/about-related-pages/about-related-pages";
import { SpeakingVideos } from "@/components/speaking-videos/speaking-videos";
import { StaticPage } from "@/components/content-page/static-page";
import { createContentRepository } from "@/content/content-repository";
import { getPageMetadata } from "@/content/page-registry";
import { getStaticPageMetadata } from "@/content/static-page";

export async function generateMetadata() {
  return getStaticPageMetadata("about-speaking", getPageMetadata("/obo-mne/vystupleniya"));
}

export default async function SpeakingPage() {
  const speakingVideos = await createContentRepository().getSpeakingVideos();
  const videoItems = speakingVideos.map((item) => ({
    posterAlt: item.poster.alternativeText ?? `Превью видео «${item.title}»`,
    posterSrc: item.poster.url,
    title: item.title,
    videoSrc: item.mp4,
    webmSrc: item.webm,
    year: item.date?.slice(0, 4),
  }));

  return <StaticPage breadcrumbs={[{ href: "/", label: "Главная" }, { href: "/obo-mne", label: "Обо мне" }, { label: "Выступления" }]} className="about-subpage-page" description="Доклады, конференции и образовательные события с участием доктора Коробова." pageKey="about-speaking" title="Выступления и профессиональные мероприятия"><AboutSubpageLayout currentHref="/obo-mne/vystupleniya"><SpeakingVideos items={videoItems.length > 0 ? videoItems : undefined} /></AboutSubpageLayout><AboutRelatedPages currentHref="/obo-mne/vystupleniya" /></StaticPage>;
}
