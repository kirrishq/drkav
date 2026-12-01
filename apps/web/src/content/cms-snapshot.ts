import "server-only";

import type { ContentRepository } from "@drkav/content-contracts";

export type CmsContentSnapshot = {
  version: 1;
  generatedAt: string;
  siteNavigation: Awaited<ReturnType<ContentRepository["getSiteNavigation"]>>;
  staticPages: Record<string, Exclude<Awaited<ReturnType<ContentRepository["getStaticPage"]>>, null>>;
  staticPagesByPath: Record<string, Exclude<Awaited<ReturnType<ContentRepository["getStaticPageByPath"]>>, null>>;
  builderPagesByPath: Record<string, Exclude<Awaited<ReturnType<ContentRepository["getBuilderPageByPath"]>>, null>>;
  operationPaths: Awaited<ReturnType<ContentRepository["getOperationPaths"]>>;
  operationsByPath: Record<string, Exclude<Awaited<ReturnType<ContentRepository["getOperationByPath"]>>, null>>;
  operationCatalog: Awaited<ReturnType<ContentRepository["getOperationCatalog"]>>;
  ultrakorOperationCatalog: Awaited<ReturnType<ContentRepository["getUltrakorOperationCatalog"]>>;
  ultrakorOperationsByZone: Record<string, Exclude<Awaited<ReturnType<ContentRepository["getUltrakorOperationByZone"]>>, null>>;
  ultrakorCases: Awaited<ReturnType<ContentRepository["getUltrakorCases"]>>;
  beforeAfterCases: Awaited<ReturnType<ContentRepository["getBeforeAfterCases"]>>;
  beforeAfterCasesBySlug: Record<string, Exclude<Awaited<ReturnType<ContentRepository["getBeforeAfterCaseBySlug"]>>, null>>;
  reviews: Awaited<ReturnType<ContentRepository["getReviews"]>>;
  priceCatalog: Awaited<ReturnType<ContentRepository["getPriceCatalog"]>>;
  promotions: Awaited<ReturnType<ContentRepository["getPromotions"]>>;
  aboutPage: Awaited<ReturnType<ContentRepository["getAboutPage"]>>;
  finalResults: Awaited<ReturnType<ContentRepository["getFinalResults"]>>;
  blogIndex: Awaited<ReturnType<ContentRepository["getBlogIndex"]>>;
  blogArticlesBySlug: Record<string, Exclude<Awaited<ReturnType<ContentRepository["getBlogArticleBySlug"]>>, null>>;
  mediaPublicationIndex: Awaited<ReturnType<ContentRepository["getMediaPublicationIndex"]>>;
  mediaPublicationsBySlug: Record<string, Exclude<Awaited<ReturnType<ContentRepository["getMediaPublicationBySlug"]>>, null>>;
  portfolioIndex: Awaited<ReturnType<ContentRepository["getPortfolioIndex"]>>;
  portfolioCasesBySlug: Record<string, Exclude<Awaited<ReturnType<ContentRepository["getPortfolioCaseBySlug"]>>, null>>;
  videoCases: Awaited<ReturnType<ContentRepository["getVideoCases"]>>;
  speakingVideos: Awaited<ReturnType<ContentRepository["getSpeakingVideos"]>>;
  conditionIndex: Awaited<ReturnType<ContentRepository["getConditionIndex"]>>;
  conditionArticlesBySlug: Record<string, Exclude<Awaited<ReturnType<ContentRepository["getConditionArticleBySlug"]>>, null>>;
};

export const emptyCmsContentSnapshot: CmsContentSnapshot = {
  version: 1,
  generatedAt: "",
  siteNavigation: null,
  staticPages: {},
  staticPagesByPath: {},
  builderPagesByPath: {},
  operationPaths: [],
  operationsByPath: {},
  operationCatalog: [],
  ultrakorOperationCatalog: [],
  ultrakorOperationsByZone: {},
  ultrakorCases: [],
  beforeAfterCases: [],
  beforeAfterCasesBySlug: {},
  reviews: [],
  priceCatalog: null,
  promotions: [],
  aboutPage: null,
  finalResults: [],
  blogIndex: { categories: [], articles: [] },
  blogArticlesBySlug: {},
  mediaPublicationIndex: { publications: [] },
  mediaPublicationsBySlug: {},
  portfolioIndex: { cases: [] },
  portfolioCasesBySlug: {},
  videoCases: [],
  speakingVideos: [],
  conditionIndex: { categories: [], articles: [] },
  conditionArticlesBySlug: {},
};

