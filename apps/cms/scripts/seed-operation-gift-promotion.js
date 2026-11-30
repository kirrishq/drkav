/* eslint-disable @typescript-eslint/no-require-imports */
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const uid = 'api::promotion.promotion';
const title = 'Операция в подарок';
const cardDescription = 'Оперируйтесь у доктора Коробова и получите в подарок процедуру стоимостью до 350 000 ₽ — липофилинг рук или интимную пластику на выбор. Предложение действует ограниченное время.';
const paragraph = (text) => ({ type: 'paragraph', children: [{ type: 'text', text }] });

async function run() {
  const context = await compileStrapi();
  const strapi = await createStrapi(context).load();
  try {
    const data = {
      title,
      cardDescription,
      content: [
        paragraph(cardDescription),
        paragraph('Имеются противопоказания. Необходима консультация специалиста.'),
      ],
      href: '/akcii/operatsiya-v-podarok',
      isActive: true,
    };
    const existing = await strapi.documents(uid).findFirst({ filters: { title: { $eq: title } }, status: 'draft' });
    const result = existing
      ? await strapi.documents(uid).update({ documentId: existing.documentId, data, status: 'draft' })
      : await strapi.documents(uid).create({ data, status: 'draft' });
    await strapi.documents(uid).publish({ documentId: result.documentId });
    strapi.log.info(`Published promotion: ${title}`);
  } finally {
    await strapi.destroy();
  }
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
