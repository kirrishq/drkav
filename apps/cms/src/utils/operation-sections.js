'use strict';

// One editor for prose and lists; keep dedicated prices, media and process steps.
function listBody(section) {
  const items = (section.items || [])
    .map((item, index) => ({ item, index }))
    .sort((a, b) => (a.item.sortOrder ?? a.index) - (b.item.sortOrder ?? b.index))
    .map(({ item }) => ({
    type: 'list-item',
    children: [
      ...(item.title ? [{ type: 'text', text: item.title, bold: true }, { type: 'text', text: ' ' }] : []),
      { type: 'text', text: item.text || '' },
    ],
  }));
  return [...(section.intro || []), ...(items.length ? [{ type: 'list', format: 'unordered', children: items }] : []), ...(section.outro || [])];
}


// Only these two editorially approved copies may be removed. Keep the original
// paragraph in its relevant section and require a word-for-word duplicate.
function removeApprovedDuplicates(sections) {
  const rules = [
    { keep: 'Как проходит операция и восстановление', remove: 'От чего зависит цена и сколько может стоить процедура', prefix: 'После операции женщина находится под наблюдением медицинского персонала' },
    { keep: 'Рассмотрим подробнее, когда рекомендуется RF-лифтинг живота:', remove: 'Преимущества RF-лифтинга живота', prefix: 'Каждое из этих показаний оценивается индивидуально.' },
  ];
  const text = node => Array.isArray(node) ? node.map(text).join('') : node && typeof node === 'object' ? (node.text ?? text(node.children || [])) : '';
  return sections.map(section => {
    const rule = rules.find(item => item.remove === section.heading);
    if (!rule || !Array.isArray(section.body)) return section;
    const originals = sections.filter(item => item.heading === rule.keep).flatMap(item => item.body || [])
      .filter(block => block.type === 'paragraph').map(text);
    return { ...section, body: section.body.filter(block => block.type !== 'paragraph' || !text(block).startsWith(rule.prefix) || !originals.includes(text(block))) };
  });
}

function normalizeSteps(steps) {
  return steps.map(source => {
    const step = { ...source, title: source.title.replace(/^[\s*]*\d{1,2}[\s*.)—–:-]+(?=\S)/u, '') };
    delete step.sortOrder;
    return step;
  });
}

const CHECKMARK_PATTERN = /[✓✔☑☒✅☐]/gu;

function normalizeCheckmarkLists(body) {
  if (!Array.isArray(body)) return body;

  return body.flatMap(block => {
    if (block?.type !== 'paragraph' || !Array.isArray(block.children)) return [block];
    const text = block.children
      .filter(child => child?.type === 'text')
      .map(child => child.text || '')
      .join('');
    if (!CHECKMARK_PATTERN.test(text)) {
      CHECKMARK_PATTERN.lastIndex = 0;
      return [block];
    }

    const items = text
      .split(CHECKMARK_PATTERN)
      .map(item => item.trim())
      .filter(Boolean)
      .map(item => ({ type: 'list-item', children: [{ type: 'text', text: item }] }));
    CHECKMARK_PATTERN.lastIndex = 0;
    return items.length ? [{ type: 'list', format: 'unordered', children: items }] : [block];
  });
}

const dreamBodyStepDescriptions = {
  Консультация: 'На первичной консультации пластический хирург проводит беседу с пациентом и изучает его медицинскую историю, а также выясняет его пожелания и ожидания от операции. Составляется и направляется пациенту консультационный лист, который включает план операции, рекомендации и стоимость. Стоимость операции, указанная в Консультационном листе, фиксируется и остается неизменной в течение 3 месяцев с даты консультации.',
  Обследование: 'После консультации пациент выбирает и бронирует дату операции. Бронирование даты происходит без предоплаты. Назначаются необходимые обследования, такие как анализы крови и мочи, УЗИ и КТ-сканирование, чтобы убедиться в его готовности к операции. Личный ассистент ведет пациента и помогает на всех этапах Вы можете пройти предоперационное обследование в любой клинике или лаборатории, где вам удобно. За 5 дней до операции необходимо выслать личному ассистенту полный комплект результатов анализов и исследований для оценки доктором.',
  Операция: 'Необходимо приехать в клинику за 2 часа до начала операции. Точное время прибытия сообщит личный ассистент. На рецепшен оформляются все необходимые документы, производится оплата, выдается договор и чек. Важно! Возьмите с собой паспорт и оригиналы результатов предоперационного обследования и анализов с печатями. Операция проводится с использованием современных методов и оборудования, согласно плану лечения. Оставьте личному ассистенту контакт человека, кому мы можем сообщить о завершении операции. Личный ассистент свяжется и успокоит близких. Выписка из стационара происходит на 2 или 3 сутки, в зависимости от объема операции и самочувствия пациента.',
  Реабилитация: 'После операции пациенту рекомендуется регулярно посещать пластического хирурга для контроля за реабилитацией. Личный ассистент подберет удобное время для визита, или напомнит выслать фото для доктора. Иногородним пациентам необходимо оставаться в Москве 3-5 дней с момента выписки из клиники, за это время происходит снятие дренажей и швов, стабилизируется состояние. После выписки пациент может связываться с доктором напрямую по экстренным вопросам в любое время. Вы можете обратиться к нам за документами для оформления налогового вычета за операцию, предупредите нас об этом заранее!',
};

function updateDreamBodySteps(sections) {
  return sections.map(section => {
    if (section.heading !== '5 шагов к телу мечты' || !Array.isArray(section.steps)) return section;
    return {
      ...section,
      steps: section.steps.map(step => dreamBodyStepDescriptions[step.title]
        ? { ...step, description: dreamBodyStepDescriptions[step.title] }
        : step),
    };
  });
}

function normalizeOperationSections(sections) {
  return removeApprovedDuplicates(sections).map((source, index) => {
    const section = { ...source, sectionKey: String(index + 1).padStart(2, '0') };
    if (['operation.list-section', 'operation.checklist-section'].includes(source.__component)) {
      // IDs belong to a component table: never reuse a list ID for rich text.
      delete section.id;
      section.__component = 'operation.rich-text-section';
      section.body = listBody(source);
      delete section.items;
      delete section.intro;
      delete section.outro;
    }
    if (section.__component === 'operation.steps-section') section.steps = normalizeSteps(section.steps || []);
    if (section.__component === 'operation.rich-text-section') section.body = normalizeCheckmarkLists(section.body || []);
    return section;
  });
}

module.exports = {
  dreamBodyStepDescriptions,
  listBody,
  normalizeOperationSections,
  removeApprovedDuplicates,
  normalizeSteps,
  normalizeCheckmarkLists,
  updateDreamBodySteps,
};
