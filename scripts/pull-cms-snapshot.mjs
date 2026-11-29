import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const siteUrl = process.env.CMS_SNAPSHOT_URL ?? process.env.SITE_URL;
const secret = process.env.CMS_SNAPSHOT_SECRET;

if (!siteUrl) {
  throw new Error("CMS_SNAPSHOT_URL or SITE_URL is required.");
}

if (!secret) {
  throw new Error("CMS_SNAPSHOT_SECRET is required.");
}

const endpoint = new URL("/api/admin/cms-snapshot", siteUrl);
const response = await fetch(endpoint, {
  headers: { "x-cms-snapshot-secret": secret },
});

if (!response.ok) {
  throw new Error(`CMS snapshot request failed with HTTP ${response.status}.`);
}

const snapshot = await response.json();

if (snapshot?.version !== 1 || typeof snapshot.generatedAt !== "string") {
  throw new Error("CMS snapshot has an unsupported format.");
}

const outputPath = resolve("apps/web/src/content/cms-snapshot.json");
const temporaryPath = `${outputPath}.tmp`;

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(temporaryPath, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
await rename(temporaryPath, outputPath);

console.log(`CMS snapshot saved to ${outputPath} (${snapshot.generatedAt}).`);

