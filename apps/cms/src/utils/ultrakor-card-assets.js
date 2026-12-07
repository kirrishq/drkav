'use strict';
/* eslint-disable @typescript-eslint/no-require-imports */

const fs = require('node:fs');
const path = require('node:path');

const webPublicRoot = process.env.ULTRAKOR_MEDIA_DIR
  || path.resolve(__dirname, '../../../web/public');

const cardImages = {
  grud: {
    filepath: 'images/ultrakor/pricing/chest.jpg',
    filename: 'ultrakor-pricing-v3-grud.jpg',
    alternativeText: 'Атлетизация груди у мужчин',
  },
  zhivot: {
    filepath: 'images/ultrakor/pricing/abdomen.jpg',
    filename: 'ultrakor-pricing-v7-zhivot.jpg',
    alternativeText: 'Атлетизация живота у мужчин',
  },
  'ruki-i-plechi': {
    filepath: 'images/ultrakor/pricing/arms-shoulders.jpg',
    filename: 'ultrakor-pricing-v2-ruki-i-plechi.jpg',
    alternativeText: 'Атлетизация рук и плеч у мужчин',
  },
  spina: {
    filepath: 'images/ultrakor/pricing/back.jpg',
    filename: 'ultrakor-pricing-v3-spina.jpg',
    alternativeText: 'Атлетизация спины у мужчин',
  },
  yagodicy: {
    filepath: 'images/ultrakor/pricing/glutes.jpg',
    filename: 'ultrakor-pricing-v3-yagodicy.jpg',
    alternativeText: 'Коррекция ягодиц у мужчин',
  },
};

const ultrakorCardZoneSlugs = Object.keys(cardImages);

async function ensureUltrakorCardImage(strapi, zoneSlug) {
  const image = cardImages[zoneSlug];
  if (!image) throw new Error(`Unknown Ultrakor zone image: ${zoneSlug}`);

  const filepath = path.join(webPublicRoot, image.filepath);
  const stats = fs.statSync(filepath);
  const mime = 'image/jpeg';
  const existing = await strapi.db.query('plugin::upload.file').findOne({
    where: { name: image.filename, mime },
  });

  if (existing) return existing.id;

  const [uploaded] = await strapi.plugin('upload').service('upload').upload({
    data: { fileInfo: { name: image.filename, alternativeText: image.alternativeText } },
    files: {
      path: filepath,
      filepath,
      name: image.filename,
      type: mime,
      mimetype: mime,
      mime,
      ext: path.extname(image.filename),
      size: stats.size,
    },
  });

  if (!uploaded) throw new Error(`Ultrakor image upload failed: ${filepath}`);
  return uploaded.id;
}

module.exports = { ensureUltrakorCardImage, ultrakorCardZoneSlugs };
