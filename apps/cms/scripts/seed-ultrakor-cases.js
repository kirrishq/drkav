/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const uid = 'api::ultrakor-case.ultrakor-case';
const mediaRoot = process.env.ULTRAKOR_CASES_MEDIA_DIR || path.resolve(__dirname, '../../web/public');

const cases = [1, 2, 3].map((caseId) => ({
  slug: `ultrakor-case-${caseId}`,
  title: `Ультракор — кейс ${caseId}`,
  description: 'Фотографии до и после мужской липоскульптуры.',
  beforeImage: `images/ultrakor/results/case_${caseId}_before.webp`,
  afterImage: `images/ultrakor/results/case_${caseId}_after.webp`,
  beforeVideo: `videos/ultrakor/results/case_${caseId}_before.mp4`,
  afterVideo: `videos/ultrakor/results/case_${caseId}_after.mp4`,
}));

function filePath(relativePath) {
  return path.join(mediaRoot, relativePath);
}

async function ensureMedia(strapi, relativePath, name, mime, alternativeText) {
  const filepath = filePath(relativePath);
  const stats = fs.statSync(filepath);
  const existing = await strapi.db.query('plugin::upload.file').findOne({ where: { name, mime } });

  if (existing) {
    return existing.id;
  }

  const [uploaded] = await strapi.plugin('upload').service('upload').upload({
    data: { fileInfo: { name, alternativeText } },
    files: {
      path: filepath,
      filepath,
      name,
      type: mime,
      mimetype: mime,
      mime,
      ext: path.extname(name),
      size: stats.size,
    },
  });

  if (!uploaded) {
    throw new Error(`Upload failed: ${filepath}`);
  }

  return uploaded.id;
}

async function run() {
  for (const entry of cases) {
    for (const relativePath of [entry.beforeImage, entry.afterImage, entry.beforeVideo, entry.afterVideo]) {
      fs.accessSync(filePath(relativePath), fs.constants.R_OK);
    }
  }

  const context = await compileStrapi();
  const strapi = await createStrapi(context).load();

  try {
    for (const entry of cases) {
      const beforeImage = await ensureMedia(
        strapi,
        entry.beforeImage,
        `${entry.slug}-before.webp`,
        'image/webp',
        `${entry.title}: до операции`,
      );
      const afterImage = await ensureMedia(
        strapi,
        entry.afterImage,
        `${entry.slug}-after.webp`,
        'image/webp',
        `${entry.title}: после операции`,
      );
      const beforeVideo = await ensureMedia(
        strapi,
        entry.beforeVideo,
        `${entry.slug}-before.mp4`,
        'video/mp4',
        `${entry.title}: до операции`,
      );
      const afterVideo = await ensureMedia(
        strapi,
        entry.afterVideo,
        `${entry.slug}-after.mp4`,
        'video/mp4',
        `${entry.title}: после операции`,
      );

      const data = {
        title: entry.title,
        slug: entry.slug,
        description: entry.description,
        beforeImage,
        afterImage,
        beforeVideo,
        afterVideo,
      };
      const existing = await strapi.documents(uid).findFirst({
        filters: { slug: { $eq: entry.slug } },
        status: 'draft',
      });
      const result = existing
        ? await strapi.documents(uid).update({ documentId: existing.documentId, data, status: 'draft' })
        : await strapi.documents(uid).create({ data, status: 'draft' });

      await strapi.documents(uid).publish({ documentId: result.documentId });
      strapi.log.info(`Published Ultrakor case: ${entry.slug}`);
    }

    strapi.log.info(`Ultrakor cases seed complete: ${cases.length} records.`);
  } finally {
    await strapi.destroy();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
