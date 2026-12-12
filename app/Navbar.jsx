"use client";

import { useEffect, useState } from "react";

const navTabs = [
  { name: "About", href: "#about", id: "about" },
  { name: "Experience", href: "#experience", id: "experience" },
  { name: "Projects", href: "#projects", id: "projects" },
  { name: "Journey", href: "#journey", id: "journey" },
  { name: "Contact", href: "#contact", id: "contact" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState("");

  useEffect(() => {
    const sections = navTabs
      .map((tab) => document.getElementById(tab.id))
      .filter(Boolean);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <nav className="ed-nav" aria-label="Primary navigation">
      <div className="ed-nav-inner">
        <a href="#home" onClick={closeMenu} className="ed-brand">
          <span className="ed-brand-mark">KV.</span>
          <span className="ed-brand-name hidden sm:inline">Kuldip Vasani</span>
        </a>

        <ul className="ed-nav-links">
          {navTabs.map((tab) => (
            <li key={tab.id}>
              <a
                href={tab.href}
                className={`ed-nav-link${activeId === tab.id ? " is-active" : ""}`}
              >
                {tab.name}
              </a>
            </li>
          ))}
        </ul>

        <div className="ed-nav-actions">
          <a href="#contact" className="ed-nav-cta">
            Start a project <span aria-hidden="true">↗</span>
          </a>
          <button
            type="button"
            className="ed-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-site-nav"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      <div
        id="mobile-site-nav"
        className={`ed-mobile-drawer${menuOpen ? " is-open" : ""}`}
      >
        {navTabs.map((tab) => (
          <a
            key={tab.id}
            href={tab.href}
            onClick={closeMenu}
            className="ed-mobile-link"
          >
            <span>{tab.name}</span>
            <span aria-hidden="true">→</span>
          </a>
        ))}
        <a href="#contact" onClick={closeMenu} className="ed-mobile-cta">
          Start a project ↗
        </a>
      </div>
    </nav>
  );
}
