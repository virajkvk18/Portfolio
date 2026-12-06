<div align="center">

# Viraj Kumar Vishwakarma

### **AI/ML Engineer &bull; Full-Stack Builder &bull; Visual Designer**

Creative Executive at idk? (previously Growth Square) &bull; Computer Science Undergrad (AI & ML)

[![Website Status](https://img.shields.io/badge/Live_Website-viraj--pi.vercel.app-5368ff?style=for-the-badge&logo=vercel&logoColor=white)](https://viraj-pi.vercel.app/)
[![Design Portfolio](https://img.shields.io/badge/Graphic_Design_Page-/virajgraphicdesigner-c7ff4a?style=for-the-badge&logoColor=black&labelColor=111111)](https://viraj-pi.vercel.app/virajgraphicdesigner)

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)](https://viraj-pi.vercel.app/)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)](https://viraj-pi.vercel.app/)
[![JavaScript](https://img.shields.io/badge/ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://viraj-pi.vercel.app/)
[![Figma](https://img.shields.io/badge/Figma-F24E1E?style=flat-square&logo=figma&logoColor=white)](https://viraj-pi.vercel.app/virajgraphicdesigner)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

<br>

**[Explore Live Portfolio](https://viraj-pi.vercel.app/)** &bull; **[Dedicated Graphic Design Portfolio](https://viraj-pi.vercel.app/virajgraphicdesigner)** &bull; **[LinkedIn](https://www.linkedin.com/in/viraj-kumar-vishwakarma-607a5533b/)** &bull; **[GitHub](https://github.com/virajkvk18)**

---

</div>

## 🌐 Live Production URL

The portfolio is deployed and accessible at:

> ### 🔗 **[https://viraj-pi.vercel.app/](https://viraj-pi.vercel.app/)**

* **Main Portfolio (Engineering & Full-Stack)**: `https://viraj-pi.vercel.app/`
* **Dedicated Graphic Design Portfolio**: `https://viraj-pi.vercel.app/virajgraphicdesigner`

---

## 🤝 Human × AI: the scroll story

The home page is one continuous 3D scroll story about working with AI instead of fearing it. A human hand and a robot hand carry it from start to finish:

1. **Draw a V** to step in (V for Viraj).
2. **They said that AI will take your job**: a hand alone in the light, its tools orbiting, then the world opens and the machine reaches in. Hold at the fingertips and the frame shatters.
3. **But look closer**: six working rules on glass, the old headlines burn, and the two hands plug in.
4. **The noise becomes systems**, then projects on a holographic workbench, the design wall, the journey, and an anatomy plate.

The design studio page (`/virajgraphicdesigner`) uses the same hands, sky, type and palette, so both pages read as one site.

**How it is built**: no build step. ES modules with an import map, [Three.js](https://threejs.org/) (vendored in `vendor/three`), GSAP + ScrollTrigger (vendored in `vendor/gsap`), custom GLSL shaders, and every sound synthesized live in WebAudio.

| Path | What it holds |
| --- | --- |
| `js/main.js` | Boot, scroll timeline, gates and the render loop |
| `js/world.js`, `js/world2.js` | The chapters of the 3D story |
| `js/act1.js`, `js/red.js` | Sky, calm world, tool coins, shatter, rule shards, burning pages |
| `js/hand-mesh.js`, `js/hands.js` | The rigged human and robot hands |
| `js/gate.js`, `js/ui.js`, `js/audio.js` | Opening gesture, HTML overlays, sound |
| `js/content.js` | All copy: projects, journey, rules, tools |
| `js/studio.js` | The 3D layer behind the design studio page |

**Credits**: the hand rig is the WebXR generic hand from [`@webxr-input-profiles/assets`](https://github.com/immersive-web/webxr-input-profiles) (MIT, see `assets/models/LICENSE-hand.md`), re-skinned and re-shaded here.

---

## ⚡ Overview

A dual-focus portfolio built with clean vanilla web architecture, modern typography, and motion design. It seamlessly bridges **computational thinking** (applied AI/ML, backend pipelines, and interactive frontends) with **high-craft visual design** (brand identities, editorial typography, and packaging systems).

There are **zero build steps** and **zero package dependencies**—delivering near-instant first contentful paint (FCP), 60fps animations, and full accessibility compliance.

---

## 🏛️ Architecture & Structure

```
Portfolio/
├── index.html                   # Main Portfolio: Engineering, AI/ML, Experience & Contact
├── style.css                    # Core design system tokens, layout grid & animations
├── studio.css                   # Studio aesthetics, kinetic art & palette extensions
├── script.js                    # Viewport reveals, smooth navigation, drag deck & forms
│
├── virajgraphicdesigner/        # Dedicated Graphic Design Portfolio Page
│   ├── index.html               # Gallery, case studies, interactive lab & brief form
│   ├── graphic-design.css       # Editorial styling, glassmorphism, responsive cards
│   └── graphic-design.js        # Filter engine, lightbox modal, real-time typography lab
│
├── vercel.json                  # Production rewrite rules & cleanUrls configuration
├── _redirects                   # Netlify redirect rules
└── assets/                      # Production-optimized thumbnails, logos & portraits
```

---

## ✨ Key Highlights

### 1. Dual-Track Presentation
* **AI/ML & Engineering Showcase** ([`/`](https://viraj-pi.vercel.app/)): Features 12+ real-world products and experiments including RAG pipelines, healthcare diagnostic triage agents, Web3 escrow protocols, and algorithmic problem-solving milestones.
* **Dedicated Graphic Designer Page** ([`/virajgraphicdesigner`](https://viraj-pi.vercel.app/virajgraphicdesigner)): Tailored specifically for design leads, art directors, and hiring managers. Features high-res brand systems, packaging mocks, editorial posters, and client case studies.

### 2. Interactive Features
* **Live Design & Typography Lab**: Test live font pairings (*Syne*, *Serif*, *Inter Tight*, *Mono*) and color harmonies in real-time.
* **Interactive Palette Switchers**: Instant visual direction toggles (*Electric*, *Citrus*, *Coral*, *Noir*) with fluid CSS transitions.
* **Full Case Study Lightbox**: Deep-dive modals with design challenges, creative rationale, deliverables, and click-to-copy color hex codes.
* **Dynamic Category Filtering**: Seamlessly filter between *Brand Identity*, *Posters*, *Packaging*, and *Social Campaigns*.
* **One-Click Share Utility**: Instantly copy direct portfolio URLs with toast confirmations.

### 3. Engineering & Performance Excellence
* **Zero Dependencies**: Lightweight native HTML5, CSS3, and ES6+ JavaScript.
* **Accessibility**: Fully keyboard operable (`Tab`, `Esc` modal dismiss, focus rings), semantic landmarks, and `prefers-reduced-motion` compliance.
* **SEO & Social Open Graph**: Rich meta tags, Twitter card previews, and favicon assets for high-engagement link sharing.

---

## 🛠️ Tech Stack & Design Tokens

| Layer | Technologies & Tools |
| :--- | :--- |
| **Frontend Core** | Semantic HTML5, Vanilla CSS3 (Custom Properties), Modern Vanilla JavaScript (ES2022+) |
| **Typography** | Inter Tight, DM Sans, Syne, Playfair Display, JetBrains Mono |
| **Color Tokens** | Paper (`#ded8c8`), Obsidian Ink (`#111111`), Electric Cobalt (`#5368ff`), Acid Lime (`#c7ff4a`), Coral (`#ff6243`) |
| **Design Software** | Figma, Adobe Illustrator, Adobe Photoshop, After Effects, Canva |
| **Hosting & Routing** | Vercel (`cleanUrls` rewrites), Netlify (`_redirects`) |

---

## 💻 Local Development

Run the portfolio locally with any static web server:

### Option 1: Python
```powershell
python -m http.server 8000
```
Open [http://localhost:8000](http://localhost:8000) or [http://localhost:8000/virajgraphicdesigner/](http://localhost:8000/virajgraphicdesigner/) in your browser.

### Option 2: Node.js (`npx serve`)
```powershell
npx serve .
```

---

## 📬 Contact & Inquiries

* **Website**: [https://viraj-pi.vercel.app/](https://viraj-pi.vercel.app/)
* **Email**: [virajvishwakarma672@gmail.com](mailto:virajvishwakarma672@gmail.com)
* **WhatsApp**: [+91 62644 49774](https://wa.me/916264449774)
* **LinkedIn**: [linkedin.com/in/viraj-kumar-vishwakarma-607a5533b](https://www.linkedin.com/in/viraj-kumar-vishwakarma-607a5533b/)
* **GitHub**: [@virajkvk18](https://github.com/virajkvk18)

---

<div align="center">
<sub>Designed and developed by <strong>Viraj Kumar Vishwakarma</strong> &bull; © 2026</sub>
</div>
