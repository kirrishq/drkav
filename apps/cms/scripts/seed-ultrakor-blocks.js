'use strict';
const { compileStrapi, createStrapi } = require('@strapi/strapi');
const blocks = require('./ultrakor-blocks-data.json');
const faqItems = require('./ultrakor-faq-data.json');
const sources = [...blocks, { pageKey: 'ultrakor-faq', contentSections: [{ __component: 'static-page.faq-section', sectionKey: 'ultrakor-faq', heading: 'Ответы на популярные вопросы', items: faqItems }] }];
const populate = { contentSections: { on: {
  'static-page.rich-text-section': { populate: '*' },
  'static-page.checklist-section': { populate: ['items'] },
  'static-page.faq-section': { populate: ['items'] },
  'static-page.card-grid-section': { populate: ['cards'] },
} } };
function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !['id','documentId','createdAt','updatedAt','publishedAt'].includes(key)).map(([key,v]) => [key,clean(v)]));
}
async function run() {
  const strapi = await createStrapi(await compileStrapi()).load();
  try {
    const docs = strapi.documents('api::static-page.static-page');
    const existing = await docs.findFirst({ filters: { pageKey: 'ultrakor' }, populate });
    const sections = clean(existing?.contentSections || []);
    const legacy = [];
    for (const source of sources) {
      const page = await docs.findFirst({ filters: { pageKey: source.pageKey }, status: 'published', populate });
      if (page) legacy.push(page);
      for (const section of clean(page?.contentSections || source.contentSections)) {
        const sectionKey = source.pageKey === 'ultrakor-faq' ? 'ultrakor-faq' : `${source.pageKey}:${section.sectionKey}`;
        if (!sections.some(item => item.sectionKey === sectionKey)) sections.push({ ...section, sectionKey });
      }
    }
    const data = { internalName: 'Ультракор — главная страница', heading: 'Ультракор', pageKey: 'ultrakor', contentSections: sections };
    const saved = existing
      ? await docs.update({ documentId: existing.documentId, status: 'published', data })
      : await docs.create({ status: 'published', data: { ...data, seo: { metaTitle: 'Ультракор', canonicalPath: '/ultrakor', noIndex: true } } });
    const verified = await docs.findOne({ documentId: saved.documentId, status: 'published', populate });
    if (verified?.contentSections.length !== sections.length) throw new Error('Combined page verification failed; original records preserved.');
    // Retain original content as drafts so migration is reversible.
    for (const page of legacy) await docs.unpublish({ documentId: page.documentId });
    console.log(`Ultrakor consolidated: ${sections.length} sections. Original records retained as drafts.`);
  } finally { await strapi.destroy(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
