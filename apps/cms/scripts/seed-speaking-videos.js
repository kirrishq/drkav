// Run with: pnpm --filter @drkav/cms seed:speaking-videos
/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const uid = 'api::speaking-video.speaking-video';
const mediaDir = process.env.SPEAKING_VIDEO_DIR || '/Users/xkirrish/Downloads/видео дркав';
const posterDir = path.resolve(__dirname, '../../web/public/images/speaking-videos');
const entries = [
  ['vi-vserossiyskiy-sezd-gerniologov', 'VI Всероссийский съезд герниологов', '2023-01-01', 'spb.mp4', 'spb.jpg'],
  ['innovacionnaya-shkola-esteticheskoy-mediciny', 'Инновационная школа эстетической медицины. Обзор конференции ИШЭМ', '2023-01-01', 'Инновационная школа эстетической медицины. Обзор конф.mp4', 'innovation.jpg'],
  ['xi-nacionalnyy-kongress-imeni-milanova', 'XI Национальный конгресс имени Миланова. Пластическая хирургия, эстетическая медицина и косметология', '2022-01-01', 'video-2.mp4', 'congress.jpg'],
];

async function ensureMedia(strapi, filename, mime, directory) {
  const filepath = path.join(directory, filename);
  const stats = fs.statSync(filepath);
  const existing = await strapi.db.query('plugin::upload.file').findOne({ where: { name: filename } });
  if (existing && existing.mime === mime) return existing.id;
  if (existing) await strapi.plugin('upload').service('upload').remove(existing);
  const [uploaded] = await strapi.plugin('upload').service('upload').upload({
    data: { fileInfo: { name: filename, alternativeText: filename } },
    files: { path: filepath, filepath, name: filename, type: mime, mimetype: mime, mime, ext: path.extname(filename), size: stats.size / 1024 },
  });
  if (!uploaded) throw new Error(`Upload failed: ${filename}`);
  return uploaded.id;
}

async function run() {
  const context = await compileStrapi();
  const strapi = await createStrapi(context).load();
  try {
    for (const [slug, title, date, videoName, posterName] of entries) {
      const poster = await ensureMedia(strapi, posterName, 'image/jpeg', posterDir);
      const mp4 = await ensureMedia(strapi, videoName, 'video/mp4', mediaDir);
      const existing = await strapi.documents(uid).findFirst({ filters: { title: { $eq: title } }, status: 'draft' });
      const data = { title, date, poster, mp4 };
      const result = existing
        ? await strapi.documents(uid).update({ documentId: existing.documentId, data, status: 'draft' })
        : await strapi.documents(uid).create({ data, status: 'draft' });
      await strapi.documents(uid).publish({ documentId: result.documentId });
      strapi.log.info(`Published speaking video: ${slug}`);
    }
  } finally {
    await strapi.destroy();
  }
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
