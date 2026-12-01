'use strict';
/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');
const root = process.env.OPERATION_MEDIA_DIR;
if (!root) throw new Error('Set OPERATION_MEDIA_DIR to archive root');
const names = ['plastika-grudi', 'lipofiling', 'liposkulptura', 'rf-lifting', 'diastaz-myshc-zhivota', 'muzhskaya-plastika', 'plasticheskaya-hirurgiya-posle-rodov', 'plasticheskaya-hirurgiya-posle-pohudeniya', 'lechenie-ginekompastii'];

async function upload(s, filepath, name, mime) {
  const found = await s.db.query('plugin::upload.file').findOne({ where: { name, mime } });
  if (found) return found.id;
  const [file] = await s.plugin('upload').service('upload').upload({
    data: { fileInfo: { name } },
    files: { path: filepath, filepath, name, type: mime, mimetype: mime, size: fs.statSync(filepath).size },
  });
  if (!file) throw new Error(`Upload failed: ${filepath}`);
  return file.id;
}

async function run() {
  for (const name of names) {
    fs.accessSync(path.join(root, 'videos/ceny', `${name}.mp4`));
    fs.accessSync(path.join(root, 'images/preview', `${name}.jpg`));
  }
  const s = await createStrapi(await compileStrapi()).load();
  try {
    const uid = 'api::operation.operation';
    for (const name of names) {
      const canonicalPath = name === 'lechenie-ginekompastii' ? `/operaczii/muzhskaya-plastika/${name}` : `/operaczii/${name}`;
      const operation = await s.documents(uid).findFirst({ filters: { canonicalPath }, status: 'draft', populate: { contentSections: { populate: '*' } } });
      if (!operation) throw new Error(`Operation missing: ${canonicalPath}`);
      const poster = await upload(s, path.join(root, 'images/preview', `${name}.jpg`), `operation-${name}.jpg`, 'image/jpeg');
      const mp4 = await upload(s, path.join(root, 'videos/ceny', `${name}.mp4`), `operation-${name}.mp4`, 'video/mp4');
      // Component IDs preserve all other sections without rewriting their nested data.
      const contentSections = (operation.contentSections ?? []).map(section => ({ __component: section.__component, id: section.id }));
      const previous = operation.contentSections?.find(section => section.__component === 'operation.video');
      const video = { __component: 'operation.video', ...(previous ? { id: previous.id } : {}), sectionKey: 'operation-video', poster, mp4, showInPageNavigation: false };
      if (previous) contentSections[contentSections.findIndex(section => section.id === previous.id && section.__component === 'operation.video')] = video;
      else contentSections.push(video);
      await s.documents(uid).update({ documentId: operation.documentId, data: { contentSections }, status: 'draft' });
      await s.documents(uid).publish({ documentId: operation.documentId });
      s.log.info(`Operation video ready: ${canonicalPath}`);
    }
    const image = await upload(s, path.join(root, 'images/pro2-8.jpg'), 'breast-augmentation-pro2-8.jpg', 'image/jpeg');
    const resultUid = 'api::before-after-case.before-after-case';
    const existing = await s.documents(resultUid).findFirst({ filters: { slug: 'uvelichenie-grudi-pro2-8' }, status: 'draft' });
    const operation = await s.documents(uid).findFirst({ filters: { canonicalPath: '/operaczii/plastika-grudi/uvelichenie-grudi' }, status: 'draft' });
    if (!operation) throw new Error('Breast augmentation operation missing');
    const data = {
      title: 'Увеличение груди', slug: 'uvelichenie-grudi-pro2-8', image,
      operation: { set: [operation.documentId] },
    };
    const result = existing
      ? await s.documents(resultUid).update({ documentId: existing.documentId, data, status: 'draft' })
      : await s.documents(resultUid).create({ data: { ...data, isFeatured: false }, status: 'draft' });
    await s.documents(resultUid).publish({ documentId: result.documentId });
    s.log.info('Complete: 9 operation videos and before/after image');
  } finally { await s.destroy(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
