'use strict';
/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { normalizeOperationSections } = require('../src/utils/operation-sections');

test('converts lists without losing titles, introductions or conclusions, and never reuses a component ID', () => {
  const paragraph = text => ({ type: 'paragraph', children: [{ type: 'text', text }] });
  const sections = normalizeOperationSections([
    { __component: 'operation.checklist-section', id: 8, sectionKey: 'old', heading: 'Подготовка', intro: [paragraph('Вступление')], items: [{ title: 'Анализы', text: 'Пройти обследование' }], outro: [paragraph('Заключение')], showInPageNavigation: true },
    { __component: 'operation.video', id: 12, sectionKey: 'video', mp4: { id: 40 }, poster: { id: 41 } },
  ]);
  assert.deepEqual(sections[0], {
    __component: 'operation.rich-text-section', sectionKey: '01', heading: 'Подготовка', showInPageNavigation: true,
    body: [paragraph('Вступление'), { type: 'list', format: 'unordered', children: [{ type: 'list-item', children: [{ type: 'text', text: 'Анализы', bold: true }, { type: 'text', text: ' ' }, { type: 'text', text: 'Пройти обследование' }] }] }, paragraph('Заключение')],
  });
  assert.deepEqual(sections[1], { __component: 'operation.video', id: 12, sectionKey: '02', mp4: { id: 40 }, poster: { id: 41 } });
  assert.deepEqual(normalizeOperationSections(sections), sections);
});

test('honors the legacy item order before removing manual-order fields', () => {
  const [section] = normalizeOperationSections([{ __component: 'operation.list-section', items: [{ text: 'Второй', sortOrder: 20 }, { text: 'Первый', sortOrder: 10 }] }]);
  assert.deepEqual(section.body[0].children.map(item => item.children[0].text), ['Первый', 'Второй']);
});

test('removes only the approved identical copy and retains the paragraph in its relevant section', () => {
  const { removeApprovedDuplicates } = require('../src/utils/operation-sections');
  const paragraph = text => ({ type: 'paragraph', children: [{ type: 'text', text }] });
  for (const [keep, remove, text] of [
    ['Как проходит операция и восстановление', 'От чего зависит цена и сколько может стоить процедура', 'После операции женщина находится под наблюдением медицинского персонала.'],
    ['Рассмотрим подробнее, когда рекомендуется RF-лифтинг живота:', 'Преимущества RF-лифтинга живота', 'Каждое из этих показаний оценивается индивидуально.'],
  ]) {
    const source = [{ heading: keep, body: [paragraph(text)] }, { heading: remove, body: [paragraph('Другой текст'), paragraph(text)] }];
    const result = removeApprovedDuplicates(source);
    assert.deepEqual(result[0], source[0]);
    assert.deepEqual(result[1].body, [paragraph('Другой текст')]);
    assert.deepEqual(removeApprovedDuplicates([source[1]]), [source[1]]);
    const different = [{ heading: keep, body: [paragraph(text + ' Иное продолжение.')] }, source[1]];
    assert.deepEqual(removeApprovedDuplicates(different), different);
    assert.deepEqual(removeApprovedDuplicates(result), result);
  }
});

test('removes redundant step numbers and sortOrder while preserving descriptions and CMS array order', () => {
  const { normalizeSteps } = require('../src/utils/operation-sections');
  const result = normalizeSteps([
    { title: '**02** Обследование', description: 'Полный текст обследования.', sortOrder: 20 },
    { title: '01 Консультация', description: 'Полный текст консультации.', sortOrder: 10 },
    { title: '3D-моделирование', description: 'Описание без изменений.' },
  ]);
  assert.deepEqual(result, [
    { title: 'Обследование', description: 'Полный текст обследования.' },
    { title: 'Консультация', description: 'Полный текст консультации.' },
    { title: '3D-моделирование', description: 'Описание без изменений.' },
  ]);
  assert.deepEqual(normalizeSteps(result), result);
});

test('converts checkmark paragraphs into unordered rich-text lists without changing copy', () => {
  const { normalizeCheckmarkLists } = require('../src/utils/operation-sections');
  const result = normalizeCheckmarkLists([
    { type: 'paragraph', children: [{ type: 'text', text: '✓ Первый пункт ✓ Второй пункт' }] },
    { type: 'paragraph', children: [{ type: 'text', text: 'Обычный абзац' }] },
  ]);
  assert.deepEqual(result, [
    {
      type: 'list',
      format: 'unordered',
      children: [
        { type: 'list-item', children: [{ type: 'text', text: 'Первый пункт' }] },
        { type: 'list-item', children: [{ type: 'text', text: 'Второй пункт' }] },
      ],
    },
    { type: 'paragraph', children: [{ type: 'text', text: 'Обычный абзац' }] },
  ]);
  assert.deepEqual(normalizeCheckmarkLists(result), result);
});

test('updates only the first four dream-body steps and preserves the result step', () => {
  const { updateDreamBodySteps, dreamBodyStepDescriptions } = require('../src/utils/operation-sections');
  const source = [{
    heading: '5 шагов к телу мечты',
    steps: [
      { title: 'Консультация', description: 'старый текст' },
      { title: 'Обследование', description: 'старый текст' },
      { title: 'Операция', description: 'старый текст' },
      { title: 'Реабилитация', description: 'старый текст' },
      { title: 'Результат', description: 'результат без изменений' },
    ],
  }];
  const result = updateDreamBodySteps(source);
  assert.deepEqual(result[0].steps.slice(0, 4).map(step => step.description), Object.values(dreamBodyStepDescriptions));
  assert.equal(result[0].steps[4].description, 'результат без изменений');
  assert.equal(source[0].steps[0].description, 'старый текст');
});
