"use client";

import { useState } from "react";

import { ultrakorNavigationLinks } from "@/content/ultrakor-navigation";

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
        {ultrakorNavigationLinks.map(({ sectionHref, label }) => (
          <li className="ultrakor-anchor-nav__item" key={sectionHref}>
            <a className="ultrakor-anchor-nav__link" href={sectionHref} onClick={() => setIsOpen(false)}>{label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
