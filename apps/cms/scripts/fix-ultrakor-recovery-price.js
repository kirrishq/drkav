'use strict';
const { compileStrapi, createStrapi } = require('@strapi/strapi');
async function run() {
  const strapi = await createStrapi(await compileStrapi()).load();
  try {
    const docs = strapi.documents('api::static-page.static-page');
    const page = await docs.findFirst({ filters: { pageKey: 'ultrakor' }, populate: { contentSections: { on: { 'static-page.faq-section': { populate: ['items'] }, 'static-page.rich-text-section': { populate: '*' }, 'static-page.checklist-section': { populate: ['items'] }, 'static-page.card-grid-section': { populate: ['cards'] } } } } });
    if (!page) { console.log('No knowledge record; seed data already contains the corrected price.'); return; }
    let changed = false;
    const contentSections = page.contentSections.map(section => {
      if (section.__component !== 'static-page.faq-section') return section;
      return { ...section, items: section.items.map(item => {
        if (item.question !== 'Апартаменты для восстановления') return item;
        const answer = item.answer.replace('Стоимость уточняется у администратора при бронировании.', 'Стоимость стационара: 25 000 ₽ в сутки.');
        changed ||= answer !== item.answer;
        return { ...item, answer };
      }) };
    });
    if (changed) await docs.update({ documentId: page.documentId, status: 'published', data: { contentSections } });
    console.log(changed ? 'Recovery price corrected: 25 000 ₽ per day.' : 'No outdated recovery price found.');
  } finally { await strapi.destroy(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
