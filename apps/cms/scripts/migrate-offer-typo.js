'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const UID = 'api::operation.operation';
const OFFER_TYPO_PATTERN = /аферт/iu;

function replaceText(value) {
  return typeof value === 'string' ? value.replace(/аферт/giu, 'оферт') : value;
}

function replaceInValue(value) {
  if (Array.isArray(value)) return value.map(replaceInValue);
  if (!value || typeof value !== 'object') return replaceText(value);
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceInValue(item)]));
}

function containsTypo(value) {
  if (Array.isArray(value)) return value.some(containsTypo);
  if (!value || typeof value !== 'object') return typeof value === 'string' && OFFER_TYPO_PATTERN.test(value);
  return Object.values(value).some(containsTypo);
}

function comparable(value) {
  if (Array.isArray(value)) return value.map(comparable);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => !['id', 'documentId', 'createdAt', 'updatedAt', 'publishedAt'].includes(key))
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, item]) => [key, comparable(item)]),
    );
  }
  return value;
}

function writableSections(sections) {
  return replaceInValue(sections).map((section) => {
    const data = { ...section };
    for (const field of ['poster', 'mp4', 'webm']) {
      if (data[field]?.id) data[field] = data[field].id;
    }
    return data;
  });
}

function countTypos(value) {
  if (Array.isArray(value)) return value.reduce((total, item) => total + countTypos(item), 0);
  if (!value || typeof value !== 'object') return typeof value === 'string' && OFFER_TYPO_PATTERN.test(value) ? 1 : 0;
  return Object.values(value).reduce((total, item) => total + countTypos(item), 0);
}

async function run() {
  const strapi = await createStrapi(await compileStrapi()).load();
  try {
    const versions = {};
    for (const status of ['draft', 'published']) {
      versions[status] = await strapi.documents(UID).findMany({
        status,
        populate: { contentSections: { populate: '*' } },
        limit: 1000,
      });
    }

    const documents = new Map([...versions.published, ...versions.draft].map((entry) => [entry.documentId, entry]));
    const skipped = [];
    let changed = 0;
    let replacements = 0;

    for (const entry of documents.values()) {
      const draft = versions.draft.find((item) => item.documentId === entry.documentId);
      const published = versions.published.find((item) => item.documentId === entry.documentId);
      const source = draft || published || entry;
      if (!containsTypo(source.contentSections || [])) continue;

      if (draft && published && JSON.stringify(comparable(draft)) !== JSON.stringify(comparable(published))) {
        skipped.push(entry.canonicalPath || entry.documentId);
        continue;
      }

      const sections = writableSections(source.contentSections || []);
      replacements += countTypos(source.contentSections || []);
      await strapi.documents(UID).update({
        documentId: entry.documentId,
        data: { contentSections: sections },
        status: 'draft',
      });
      if (published) await strapi.documents(UID).publish({ documentId: entry.documentId });

      const result = await strapi.documents(UID).findOne({
        documentId: entry.documentId,
        status: published ? 'published' : 'draft',
        populate: { contentSections: { populate: '*' } },
      });
      if (containsTypo(result.contentSections || [])) {
        throw new Error(`Offer wording verification failed: ${entry.documentId}`);
      }
      changed++;
    }

    strapi.log.info(`OFFER_TYPO_COMPLETE ${JSON.stringify({ changed, replacements, skipped })}`);
    if (skipped.length) process.exitCode = 1;
  } finally {
    await strapi.destroy();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
