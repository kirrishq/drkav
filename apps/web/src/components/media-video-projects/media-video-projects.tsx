"use client";

import { Button, VideoCard, cn, type VideoCardProps } from "@drkav/ui";
import { useState } from "react";

export type MediaVideoProjectsProps = {
  copy?: readonly { description?: string; title: string }[];
  items?: readonly VideoCardProps[];
  title?: string;
  tone?: "muted" | "surface";
};

export function MediaVideoProjects({ copy, items = [], title = "Видео проекты", tone = "muted" }: MediaVideoProjectsProps) {
  const resolvedItems = items.map((item, index) => ({
    ...item,
    description: copy?.[index]?.description ?? item.description,
    title: copy?.[index]?.title ?? item.title,
  }));
  const [visibleCount, setVisibleCount] = useState(Math.min(3, resolvedItems.length));
  const visibleItems = resolvedItems.slice(0, visibleCount);

  return (
    <section aria-labelledby="media-video-projects-title" className={cn("content-card content-section media-video-projects", tone === "muted" && "content-card--muted")}>
      <h2 className="content-card__heading content-card__heading--h2" id="media-video-projects-title">{title}</h2>
      <div className="content-card__grid media-video-projects__grid">
        {visibleItems.map((video) => <VideoCard dialogItems={resolvedItems} key={video.videoSrc} {...video} />)}
      </div>
      {visibleCount < resolvedItems.length ? <div className="media-video-projects__more"><Button onClick={() => setVisibleCount((count) => Math.min(count + 3, resolvedItems.length))} variant="outline">Показать ещё</Button></div> : null}
    </section>
  );
}
