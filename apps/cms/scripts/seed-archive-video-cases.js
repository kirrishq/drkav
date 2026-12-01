/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const uid = 'api::video-case.video-case';
const archiveDir = process.env.VIDEO_CASE_ARCHIVE_DIR;
if (!archiveDir) throw new Error('VIDEO_CASE_ARCHIVE_DIR must point to the root of drkav[102026-archive]');

const cases = [
  { index: 1, basename: 'plastika-zhivota-istoriya-pacientki', title: 'Пластика живота: история пациентки' },
  { index: 2, basename: 'preobrazhenie-figury-za-odin-den', title: 'Преображение фигуры за один день' },
  { index: 3, basename: 'plastika-zhivota-posle-rodov', title: 'Пластика живота после родов: история пациентки' },
  { index: 4, basename: 'preobrazhenie-posle-rodov', title: 'Преображение после родов: до и после' },
  { index: 5, basename: 'dva-goda-posle-plastiki', title: 'Два года после пластики: разговор с пациенткой' },
  { index: 6, basename: 'povtornaya-beremennost-posle-plastiki', title: 'Повторная беременность после пластики живота' },
  { index: 7, basename: 'korotkiy-otzyv-pacientki', title: 'Короткий отзыв пациентки' },
  { index: 8, basename: 'intervyu-s-pacientkoy', title: 'Интервью с пациенткой о результате операции' },
];

async function media(strapi, videoCase, extension, mime, folder) {
  const name = `${videoCase.basename}.${extension}`;
  const filepath = path.join(archiveDir, folder, `${videoCase.index}.${extension}`);
  const stat = fs.statSync(filepath);
  const existing = await strapi.db.query('plugin::upload.file').findOne({ where: { name, mime } });
  if (existing) {
    const expectedSize = Math.round((stat.size / 1024) * 100) / 100;
    if (existing.size !== expectedSize) {
      await strapi.db.query('plugin::upload.file').update({ where: { id: existing.id }, data: { size: expectedSize } });
    }
    return existing.id;
  }
  const [uploaded] = await strapi.plugin('upload').service('upload').upload({
    data: { fileInfo: { name, alternativeText: videoCase.title } },
    files: { path: filepath, filepath, name, mimetype: mime, type: mime, size: stat.size },
  });
  if (!uploaded) throw new Error(`Upload failed: ${filepath}`);
  return uploaded.id;
}

async function run() {
  const context = await compileStrapi();
  const strapi = await createStrapi(context).load();
  try {
    for (const videoCase of cases) {
      const { title } = videoCase;
      const poster = await media(strapi, videoCase, 'jpg', 'image/jpeg', 'images/reviews');
      const mp4 = await media(strapi, videoCase, 'mp4', 'video/mp4', 'videos/reviews');
      const existing = await strapi.documents(uid).findFirst({ filters: { title: { $eq: title } }, status: 'draft' });
      const data = { title, poster, mp4, isFeatured: false };
      const result = existing
        ? await strapi.documents(uid).update({ documentId: existing.documentId, data, status: 'draft' })
        : await strapi.documents(uid).create({ data, status: 'draft' });
      await strapi.documents(uid).publish({ documentId: result.documentId });
      strapi.log.info(`Published archive video case ${videoCase.index}/${cases.length}`);
    }
  } finally {
    await strapi.destroy();
  }
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
