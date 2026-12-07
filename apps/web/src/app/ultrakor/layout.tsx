import type { Metadata } from "next";

import "@/styles/ultrakor.css";
import { UltrakorAtmosphere } from "@/components/ultrakor-atmosphere";
import { UltrakorBackToTop } from "@/components/ultrakor-back-to-top";
import { UltrakorHeader } from "@/components/ultrakor-header";
import { UltrakorFooter } from "@/components/ultrakor-footer";
import { UltrakorScrollReveal } from "@/components/ultrakor-scroll-reveal";

export const metadata: Metadata = {
  title: "ULTRAKOR — мужская атлетизация",
  description: "Мужская атлетизация и хирургическая коррекция тела с Артёмом Коробовым.",
};

import { UltrakorQuestionProvider } from "@/components/ultrakor-question-dialog";
import { getSiteNavigation } from "@/content/site-navigation";
import { createContactActions } from "@/components/site-header/contact-actions";

export default async function UltrakorLayout({ children, detail }: Readonly<{ children: React.ReactNode; detail: React.ReactNode }>) {
  const navigation = await getSiteNavigation();
  return <UltrakorQuestionProvider actions={createContactActions(navigation.contact)}><div className="ultrakor"><UltrakorScrollReveal /><UltrakorAtmosphere /><UltrakorHeader />{children}<UltrakorFooter />{detail}<UltrakorBackToTop /></div></UltrakorQuestionProvider>;
}
