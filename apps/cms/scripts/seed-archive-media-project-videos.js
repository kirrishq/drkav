'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const archiveDir = process.env.MEDIA_PROJECT_ARCHIVE_DIR;
if (!archiveDir) throw new Error('MEDIA_PROJECT_ARCHIVE_DIR must point to the archive root');

const entries = [
  {
    basename: 'intervyu-ksenii-sobchak-o-liposakcii', source: 'sobchak',
    title: 'Липосакция: самая опасная операция в пластической хирургии? Опыт звёзд и мнение врачей',
    description: 'Интервью Ксении Собчак',
  },
  {
    basename: 'intervyu-top-persona-o-plasticheskoy-hirurgii', source: 'interview',
    title: 'Как сделать тело мечты без спортзала и диет',
    description: 'Интервью для шоу «ТОП ПЕРСОНА»',
  },
];

async function ensureMedia(strapi, entry, folder, ext, mime) {
  const name = `${entry.basename}.${ext}`;
  const filepath = path.join(archiveDir, folder, `${entry.source}.${ext}`);
  const existing = await strapi.db.query('plugin::upload.file').findOne({ where: { name, mime } });
  if (existing) return existing.id;
  const [uploaded] = await strapi.plugin('upload').service('upload').upload({
    data: { fileInfo: { name, alternativeText: entry.title } },
    files: { path: filepath, filepath, name, mimetype: mime, type: mime, size: fs.statSync(filepath).size },
  });
  if (!uploaded) throw new Error(`Upload failed: ${filepath}`);
  return uploaded.id;
}

async function run() {
  for (const entry of entries) {
    fs.accessSync(path.join(archiveDir, 'videos/smi', `${entry.source}.mp4`), fs.constants.R_OK);
    fs.accessSync(path.join(archiveDir, 'images/smi', `${entry.source}.jpg`), fs.constants.R_OK);
  }
  const context = await compileStrapi();
  const strapi = await createStrapi(context).load();
  try {
    for (const entry of entries) {
      const poster = await ensureMedia(strapi, entry, 'images/smi', 'jpg', 'image/jpeg');
      const mp4 = await ensureMedia(strapi, entry, 'videos/smi', 'mp4', 'video/mp4');
      const existing = await strapi.documents('api::media-project-video.media-project-video').findFirst({
        filters: { title: { $eq: entry.title } }, status: 'draft',
      });
      const data = { title: entry.title, description: entry.description, poster, mp4 };
      const result = existing
        ? await strapi.documents('api::media-project-video.media-project-video').update({ documentId: existing.documentId, data, status: 'draft' })
        : await strapi.documents('api::media-project-video.media-project-video').create({ data, status: 'draft' });
      await strapi.documents('api::media-project-video.media-project-video').publish({ documentId: result.documentId });
      strapi.log.info(`Published media project video: ${entry.source}`);
    }
  } finally {
    await strapi.destroy();
  }
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
