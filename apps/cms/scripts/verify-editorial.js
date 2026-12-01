'use strict';
/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict');
const { compileStrapi, createStrapi } = require('@strapi/strapi');
const { profileFields, normalizeEditorialData } = require('../src/utils/editorial-data');
const dates = require('../seed/v1/condition-dates.json');

async function run() {
  const strapi = await createStrapi(await compileStrapi()).load();
  try {
    const articles = await strapi.documents('api::condition-article.condition-article').findMany({ status:'published', sort:['date:desc'], limit:1000 });
    assert.deepEqual(articles.filter(article => dates[article.slug]).map(article => article.slug), Object.keys(dates));
    assert.equal(new Set(Object.values(dates)).size, 51);
    assert(Object.values(dates).every(date => /^2025-/.test(date)));
    const about = await strapi.documents('api::about-page.about-page').findFirst({ status:'published', populate:'*' });
    assert(about);
    for (const [legacy, field] of Object.entries(profileFields)) {
      assert(about[field]?.length > 0, `Missing profile component: ${field}`);
      assert.equal(about[legacy]?.length, 0, `Legacy profile data was not migrated: ${legacy}`);
    }
    const operations = await strapi.documents('api::ultrakor-operation.ultrakor-operation').findMany({ status:'published', populate:{prices:true}, limit:100 });
    assert.equal(operations.length, 5);
    for (const operation of operations) {
      assert(operation.prices.some(price => price.key === `ultrakor-${operation.zoneSlug}`), `Missing zone price: ${operation.zoneSlug}`);
      assert(!operation.prices.some(price => ['men-gynecomastia','men-upper-torsoplasty','men-breast-correction'].includes(price.key)));
    }
    const normalized = normalizeEditorialData('api::operation.operation', { heading:'Проверка редактора', seo:{canonicalPath:'/operaczii/editor-test'} });
    assert.equal(normalized.internalName, 'Проверка редактора');
    assert.equal(normalized.canonicalPath, '/operaczii/editor-test');
    assert.equal(normalized.slug, 'proverka-redaktora');
    assert(!strapi.contentTypes['api::operation.operation'].attributes.heroDescription);
    assert(!strapi.contentTypes['api::builder-page.builder-page'].attributes.contentStatus);
    const service = strapi.plugin('content-manager').service('content-types');
    const configuration = await service.findConfiguration(strapi.contentTypes['api::about-page.about-page']);
    assert.equal(configuration.metadatas.educationRecords.edit.visible, false);
    assert.equal(configuration.metadatas.educationItems.edit.label, 'Образование');
    const operationUid = 'api::operation.operation';
    let testDocument;
    try {
      const image = await strapi.db.query('plugin::upload.file').findOne({where:{mime:{$startsWith:'image/'}}});
      testDocument = await strapi.documents(operationUid).create({ data:{heading:`Проверка редактора ${Date.now()}`,seo:{canonicalPath:`/operaczii/editor-test-${Date.now()}`,...(image ? {shareImage:image.id} : {})}}, status:'draft' });
      const created = await strapi.documents(operationUid).findOne({documentId:testDocument.documentId,status:'draft',populate:{seo:{populate:{shareImage:true}}}});
      assert.equal(created.internalName, created.heading);
      assert.equal(created.canonicalPath, created.seo.canonicalPath);
      assert(created.slug);
      await strapi.documents(operationUid).update({documentId:testDocument.documentId,data:{seo:{metaDescription:null}},status:'draft'});
      if (image) {
        const updated = await strapi.documents(operationUid).findOne({documentId:testDocument.documentId,status:'draft',populate:{seo:{populate:{shareImage:true}}}});
        assert.equal(updated.seo.shareImage.id, image.id, 'SEO image must survive partial edits');
      }
    } finally {
      if (testDocument) await strapi.documents(operationUid).delete({documentId:testDocument.documentId});
    }
    let testPrice;
    let testSection;
    try {
      testPrice = await strapi.documents('api::price-item.price-item').create({data:{publicName:`Проверка каталога ${Date.now()}`,priceType:'fixed',amount:12345},status:'draft'});
      assert.equal(testPrice.internalName,testPrice.publicName);
      assert(testPrice.key);
      testSection = await strapi.documents('api::price-section.price-section').create({data:{title:`Раздел проверки ${Date.now()}`,kind:'standalone',entries:{connect:[testPrice.documentId]}},status:'draft'});
      assert.equal(testSection.catalogVersion,2);
      assert(testSection.sectionKey);
    } finally {
      if (testSection) await strapi.documents('api::price-section.price-section').delete({documentId:testSection.documentId});
      if (testPrice) await strapi.documents('api::price-item.price-item').delete({documentId:testPrice.documentId});
    }
    strapi.log.info(`EDITORIAL_VERIFY_OK ${JSON.stringify({conditions:articles.length,profileFields:Object.keys(profileFields).length,ultrakorZones:operations.length})}`);
  } finally { await strapi.destroy(); }
}
run().catch(error => {console.error(error);process.exitCode=1;});
