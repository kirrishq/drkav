"use client";

import { useState } from "react";

const sectionNavigation = [
  { href: "#ultrakor-results-title", label: "До/после" },
  { href: "#ultrakor-process", label: "Как работает" },
  { href: "#ultrakor-indications-title", label: "Показания" },
  { href: "#ultrakor-doctor-title", label: "О докторе" },
  { href: "#ultrakor-safety-title", label: "Безопасность" },
  { href: "#ultrakor-pricing-title", label: "Стоимость" },
  { href: "#contact", label: "Консультация" },
  { href: "#ultrakor-questions-title", label: "FAQ" },
] as const;

export function UltrakorSectionNavigation() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav aria-label="Разделы страницы Ультракор" className={`ultrakor-anchor-nav${isOpen ? " is-open" : ""}`}>
      <button
        aria-controls="ultrakor-anchor-nav-list"
        aria-expanded={isOpen}
        className="ultrakor-anchor-nav__toggle"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <span>{isOpen ? "Свернуть" : "Навигация по разделам"}</span>
        <span aria-hidden="true">{isOpen ? "↑" : "↓"}</span>
      </button>
      <ul className="ultrakor-anchor-nav__list" id="ultrakor-anchor-nav-list">
        {sectionNavigation.map(({ href, label }) => (
          <li className="ultrakor-anchor-nav__item" key={href}>
            <a className="ultrakor-anchor-nav__link" href={href} onClick={() => setIsOpen(false)}>{label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
