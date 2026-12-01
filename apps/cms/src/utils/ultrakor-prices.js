'use strict';

const PRICE_UID = 'api::price-item.price-item';
const OPERATION_UID = 'api::ultrakor-operation.ultrakor-operation';
const athleticKeys = {
  grud: ['men-chest', 'men-intramuscular-lipofilling'],
  zhivot: ['men-abs'],
  'ruki-i-plechi': ['men-shoulders', 'men-intramuscular-lipofilling'],
  spina: ['men-intramuscular-lipofilling'],
  yagodicy: ['men-intramuscular-lipofilling'],
};

function comparable(value) {
  if (Array.isArray(value)) return value.map(comparable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([key]) => !['id','documentId','createdAt','updatedAt','publishedAt'].includes(key)).sort(([a],[b]) => a.localeCompare(b)).map(([key,item]) => [key,comparable(item)]));
  return value;
}

async function syncUltrakorPrices(strapi) {
  const { priceItems } = await import('../../seed/v1/price-catalog.mjs');
  const populate = {seo:true,contentSections:{populate:'*'}};
  const operations = await strapi.documents(OPERATION_UID).findMany({ status: 'draft', populate, limit: 100 });
  for (const operation of operations) {
    if (!athleticKeys[operation.zoneSlug]) continue;
    const key = `ultrakor-${operation.zoneSlug}`;
    const keys = [key, ...athleticKeys[operation.zoneSlug]];
    const ids = [];
    for (const priceKey of keys) {
      let item = await strapi.documents(PRICE_UID).findFirst({ filters: { key: priceKey }, status: 'published' })
        || await strapi.documents(PRICE_UID).findFirst({ filters: { key: priceKey }, status: 'draft' });
      if (!item) {
        const source = priceKey === key ? {
          key, internalName: operation.heading, publicName: operation.priceName || operation.heading,
          priceType: operation.priceType || 'from', amount: operation.priceAmount,
          minAmount: operation.priceMinAmount, maxAmount: operation.priceMaxAmount,
          priceLabel: operation.priceLabel, unitLabel: operation.priceUnitLabel,
          note: operation.priceNote, currency: 'RUB', isActive: true,
        } : priceItems.find(price => price.key === priceKey);
        if (!source) throw new Error(`Unknown Ultrakor price: ${priceKey}`);
        item = await strapi.documents(PRICE_UID).create({ data: source, status: 'draft' });
        await strapi.documents(PRICE_UID).publish({ documentId: item.documentId });
      }
      if (!item.publicName) {
        const source = priceItems.find(price => price.key === priceKey);
        if (!source) throw new Error(`Missing public name: ${priceKey}`);
        item = await strapi.documents(PRICE_UID).update({ documentId:item.documentId, data:{publicName:source.publicName,internalName:source.publicName}, status:'draft' });
        await strapi.documents(PRICE_UID).publish({ documentId:item.documentId });
      }
      ids.push(item.documentId);
    }
    await strapi.documents(OPERATION_UID).update({ documentId: operation.documentId, data: { prices: { set: ids } }, status: 'draft' });
    // Keep an unpublished editorial operation unpublished.
    const published = await strapi.documents(OPERATION_UID).findOne({ documentId: operation.documentId, status: 'published', populate });
    const fields = ['heading','heroDescription','seo','contentSections'];
    if (published && fields.every(field => JSON.stringify(comparable(operation[field])) === JSON.stringify(comparable(published[field])))) {
      await strapi.documents(OPERATION_UID).publish({ documentId: operation.documentId });
    } else if (published) {
      strapi.log.info(`ULTRAKOR_DRAFT_PRESERVED ${operation.zoneSlug}`);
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
