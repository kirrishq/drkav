'use strict';
/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');
const { updateDreamBodySteps } = require('../src/utils/operation-sections');

function comparable(value) {
  if (Array.isArray(value)) return value.map(comparable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !['id', 'documentId', 'createdAt', 'updatedAt', 'publishedAt'].includes(key))
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, item]) => [key, comparable(item)]));
  return value;
}

function writableSections(sections) {
  return sections.map(section => {
    const result = { ...section };
    for (const field of ['poster', 'mp4', 'webm']) {
      if (result[field]?.id) result[field] = result[field].id;
    }
    return result;
  });
}

async function run() {
  const strapi = await createStrapi(await compileStrapi()).load();
  const uid = 'api::operation.operation';
  try {
    const versions = {};
    for (const status of ['draft', 'published']) {
      versions[status] = await strapi.documents(uid).findMany({
        status,
        populate: { contentSections: { populate: '*' } },
        limit: 1000,
      });
    }

    const backupDirectory = path.resolve(__dirname, '../.tmp/operation-dream-steps-backups');
    fs.mkdirSync(backupDirectory, { recursive: true });
    fs.writeFileSync(path.join(backupDirectory, `${Date.now()}.json`), JSON.stringify(versions, null, 2), { mode: 0o600 });

    let changed = 0;
    const skipped = [];
    const entries = new Map([...versions.published, ...versions.draft].map(entry => [entry.documentId, entry]));
    for (const entry of entries.values()) {
      const current = entry.contentSections || [];
      const updated = updateDreamBodySteps(current);
      if (JSON.stringify(comparable(current)) === JSON.stringify(comparable(updated))) continue;

      const draft = versions.draft.find(item => item.documentId === entry.documentId);
      const published = versions.published.find(item => item.documentId === entry.documentId);
      if (draft && published && JSON.stringify(comparable(draft)) !== JSON.stringify(comparable(published))) {
        skipped.push(entry.canonicalPath || entry.documentId);
        continue;
      }

      await strapi.documents(uid).update({
        documentId: entry.documentId,
        data: { contentSections: writableSections(updated) },
        status: 'draft',
      });
      if (published) await strapi.documents(uid).publish({ documentId: entry.documentId });
      changed += 1;
    }

    strapi.log.info(`OPERATION_DREAM_STEPS_COMPLETE ${JSON.stringify({ changed, skipped })}`);
    if (skipped.length) process.exitCode = 1;
  } finally {
    await strapi.destroy();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
