'use strict';
/* eslint-disable @typescript-eslint/no-require-imports */
const { compileStrapi, createStrapi } = require('@strapi/strapi');
const { syncUltrakorPrices } = require('../src/utils/ultrakor-prices');

async function run() {
  const { priceItems } = await import('../seed/v1/price-catalog.mjs');
  const strapi = await createStrapi(await compileStrapi()).load();
  try {
    // Amounts verified against the men's section at https://drkav.ru/ceny.
    for (const source of priceItems.filter(item => item.key.startsWith('men-'))) {
      await strapi.db.query('api::price-item.price-item').updateMany({
        where: { key: source.key },
        data: { publicName: source.publicName, priceType: 'fixed', amount: source.amount, priceLabel: null },
      });
    }
    await syncUltrakorPrices(strapi);
    strapi.log.info('Current men’s prices linked to Ultrakor; legacy zone estimates detached.');
  } finally {
    await new Promise(resolve => setTimeout(resolve, 750));
    await strapi.destroy();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
