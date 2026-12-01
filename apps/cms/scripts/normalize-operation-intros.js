'use strict';
/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');
const unwanted = /Наслаждайтесь собой и своим телом!\s*/gi;
function text(value) {
  if (Array.isArray(value)) return value.map(text).join(' ');
  if (!value || typeof value !== 'object') return '';
  return value.text ?? text(value.children ?? value.body ?? []);
}
function comparisonText(value) {
  return text(value)
    .toLocaleLowerCase('ru-RU')
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function dedupeIntroBody(body) {
  const seen = new Set();
  return body.filter(block => {
    if (block?.type !== 'paragraph') return true;
    const key = comparisonText(block);
    if (!key || seen.has(key)) return !key;
    seen.add(key);
    return true;
  });
}
function normalize(source) {
  const description = (source.heroDescription ?? '').replace(unwanted, '').trim();
  const sections = source.contentSections ?? [];
  for (const section of sections) {
    if (section.body) {
      section.body = section.body.map(block => {
        const clean = node => {
          if (Array.isArray(node)) return node.map(clean);
          if (!node || typeof node !== 'object') return node;
          return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, key === 'text' && typeof value === 'string' ? value.replace(unwanted, '') : clean(value)]));
        };
        return clean(block);
      }).filter(block => text(block).trim() || block.type === 'image');
    }
  }
  const introSections = sections.filter(section => !section.heading && section.__component === 'operation.rich-text-section');
  for (const intro of introSections) {
    intro.body = dedupeIntroBody(intro.body ?? []);
  }
  const allBodyText = comparisonText(sections.map(section => section.body ?? []));
  if (description && !allBodyText.includes(comparisonText(description))) {
    const intro = introSections[0];
    const paragraph = { type: 'paragraph', children: [{ type: 'text', text: description }] };
    if (intro) intro.body.unshift(paragraph);
    else sections.unshift({ __component: 'operation.rich-text-section', sectionKey: 'operation-introduction', showInPageNavigation: false, body: [paragraph] });
  }
  return { contentSections: sections };
}
async function run() {
  if (process.argv.includes('--snapshots')) {
    const directory = path.resolve(__dirname, '../src/seed-data/operations');
    for (const filename of fs.readdirSync(directory).filter(name => /^\d.*\.json$/.test(name))) {
      const filepath = path.join(directory, filename);
      const source = JSON.parse(fs.readFileSync(filepath, 'utf8'));
      Object.assign(source, normalize(source));
      delete source.heroDescription;
      fs.writeFileSync(filepath, `${JSON.stringify(source, null, 2)}\n`);
    }
    return;
  }
  const s = await createStrapi(await compileStrapi()).load();
  try {
    const uid = 'api::operation.operation';
    const entries = await s.documents(uid).findMany({ status: 'draft', populate: { contentSections: { populate: '*' } } });
    for (const entry of entries) {
      const wasPublished = await s.documents(uid).findOne({ documentId: entry.documentId, status: 'published' });
      const data = normalize(entry);
      await s.documents(uid).update({ documentId: entry.documentId, data, status: 'draft' });
      if (wasPublished) await s.documents(uid).publish({ documentId: entry.documentId });
      s.log.info(`Normalized introduction: ${entry.canonicalPath}`);
    }
  } finally { await s.destroy(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
