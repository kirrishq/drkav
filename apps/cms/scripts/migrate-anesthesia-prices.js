'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const UID = 'api::operation.operation';
const NEW_ANESTHESIA_TEXT =
  'Наркоз 65 000–100 000 рублей (вид наркоза определяется по показаниям).';
const OLD_ANESTHESIA_PATTERN = /Наркоз\s*(?:—\s*)?45(?:[ .\u00a0]000)[–-]55(?:[ .\u00a0]000)\s*руб(?:лей|\.)(?:\s*\(любой вид наркоза по показаниям\))?\.?/iu;

function replaceText(value) {
  return typeof value === 'string' ? value.replace(OLD_ANESTHESIA_PATTERN, NEW_ANESTHESIA_TEXT) : value;
}

function replaceInValue(value) {
  if (Array.isArray(value)) return value.map(replaceInValue);
  if (!value || typeof value !== 'object') return replaceText(value);
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceInValue(item)]));
}

function containsOldPrice(value) {
  if (Array.isArray(value)) return value.some(containsOldPrice);
  if (!value || typeof value !== 'object') return typeof value === 'string' && OLD_ANESTHESIA_PATTERN.test(value);
  return Object.values(value).some(containsOldPrice);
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
      if (!containsOldPrice(source.contentSections || [])) continue;

      if (draft && published && JSON.stringify(comparable(draft)) !== JSON.stringify(comparable(published))) {
        skipped.push(entry.canonicalPath || entry.documentId);
        continue;
      }

      const sections = writableSections(source.contentSections || []);
      replacements += countReplacements(source.contentSections || []);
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
      if (containsOldPrice(result.contentSections || [])) {
        throw new Error(`Anesthesia price verification failed: ${entry.documentId}`);
      }
      changed++;
    }

    strapi.log.info(`ANESTHESIA_PRICES_COMPLETE ${JSON.stringify({ changed, replacements, skipped })}`);
    if (skipped.length) process.exitCode = 1;
  } finally {
    await strapi.destroy();
  }
}

function countReplacements(value) {
  if (Array.isArray(value)) return value.reduce((total, item) => total + countReplacements(item), 0);
  if (!value || typeof value !== 'object') return typeof value === 'string' && OLD_ANESTHESIA_PATTERN.test(value) ? 1 : 0;
  return Object.values(value).reduce((total, item) => total + countReplacements(item), 0);
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
