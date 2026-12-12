"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  experienceList,
  journeySteps,
  projectsList,
  skills,
} from "./data/portfolioData";

export default function PortfolioClient() {
  const projectsSectionRef = useRef(null);
  const journeyTreeRef = useRef(null);
  const activeIndexRef = useRef(0);
  const lastStepTimeRef = useRef(0);
  const deltaAccumRef = useRef(0);
  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
  const [activeJourneyIndex, setActiveJourneyIndex] = useState(0);
  const [visibleBranches, setVisibleBranches] = useState(() =>
    journeySteps.map((_, idx) => idx === 0)
  );
  const [expandedBranch, setExpandedBranch] = useState(null);
  const [trunkProgress, setTrunkProgress] = useState(18);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [formStatus, setFormStatus] = useState("");

  const activeProject = projectsList[activeProjectIndex];

  const selectProject = useCallback((idx) => {
    const clamped = Math.max(0, Math.min(projectsList.length - 1, idx));
    activeIndexRef.current = clamped;
    lastStepTimeRef.current = performance.now();
    deltaAccumRef.current = 0;
    setActiveProjectIndex(clamped);
  }, []);

  useEffect(() => {
    const sectionEl = projectsSectionRef.current;
    if (!sectionEl) return;

    const handleWheel = (event) => {
      if (window.innerWidth <= 1024) return;
      if (Math.abs(event.deltaY) < 4) return;

      const rect = sectionEl.getBoundingClientRect();
      const vh = window.innerHeight;
      const isSectionFocused = rect.top <= 130 && rect.bottom >= vh * 0.6;
      if (!isSectionFocused) return;

      const now = performance.now();
      const current = activeIndexRef.current;
      const goingDown = event.deltaY > 0;

      if (goingDown) {
        if (current < projectsList.length - 1) {
          event.preventDefault();
          if (now - lastStepTimeRef.current < 360) return;

          deltaAccumRef.current =
            deltaAccumRef.current > 0
              ? deltaAccumRef.current + event.deltaY
              : event.deltaY;

          if (deltaAccumRef.current >= 28) {
            const next = current + 1;
            activeIndexRef.current = next;
            lastStepTimeRef.current = now;
            deltaAccumRef.current = 0;
            setActiveProjectIndex(next);
            if (Math.abs(rect.top - 76) > 45) {
              sectionEl.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }
          return;
        }

        // All projects finished: brief settle pause on last project, then redirect to Journey below
        if (now - lastStepTimeRef.current < 520) {
          event.preventDefault();
          return;
        }

        event.preventDefault();
        lastStepTimeRef.current = now;
        deltaAccumRef.current = 0;
        document
          .getElementById("journey")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      // Scrolling up
      if (current > 0) {
        event.preventDefault();
        if (now - lastStepTimeRef.current < 360) return;

        deltaAccumRef.current =
          deltaAccumRef.current < 0
            ? deltaAccumRef.current + event.deltaY
            : event.deltaY;

        if (deltaAccumRef.current <= -28) {
          const prev = current - 1;
          activeIndexRef.current = prev;
          lastStepTimeRef.current = now;
          deltaAccumRef.current = 0;
          setActiveProjectIndex(prev);
          if (Math.abs(rect.top - 76) > 45) {
            sectionEl.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
        return;
      }

      if (now - lastStepTimeRef.current < 520) {
        event.preventDefault();
      }
    };

    sectionEl.addEventListener("wheel", handleWheel, { passive: false });
    return () => sectionEl.removeEventListener("wheel", handleWheel);
  }, []);

  useEffect(() => {
    const branchEls = journeySteps
      .map((step) => document.getElementById(`branch-${step.index}`))
      .filter(Boolean);

    if (branchEls.length === 0) return;

    const branchObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const idx = journeySteps.findIndex(
            (step) => `branch-${step.index}` === entry.target.id
          );
          if (idx === -1) return;

          setVisibleBranches((prev) => {
            if (prev[idx]) return prev;
            const next = [...prev];
            for (let i = 0; i <= idx; i += 1) next[i] = true;
            return next;
          });
          setActiveJourneyIndex(idx);
        });
      },
      { rootMargin: "-15% 0px -22% 0px", threshold: 0.25 }
    );

    branchEls.forEach((el) => branchObserver.observe(el));

    let frameId = 0;
    const updateTrunkOnScroll = () => {
      frameId = 0;
      const treeEl = journeyTreeRef.current;
      if (!treeEl) return;

      const rect = treeEl.getBoundingClientRect();
      const triggerY = window.innerHeight * 0.62;
      const raw = ((triggerY - rect.top) / Math.max(rect.height, 1)) * 100;
      const clamped = Math.max(8, Math.min(100, raw));
      setTrunkProgress(clamped);

      let closestIdx = 0;
      let closestDist = Infinity;
      branchEls.forEach((el, idx) => {
        const bRect = el.getBoundingClientRect();
        const center = bRect.top + bRect.height / 2;
        const dist = Math.abs(center - window.innerHeight * 0.48);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = idx;
        }
      });
      setActiveJourneyIndex(closestIdx);
    };

    const handleScroll = () => {
      if (!frameId) {
        frameId = window.requestAnimationFrame(updateTrunkOnScroll);
      }
    };

    updateTrunkOnScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      branchObserver.disconnect();
      window.removeEventListener("scroll", handleScroll);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  useEffect(() => {
    if (!resumeOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setResumeOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [resumeOpen]);

  const handleJumpToBranch = (idx) => {
    setActiveJourneyIndex(idx);
    setVisibleBranches((prev) => prev.map((v, i) => (i <= idx ? true : v)));
    setExpandedBranch(idx);
    document
      .getElementById(`branch-${journeySteps[idx].index}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText("kuldipvasani2005@gmail.com");
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      window.location.href = "mailto:kuldipvasani2005@gmail.com";
    }
  };

  const handleInquirySubmit = (event) => {
    event.preventDefault();
    const subject = encodeURIComponent(form.subject || "Portfolio Project Inquiry");
    const body = encodeURIComponent(
      `New project inquiry\n\n` +
        `Name: ${form.name}\n` +
        `Email: ${form.email}\n` +
        `Subject: ${form.subject}\n\n` +
        `Details:\n${form.message}`
    );
    window.location.href = `mailto:kuldipvasani2005@gmail.com?subject=${subject}&body=${body}`;
    setFormStatus("Opening your email client with your project details pre-filled.");
    setForm({ name: "", email: "", subject: "", message: "" });
  };

  return (
    <div className="ed-no-print-wrap">
      {/* ===================================================
          1. HERO SECTION (Black Editorial)
      ==================================================== */}
      <section id="home" className="ed-band-black ed-hero-wrap ed-no-print">
        <div className="ed-hero-container">
          <div>
            <p className="ed-eyebrow">
              Full-Stack Web Developer · Surat, India
            </p>
            <h1 className="ed-hero-title">
              Digital products
              <span>built with a</span>
              <span>human edge.</span>
            </h1>
            <p className="ed-hero-lede">
              I&apos;m Kuldip Vasani. I design and engineer responsive interfaces
              and dependable backend systems that help real businesses work
              with clarity.
            </p>

            <div className="ed-hero-actions">
              <a href="#projects" className="ed-btn-primary">
                Explore my work <span aria-hidden="true">↓</span>
              </a>
              <a
                href="#contact"
                onClick={() => setInquiryOpen(true)}
                className="ed-link-underline"
              >
                Start a project <span aria-hidden="true">↗</span>
              </a>
            </div>

            <div className="ed-hero-stats">
              <div>
                <div className="ed-stat-value">01+</div>
                <div className="ed-stat-label">Years Experience</div>
              </div>
              <div>
                <div className="ed-stat-value">06+</div>
                <div className="ed-stat-label">Systems &amp; Concepts</div>
              </div>
              <div>
                <div className="ed-stat-value">NEXT / NEST</div>
                <div className="ed-stat-label">Core Stack</div>
              </div>
            </div>
          </div>

          <div className="ed-portrait-column">
            <div className="ed-portrait-frame-wrap">
              <div className="ed-portrait-card">
                <div className="ed-portrait-media">
                  <Image
                    src="/images/kuldip-portrait.png"
                    alt="Portrait of Kuldip Vasani, Full-Stack Web Developer"
                    width={720}
                    height={820}
                    className="ed-portrait-cutout"
                    priority
                  />
                </div>
                <span className="ed-vertical-tag" aria-hidden="true">
                  FULL-STACK WORK / 2026
                </span>
              </div>
              <div className="ed-portrait-footer">
                <span>KULDIP VASANI &nbsp;·&nbsp; INDIA</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================
          2. ABOUT SECTION (Light Warm Cream)
      ==================================================== */}
      <section id="about" className="ed-band-light ed-no-print">
        <div className="ed-container">
          <div className="ed-split-grid">
            <div>
              <p className="ed-eyebrow">A little about me</p>
              <h2 className="ed-serif-title ed-section-title">
                Thoughtful code.
                <span className="ed-serif-muted">Clear architecture.</span>
              </h2>

              <div className="ed-about-facts">
                <div>
                  <div className="ed-fact-value">01+ Yr</div>
                  <div className="ed-fact-label">Production Work</div>
                </div>
                <div>
                  <div className="ed-fact-value">BCA 8.0</div>
                  <div className="ed-fact-label">CGPA Foundation</div>
                </div>
                <div>
                  <div className="ed-fact-value">Surat</div>
                  <div className="ed-fact-label">Gujarat, India</div>
                </div>
              </div>
            </div>

            <div className="ed-about-copy">
              <p>
                I&apos;m <strong>Kuldip Vasani</strong>, a full-stack web
                developer with hands-on experience building production software
                across IT hardware commerce, digital scrap marketplaces,
                accommodation operations, and visitor management systems.
              </p>
              <p>
                I work with <strong>React.js, Next.js, Node.js, NestJS</strong>
                , and <strong>PostgreSQL</strong>—bringing together responsive
                UI components, structured REST APIs, authentication, and
                relational data design. Every build is shaped for clarity,
                maintainability, and everyday reliability.
              </p>

              <div className="ed-skill-tags" aria-label="Technical toolkit">
                {skills.map((skill) => (
                  <span key={skill} className="ed-skill-tag">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================
          3. EXPERIENCE SECTION (Black Elevated)
      ==================================================== */}
      <section id="experience" className="ed-band-black-elevated ed-no-print">
        <div className="ed-container">
          <div className="ed-split-grid">
            <div>
              <p className="ed-eyebrow">Experience</p>
              <h2 className="ed-serif-title ed-section-title">
                Growing through
                <span className="ed-serif-muted">real work.</span>
              </h2>
              <p className="ed-hero-lede" style={{ marginTop: "1.35rem" }}>
                From foundational interface engineering to shipping full-stack
                business platforms in production.
              </p>
              <div style={{ marginTop: "2rem" }}>
                <button
                  type="button"
                  onClick={() => setResumeOpen(true)}
                  className="ed-btn-outline"
                >
                  View printable resume <span aria-hidden="true">↗</span>
                </button>
              </div>
            </div>

            <div className="ed-exp-list">
              {experienceList.map((item) => (
                <article key={item.company} className="ed-exp-item">
                  <div className="ed-exp-index">{item.index}</div>
                  <div>
                    <p className="ed-exp-period">{item.period}</p>
                    <h3 className="ed-exp-role">{item.role}</h3>
                    <p className="ed-exp-company">
                      {item.company}
                      {item.companyUrl ? (
                        <>
                          {" "}
                          ·{" "}
                          <a
                            href={item.companyUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="underline underline-offset-4"
                          >
                            Website ↗
                          </a>
                        </>
                      ) : null}
                    </p>
                    <p className="ed-exp-desc">{item.description}</p>
                    <div className="ed-exp-tags">
                      {item.stack.map((tech) => (
                        <span key={tech} className="ed-exp-tag">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================
          4. PROJECTS SECTION (1-Section Wheel-Stepped Showcase)
      ==================================================== */}
      <section
        id="projects"
        ref={projectsSectionRef}
        className="ed-band-light ed-no-print"
      >
        <div className="ed-container">
          <div className="ed-work-layout">
            <div className="ed-work-rail">
              <p className="ed-eyebrow">The work speaks</p>
              <h2 className="ed-serif-title ed-section-title">
                Every system has
                <span className="ed-serif-muted">a purpose.</span>
              </h2>
              <p className="ed-work-intro">
                Scroll with your mouse wheel to step through all projects in
                this section—once finished, scrolling continues smoothly below.
              </p>

              <div className="ed-work-selector" aria-label="Select project">
                {projectsList.map((project, idx) => (
                  <button
                    key={project.name}
                    type="button"
                    onClick={() => selectProject(idx)}
                    className={`ed-work-select-btn${
                      idx === activeProjectIndex ? " is-active" : ""
                    }`}
                  >
                    <span className="ed-work-select-left">
                      <span className="ed-work-select-num">{project.index}</span>
                      <span className="ed-work-select-name">{project.name}</span>
                    </span>
                    <span className="ed-work-select-cat">{project.category}</span>
                  </button>
                ))}
              </div>

              <div className="ed-work-controls">
                <span className="ed-work-progress">
                  {activeProject.index} / 0{projectsList.length} ·{" "}
                  {activeProjectIndex === projectsList.length - 1
                    ? "Scroll for Journey ↓"
                    : "Mouse wheel ↓"}
                </span>
                <div className="ed-work-arrows">
                  <button
                    type="button"
                    onClick={() => selectProject(activeProjectIndex - 1)}
                    disabled={activeProjectIndex === 0}
                    aria-label="Previous project"
                    className="ed-work-arrow-btn"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => selectProject(activeProjectIndex + 1)}
                    disabled={activeProjectIndex === projectsList.length - 1}
                    aria-label="Next project"
                    className="ed-work-arrow-btn"
                  >
                    ↓
                  </button>
                </div>
              </div>
            </div>

            <div>
              <div className="ed-stage-meta">
                <span>
                  {activeProject.index} · {activeProject.category}
                </span>
                <span>
                  {activeProject.liveUrl ? "Live System" : "Portfolio Concept"}
                </span>
              </div>

              <div className="ed-work-stage-card">
                <article
                  key={activeProject.index}
                  className="ed-work-slide-in"
                >
                  <div className="ed-stage-visual">
                    {activeProject.image ? (
                      <Image
                        src={activeProject.image}
                        alt={`${activeProject.name} project preview`}
                        width={260}
                        height={90}
                        className={`ed-stage-logo${
                          activeProject.logoClass
                            ? ` ${activeProject.logoClass}`
                            : ""
                        }`}
                      />
                    ) : (
                      <div className="ed-stage-wordmark">
                        <span className="ed-stage-wordmark-badge">
                          {activeProject.monogram}
                        </span>
                        <span className="ed-stage-wordmark-text">
                          <span className="ed-stage-wordmark-name">
                            {activeProject.name}
                          </span>
                          <span className="ed-stage-wordmark-sub">
                            {activeProject.wordmarkLabel}
                          </span>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="ed-stage-body">
                    <div className="ed-stage-header">
                      <div>
                        <h3 className="ed-stage-title">{activeProject.name}</h3>
                        <p className="ed-stage-subtitle">
                          {activeProject.subtitle}
                        </p>
                      </div>
                      {activeProject.liveUrl ? (
                        <a
                          href={activeProject.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="ed-stage-live-btn"
                        >
                          Visit live project <span aria-hidden="true">↗</span>
                        </a>
                      ) : (
                        <span className="ed-skill-tag">Portfolio Concept</span>
                      )}
                    </div>

                    <p className="ed-stage-desc">
                      {activeProject.description}
                    </p>

                    <div className="ed-stage-flow">
                      <div className="ed-stage-flow-label">System Flow</div>
                      <div className="ed-stage-flow-text">
                        {activeProject.flow}
                      </div>
                    </div>

                    <ul className="ed-stage-highlights">
                      {activeProject.highlights.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================
          5. JOURNEY & EDUCATION SECTION (Interactive Tree-Branch Timeline)
      ==================================================== */}
      <section id="journey" className="ed-band-light-stone ed-no-print">
        <div className="ed-container">
          <div className="ed-journey-header">
            <div>
              <p className="ed-eyebrow">The journey so far</p>
              <h2 className="ed-serif-title ed-section-title">
                Every chapter shaped
                <span className="ed-serif-muted">the way I build.</span>
              </h2>
            </div>
            <p className="ed-work-intro" style={{ marginTop: 0 }}>
              Scroll through the connected growth tree—from school fundamentals
              in Gujarat to full-stack product engineering today.
            </p>
          </div>

          <div className="ed-tree-nav" aria-label="Journey branch navigator">
            {journeySteps.map((step, idx) => (
              <button
                key={step.index}
                type="button"
                onClick={() => handleJumpToBranch(idx)}
                className={`ed-tree-pill${
                  visibleBranches[idx] ? " is-reached" : ""
                }${activeJourneyIndex === idx ? " is-active" : ""}`}
              >
                <span className="ed-tree-pill-dot" aria-hidden="true" />
                <span>
                  {step.index} · {step.shortLabel}
                </span>
              </button>
            ))}
          </div>

          <div ref={journeyTreeRef} className="ed-tree">
            <div className="ed-tree-trunk" aria-hidden="true">
              <div
                className="ed-tree-trunk-fill"
                style={{ height: `${trunkProgress}%` }}
              />
            </div>

            <div className="ed-tree-root">
              <span>Roots · 2011</span>
            </div>

            <div className="ed-tree-branches">
              {journeySteps.map((step, idx) => {
                const isLeft = idx % 2 === 0;
                const isVisible = visibleBranches[idx];
                const isActive = activeJourneyIndex === idx;
                const isExpanded = expandedBranch === idx;

                return (
                  <div
                    key={step.index}
                    id={`branch-${step.index}`}
                    className={`ed-tree-row ${isLeft ? "is-left" : "is-right"}${
                      isVisible ? " is-visible" : ""
                    }${isActive ? " is-active" : ""}`}
                  >
                    <div className="ed-tree-junction">
                      <button
                        type="button"
                        onClick={() => handleJumpToBranch(idx)}
                        aria-label={`Jump to ${step.shortLabel} milestone`}
                        className="ed-tree-node"
                      >
                        {step.index}
                      </button>

                      <svg
                        className="ed-tree-arm"
                        viewBox="0 0 64 28"
                        aria-hidden="true"
                      >
                        <path
                          className="ed-tree-arm-path"
                          d={
                            isLeft
                              ? "M 64 14 C 42 14, 24 14, 0 14"
                              : "M 0 14 C 22 14, 40 14, 64 14"
                          }
                        />
                      </svg>
                    </div>

                    <div className="ed-tree-card-slot">
                      <article className="ed-journey-card">
                        <div className="ed-journey-top">
                          <span className="ed-journey-index">
                            {step.chapter}
                          </span>
                          <span className="ed-journey-period">
                            {step.period}
                          </span>
                        </div>

                        <div className="ed-journey-brand-row">
                          <div
                            className={`ed-journey-logo-box${
                              step.darkLogo ? " is-dark-logo" : ""
                            }`}
                          >
                            {step.logo ? (
                              <Image
                                src={step.logo}
                                alt={`${step.place} logo`}
                                width={56}
                                height={56}
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <span className="ed-journey-monogram">
                                {step.monogram}
                              </span>
                            )}
                          </div>
                          <div>
                            <h3 className="ed-journey-title">{step.title}</h3>
                          </div>
                        </div>

                        <p className="ed-journey-place">{step.place}</p>
                        <p className="ed-journey-result">{step.result}</p>
                        <p className="ed-journey-desc">{step.description}</p>

                        <div className="ed-journey-tags">
                          {step.tags.map((tag) => (
                            <span key={tag} className="ed-journey-tag">
                              {tag}
                            </span>
                          ))}
                        </div>

                        <div className="ed-tree-card-foot">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedBranch(isExpanded ? null : idx)
                            }
                            aria-expanded={isExpanded}
                            className="ed-tree-expand-btn"
                          >
                            {isExpanded
                              ? "Hide branch details −"
                              : "Explore branch details +"}
                          </button>

                          {step.website ? (
                            <a
                              href={step.website}
                              target="_blank"
                              rel="noreferrer"
                              className="ed-tree-expand-btn"
                            >
                              Visit company ↗
                            </a>
                          ) : null}
                        </div>

                        {isExpanded ? (
                          <div className="ed-tree-twigs">
                            <p className="ed-tree-twigs-title">
                              {step.twigsTitle}
                            </p>
                            <ul className="ed-tree-twigs-list">
                              {step.twigs.map((twig) => (
                                <li key={twig}>{twig}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                      </article>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="ed-tree-crown">
              <span>Current Chapter · Building &amp; Shipping</span>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================
          6. CONTACT CTA SECTION (Black Editorial)
      ==================================================== */}
      <section id="contact" className="ed-band-black ed-no-print">
        <div className="ed-container">
          <div className="ed-contact-wrap">
            <p className="ed-eyebrow">Have a project in mind?</p>
            <h2 className="ed-serif-title ed-contact-title">
              Let&apos;s make it
              <span className="ed-serif-muted">worth building.</span>
            </h2>
            <p className="ed-contact-sub">
              Share your idea, requirements and timeline. I&apos;ll get back to
              you.
            </p>

            <div className="ed-contact-cta-row">
              <button
                type="button"
                onClick={() => setInquiryOpen((open) => !open)}
                aria-expanded={inquiryOpen}
                className="ed-btn-primary"
              >
                {inquiryOpen ? "Hide project form ×" : "Start a project >"}
              </button>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="ed-btn-outline"
              >
                {copiedEmail ? "Email copied ✓" : "Copy email address"}
              </button>
            </div>

            {inquiryOpen ? (
              <form onSubmit={handleInquirySubmit} className="ed-inquiry-panel">
                <div className="ed-inquiry-grid">
                  <div>
                    <label htmlFor="inq-name" className="ed-field-label">
                      Name
                    </label>
                    <input
                      id="inq-name"
                      name="name"
                      required
                      value={form.name}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, name: e.target.value }))
                      }
                      placeholder="Your name"
                      className="ed-field-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="inq-email" className="ed-field-label">
                      Email
                    </label>
                    <input
                      id="inq-email"
                      name="email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      placeholder="you@example.com"
                      className="ed-field-input"
                    />
                  </div>
                </div>

                <div style={{ marginTop: "1rem" }}>
                  <label htmlFor="inq-subject" className="ed-field-label">
                    Subject / Scope
                  </label>
                  <input
                    id="inq-subject"
                    name="subject"
                    required
                    value={form.subject}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, subject: e.target.value }))
                    }
                    placeholder="Web application, dashboard, API..."
                    className="ed-field-input"
                  />
                </div>

                <div style={{ marginTop: "1rem" }}>
                  <label htmlFor="inq-message" className="ed-field-label">
                    Project Details
                  </label>
                  <textarea
                    id="inq-message"
                    name="message"
                    rows={4}
                    required
                    value={form.message}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, message: e.target.value }))
                    }
                    placeholder="Share your goals, timeline, and requirements..."
                    className="ed-field-input"
                  />
                </div>

                <div
                  style={{
                    marginTop: "1.25rem",
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "1rem",
                  }}
                >
                  <button type="submit" className="ed-btn-primary">
                    Send inquiry ↗
                  </button>
                  {formStatus ? (
                    <p
                      style={{
                        fontSize: "0.85rem",
                        color: "var(--text-muted)",
                      }}
                    >
                      {formStatus}
                    </p>
                  ) : null}
                </div>
              </form>
            ) : null}

            <div className="ed-contact-links">
              <a
                href="mailto:kuldipvasani2005@gmail.com"
                className="ed-contact-link"
              >
                Email ↗
              </a>
              <a href="tel:+919427931932" className="ed-contact-link">
                +91 9427931932 ↗
              </a>
              <a
                href="https://www.linkedin.com/in/kuldip-vasani-b331a4312"
                target="_blank"
                rel="noreferrer"
                className="ed-contact-link"
              >
                LinkedIn ↗
              </a>
              <a
                href="https://github.com/kuldipvasani2005-glitch"
                target="_blank"
                rel="noreferrer"
                className="ed-contact-link"
              >
                GitHub ↗
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================
          FOOTER
      ==================================================== */}
      <footer className="ed-footer ed-no-print">
        <div className="ed-footer-inner">
          <span>© 2026 Kuldip Vasani · Surat, Gujarat, India</span>
          <span>Full-Stack Web Developer</span>
          <a href="#home" className="ed-footer-link">
            Back to top ↑
          </a>
        </div>
      </footer>

      {/* ===================================================
          SINGLE-PAGE RESUME MODAL (Printable / Save PDF)
      ==================================================== */}
      {resumeOpen ? (
        <div
          className="ed-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Kuldip Vasani Resume"
          onClick={(e) => {
            if (e.target === e.currentTarget) setResumeOpen(false);
          }}
        >
          <div className="ed-modal-sheet">
            <div className="print-hidden mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
                Resume Preview
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="bg-zinc-900 px-4 py-2 text-xs font-bold uppercase tracking-[0.15em] text-white hover:bg-zinc-700"
                >
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setResumeOpen(false)}
                  className="border border-zinc-300 px-4 py-2 text-xs font-bold uppercase tracking-[0.15em] text-zinc-700 hover:border-zinc-900"
                >
                  Close ×
                </button>
              </div>
            </div>

            <header className="border-b-2 border-zinc-900 pb-6">
              <h2 className="text-3xl font-black tracking-tight text-zinc-900">
                Kuldip Vasani
              </h2>
              <p className="mt-1 text-base font-semibold text-zinc-700">
                Full-Stack Web Developer
              </p>
              <p className="mt-3 text-sm leading-6 text-zinc-600">
                Full-Stack Web Developer experienced in building responsive
                frontend applications, secure backend APIs, relational
                databases, and production business platforms from concept to
                delivery.
              </p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-zinc-600">
                <span>kuldipvasani2005@gmail.com</span>
                <span>+91 9427931932</span>
                <span>Surat, Gujarat, India</span>
                <span>linkedin.com/in/kuldip-vasani-b331a4312</span>
              </div>
            </header>

            <div className="mt-6 grid gap-8 md:grid-cols-[1.3fr_0.7fr]">
              <div className="space-y-6">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-500">
                    Experience
                  </h3>
                  <div className="mt-3 space-y-4">
                    {experienceList.map((exp) => (
                      <div key={exp.company} className="border-l-2 border-zinc-900 pl-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                          {exp.period}
                        </p>
                        <p className="mt-1 font-bold text-zinc-900">
                          {exp.role} — {exp.company}
                        </p>
                        <p className="mt-1 text-sm leading-6 text-zinc-600">
                          {exp.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-500">
                    Selected Projects
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm text-zinc-700">
                    {projectsList.slice(0, 4).map((proj) => (
                      <li key={proj.name}>
                        <strong>{proj.name}</strong> — {proj.subtitle}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-500">
                    Technical Skills
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {skills.map((skill) => (
                      <span
                        key={skill}
                        className="border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-800"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-500">
                    Education
                  </h3>
                  <div className="mt-3 space-y-3 text-sm">
                    <div>
                      <p className="font-bold text-zinc-900">
                        Bachelor of Computer Applications (2023–2026)
                      </p>
                      <p className="text-zinc-600">
                        Shri Shambhubhai V. Patel College · CGPA: 8.0 / 10
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-zinc-900">
                        Higher Secondary Education (2011–2023)
                      </p>
                      <p className="text-zinc-600">
                        Shree Gadhpur Vidhyalay · 85%
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
