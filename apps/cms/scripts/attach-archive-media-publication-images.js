'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const archiveDir = process.env.MEDIA_PUBLICATION_ARCHIVE_DIR;
if (!archiveDir) throw new Error('MEDIA_PUBLICATION_ARCHIVE_DIR must point to the archive root');

const origin = 'https://drkav.ru/smi/smi.html';
const mimeByExtension = { jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', webp: 'image/webp' };

function attribute(markup, name) {
  return markup.match(new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, 'i'))?.[2] ?? '';
}

async function run() {
  const listing = fs.readFileSync(path.join(archiveDir, 'smi/smi.html'), 'utf8');
  const cards = [...listing.matchAll(/<a\b[^>]*class="[^"]*(?:blog-item|featured-item)[^"]*"[^>]*>[\s\S]*?<\/a>/gi)];
  if (cards.length !== 22) throw new Error(`Expected 22 media cards; found ${cards.length}`);

  const entries = cards.map(([card]) => {
    const sourceUrl = new URL(attribute(card.match(/^<a\b[^>]*>/i)?.[0] ?? '', 'href'), origin).toString();
    const imageSrc = attribute(card.match(/<img\b[^>]*>/i)?.[0] ?? '', 'src');
    if (!imageSrc) return { sourceUrl, filepath: null };
    const filename = path.basename(decodeURIComponent(new URL(imageSrc, origin).pathname));
    const filepath = path.join(archiveDir, 'images', filename);
    fs.accessSync(filepath, fs.constants.R_OK);
    return { sourceUrl, filepath };
  });

  const context = await compileStrapi();
  const strapi = await createStrapi(context).load();
  try {
    for (const [index, entry] of entries.entries()) {
      let existing = await strapi.documents('api::media-publication.media-publication').findFirst({
        filters: { sourceUrl: { $eq: entry.sourceUrl } }, status: 'draft',
      });
      if (!existing) {
        const pathname = new URL(entry.sourceUrl).pathname.replace(/\/$/, '');
        const slug = pathname.startsWith('/smi/')
          ? pathname.split('/').pop().replace(/\.html$/, '')
          : null;
        if (slug) {
          existing = await strapi.documents('api::media-publication.media-publication').findFirst({
            filters: { slug: { $eq: slug } }, status: 'draft',
          });
        }
        if (!existing) {
          existing = await strapi.documents('api::media-publication.media-publication').findFirst({
            filters: { sourceUrl: { $contains: pathname } }, status: 'draft',
          });
        }
      }
      if (!existing) throw new Error(`Publication not found: ${entry.sourceUrl}`);
      if (!entry.filepath) continue;

      const name = `media-publication-${path.basename(entry.filepath)}`;
      const extension = path.extname(entry.filepath).slice(1).toLowerCase();
      const mime = mimeByExtension[extension];
      if (!mime) throw new Error(`Unsupported image format: ${entry.filepath}`);
      let file = await strapi.db.query('plugin::upload.file').findOne({ where: { name, mime } });
      if (!file) {
        const [uploaded] = await strapi.plugin('upload').service('upload').upload({
          data: { fileInfo: { name, alternativeText: existing.title } },
          files: {
            path: entry.filepath, filepath: entry.filepath, name,
            type: mime, mimetype: mime, size: fs.statSync(entry.filepath).size,
          },
        });
        if (!uploaded) throw new Error(`Upload failed: ${entry.filepath}`);
        file = uploaded;
      }

      await strapi.documents('api::media-publication.media-publication').update({
        documentId: existing.documentId, data: { image: file.id }, status: 'draft',
      });
      await strapi.documents('api::media-publication.media-publication').publish({ documentId: existing.documentId });
      strapi.log.info(`Attached publication image ${index + 1}/${entries.length}`);
    }
  } finally {
    await strapi.destroy();
  }
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
