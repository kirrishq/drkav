import type { MediaProjectVideo } from "@drkav/content-contracts";

export const fallbackMediaProjectVideos: readonly MediaProjectVideo[] = [
  {
    title: "Липосакция: самая опасная операция в пластической хирургии? Опыт звёзд и мнение врачей",
    description: "Интервью Ксении Собчак",
    poster: { url: "/images/media-videos/sobchak.jpg", alternativeText: "Превью интервью о липосакции" },
    mp4: "https://drkav.ru/videos/smi/sobchak.mp4",
  },
  {
    title: "Как сделать тело мечты без спортзала и диет",
    description: "Интервью для шоу «ТОП ПЕРСОНА»",
    poster: { url: "/images/media-videos/interview.jpg", alternativeText: "Превью интервью о пластической хирургии" },
    mp4: "https://drkav.ru/videos/smi/interview.mp4",
  },
];
