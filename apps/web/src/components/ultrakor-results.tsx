"use client";

import Image from "next/image";
import { ImageGalleryDialog } from "@drkav/ui";
import { useState } from "react";
import type { UltrakorCase } from "@drkav/content-contracts";

import { fallbackUltrakorCases } from "@/content/ultrakor-cases-fallback";

type Result = {
  label: "До" | "После";
  imageSrc: string;
  videoSrc: string;
  webmSrc?: string;
  caseId: number;
  caseTitle: string;
};

function mapResults(cases: readonly UltrakorCase[]): Result[] {
  return cases.flatMap((item, index) => [
    { label: "До" as const, caseId: index + 1, caseTitle: item.title, imageSrc: item.beforeImage.url, videoSrc: item.beforeVideo, webmSrc: item.beforeWebm },
    { label: "После" as const, caseId: index + 1, caseTitle: item.title, imageSrc: item.afterImage.url, videoSrc: item.afterVideo, webmSrc: item.afterWebm },
  ]);
}

export function UltrakorResults({ cases = fallbackUltrakorCases }: { cases?: readonly UltrakorCase[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);
  const results = mapResults(cases);

  return (
    <section className="ultrakor__section ultrakor-results" aria-labelledby="ultrakor-results-title">
      <div className="ultrakor__inner">
        <div className="ultrakor-results__intro">
          <h2 className="ultrakor__heading" id="ultrakor-results-title">На что способен<br /><span>Ультракор</span></h2>
        </div>
        <div className="ultrakor-results__grid">
          {results.map((result, index) => (
            <article className="ultrakor-results__card" key={`${result.label}-${index}`}
              onPointerEnter={event => { if (event.pointerType === "mouse" && window.matchMedia("(hover: hover) and (pointer: fine)").matches) setActiveIndex(index); }}
              onPointerLeave={event => { if (event.pointerType === "mouse") setActiveIndex(current => current === index ? null : current); }}>

              <button className="ultrakor-results__photo" type="button" aria-label={`Открыть фото: ${result.caseTitle}, ${result.label}`} onClick={() => { setActiveIndex(null); setPhotoIndex(index); }}>
                <Image alt={`${result.caseTitle}: ${result.label}`} fill sizes="(max-width: 700px) 50vw, (max-width: 1100px) 33vw, 16vw" src={result.imageSrc} />
                {activeIndex === index ? <video aria-label={`${result.caseTitle}: ${result.label}`} autoPlay muted loop playsInline preload="none" poster={result.imageSrc}>{result.webmSrc ? <source src={result.webmSrc} type="video/webm" /> : null}<source src={result.videoSrc} type="video/mp4" /></video> : null}
              </button>
              <span className="ultrakor-results__state">{result.label}</span>
              <button className={`ultrakor-results__video-trigger${activeIndex === index ? " is-active" : ""}`} type="button" aria-label={`Смотреть видео: ${result.caseTitle}, ${result.label}`} aria-pressed={activeIndex === index}
                onClick={event => { if (event.detail > 0 && window.matchMedia("(hover: hover) and (pointer: fine)").matches) setActiveIndex(index); else setActiveIndex(current => current === index ? null : index); }}>
                <Image alt="" aria-hidden="true" className="ultrakor-results__video-label" height={300} src="/icons/ultrakor/watch-video.svg" width={300} />
                <Image alt="" aria-hidden="true" className="ultrakor-results__play" height={300} src="/icons/ultrakor/youtube.svg" width={300} />
              </button>
            </article>
          ))}
        </div>
        <p className="ultrakor-results__description">Методика сочетает удаление лишних жировых отложений и точное<br className="ultrakor-results__desktop-break" /> моделирование пропорций с учётом мужской анатомии. Цель — не просто<br className="ultrakor-results__desktop-break" /> уменьшить объём, а сделать силуэт более рельефным и гармоничным.</p>
        <p className="ultrakor-results__disclaimer">Изображения и видео сгенерированы с помощью ИИ на основе реальных фотографий пациентов и не являются гарантией результата. Результат операции индивидуален.</p>
      </div>
      <ImageGalleryDialog items={results.map(result => ({ src: result.imageSrc, alt: `${result.caseTitle}: ${result.label}`, label: `${result.caseTitle} — ${result.label}` }))} index={photoIndex} onIndexChange={setPhotoIndex} onClose={() => setPhotoIndex(null)} showCaption={false} />
    </section>
  );
}
