'use strict';

const labels = {
  title:'Название', heading:'Заголовок', publicName:'Название услуги', date:'Дата для сортировки',
  profileHeading:'Заголовок профиля', profileLead:'Вступление',
  profileHighlightItems:'Главное о докторе', educationItems:'Образование', qualificationItems:'Повышение квалификации',
  awardItems:'Награды', associationItems:'Ассоциации', journalArticleItems:'Научные статьи', thesisItems:'Тезисы', ratingItems:'Оценки',
  publicationType:'Тип публикации', externalUrl:'Ссылка на публикацию', sourceName:'Название издания',
  linkLabel:'Текст ссылки', image:'Обложка карточки',
  prices:'Цены на этой странице', entries:'Позиции раздела прайса', operations:'Страницы операций',
  ultrakorOperations:'Страницы атлетизации Ultrakor', catalogSections:'Разделы общего прайса',
  mp4:'Видео MP4', video:'Видео MP4', webm:'Видео WebM (необязательно)',
  beforeWebm:'Видео до — WebM (необязательно)', afterWebm:'Видео после — WebM (необязательно)',
  seo:'SEO — ручные переопределения', sharedSections:'Готовые общие блоки', contentSections:'Содержимое страницы',
};

async function configureEditorialEditor(strapi) {
  const service = strapi.plugin('content-manager').service('content-types');
  for (const [uid, model] of Object.entries(strapi.contentTypes)) {
    if (!uid.startsWith('api::')) continue;
    const config = await service.findConfiguration(model);
    if (!config?.metadatas) continue;
    const hidden = new Set(Object.entries(model.attributes).filter(([, attribute]) => attribute.pluginOptions?.['content-manager']?.visible === false).map(([field]) => field));
    for (const [field, metadata] of Object.entries(config.metadatas)) {
      if (hidden.has(field)) metadata.edit = { ...metadata.edit, visible: false, editable: false };
      if (labels[field]) {
        metadata.edit = { ...metadata.edit, label: labels[field] };
        metadata.list = { ...metadata.list, label: labels[field] };
      }
    }
    if (config.layouts?.edit) config.layouts.edit = config.layouts.edit.map(row => row.filter(field => !hidden.has(field.name))).filter(row => row.length);
    if (config.layouts?.list) config.layouts.list = config.layouts.list.filter(field => !hidden.has(typeof field === 'string' ? field : field.name));
    const mainField = ['publicName','title','heading','profileHeading','name','sectionKey'].find(field => model.attributes[field]);
    if (mainField) config.settings.mainField = mainField;
    if (model.attributes.date) Object.assign(config.settings, { defaultSortBy:'date', defaultSortOrder:'DESC' });
    await service.updateConfiguration(model, config);
  }
}

module.exports = { configureEditorialEditor };
