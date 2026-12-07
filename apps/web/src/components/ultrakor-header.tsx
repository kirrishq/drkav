"use client";

import { ConsultationTrigger } from "@drkav/ui";
import Image from "next/image";
import { useRef, useState } from "react";

import { UltrakorQuestionTrigger } from "@/components/ultrakor-question-dialog";
import { SocialIcon } from "@/components/social-icon";
import { socialLinks } from "@/components/site-header/header-config";

const sectionLinks = [
  { href: "/ultrakor#ultrakor-title", label: "О процедуре" },
  { href: "/ultrakor#ultrakor-results-title", label: "До/после" },
  { href: "/ultrakor#ultrakor-process", label: "Как работает" },
  { href: "/ultrakor#ultrakor-indications-title", label: "Показания" },
  { href: "/ultrakor#ultrakor-portfolio-title", label: "Примеры результатов" },
  { href: "/ultrakor#ultrakor-doctor-title", label: "О докторе" },
  { href: "/ultrakor#ultrakor-safety-title", label: "Безопасность" },
  { href: "/ultrakor#ultrakor-pricing-title", label: "Стоимость" },
  { href: "/ultrakor#contact", label: "Консультация" },
  { href: "/ultrakor#ultrakor-knowledge-title", label: "Что важно знать" },
  { href: "/ultrakor#ultrakor-questions-title", label: "Вопросы и ответы" },
] as const;

const socialKinds = ["vk", "instagram", "telegram", "youtube"] as const;

function HeaderSocials() {
  return (
    <div className="ultrakor-header__socials" aria-label="Социальные сети">
      {socialKinds.map((kind) => {
        const link = socialLinks.find((item) => item.kind === kind);
        return link && (
          <a aria-label={link.label} data-social={kind} href={link.href} key={kind} rel="noreferrer" target="_blank">
            <SocialIcon kind={kind} />
          </a>
        );
      })}
    </div>
  );
}

export function UltrakorHeader() {
  const menu = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const openMenu = () => {
    menu.current?.showModal();
    requestAnimationFrame(() => requestAnimationFrame(() => setIsOpen(true)));
  };
  const closeMenu = () => setIsOpen(false);
  const closeImmediately = () => { setIsOpen(false); menu.current?.close(); };

  return (
    <header className="ultrakor-header">
      <HeaderSocials />
      <div className="ultrakor-header__actions">
        <ConsultationTrigger className="ultrakor-header__text-action">Записаться на консультацию</ConsultationTrigger>
        <UltrakorQuestionTrigger className="ultrakor-header__text-action">Задать вопрос</UltrakorQuestionTrigger>
      </div>
      <button
        aria-controls="ultrakor-menu"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label="Открыть меню"
        className={`ultrakor-header__toggle${isOpen ? " is-active" : ""}`}
        type="button"
        onClick={openMenu}
      >
        <span className="ultrakor-header__burger" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>
        <svg className="ultrakor-header__ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" /></svg>
      </button>

      <dialog aria-label="Меню Ультракора" className={`ultrakor-header__menu${isOpen ? " is-open" : ""}`} id="ultrakor-menu" ref={menu}
        onCancel={event => { event.preventDefault(); closeMenu(); }}
        onTransitionEnd={event => { if (event.target === event.currentTarget && event.propertyName === "transform" && !isOpen) menu.current?.close(); }}>
        <div className="ultrakor-header__menu-visual"><Image src="/images/ultrakor/results/case_1_after.webp" alt="Результат мужской липоскульптуры: после" fill sizes="(max-width: 700px) 0px, 29vw" /></div>
        <button autoFocus aria-label="Закрыть меню" className={`ultrakor-header__toggle ultrakor-header__close${isOpen ? " is-active" : ""}`} type="button" onClick={closeMenu}>
          <span className="ultrakor-header__burger" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>
        <svg className="ultrakor-header__ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" /></svg>
        </button>
        <div className="ultrakor-header__menu-inner">
          <nav aria-label="Разделы Ультракора">
            {sectionLinks.map(({ href, label }) => <a href={href} key={href} onClick={closeImmediately}>{label}</a>)}
          </nav>
          <HeaderSocials />
          <div className="ultrakor-header__menu-actions">
            <ConsultationTrigger className="ultrakor__button ultrakor__button--dark" onClick={closeImmediately}>Записаться на консультацию</ConsultationTrigger>
            <UltrakorQuestionTrigger className="ultrakor__button ultrakor__button--dark" onClick={closeImmediately}>Задать вопрос</UltrakorQuestionTrigger>
          </div>
        </div>
      </dialog>
    </header>
  );
}
