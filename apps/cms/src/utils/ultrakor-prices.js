'use strict';

const PRICE_UID = 'api::price-item.price-item';
const OPERATION_UID = 'api::ultrakor-operation.ultrakor-operation';
const athleticKeys = {
  grud: ['men-chest', 'men-intramuscular-lipofilling'],
  zhivot: ['men-abs'],
  'ruki-i-plechi': ['men-shoulders', 'men-intramuscular-lipofilling'],
  spina: ['ultrakor-spina', 'men-intramuscular-lipofilling'],
  yagodicy: ['ultrakor-yagodicy', 'men-intramuscular-lipofilling'],
};

async function syncUltrakorPrices(strapi) {
  const { priceItems } = await import('../../seed/v1/price-catalog.mjs');
  const populate = {seo:true,contentSections:{populate:'*'}};
  const operations = await strapi.documents(OPERATION_UID).findMany({ status: 'draft', populate, limit: 100 });
  for (const operation of operations) {
    if (!athleticKeys[operation.zoneSlug]) continue;
    const keys = athleticKeys[operation.zoneSlug];
    const ids = [];
    for (const priceKey of keys) {
      let item = await strapi.documents(PRICE_UID).findFirst({ filters: { key: priceKey }, status: 'published' })
        || await strapi.documents(PRICE_UID).findFirst({ filters: { key: priceKey }, status: 'draft' });
      if (!item) {
        const source = priceKey === `ultrakor-${operation.zoneSlug}`
          ? { key: priceKey, publicName: `Коррекция зоны «${operation.breadcrumbLabel || operation.heading}»`, priceType: 'fixed', amount: 80000, currency: 'RUB', isActive: true }
          : priceItems.find(price => price.key === priceKey);
        if (!source) throw new Error(`Unknown Ultrakor price: ${priceKey}`);
        item = await strapi.documents(PRICE_UID).create({ data: source, status: 'draft' });
        await strapi.documents(PRICE_UID).publish({ documentId: item.documentId });
      }
      if (priceKey === `ultrakor-${operation.zoneSlug}`) {
        // These two zone prices were absent from the source catalog and were explicitly set to 80,000 ₽.
        await strapi.db.query(PRICE_UID).updateMany({
          where: { documentId: item.documentId },
          data: { priceType: 'fixed', amount: 80000, currency: 'RUB', priceLabel: null, isActive: true },
        });
        item = await strapi.documents(PRICE_UID).findFirst({
          filters: { key: priceKey },
          status: 'published',
        }) || item;
      }
      if (!item.publicName) {
        const source = priceItems.find(price => price.key === priceKey);
        if (!source) throw new Error(`Missing public name: ${priceKey}`);
        item = await strapi.documents(PRICE_UID).update({ documentId:item.documentId, data:{publicName:source.publicName,internalName:source.publicName}, status:'draft' });
        await strapi.documents(PRICE_UID).publish({ documentId:item.documentId });
      }
      ids.push(item.documentId);
    }
    // Change only price relations on each version, preserving unpublished editorial changes.
    for (const status of ['draft', 'published']) {
      const version = await strapi.documents(OPERATION_UID).findOne({ documentId: operation.documentId, status });
      if (!version) continue;
      const rows = await Promise.all(ids.map(documentId => strapi.db.query(PRICE_UID).findOne({
        where: { documentId, publishedAt: { $notNull: true } },
      })));
      await strapi.db.query(OPERATION_UID).update({
        where: { id: version.id }, data: { prices: { set: rows.map(row => row.id) } },
      });
    }
  }
}

async function markCurrentPriceCatalog(strapi) {
  const { priceSections } = await import('../../seed/v1/price-catalog.mjs');
  const uid = 'api::price-section.price-section';
  const sections = await strapi.documents(uid).findMany({status:'published',populate:{entries:true},limit:1000});
  const current = priceSections.map(expected => {
    const section = sections.find(item => item.sectionKey === expected.sectionKey);
    const keys = new Set((section?.entries || []).filter(item => item.isActive && item.publishedAt).map(item => item.key));
    return section && expected.entries.every(item => keys.has(item.key)) ? section : null;
  });
  if (current.some(section => !section)) {
    strapi.log.warn('Price catalog still contains incomplete legacy sections; current fallback remains enabled.');
    return;
  }
  for (const section of current) await strapi.db.query(uid).updateMany({where:{documentId:section.documentId},data:{catalogVersion:2}});
}

module.exports = { syncUltrakorPrices, markCurrentPriceCatalog };
