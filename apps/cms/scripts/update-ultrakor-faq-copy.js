'use strict';
const { compileStrapi, createStrapi } = require('@strapi/strapi');
const replacements = require('./ultrakor-faq-data.json').slice(1);
async function run() {
  const strapi = await createStrapi(await compileStrapi()).load();
  try {
    const docs = strapi.documents('api::static-page.static-page');
    const populate = { contentSections: { on: {
      'static-page.faq-section': { populate: ['items'] },
      'static-page.rich-text-section': { populate: '*' },
      'static-page.checklist-section': { populate: ['items'] },
      'static-page.card-grid-section': { populate: ['cards'] },
    } } };
    const page = await docs.findFirst({ filters: { pageKey: 'ultrakor' }, status: 'published', populate });
    if (!page) throw new Error('Published Ultrakor page not found. Run seed:ultrakor-blocks first.');
    // Avoid publishing unrelated pending editorial changes.
    const draft = await docs.findFirst({ filters: { pageKey: 'ultrakor' }, populate });
    const content = value => JSON.stringify(value, (key, v) => ['id','documentId','createdAt','updatedAt','publishedAt'].includes(key) ? undefined : v);
    if (draft && content(draft.contentSections) !== content(page.contentSections)) throw new Error('Unpublished page edits exist; publish or resolve them before running this update.');
    let changed = 0;
    const contentSections = (draft || page).contentSections.map(section => {
      if (section.sectionKey !== 'ultrakor-faq' || section.__component !== 'static-page.faq-section') return section;
      return { ...section, items: section.items.map(item => {
        const index = ['Реабилитация','Личный ассистент'].indexOf(item.question);
        if (index < 0) return item;
        changed++;
        return { ...item, ...replacements[index] };
      }) };
    });
    if (changed) await docs.update({ documentId: page.documentId, status: 'published', data: { contentSections } });
    console.log(`Updated ${changed} repeated FAQ answers; knowledge section preserved.`);
  } finally { await strapi.destroy(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
