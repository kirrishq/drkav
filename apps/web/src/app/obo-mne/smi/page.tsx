import { AboutSubpageLayout } from "@/components/about-page/about-subpage-layout";
import { AboutRelatedPages } from "@/components/about-related-pages/about-related-pages";
import { StaticPage } from "@/components/content-page/static-page";
import { MediaVideoProjects } from "@/components/media-video-projects/media-video-projects";
import { MediaPublications } from "@/components/media-publications/media-publications";
import { createContentRepository } from "@/content/content-repository";
import { getPageMetadata } from "@/content/page-registry";
import { getStaticPageMetadata } from "@/content/static-page";

export const revalidate = 300;

export async function generateMetadata() {
  return getStaticPageMetadata("about-media", getPageMetadata("/obo-mne/smi"));
}

export default async function MediaProjectsPage() {
  const repository = createContentRepository();
  const [mediaVideos, mediaPublications] = await Promise.all([
    repository.getMediaProjectVideos(),
    repository.getMediaPublicationIndex().catch(() => ({ publications: [] })),
  ]);
  const videos = mediaVideos.map((video) => ({
    title: video.title,
    description: video.description,
    posterAlt: video.poster.alternativeText ?? video.title,
    posterSrc: video.poster.url,
    videoSrc: video.mp4,
    webmSrc: video.webm,
    year: video.date?.slice(0, 4) ?? "",
  }));

  return <StaticPage breadcrumbs={[{ href: "/", label: "Главная" }, { href: "/obo-mne", label: "Обо мне" }, { label: "СМИ" }]} className="about-subpage-page" description="Публикации, интервью и проекты, в которых доктор делится профессиональным опытом." pageKey="about-media" title="Доктор Коробов в СМИ и специальных проектах"><AboutSubpageLayout currentHref="/obo-mne/smi"><MediaVideoProjects items={videos} /><MediaPublications publications={mediaPublications.publications} /></AboutSubpageLayout><AboutRelatedPages currentHref="/obo-mne/smi" /></StaticPage>;
}
