import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/outfit/latin-300.css";
import "@fontsource/outfit/latin-400.css";
import "@fontsource/outfit/latin-500.css";
import "./styles.css";

import { initBooking } from "./booking/calendar.js";
import { isPlaceholder, site } from "./config/site.js";

function applySite() {
  const fields = {
    license: site.license,
    cityLine: site.cityLine,
    regionServed: site.regionServed,
    languages: site.languages,
    address: site.address,
    phoneDisplay: site.phoneDisplay,
    email: site.email,
    feeIndividual: site.feeIndividual,
    feeDue: site.feeDue,
    insurance: site.insurance,
    cancellation: site.cancellation,
    sessionLength: site.sessionLength,
    virtualPlatform: site.virtualPlatform,
    name: site.name,
  };

  document.querySelectorAll("[data-site]").forEach((node) => {
    const key = node.getAttribute("data-site");
    if (fields[key] != null) node.textContent = fields[key];
  });

  document.querySelectorAll("[data-site-email]").forEach((node) => {
    node.textContent = site.email;
    if (!isPlaceholder(site.email)) node.setAttribute("href", `mailto:${site.email}`);
  });

  document.querySelectorAll("[data-site-phone]").forEach((node) => {
    node.textContent = site.phoneDisplay;
    if (!isPlaceholder(site.phoneDisplay)) {
      node.setAttribute("href", `tel:${site.phoneDisplay.replace(/[^\d+]/g, "")}`);
    }
  });

  const title = `${site.name} — Private Behavioral Therapy in Philadelphia`;
  document.title = title;
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute("content", `${site.name} — Private Behavioral Therapy in Philadelphia`);

  if (site.url) {
    ensureMeta("link", "canonical", site.url);
    setMeta("og:url", site.url);
    setMeta("og:image", new URL("/assets/images/og-card.jpg", site.url).href);
    setMeta("twitter:image", new URL("/assets/images/og-card.jpg", site.url).href);
    if (!isPlaceholder(site.email) && !isPlaceholder(site.phoneDisplay)) {
      const data = {
        "@context": "https://schema.org",
        "@type": "ProfessionalService",
        name: `${site.name} — Private Behavioral Therapy`,
        url: site.url,
        telephone: site.phoneDisplay,
        email: site.email,
        address: {
          "@type": "PostalAddress",
          streetAddress: site.address,
          addressLocality: "Philadelphia",
          addressRegion: "PA",
        },
        areaServed: "Philadelphia, PA",
      };
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(data);
      document.head.appendChild(script);
    }
  }
}

function setMeta(property, content) {
  const attr = property.startsWith("og:") ? "property" : "name";
  let node = document.querySelector(`meta[${attr}="${property}"]`);
  if (!node) {
    node = document.createElement("meta");
    node.setAttribute(attr, property);
    document.head.appendChild(node);
  }
  node.setAttribute("content", content);
}

function ensureMeta(tag, rel, href) {
  let node = document.querySelector(`${tag}[rel="${rel}"]`);
  if (!node) {
    node = document.createElement(tag);
    node.setAttribute("rel", rel);
    document.head.appendChild(node);
  }
  node.setAttribute("href", href);
}

function initNav() {
  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  if (!header || !toggle || !nav) return;

  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const close = (restoreFocus) => {
    const wasOpen = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", "false");
    nav.classList.remove("is-open");
    document.body.classList.remove("nav-open");
    if (restoreFocus && wasOpen) toggle.focus();
  };

  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    if (open) {
      close(true);
      return;
    }
    toggle.setAttribute("aria-expanded", "true");
    nav.classList.add("is-open");
    document.body.classList.add("nav-open");
    nav.querySelector("a")?.focus();
  });

  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) close(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close(true);
  });

  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if (sections.length && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((link) => {
            if (link.getAttribute("href") === `#${entry.target.id}`) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
  }
}

function initReveal() {
  const nodes = document.querySelectorAll(".reveal");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    nodes.forEach((node) => node.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12 },
  );
  nodes.forEach((node) => observer.observe(node));
}

function initFaq() {
  const items = [...document.querySelectorAll(".faq-item")];
  items.forEach((item) => {
    const button = item.querySelector("button");
    const panel = item.querySelector(".faq-panel");
    if (!button || !panel) return;
    button.addEventListener("click", () => {
      const willOpen = button.getAttribute("aria-expanded") !== "true";
      items.forEach((other) => {
        const otherButton = other.querySelector("button");
        const otherPanel = other.querySelector(".faq-panel");
        if (!otherButton || !otherPanel) return;
        const open = willOpen && other === item;
        otherButton.setAttribute("aria-expanded", open ? "true" : "false");
        otherPanel.hidden = !open;
      });
    });
  });
}

applySite();
initNav();
initReveal();
initFaq();

const bookingRoot = document.getElementById("booking-root");
try {
  initBooking(bookingRoot);
} catch (error) {
  console.error(error);
  if (bookingRoot) {
    bookingRoot.textContent = "The calendar could not be started. Please use the email address on this page.";
  }
}

const year = document.getElementById("year");
if (year) year.textContent = String(new Date().getFullYear());
