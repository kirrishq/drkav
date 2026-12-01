import "server-only";

import type { ContentRepository } from "@drkav/content-contracts";

import { allPageRegistryItems } from "./page-registry";
import type { CmsContentSnapshot } from "./cms-snapshot";

type SnapshotEntry<T> = readonly [string, T | null];

function compactRecord<T>(entries: readonly SnapshotEntry<T>[]): Record<string, T> {
  return entries.reduce<Record<string, T>>((record, [key, value]) => {
    if (value !== null) {
      record[key] = value;
    }

    return record;
  }, {});
}

function getStaticPageItems() {
  return allPageRegistryItems.filter(
    (item) =>
      (item.kind === "static" || item.kind === "listing") &&
      !item.route.includes("["),
  );
}

function getBuilderPagePaths(): readonly string[] {
  return (process.env.CMS_SNAPSHOT_BUILDER_PATHS ?? "")
    .split(",")
    .map((path) => path.trim())
    .filter(Boolean);
}

export async function buildCmsContentSnapshot(
  repository: ContentRepository,
): Promise<CmsContentSnapshot> {
  const staticPageItems = getStaticPageItems();
  const builderPagePaths = getBuilderPagePaths();

  const [
    siteNavigation,
    staticPageEntries,
    staticPagePathEntries,
    builderPageEntries,
    operationPaths,
    operationCatalog,
    ultrakorOperationCatalog,
    ultrakorCases,
    beforeAfterCases,
    reviews,
    priceCatalog,
    promotions,
    aboutPage,
    finalResults,
    blogIndex,
    mediaPublicationIndex,
    portfolioIndex,
    videoCases,
    speakingVideos,
    conditionIndex,
  ] = await Promise.all([
    repository.getSiteNavigation(),
    Promise.all(
      staticPageItems.map(async (item) =>
        [item.key, await repository.getStaticPage(item.key)] as const,
      ),
    ),
    Promise.all(
      staticPageItems.map(async (item) =>
        [item.route, await repository.getStaticPageByPath(item.route)] as const,
      ),
    ),
    Promise.all(
      builderPagePaths.map(async (path) =>
        [path, await repository.getBuilderPageByPath(path)] as const,
      ),
    ),
    repository.getOperationPaths(),
    repository.getOperationCatalog(),
    repository.getUltrakorOperationCatalog(),
    repository.getUltrakorCases(),
    repository.getBeforeAfterCases(),
    repository.getReviews(),
    repository.getPriceCatalog(),
    repository.getPromotions(),
    repository.getAboutPage(),
    repository.getFinalResults(),
    repository.getBlogIndex(),
    repository.getMediaPublicationIndex(),
    repository.getPortfolioIndex(),
    repository.getVideoCases(),
    repository.getSpeakingVideos(),
    repository.getConditionIndex(),
  ]);

  const [
    operationsByPath,
    ultrakorOperationsByZone,
    beforeAfterCasesBySlug,
    blogArticlesBySlug,
    mediaPublicationsBySlug,
    portfolioCasesBySlug,
    conditionArticlesBySlug,
  ] = await Promise.all([
    Promise.all(
      operationPaths.map(async (path) =>
        [path, await repository.getOperationByPath(path)] as const,
      ),
    ),
    Promise.all(
      ultrakorOperationCatalog.map(async (operation) =>
        [operation.zoneSlug, await repository.getUltrakorOperationByZone(operation.zoneSlug)] as const,
      ),
    ),
    Promise.all(
      beforeAfterCases.map(async (item) =>
        [item.slug, await repository.getBeforeAfterCaseBySlug(item.slug)] as const,
      ),
    ),
    Promise.all(
      blogIndex.articles.map(async (article) =>
        [article.slug, await repository.getBlogArticleBySlug(article.slug)] as const,
      ),
    ),
    Promise.all(
      mediaPublicationIndex.publications.map(async (publication) =>
        [publication.slug, await repository.getMediaPublicationBySlug(publication.slug)] as const,
      ),
    ),
    Promise.all(
      portfolioIndex.cases.map(async (portfolioCase) =>
        [portfolioCase.slug, await repository.getPortfolioCaseBySlug(portfolioCase.slug)] as const,
      ),
    ),
    Promise.all(
      conditionIndex.articles.map(async (article) =>
        [article.slug, await repository.getConditionArticleBySlug(article.slug)] as const,
      ),
    ),
  ]);

  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    siteNavigation,
    staticPages: compactRecord(staticPageEntries),
    staticPagesByPath: compactRecord(staticPagePathEntries),
    builderPagesByPath: compactRecord(builderPageEntries),
    operationPaths,
    operationsByPath: compactRecord(operationsByPath),
    operationCatalog,
    ultrakorOperationCatalog,
    ultrakorOperationsByZone: compactRecord(ultrakorOperationsByZone),
    ultrakorCases,
    beforeAfterCases,
    beforeAfterCasesBySlug: compactRecord(beforeAfterCasesBySlug),
    reviews,
    priceCatalog,
    promotions,
    aboutPage,
    finalResults,
    blogIndex,
    blogArticlesBySlug: compactRecord(blogArticlesBySlug),
    mediaPublicationIndex,
    mediaPublicationsBySlug: compactRecord(mediaPublicationsBySlug),
    portfolioIndex,
    portfolioCasesBySlug: compactRecord(portfolioCasesBySlug),
    videoCases,
    speakingVideos,
    conditionIndex,
    conditionArticlesBySlug: compactRecord(conditionArticlesBySlug),
  };
}

