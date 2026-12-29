import { isPlaceholder, site } from "./config/site.js";

export function applySite() {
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
