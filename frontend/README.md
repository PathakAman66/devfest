# DevFest Noida 2026 Landing Page — Track 1 (Frontend / Creative)

## Concept

A single-page, dark-mode/glassmorphic landing page built around one idea:
a developer conference site should feel like a developer tool, not a
marketing page. The signature element is a **real, working terminal**
embedded in the page — type `help`, `whoami`, `badge`, or `register` and
it responds live. It doubles as the required "live widget" and as the
page's core personality.

## What's in it

- **Fluid interactions** — GSAP-powered hero entrance (staggered line
  reveal), scroll-triggered reveals on track/speaker cards, and 3D
  tilt-on-hover on speaker cards (mouse-position-driven, via GSAP).
- **Aesthetic** — dark navy base (`#0B0D14`), glassmorphic panels
  (backdrop-blur + translucent borders), electric indigo + mint + amber
  accent trio — deliberately avoiding generic "AI-dashboard" cliché palettes.
- **Type system** — Space Grotesk (display), Inter (body), JetBrains Mono
  (terminal + data labels) — a distinct three-role pairing suited to a
  developer audience.
- **Core sections** — hero, interactive track grid, speaker cards, the
  terminal widget, and a closing CTA.
- Respects `prefers-reduced-motion`, has visible keyboard focus states,
  and is responsive down to mobile.

## Structure

```
frontend/
└── index.html   — everything in one file (HTML/CSS/JS), zero build step
```

GSAP and Google Fonts are loaded from CDN — no `npm install` or build
tooling required.

## Running locally

Just open `index.html` in a browser, or serve it:
```bash
npx serve .
```

## Deploying

Easiest path — **Vercel** or **Netlify**, both support drag-and-drop static
deploys:
1. Push this `frontend/` folder to a GitHub repo
2. Import the repo on vercel.com or netlify.com
3. No build command needed — it's a static file, deploys instantly

Or for the absolute fastest option: GitHub Pages, pointing at this folder.
