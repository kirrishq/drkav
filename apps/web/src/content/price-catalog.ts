import "server-only";

import type { PriceCatalogContent } from "@drkav/content-contracts";

import { createContentRepository } from "./content-repository";
import { fallbackPriceCatalog } from "./price-catalog-fallback";

function isCurrentCatalog(catalog: PriceCatalogContent | null): catalog is PriceCatalogContent {
  // Migrated catalogs are editable: prices and row counts are not frozen to
  // seed values. Legacy catalogs still undergo the original baseline check.
  if (catalog && (catalog.revision ?? 0) >= 2) {
    return catalog.sections.length > 0 && catalog.sections.every(section => section.entries.length > 0);
  }
  if (!catalog || catalog.sections.length !== fallbackPriceCatalog.sections.length) {
    return false;
  }

  if (catalog.womenNote !== fallbackPriceCatalog.womenNote) {
    return false;
  }

  return fallbackPriceCatalog.sections.every((expected) => {
    const current = catalog.sections.find((section) => section.key === expected.key);

    return Boolean(
      current &&
        current.title === expected.title &&
        current.accent === expected.accent &&
        current.kind === expected.kind &&
        current.entries.length === expected.entries.length &&
        current.entries.every((entry, index) => {
          const expectedEntry = expected.entries[index];
          return (
            entry.name === expectedEntry.name &&
            entry.price === expectedEntry.price &&
            entry.description === expectedEntry.description
          );
        }),
    );
  });
}

export async function getPriceCatalogContent(): Promise<PriceCatalogContent> {
  try {
    const catalog = await createContentRepository().getPriceCatalog();

    if (isCurrentCatalog(catalog)) {
      return catalog;
    }

    console.warn("CMS price catalog is incomplete or outdated; using the current local catalog.");
  } catch (error) {
    console.error("Failed to load price catalog from CMS; using the current local catalog.", error);
  }

  return fallbackPriceCatalog;
}
