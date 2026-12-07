'use strict';
/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');
const { normalizeOperationSections } = require('../src/utils/operation-sections');

function comparable(value) {
  if (Array.isArray(value)) return value.map(comparable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !['id', 'documentId', 'createdAt', 'updatedAt', 'publishedAt'].includes(key))
    .sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, comparable(item)]));
  return value;
}
function writable(sections) {
  return normalizeOperationSections(sections).map(section => {
    const data = { ...section };
    for (const field of ['poster', 'mp4', 'webm']) if (data[field]?.id) data[field] = data[field].id;
    return data;
  });
}
async function run() {
  const s = await createStrapi(await compileStrapi()).load();
  const uid = 'api::ultrakor-operation.ultrakor-operation';
  try {
    const versions = {};
    for (const status of ['draft', 'published']) versions[status] = await s.documents(uid).findMany({ status, populate: { contentSections: { populate: '*' } }, limit: 1000 });
    const directory = path.resolve(__dirname, '../.tmp/ultrakor-section-backups');
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, `${Date.now()}.json`), JSON.stringify(versions, null, 2), { mode: 0o600 });
    let changed = 0;
    const skipped = [];
    const documents = new Map([...versions.published, ...versions.draft].map(entry => [entry.documentId, entry]));
    for (const entry of documents.values()) {
      const draft = versions.draft.find(item => item.documentId === entry.documentId);
      const published = versions.published.find(item => item.documentId === entry.documentId);
      // Publishing an unfinished draft would change unrelated copy or media.
      if (draft && published && JSON.stringify(comparable(draft)) !== JSON.stringify(comparable(published))) {
        skipped.push(entry.canonicalPath || entry.documentId);
        continue;
      }
      const sections = writable(entry.contentSections || []);
      if (JSON.stringify(comparable(entry.contentSections || [])) === JSON.stringify(comparable(normalizeOperationSections(entry.contentSections || [])))) continue;
      await s.documents(uid).update({ documentId: entry.documentId, data: { contentSections: sections }, status: 'draft' });
      if (published) await s.documents(uid).publish({ documentId: entry.documentId });
      const result = await s.documents(uid).findOne({ documentId: entry.documentId, status: published ? 'published' : 'draft', populate: { contentSections: { populate: '*' } } });
      if (JSON.stringify(comparable(writable(result.contentSections))) !== JSON.stringify(comparable(sections))) throw new Error(`Section verification failed: ${entry.documentId}`);
      changed++;
    }
    s.log.info(`ULTRAKOR_SECTIONS_COMPLETE ${JSON.stringify({ changed, skipped })}`);
    if (skipped.length) process.exitCode = 1;
  } finally { await new Promise(resolve => setTimeout(resolve, 750)); await s.destroy(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
