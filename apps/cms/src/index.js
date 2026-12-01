'use strict';
/* eslint-disable @typescript-eslint/no-require-imports */

const { normalizeEditorialData } = require('./utils/editorial-data');

module.exports = {
  /**
   * An asynchronous register function that runs before
   * your application is initialized.
   *
   * This gives you an opportunity to extend code.
   */
  register({ strapi }) {
    strapi.documents.use(async (context, next) => {
      if (!context.uid.startsWith('api::') || !['create', 'update'].includes(context.action) || !context.params.data) return next();
      const schema = strapi.contentTypes[context.uid];
      const populate = Object.fromEntries(['seo', 'profileHighlightItems', 'educationItems', 'qualificationItems', 'awardItems', 'associationItems', 'journalArticleItems', 'thesisItems', 'ratingItems'].filter(key => schema.attributes[key]).map(key => [key, true]));
      if (schema.attributes.seo) populate.seo = { populate:{shareImage:true} };
      const existing = context.params.documentId
        ? await strapi.documents(context.uid).findOne({ documentId: context.params.documentId, status: 'draft', populate })
        : null;
      normalizeEditorialData(context.uid, context.params.data, existing || {});
      return next();
    });
  },

  /**
   * An asynchronous bootstrap function that runs before
   * your application gets started.
   *
   * This gives you an opportunity to set up your data model,
   * run jobs, or perform some special logic.
   */
  async bootstrap({ strapi }) {
    await require('./utils/editorial-editor').configureEditorialEditor(strapi);
  },
};
