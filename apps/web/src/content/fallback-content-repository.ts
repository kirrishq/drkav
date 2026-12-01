import "server-only";

import type { ContentReadMode, ContentRepository } from "@drkav/content-contracts";

import snapshotData from "./cms-snapshot.json";
import { logCmsError, logCmsFallback } from "./cms-logging";
import { CmsConfigurationError } from "./cms-errors";
import type { CmsContentSnapshot } from "./cms-snapshot";
import { fallbackPriceCatalog as priceCatalogFallback } from "./price-catalog-fallback";
import { fallbackSpeakingVideos } from "./speaking-videos-fallback";
import { fallbackMediaProjectVideos } from "./media-project-videos-fallback";
import { fallbackUltrakorCases } from "./ultrakor-cases-fallback";

const cmsSnapshot = snapshotData as unknown as CmsContentSnapshot;
const lastKnownGood = new Map<string, unknown>();
const fallbackLogKeys = new Set<string>();

function hasValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return false;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (typeof value === "object") {
    return Object.values(value).some(hasValue);
  }

  return true;
}

function hasObject(value: unknown): boolean {
  return value !== null && value !== undefined;
}

function hasPriceCatalog(value: unknown): boolean {
  if (!value || typeof value !== "object") {
    return false;
  }

  const sections = (value as { sections?: unknown }).sections;

  return Array.isArray(sections)
    && sections.length >= 8
    && sections.every((section) => {
      if (!section || typeof section !== "object") {
        return false;
      }

      const entries = (section as { entries?: unknown }).entries;
      return Array.isArray(entries) && entries.length > 0;
    });
}

function logFallbackOnce(
  event: "cms_cache_fallback_rendered" | "cms_snapshot_fallback_rendered",
  error: unknown,
  key: string,
): void {
  const logKey = `${event}:${key}`;

  if (fallbackLogKeys.has(logKey)) {
    return;
  }

  fallbackLogKeys.add(logKey);
  logCmsFallback(event, error, key);
}

export class FallbackContentRepository implements ContentRepository {
  private readonly cmsRepository: ContentRepository | null;

  constructor(cmsRepository: ContentRepository | null) {
    this.cmsRepository = cmsRepository;
  }

  async getSiteNavigation() {
    return this.withFallback(
      "site-navigation",
      () => this.requireCms().getSiteNavigation(),
      () => cmsSnapshot.siteNavigation,
      hasObject,
    );
  }

  async getStaticPage(pageKey: string) {
    return this.withFallback(
      `static-page:${pageKey}`,
      () => this.requireCms().getStaticPage(pageKey),
      () => cmsSnapshot.staticPages[pageKey] ?? null,
      hasObject,
    );
  }

  async getStaticPageByPath(path: string) {
    return this.withFallback(
      `static-page-path:${path}`,
      () => this.requireCms().getStaticPageByPath(path),
      () => cmsSnapshot.staticPagesByPath[path] ?? null,
      hasObject,
    );
  }

  async getBuilderPageByPath(path: string, mode: ContentReadMode = "published") {
    if (mode === "draft") {
      return this.requireCms().getBuilderPageByPath(path, mode);
    }

    return this.withFallback(
      `builder-page:${path}`,
      () => this.requireCms().getBuilderPageByPath(path, mode),
      () => cmsSnapshot.builderPagesByPath[path] ?? null,
      hasObject,
    );
  }

  async getOperationPaths() {
    return this.withFallback(
      "operation-paths",
      () => this.requireCms().getOperationPaths(),
      () => cmsSnapshot.operationPaths,
      hasValue,
    );
  }

  async getOperationByPath(path: string) {
    return this.withFallback(
      `operation:${path}`,
      () => this.requireCms().getOperationByPath(path),
      () => cmsSnapshot.operationsByPath[path] ?? null,
      hasObject,
    );
  }

  async getOperationCatalog() {
    return this.withFallback(
      "operation-catalog",
      () => this.requireCms().getOperationCatalog(),
      () => cmsSnapshot.operationCatalog,
      hasValue,
    );
  }

  async getUltrakorOperationCatalog() {
    return this.withFallback(
      "ultrakor-operation-catalog",
      () => this.requireCms().getUltrakorOperationCatalog(),
      () => cmsSnapshot.ultrakorOperationCatalog,
      hasValue,
    );
  }

  async getUltrakorOperationByZone(zoneSlug: string) {
    return this.withFallback(
      `ultrakor-operation:${zoneSlug}`,
      () => this.requireCms().getUltrakorOperationByZone(zoneSlug),
      () => cmsSnapshot.ultrakorOperationsByZone[zoneSlug] ?? null,
      hasObject,
    );
  }

  async getUltrakorCases() {
    return this.withFallback(
      "ultrakor-cases",
      () => this.requireCms().getUltrakorCases(),
      () => cmsSnapshot.ultrakorCases.length > 0 ? cmsSnapshot.ultrakorCases : fallbackUltrakorCases,
      hasValue,
    );
  }

  async getBeforeAfterCases() {
    return this.withFallback(
      "before-after-cases",
      () => this.requireCms().getBeforeAfterCases(),
      () => cmsSnapshot.beforeAfterCases,
      hasValue,
    );
  }

