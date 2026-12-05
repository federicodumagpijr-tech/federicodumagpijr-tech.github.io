---
trigger: glob
globs: "*.html, **/*.html, *.css, **/*.css, *.js, **/*.js"
description: "Enforce zero-CDN vanilla CSS architecture, Antigravity Everforest Dark Strong Contrast tokens, Google Sans typography, and Firebase Hosting constraints in mywebsite_f."
---

# Storefront & Resource Web Rules (`mywebsite_f`)

- **No CDN CSS Frameworks:** Keep zero external CSS frameworks (do not add Tailwind CDN or Bootstrap). Style all UI using the existing custom CSS variables in `/styles.css` (`--canvas: #2D353B`, `--surface: #343F44`, `--bg-deep: #232A2E`, `--border: #475258`, `--fg: #D3C6AA`, `--fg-strong: #E6DFCC`, `--accent: #A7C080`, `--blue: #7FBBB3`, `--font-sans`, `--font-mono`).
- **Typography:** Load `Google Sans` alongside `Plus Jakarta Sans` and `JetBrains Mono` (`--font-sans: 'Google Sans', 'Plus Jakarta Sans', ...`), maintaining `>= 16px` body/input font sizing on mobile.
- **Accessibility & Dark Mode:** Maintain Antigravity Everforest Dark Strong Contrast (`color-scheme: dark`, WCAG AA contrast with `#D3C6AA` / `#E6DFCC` text and `#A7C080` sage / `#7FBBB3` aqua accents on `#2D353B` / `#343F44` / `#232A2E` surfaces), and clean keyboard/focus support.
- **Static Hosting Constraints:** Files are served from the repo root (`.`) via Firebase Hosting (`cleanUrls: true`, `trailingSlash: false`, `datalabsolutions.web.app` hosting target). Keep internal links clean (e.g., `/store`, not `/store.html`) and preserve `"**/.*"` and `"**/*.md"` in `firebase.json` `hosting.ignore`.
- **Brand Copy Consistency:** Use **Data Lab Solutions** and **FDigitalFlow** on all visible public copy (do not expand "FD", and never include personal names, employer names, or local consulting phrasing); preserve existing `mailto:` hrefs, Payhip/Gumroad/Tally URLs, and structured-data `@id` URIs unless explicitly requested.
