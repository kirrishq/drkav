'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const UID = 'api::site-setting.site-setting';
const MAX_HREF = 'https://max.ru/u/f9LHodD0cOKGaF8JxD7VY4MRjdygcrILNNpnW4Cn4GsfhNaKrfRPvZtRsT8';
const MESSAGE = encodeURIComponent('Здравствуйте, Ольга! Пишу с сайта drkav.ru. Есть вопрос:');
const TELEGRAM_HREF = `https://t.me/+79256255510?text=${MESSAGE}`;
const WHATSAPP_HREF = `https://wa.me/79256255510?text=${MESSAGE}`;

async function run() {
  const strapi = await createStrapi(await compileStrapi()).load();

  try {
    const current = await strapi.documents(UID).findFirst({ populate: { contact: '*' } });
    if (!current) throw new Error('Site settings were not found in CMS.');

    const contact = current.contact || {};
    const result = await strapi.documents(UID).update({
      documentId: current.documentId,
      data: {
        contact: {
          clinicPhone: contact.clinicPhone,
          clinicPhoneHref: contact.clinicPhoneHref,
          clinicAddress: contact.clinicAddress,
          clinicDescriptor: contact.clinicDescriptor,
          administratorPhone: contact.administratorPhone,
          administratorPhoneHref: contact.administratorPhoneHref,
          maxHref: MAX_HREF,
          telegramHref: TELEGRAM_HREF,
          whatsappHref: WHATSAPP_HREF,
          emailHref: contact.emailHref,
          emailLabel: contact.emailLabel,
          footerEmailHref: contact.footerEmailHref,
          footerEmailLabel: contact.footerEmailLabel,
          footerWhatsappHref: contact.footerWhatsappHref,
          footerWhatsappLabel: contact.footerWhatsappLabel,
          administratorHours: contact.administratorHours,
        },
      },
    });

    const verified = await strapi.documents(UID).findOne({
      documentId: result.documentId,
      populate: { contact: '*' },
    });
    const updatedContact = verified?.contact || {};
    if (
      updatedContact.maxHref !== MAX_HREF ||
      updatedContact.telegramHref !== TELEGRAM_HREF ||
      updatedContact.whatsappHref !== WHATSAPP_HREF
    ) {
      throw new Error('Contact links verification failed.');
    }

    strapi.log.info('CONTACT_LINKS_COMPLETE');
  } finally {
    await new Promise((resolve) => setTimeout(resolve, 750));
    await strapi.destroy();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
