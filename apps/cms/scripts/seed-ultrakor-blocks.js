'use strict';
const { compileStrapi, createStrapi } = require('@strapi/strapi');
const pages = require('./ultrakor-blocks-data.json');
async function run() {
  const strapi = await createStrapi(await compileStrapi()).load();
  try {
    const documents = strapi.documents('api::static-page.static-page');
    for (const data of pages) {
      const existing = await documents.findFirst({ filters: { pageKey: data.pageKey } });
      if (existing) { console.log(`Preserved ${data.pageKey}`); continue; }
      await documents.create({ status: 'published', data });
      console.log(`Created ${data.pageKey}`);
    }
  } finally { await strapi.destroy(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
