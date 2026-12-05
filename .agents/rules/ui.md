---
trigger: glob
globs: "*.html, **/*.html, *.css, **/*.css, *.js, **/*.js"
description: "Enforce zero-CDN vanilla CSS architecture, Corporate Editorial 4-color Light design tokens, Plus Jakarta Sans typography, and Firebase Hosting constraints in mywebsite_f."
---

# Storefront & Resource Web Rules (`mywebsite_f`)

- **No CDN CSS Frameworks:** Keep zero external CSS frameworks (do not add Tailwind CDN or Bootstrap). Style all UI using the existing custom CSS variables in `/styles.css` (`--paper: #ffffff`, `--paper-2: #f8fafc`, `--slate: #111827`, `--red: #ed1c24`, `--font-sans`, `--font-mono`).
- **Typography:** Load `Plus Jakarta Sans` and `JetBrains Mono`, maintaining `>= 16px` body/input font sizing on mobile.
- **Accessibility & Light Mode:** Maintain Light Mode only, WCAG AA contrast (`#111827` carbon slate and `#B91C1C` / `#ED1C24` alphabet red on `#FFFFFF` / `#F8FAFC` surfaces), and clean keyboard/focus support.
- **Static Hosting Constraints:** Files are served from the repo root (`.`) via Firebase Hosting (`cleanUrls: true`, `trailingSlash: false`). Keep internal links clean (e.g., `/store`, not `/store.html`) and preserve `"**/.*"` and `"**/*.md"` in `firebase.json` `hosting.ignore`.
- **Brand Copy Consistency:** Use **Data Lab Solutions** and **FDigitalFlow** on all visible public copy (do not expand "FD", and never include personal names, employer names, or local consulting phrasing); do not alter existing canonical URLs, `mailto:` hrefs, Payhip/Gumroad/Tally URLs, or structured-data `@id` URIs unless explicitly requested.
