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
    return section;
  });
}

module.exports = { listBody, normalizeOperationSections, removeApprovedDuplicates, normalizeSteps };
