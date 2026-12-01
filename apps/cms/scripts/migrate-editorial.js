'use strict';
/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');
const { profileFields, normalizeEditorialData } = require('../src/utils/editorial-data');
const { syncUltrakorPrices, markCurrentPriceCatalog } = require('../src/utils/ultrakor-prices');
const conditionDates = require('../seed/v1/condition-dates.json');
const mediaDates = require('../seed/v1/media-dates.json');

function parseSourceDate(label) {
  if (!label) return null;
  const months = ['январ','феврал','март','апрел','ма','июн','июл','август','сентябр','октябр','ноябр','декабр'];
  const year = String(label).match(/\b(19\d{2}|20\d{2})\b/)?.[1];
  const month = months.findIndex(value => String(label).toLowerCase().includes(value));
  // The archive gives only a month: day 01 is a technical sorting value.
  return year && month >= 0 ? `${year}-${String(month + 1).padStart(2, '0')}-01` : null;
}

function comparable(value) {
  if (Array.isArray(value)) return value.map(comparable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !['id','documentId','createdAt','updatedAt','publishedAt'].includes(key))
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, item]) => [key, comparable(item)]));
  return value;
}

async function run() {
  const strapi = await createStrapi(await compileStrapi()).load();
  const backupDirectory = path.resolve(__dirname, '../.tmp/editorial-backups');
  fs.mkdirSync(backupDirectory, { recursive: true });
  const backup = {};
  const counts = {};
  const uids = ['about-page','operation','ultrakor-operation','builder-page','static-page','blog-article','condition-article','portfolio-case','media-publication','price-item','price-section','shared-section'];
  try {
    // Export the complete draft and published documents before any update.
    for (const name of uids) {
      const uid = `api::${name}.${name}`;
      backup[name] = {};
      const populate = Object.fromEntries(Object.entries(strapi.contentTypes[uid].attributes)
        .filter(([, attribute]) => ['relation','media','component','dynamiczone'].includes(attribute.type))
        .map(([field, attribute]) => [field, ['component','dynamiczone'].includes(attribute.type) ? {populate:'*'} : true]));
      for (const status of ['draft', 'published']) {
        backup[name][status] = await strapi.documents(uid).findMany({ status, populate, limit: 1000 });
      }
    }
    const backupPath = path.join(backupDirectory, `editorial-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    fs.writeFileSync(backupPath, JSON.stringify(backup, null, 2), { mode: 0o600 });
    strapi.log.info(`Editorial backup: ${backupPath}`);

    for (const name of uids) {
      const uid = `api::${name}.${name}`;
      counts[name] = 0;
      for (const entry of backup[name].draft) {
        // Existing price rows include legacy duplicate keys. Hiding their editor
        // fields needs no republish; only the new Ultrakor links are migrated.
        if (name === 'price-item' || name === 'price-section' || name === 'shared-section') continue;
        strapi.log.info(`Migrating ${name}: ${entry.pageKey || entry.slug || entry.key || entry.documentId}`);
        const data = {};
        if (name === 'builder-page' && !entry.title) data.title = entry.internalName;
        if (entry.seo) {
          data.seo = { ...entry.seo };
          if (data.seo.shareImage) data.seo.shareImage = data.seo.shareImage.id;
        } else if (strapi.contentTypes[uid].attributes.seo) data.seo = {};
        for (const key of ['heading', 'title', 'publicName', 'profileHeading', 'excerpt', 'canonicalPath', 'pageKey']) {
          if (entry[key] !== undefined) data[key] = entry[key];
        }
        if (name === 'about-page') {
          for (const [legacy, field] of Object.entries(profileFields)) {
            if (!entry[field]?.length && Array.isArray(entry[legacy])) data[legacy] = entry[legacy];
          }
        }
        if (name === 'condition-article' && !entry.date && conditionDates[entry.slug]) data.date = conditionDates[entry.slug];
        if (name === 'media-publication') {
          data.publicationType = entry.isExternal ? 'external' : 'article';
          const date = mediaDates[String(entry.sourceUrl).split('/').pop()] || entry.date || parseSourceDate(entry.sourceDateLabel);
          if (date) data.date = date;
        }
        normalizeEditorialData(uid, data, entry);
        await strapi.documents(uid).update({ documentId: entry.documentId, data, status: 'draft' });
        const published = backup[name].published.find(item => item.documentId === entry.documentId);
        if (published) {
          if (JSON.stringify(comparable(entry)) === JSON.stringify(comparable(published))) {
            await strapi.documents(uid).publish({ documentId: entry.documentId });
          } else {
            // Preserve an editor's unpublished body. Dates are scalar and can
            // be migrated on the published row without publishing that draft.
            if (data.date !== undefined) await strapi.db.query(uid).update({ where:{id:published.id}, data:{date:data.date} });
            strapi.log.info(`EDITORIAL_DRAFT_PRESERVED ${name}:${entry.documentId}`);
          }
        }
        counts[name]++;
      }
    }
    await syncUltrakorPrices(strapi);
    await markCurrentPriceCatalog(strapi);
    strapi.log.info(`EDITORIAL_MIGRATION_COMPLETE ${JSON.stringify(counts)}`);
  } finally {
    await strapi.destroy();
  }
}

if (require.main === module) run().catch(error => { console.error(error); if (error.details) console.error(JSON.stringify(error.details)); process.exitCode = 1; });
module.exports = { parseSourceDate };
