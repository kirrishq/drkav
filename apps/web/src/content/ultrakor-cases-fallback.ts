import type { UltrakorCase } from "@drkav/content-contracts";

/**
 * Keeps the published Ultrakor page usable while the CMS is unavailable or
 * before the three initial cases have been entered there.
 */
export const fallbackUltrakorCases: readonly UltrakorCase[] = [1, 2, 3].map((caseId) => ({
  slug: `ultrakor-case-${caseId}`,
  title: `Ультракор — кейс ${caseId}`,
  description: "Фотографии до и после мужской липоскульптуры.",
  beforeImage: {
    url: `/images/ultrakor/results/case_${caseId}_before.webp`,
    alternativeText: `Результат мужской атлетизации, кейс ${caseId}: до операции`,
  },
  afterImage: {
    url: `/images/ultrakor/results/case_${caseId}_after.webp`,
    alternativeText: `Результат мужской атлетизации, кейс ${caseId}: после операции`,
  },
  beforeVideo: `/videos/ultrakor/results/case_${caseId}_before.mp4`,
  afterVideo: `/videos/ultrakor/results/case_${caseId}_after.mp4`,
}));
