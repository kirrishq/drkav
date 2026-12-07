'use strict';
const { compileStrapi, createStrapi } = require('@strapi/strapi');
const items = require('./ultrakor-faq-data.json');

async function run() {
  const strapi = await createStrapi(await compileStrapi()).load();
  try {
    const documents = strapi.documents('api::static-page.static-page');
    const existing = await documents.findFirst({ filters: { pageKey: 'ultrakor-faq' } });
    if (existing) {
      console.log('Ultrakor FAQ already exists; editorial changes preserved.');
      return;
    }
    await documents.create({
      status: 'published',
      data: {
        pageKey: 'ultrakor-faq',
        internalName: 'Ультракор — вопросы и ответы',
        heading: 'Ответы на популярные вопросы',
        seo: { metaTitle: 'Ультракор — вопросы и ответы', noIndex: true },
        contentSections: [{ __component: 'static-page.faq-section', sectionKey: 'ultrakor-faq', heading: 'Ответы на популярные вопросы', items }],
      },
    });
    console.log('Ultrakor FAQ created and published.');
  } finally { await strapi.destroy(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
