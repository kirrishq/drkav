'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const archiveDir = process.env.REVIEW_IMAGE_ARCHIVE_DIR;
if (!archiveDir) throw new Error('REVIEW_IMAGE_ARCHIVE_DIR must point to the images directory of the archive');

const socialFiles = [
  '101676157_257256882299294_3723142783974396547_n.jpg',
  '102727432_145815330369405_5283603530059386896_n.jpg',
  '102959044_675358029677547_1757292279960366923_n.jpg',
  '103398591_3067137030044370_5125421890850735363_n.jpg',
  '103337472_244860940147315_6214002263933925924_n.jpg',
  '104298253_2608283896156121_6119960969613755911_n.jpg',
  '105187796_291558881890845_3130977271858264007_n.jpg',
  '106917423_172782384249621_8499684212371178036_n.jpg',
  '106031073_313135419721911_2250733988015445061_n.jpg',
];

const patientTitles = [
  'Живот через 3 месяца', 'Радость спустя год', 'Коррекция боковых ям',
  'Чувство быть желанной и счастливой', 'Живот через 3 года',
  'Грудь и незаметные швы', 'Возвращение своего тела', 'Великолепный живот',
  'Спортивные линии', 'Уверенность после двух родов',
  'Результат через 2 месяца', 'Не могу налюбоваться животиком',
];
const patientExtensions = ['jpg', 'jpg', 'JPG', 'JPG', 'JPG', 'JPG', 'jpeg', 'jpeg', 'JPG', 'jpeg', 'JPG', 'jpeg'];

const entries = [
  ...patientTitles.map((title, index) => ({
    title, kind: 'patient',
    filename: `Отзыв-${index + 1}.${patientExtensions[index]}`,
    name: `patient-review-${index + 1}.${patientExtensions[index].toLowerCase()}`,
  })),
  ...Array.from({ length: 8 }, (_, index) => ({
    title: `Отзыв на ПроДокторов ${index + 1}`, kind: 'prodoctorov',
    filename: `prodoc${index + 1}.jpg`, name: `prodoctorov-review-${index + 1}.jpg`,
  })),
  ...socialFiles.map((filename, index) => ({
    title: `Отзыв из социальных сетей ${index + 1}`, kind: 'social',
    filename, name: `social-review-${index + 1}.jpg`,
  })),
];

async function run() {
  for (const entry of entries) fs.accessSync(path.join(archiveDir, entry.filename), fs.constants.R_OK);

  const context = await compileStrapi();
  const strapi = await createStrapi(context).load();
  try {
    for (const entry of entries) {
      const existing = await strapi.documents('api::review.review').findFirst({
        filters: { title: { $eq: entry.title }, kind: { $eq: entry.kind } },
        status: 'draft',
      });
      if (!existing) throw new Error(`Review not found: ${entry.kind} / ${entry.title}`);

      let file = await strapi.db.query('plugin::upload.file').findOne({ where: { name: entry.name, mime: 'image/jpeg' } });
      if (!file) {
        const filepath = path.join(archiveDir, entry.filename);
        const [uploaded] = await strapi.plugin('upload').service('upload').upload({
          data: { fileInfo: { name: entry.name, alternativeText: `Скриншот отзыва: ${entry.title}` } },
          files: {
            path: filepath, filepath, name: entry.name,
            type: 'image/jpeg', mimetype: 'image/jpeg', size: fs.statSync(filepath).size,
          },
        });
        if (!uploaded) throw new Error(`Upload failed: ${filepath}`);
        file = uploaded;
      }

      await strapi.documents('api::review.review').update({
        documentId: existing.documentId,
        data: { image: file.id },
        status: 'draft',
      });
      await strapi.documents('api::review.review').publish({ documentId: existing.documentId });
      strapi.log.info(`Attached review image: ${entry.kind} / ${entry.title}`);
    }
  } finally {
    await strapi.destroy();
  }
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
