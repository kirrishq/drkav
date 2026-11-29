import "server-only";

import type { ContentRepository } from "@drkav/content-contracts";

import { CmsConfigurationError } from "./cms-errors";
import { FallbackContentRepository } from "./fallback-content-repository";
import { StrapiContentRepository } from "./strapi-content-repository";

const DEFAULT_CMS_REQUEST_TIMEOUT_MS = 30_000;

function resolveCmsRequestTimeoutMs(): number {
  const configuredValue = process.env.CMS_REQUEST_TIMEOUT_MS;

  if (configuredValue === undefined || configuredValue.trim() === "") {
    return DEFAULT_CMS_REQUEST_TIMEOUT_MS;
  }

  if (!/^\d+$/.test(configuredValue)) {
    throw new CmsConfigurationError(
      "CMS_REQUEST_TIMEOUT_MS must be a positive integer.",
    );
  }

  const timeoutMs = Number(configuredValue);

  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
    throw new CmsConfigurationError(
      "CMS_REQUEST_TIMEOUT_MS must be a positive safe integer.",
    );
  }

  return timeoutMs;
}

export function createContentRepository(
  options: { fallback?: boolean } = {},
): ContentRepository {
  const baseUrl = process.env.STRAPI_API_URL;
  const apiToken = process.env.STRAPI_API_TOKEN;

  if (!baseUrl && options.fallback === false) {
    throw new CmsConfigurationError(
      "STRAPI_API_URL is required for CMS-migrated content.",
    );
  }

  if (!apiToken && options.fallback === false) {
    throw new CmsConfigurationError(
      "STRAPI_API_TOKEN is required for CMS-migrated content.",
    );
  }

  const cmsRepository = baseUrl && apiToken
    ? new StrapiContentRepository({
        baseUrl,
        apiToken,
        timeoutMs: resolveCmsRequestTimeoutMs(),
      })
    : null;

  return options.fallback === false
    ? cmsRepository ?? new StrapiContentRepository({
        baseUrl: baseUrl ?? "",
        apiToken: apiToken ?? "",
        timeoutMs: resolveCmsRequestTimeoutMs(),
      })
    : new FallbackContentRepository(cmsRepository);
}
