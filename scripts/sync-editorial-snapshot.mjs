import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const conditionDates = JSON.parse(fs.readFileSync(path.join(root, 'apps/cms/seed/v1/condition-dates.json'), 'utf8'));
const mediaDates = JSON.parse(fs.readFileSync(path.join(root, 'apps/cms/seed/v1/media-dates.json'), 'utf8'));
const snapshotPath = path.join(root, 'apps/web/src/content/cms-snapshot.json');
const snapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
if (snapshot.priceCatalog) snapshot.priceCatalog.revision = 2;

for (const article of [...(snapshot.conditionIndex?.articles || []), ...Object.values(snapshot.conditionArticlesBySlug || {})]) {
  if (conditionDates[article.slug]) article.date = conditionDates[article.slug];
}
snapshot.conditionIndex?.articles.sort((left, right) => (right.date || '').localeCompare(left.date || ''));
for (const publication of [...(snapshot.mediaPublicationIndex?.publications || []), ...Object.values(snapshot.mediaPublicationsBySlug || {})]) {
  const date = mediaDates[String(publication.sourceUrl).split('/').pop()];
  if (date) publication.date = date;
}
snapshot.mediaPublicationIndex?.publications.sort((left, right) => (right.date || '').localeCompare(left.date || ''));
for (const operation of Object.values(snapshot.operationsByPath || {})) delete operation.heroDescription;
snapshot.generatedAt = new Date().toISOString();
fs.writeFileSync(snapshotPath, `${JSON.stringify(snapshot, null, 2)}\n`);

const operationDirectory = path.join(root, 'apps/cms/src/seed-data/operations');
for (const filename of fs.readdirSync(operationDirectory).filter(name => /^\d.*\.json$/.test(name))) {
  const filepath = path.join(operationDirectory, filename);
  const source = JSON.parse(fs.readFileSync(filepath, 'utf8'));
  delete source.heroDescription;
  fs.writeFileSync(filepath, `${JSON.stringify(source, null, 2)}\n`);
}
console.log(`Editorial snapshot updated; ${Object.keys(conditionDates).length} archive condition dates.`);
