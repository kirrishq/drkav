import type { RichTextInline, StaticPageCardGridSection, StaticPageContent } from "@drkav/content-contracts";
import { formatRussianText } from "@drkav/ui";

function inlineText(value: RichTextInline): string {
  if (value.type === "link") {
    return value.children.map((child) => child.text).join("");
  }

  return value.text;
}

export function getRichTextParagraphs(
  page: StaticPageContent | null,
  sectionKey: string,
): readonly string[] {
  const section = page?.contentSections.find(
    (candidate) => candidate.type === "rich-text" && candidate.sectionKey === sectionKey,
  );

  if (!section || section.type !== "rich-text") {
    return [];
  }

  return section.body.flatMap((block) => {
    if (block.type !== "paragraph") {
      return [];
    }

    const text = formatRussianText(block.children.map(inlineText).join("").trim());
    return text ? [text] : [];
  });
}

export function getCardGridItems(
  page: StaticPageContent | null,
  sectionKey: string,
) {
  return getCardGridSection(page, sectionKey)?.cards ?? [];
}

export function getCardGridSection(
  page: StaticPageContent | null,
  sectionKey: string,
): StaticPageCardGridSection | undefined {
  const section = page?.contentSections.find(
    (candidate) => candidate.type === "card-grid" && candidate.sectionKey === sectionKey,
  );

  return section?.type === "card-grid" ? section : undefined;
}
