'use strict';
/* eslint-disable @typescript-eslint/no-require-imports */

const { normalizeOperationSections } = require('./operation-sections');
const conditionDates = require('../../seed/v1/condition-dates.json');

const profileFields = {
  profileHighlights: 'profileHighlightItems',
  educationRecords: 'educationItems',
  qualifications: 'qualificationItems',
  awards: 'awardItems',
  associations: 'associationItems',
  journalArticles: 'journalArticleItems',
  theses: 'thesisItems',
  ratings: 'ratingItems',
};

function slugify(value) {
  const alphabet = { а:'a', б:'b', в:'v', г:'g', д:'d', е:'e', ё:'yo', ж:'zh', з:'z', и:'i', й:'y', к:'k', л:'l', м:'m', н:'n', о:'o', п:'p', р:'r', с:'s', т:'t', у:'u', ф:'f', х:'h', ц:'ts', ч:'ch', ш:'sh', щ:'shch', ъ:'', ы:'y', ь:'', э:'e', ю:'yu', я:'ya' };
  return String(value || '').toLowerCase().split('').map(c => alphabet[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Old fields remain hidden during migration so an upgrade cannot discard VPS data.
function normalizeEditorialData(uid, data, existing = {}) {
  const type = uid.split('::')[1]?.split('.')[0];
  const title = data.heading || data.title || data.publicName || data.profileHeading || data.seo?.metaTitle || data.internalName || existing.heading || existing.title || existing.internalName;
  if (['operation','ultrakor-operation','static-page','builder-page','price-item','price-section','shared-section'].includes(type) && title) data.internalName = title;
  if (type === 'price-item' && !existing.key && !data.key) data.key = slugify(title);
  if (type === 'price-section' && !existing.sectionKey && !data.sectionKey) data.sectionKey = slugify(title);
  if (type === 'price-section' && !existing.documentId) data.catalogVersion = 2;
  if (['operation','ultrakor-operation'].includes(type) && !data.slug && !existing.slug) data.slug = slugify(title);
  if (['operation', 'ultrakor-operation'].includes(type)) {
    if (type === 'operation') delete data.heroDescription;
    if (Array.isArray(data.contentSections)) data.contentSections = normalizeOperationSections(data.contentSections);
  }
  if (type === 'builder-page') delete data.contentStatus;
  if (type === 'about-page' && !data.pageKey && !existing.pageKey) data.pageKey = 'about';
  if (type === 'condition-article' && data.date === undefined && !existing.date) data.date = conditionDates[data.slug || existing.slug] || null;
  if (['static-page','builder-page'].includes(type) && !data.pageKey && !existing.pageKey) data.pageKey = slugify(title);
  if (type === 'media-publication') {
    if (data.publicationType) data.isExternal = data.publicationType === 'external';
    else if (typeof data.isExternal === 'boolean') data.publicationType = data.isExternal ? 'external' : 'article';
    if (data.isExternal && !data.externalUrl) data.externalUrl = existing.externalUrl || data.sourceUrl || existing.sourceUrl;
    if (data.publicationType === 'article') data.externalUrl = null;
    data.sourceUrl ||= data.externalUrl || existing.sourceUrl || `/obo-mne/smi/${data.slug || existing.slug || slugify(title)}`;
    if (data.date) data.sourceDateLabel = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(data.date));
  }
  if (type === 'about-page') {
    for (const [legacy, field] of Object.entries(profileFields)) {
      if (data[legacy] && data[field] === undefined && !existing[field]?.length) {
        data[field] = data[legacy].map(item => typeof item === 'string' ? { text: item } : item);
      }
      if (data[field] !== undefined) data[legacy] = [];
    }
  }
  const seoTypes = ['operation','ultrakor-operation','builder-page','static-page','blog-article','condition-article','portfolio-case','media-publication'];
  if (seoTypes.includes(type) && (data.seo !== undefined || !existing.seo)) {
    const seo = { ...(existing.seo || {}), ...(data.seo || {}) };
    delete seo.id;
    delete seo.documentId;
    if (seo.shareImage?.id) seo.shareImage = seo.shareImage.id;
    // Empty overrides use the live page fields on the frontend.
    if (!seo.metaTitle) delete seo.metaTitle;
    if (!seo.metaDescription) delete seo.metaDescription;
    seo.noIndex ??= false;
    const prefixes = { operation:'/operaczii', 'ultrakor-operation':'/ultrakor', 'blog-article':'/pacientam/blog', 'condition-article':'/pacientam/pro-bolezni', 'portfolio-case':'/pacientam/portfolio', 'media-publication':'/obo-mne/smi' };
    seo.canonicalPath ||= data.canonicalPath || existing.canonicalPath || `${prefixes[type] || ''}/${data.zoneSlug || data.slug || existing.slug || data.pageKey || existing.pageKey || slugify(title)}`;
    data.seo = seo;
  }
  if (['operation','ultrakor-operation','builder-page'].includes(type)) {
    data.canonicalPath = data.seo?.canonicalPath || existing.seo?.canonicalPath || data.canonicalPath || existing.canonicalPath;
  }
  return data;
}

module.exports = { profileFields, normalizeEditorialData, slugify };
