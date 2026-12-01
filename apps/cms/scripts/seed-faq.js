/* eslint-disable @typescript-eslint/no-require-imports */
const { compileStrapi, createStrapi } = require("@strapi/strapi");

const STATIC_PAGE_UID = "api::static-page.static-page";

async function run() {
  const { staticPages } = await import("../seed/v1/data.mjs");
  const faq = staticPages.find((page) => page.pageKey === "faq");

  if (!faq) {
    throw new Error("FAQ seed page is missing.");
  }

  const pageData = Object.fromEntries(
    Object.entries(faq).filter(([key]) => key !== "sharedSectionKeys"),
  );
  const context = await compileStrapi();
  const strapi = await createStrapi(context).load();

  try {
    const existing = await strapi.documents(STATIC_PAGE_UID).findFirst({
      filters: { pageKey: { $eq: "faq" } },
      status: "draft",
    });

    const result = existing
      ? await strapi.documents(STATIC_PAGE_UID).update({
        documentId: existing.documentId,
        data: pageData,
        status: "draft",
      })
      : await strapi.documents(STATIC_PAGE_UID).create({
        data: pageData,
        status: "draft",
      });

    await strapi.documents(STATIC_PAGE_UID).publish({
      documentId: result.documentId,
    });

    strapi.log.info(`${existing ? "Updated" : "Created"} and published FAQ page: faq.`);
  } finally {
    await new Promise((resolve) => setTimeout(resolve, 750));
    await strapi.destroy();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