  async getBeforeAfterCaseBySlug(slug: string) {
    return this.withFallback(
      `before-after-case:${slug}`,
      () => this.requireCms().getBeforeAfterCaseBySlug(slug),
      () => cmsSnapshot.beforeAfterCasesBySlug[slug] ?? null,
      hasObject,
    );
  }

  async getReviews() {
    return this.withFallback(
      "reviews",
      () => this.requireCms().getReviews(),
      () => cmsSnapshot.reviews,
      hasValue,
    );
  }

  async getPriceCatalog() {
    return this.withFallback(
      "price-catalog",
      () => this.requireCms().getPriceCatalog(),
      () => cmsSnapshot.priceCatalog ?? priceCatalogFallback,
      hasPriceCatalog,
    );
  }

  async getPromotions() {
    return this.withFallback(
      "promotions",
      () => this.requireCms().getPromotions(),
      () => cmsSnapshot.promotions,
      Array.isArray,
    );
  }

  async getAboutPage() {
    return this.withFallback(
      "about-page",
      () => this.requireCms().getAboutPage(),
      () => cmsSnapshot.aboutPage,
      hasObject,
    );
  }

  async getFinalResults() {
    return this.withFallback(
      "final-results",
      () => this.requireCms().getFinalResults(),
      () => cmsSnapshot.finalResults,
      hasValue,
    );
  }

  async getBlogIndex() {
    return this.withFallback(
      "blog-index",
      () => this.requireCms().getBlogIndex(),
      () => cmsSnapshot.blogIndex,
      hasValue,
    );
  }

  async getBlogArticleBySlug(slug: string) {
    return this.withFallback(
      `blog:${slug}`,
      () => this.requireCms().getBlogArticleBySlug(slug),
      () => cmsSnapshot.blogArticlesBySlug[slug] ?? null,
      hasObject,
    );
  }

  async getMediaPublicationIndex() {
    return this.withFallback(
      "media-publications",
      () => this.requireCms().getMediaPublicationIndex(),
      () => cmsSnapshot.mediaPublicationIndex,
      hasValue,
    );
  }

  async getMediaPublicationBySlug(slug: string) {
    return this.withFallback(
      `media-publication:${slug}`,
      () => this.requireCms().getMediaPublicationBySlug(slug),
      () => cmsSnapshot.mediaPublicationsBySlug[slug] ?? null,
      hasObject,
    );
  }

  async getMediaProjectVideos() {
    return this.withFallback(
      "media-project-videos",
      () => this.requireCms().getMediaProjectVideos(),
      () => fallbackMediaProjectVideos,
      hasValue,
    );
  }

  async getPortfolioIndex() {
    return this.withFallback(
      "portfolio-index",
      () => this.requireCms().getPortfolioIndex(),
      () => cmsSnapshot.portfolioIndex,
      hasValue,
    );
  }

  async getVideoCases() {
    return this.withFallback(
      "video-cases",
      () => this.requireCms().getVideoCases(),
      () => cmsSnapshot.videoCases,
      hasValue,
    );
  }

  async getSpeakingVideos() {
    return this.withFallback(
      "speaking-videos",
      () => this.requireCms().getSpeakingVideos(),
      () => cmsSnapshot.speakingVideos.length > 0 ? cmsSnapshot.speakingVideos : fallbackSpeakingVideos,
      hasValue,
    );
  }

  async getPortfolioCaseBySlug(slug: string) {
    return this.withFallback(
      `portfolio:${slug}`,
      () => this.requireCms().getPortfolioCaseBySlug(slug),
      () => cmsSnapshot.portfolioCasesBySlug[slug] ?? null,
      hasObject,
    );
  }

  async getConditionIndex() {
    return this.withFallback(
      "condition-index",
      () => this.requireCms().getConditionIndex(),
      () => cmsSnapshot.conditionIndex,
      hasValue,
    );
  }

  async getConditionArticleBySlug(slug: string) {
    return this.withFallback(
      `condition:${slug}`,
      () => this.requireCms().getConditionArticleBySlug(slug),
      () => cmsSnapshot.conditionArticlesBySlug[slug] ?? null,
      hasObject,
    );
  }

  private requireCms(): ContentRepository {
    if (!this.cmsRepository) {
      throw new CmsConfigurationError(
        "CMS credentials are not configured and no live CMS repository is available.",
      );
    }

    return this.cmsRepository;
  }

  private async withFallback<T>(
    key: string,
    load: () => Promise<T>,
    getSnapshotValue: () => T,
    isUsable: (value: T) => boolean,
  ): Promise<T> {
    let liveValue: T | undefined;
    let error: unknown;

    try {
      liveValue = await load();

      if (isUsable(liveValue)) {
        lastKnownGood.set(key, liveValue);
        return liveValue;
      }
    } catch (caughtError) {
      error = caughtError;
      logCmsError("cms_fetch_or_revalidation_failed", caughtError, key);
    }

    const cachedValue = lastKnownGood.get(key) as T | undefined;

    if (cachedValue !== undefined && isUsable(cachedValue)) {
      logFallbackOnce("cms_cache_fallback_rendered", error, key);
      return cachedValue;
    }

    const snapshotValue = getSnapshotValue();

    if (isUsable(snapshotValue)) {
      logFallbackOnce("cms_snapshot_fallback_rendered", error, key);
      return snapshotValue;
    }

    if (error !== undefined) {
      throw error;
    }

    return liveValue as T;
  }
}

