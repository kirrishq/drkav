/* eslint-disable @typescript-eslint/no-require-imports */
const { compileStrapi, createStrapi } = require('@strapi/strapi');
const {
  ensureUltrakorCardImage,
  ultrakorCardZoneSlugs,
} = require('../src/utils/ultrakor-card-assets');

const uid = 'api::ultrakor-operation.ultrakor-operation';

async function findOperation(strapi, zoneSlug, status) {
  return strapi.documents(uid).findFirst({
    filters: { zoneSlug: { $eq: zoneSlug } },
    status,
  });
}

async function run() {
  const appContext = await compileStrapi();
  const strapi = await createStrapi(appContext).load();

  try {
    const records = await Promise.all(ultrakorCardZoneSlugs.map(async (zoneSlug) => {
      const [draft, published] = await Promise.all([
        findOperation(strapi, zoneSlug, 'draft'),
        findOperation(strapi, zoneSlug, 'published'),
      ]);
      if (!draft && !published) {
        throw new Error(`Ultrakor operation not found in CMS: ${zoneSlug}`);
      }
      return { zoneSlug, draft, published };
    }));

    for (const { zoneSlug, draft, published } of records) {
      const heroImage = await ensureUltrakorCardImage(strapi, zoneSlug);

      // Update each stored version's media relation without publishing an unfinished draft.
      for (const version of [draft, published].filter(Boolean)) {
        await strapi.db.query(uid).update({
          where: { id: version.id },
          data: { heroImage },
        });
      }

      strapi.log.info(`Synced CMS pricing card image: ${zoneSlug}`);
    }
  } finally {
    await new Promise((resolve) => setTimeout(resolve, 750));
    await strapi.destroy();
  }
}

run().catch((error) => {
  console.error(error);
  if (error?.details) console.error(JSON.stringify(error.details, null, 2));
  process.exitCode = 1;
});
