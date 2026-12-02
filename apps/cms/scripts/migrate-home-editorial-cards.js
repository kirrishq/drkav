'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const STATIC_PAGE_UID = 'api::static-page.static-page';
const MEDIA_PROJECT_UID = 'api::media-project-video.media-project-video';

function mediaId(value) {
  if (!value) return null;
  if (value.data) return mediaId(value.data);
  return value.id ?? null;
}

async function findOrUploadImage(strapi, { filepath, names, alternativeText }) {
  for (const name of names) {
    const existing = await strapi.db.query('plugin::upload.file').findOne({ where: { name } });
    if (existing) return existing.id;
  }

  fs.accessSync(filepath, fs.constants.R_OK);
  const name = names[0];
  const [uploaded] = await strapi.plugin('upload').service('upload').upload({
    data: { fileInfo: { name, alternativeText } },
    files: {
      path: filepath,
      filepath,
      name,
      mimetype: 'image/png',
      type: 'image/png',
      size: fs.statSync(filepath).size,
    },
  });

  if (!uploaded) throw new Error(`Image upload failed: ${filepath}`);
  return uploaded.id;
}

async function run() {
  const strapi = await createStrapi(await compileStrapi()).load();
  try {
    const homeDraft = await strapi.documents(STATIC_PAGE_UID).findFirst({
      filters: { pageKey: { $eq: 'home' } },
      status: 'draft',
      populate: { contentSections: { populate: '*' } },
    });
    const homePublished = await strapi.documents(STATIC_PAGE_UID).findFirst({
      filters: { pageKey: { $eq: 'home' } },
      status: 'published',
      populate: { contentSections: { populate: '*' } },
    });
    const home = homeDraft || homePublished;
    if (!home) throw new Error('Static page home was not found in CMS.');

    const sobchak = await strapi.documents(MEDIA_PROJECT_UID).findFirst({
      filters: { description: { $containsi: 'Собчак' } },
      status: 'published',
      populate: '*',
    });
    if (!sobchak) throw new Error('Published Sobchak media project was not found in CMS. Seed it first.');

    const publicRoot = path.resolve(__dirname, '../../web/public');
    const neschoolImage = await findOrUploadImage(strapi, {
      filepath: path.join(publicRoot, 'images/education/neschool.png'),
      names: ['neschool.png', 'home-editorial-neschool.png'],
      alternativeText: 'Пластический хирург во время операции',
    });
    const bookImage = await findOrUploadImage(strapi, {
      filepath: path.join(publicRoot, 'images/book/book-mockup.png'),
      names: ['book-mockup.png', 'home-editorial-book.png'],
      alternativeText: 'Книга «Боль двенадцати женщин» в руках',
    });

    const sobchakPoster = mediaId(sobchak.poster);
    const sobchakMp4 = mediaId(sobchak.mp4);
    const sobchakWebm = mediaId(sobchak.webm);
    if (!sobchakPoster || !sobchakMp4) throw new Error('Sobchak media project has no poster or MP4.');

    const defaultCards = [
      {
        title: 'Обучение для пластических хирургов',
        description: 'Практическое обучение: мастер-классы, стажировки, менторство и работа в операционной.',
        href: '/obo-mne/neshkola',
        linkLabel: 'Подробнее о НеШколе',
        sortOrder: 1,
        image: neschoolImage,
      },
      {
        title: '«Боль двенадцати женщин» — роман о жизни и работе пластического хирурга',
        description: 'Роман о человеческих историях, которые остаются за пределами операционной.',
        href: '/obo-mne/book',
        linkLabel: 'Подробнее о книге',
        sortOrder: 2,
        image: bookImage,
      },
      {
        title: 'Интервью Ксении Собчак',
        description: 'Интервью о липосакции, опыте звёзд и безопасности пластической хирургии.',
        href: '/obo-mne/smi',
        linkLabel: 'Смотреть интервью',
        sortOrder: 3,
        image: sobchakPoster,
        video: sobchakMp4,
        ...(sobchakWebm ? { webm: sobchakWebm } : {}),
      },
    ];

    let changed = false;
    let editorialFound = false;
    const contentSections = (home.contentSections ?? []).map((section) => {
      if (section.__component !== 'static-page.card-grid-section' || section.sectionKey !== 'editorial') return section;
      editorialFound = true;

      const sourceCards = section.cards?.length ? section.cards : defaultCards;
      if (!section.cards?.length) changed = true;
      if (!section.heading) changed = true;
      const cards = sourceCards.map((card) => {
        const next = { ...card };
        if (card.href === '/obo-mne/neshkola') {
          next.linkLabel = next.linkLabel || 'Подробнее о НеШколе';
          next.image = neschoolImage;
        } else if (card.href === '/obo-mne/book') {
          next.linkLabel = next.linkLabel || 'Подробнее о книге';
          next.image = bookImage;
        } else if (card.title?.toLocaleLowerCase('ru-RU').includes('собчак')) {
          next.linkLabel = next.linkLabel || 'Смотреть интервью';
          next.image = sobchakPoster;
          next.video = sobchakMp4;
          if (sobchakWebm) next.webm = sobchakWebm;
        }
        if (JSON.stringify(next) !== JSON.stringify(card)) changed = true;
        return next;
      });
      return { ...section, heading: section.heading || 'Ещё о докторе и его проектах', cards };
    });
    if (!editorialFound) {
      contentSections.push({
        __component: 'static-page.card-grid-section',
        sectionKey: 'editorial',
        heading: 'Ещё о докторе и его проектах',
        cards: defaultCards,
      });
      changed = true;
    }

    if (changed) {
      const updated = await strapi.documents(STATIC_PAGE_UID).update({
        documentId: home.documentId,
        data: { contentSections },
        status: 'draft',
      });
      await strapi.documents(STATIC_PAGE_UID).publish({ documentId: updated.documentId });
    }

    strapi.log.info(`HOME_EDITORIAL_CARDS_COMPLETE ${JSON.stringify({ changed, reusedSobchakVideo: true })}`);
  } finally {
    await strapi.destroy();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
