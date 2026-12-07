"use client";

import { useState } from "react";
import { fallbackUltrakorQuestions } from "@/content/ultrakor-questions-fallback";

import { ContactActionIcon } from "@drkav/ui";
import { administratorContact } from "@/components/site-header/header-config";

type QuestionBlock = {
  heading?: string;
  paragraphs?: readonly string[];
  bullets?: readonly string[];
};

type QuestionItem = {
  title: string;
  blocks: readonly QuestionBlock[];
};


const contactLinks = [
  { href: administratorContact.whatsappHref, kind: "whatsapp" as const, label: "WhatsApp" },
  { href: administratorContact.telegramHref, kind: "telegram" as const, label: "Telegram" },
  { href: administratorContact.maxHref, kind: "max" as const, label: "MAX" },
];

function QuestionContent({ blocks }: { blocks: readonly QuestionBlock[] }) {
  return (
    <div className="ultrakor-accordion__content-inner">
      {blocks.map((block, index) => (
        <div className="ultrakor-questions__block" key={block.heading ?? `question-block-${index}`}>
          {block.heading ? <h3 className="ultrakor-accordion__subheading">{block.heading}</h3> : null}
          {block.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          {block.bullets ? (
            <ul>
              {block.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
            </ul>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function UltrakorQuestions({ items = fallbackUltrakorQuestions, heading = "Ответы на популярные вопросы" }: { items?: readonly QuestionItem[]; heading?: string }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section aria-labelledby="ultrakor-questions-title" className="ultrakor__section ultrakor-questions" id="ask">
      <div className="ultrakor__inner">
        <h2 className="ultrakor__heading" id="ultrakor-questions-title">{heading}</h2>
        <div className="ultrakor-pricing__offers ultrakor-questions__offers">
          {items.map((item, index) => {
            const open = openIndex === index;
            const contentId = `ultrakor-question-content-${index}`;

            return (
              <section className={`ultrakor-pricing__offer${open ? " is-open" : ""}`} key={item.title}>
                <button aria-controls={contentId} aria-expanded={open} onClick={() => setOpenIndex(open ? null : index)} type="button">
                  <span>{item.title}</span>
                  <span aria-hidden="true">+</span>
                </button>
                <div aria-hidden={!open} className="ultrakor-pricing__offer-content" id={contentId}>
                  <QuestionContent blocks={item.blocks} />
                </div>
              </section>
            );
          })}
        </div>

        <div className="ultrakor-questions__cta" id="ultrakor-assistant">
          <h3 className="ultrakor__heading">Остались вопросы?</h3>
          <p>Вы можете связаться с ассистентом и получить ответ на любой вопрос по процедуре</p>
          <div className="ultrakor-questions__cta-actions">
            {contactLinks.map((contact) => (
              <a className="ultrakor__button ultrakor__button--solid" href={contact.href} key={contact.kind} rel="noreferrer" target="_blank">
                <span className="ultrakor-questions__cta-icon"><ContactActionIcon kind={contact.kind} /></span>
                <span>{contact.label}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
