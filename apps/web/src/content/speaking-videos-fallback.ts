import type { SpeakingVideo } from "@drkav/content-contracts";

/**
 * Versioned fallback for the speaking page while the CMS is unavailable or
 * before speaking videos have been entered in the CMS.
 */
export const fallbackSpeakingVideos: readonly SpeakingVideo[] = [
  {
    slug: "vi-vserossiyskiy-sezd-gerniologov",
    title: "VI Всероссийский съезд герниологов",
    date: "2023-01-01",
    poster: {
      url: "/images/speaking-videos/spb.jpg",
      alternativeText: "Превью выступления на Всероссийском съезде герниологов",
      width: 1280,
      height: 720,
    },
    mp4: "https://drkav.ru/videos/conferences/spb.mp4",
  },
  {
    slug: "innovacionnaya-shkola-esteticheskoy-mediciny",
    title: "Инновационная школа эстетической медицины. Обзор конференции ИШЭМ",
    date: "2023-01-01",
    poster: {
      url: "/images/speaking-videos/innovation.jpg",
      alternativeText: "Превью выступления на Инновационной школе эстетической медицины",
      width: 1280,
      height: 720,
    },
    mp4: "https://drkav.ru/videos/conferences/innovation.mp4",
  },
  {
    slug: "xi-nacionalnyy-kongress-imeni-milanova",
    title: "XI Национальный конгресс имени Миланова. Пластическая хирургия, эстетическая медицина и косметология",
    date: "2022-01-01",
    poster: {
      url: "/images/speaking-videos/congress.jpg",
      alternativeText: "Превью выступления на Национальном конгрессе имени Н.О. Миланова",
      width: 1280,
      height: 720,
    },
    mp4: "https://drkav.ru/videos/homepage/video-2.mp4",
  },
] as const;
