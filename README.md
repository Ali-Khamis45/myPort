# Ali Khamis | Full-Stack Developer & AI Engineer Portfolio

A modern, high-performance, and responsive portfolio website designed to showcase software engineering projects, AI/ML models, and digital creative work.

![Portfolio Preview](src/png/Preview-card-min.png)

## 🚀 Overview

This portfolio serves as a central hub for my professional work, featuring:

- **Intelligent Systems**: Showcasing Machine Learning and Deep Learning projects.
- **Full-Stack Development**: Highlighting scalable web and desktop applications.
- **Editorial Design**: A type-led layout with a display serif, teal and blue accents on grey, and rounded panels.
- **Scroll-driven scenes**: The page is choreographed by the scroll position, from the name flipping in over a turning network globe to arches that open onto each section.

## 🛠️ Tech Stack

- **Core**: HTML5, CSS3 (Vanilla), JavaScript (ES6+). No build step and no JavaScript dependencies.
- **Type**: [Fraunces](https://fonts.google.com/specimen/Fraunces) (variable display serif), [Inter](https://fonts.google.com/specimen/Inter) and [Fira Code](https://fonts.google.com/specimen/Fira+Code), loaded from Google Fonts.
- **Motion**: A small scroll engine in `main.js` maps stretches of the page to a progress of 0 to 1 and eases each scene toward it on every animation frame. Pinned scenes use `position: sticky`; the hero globe is drawn on a 2D canvas. All of it is switched off under `prefers-reduced-motion`, and the page reads in full without JavaScript.

## 🌟 Key Features

- **Intro**: An arch that opens into a full-screen hero.
- **Hero**: The name flips in letter by letter as you scroll, over a globe of connected nodes with signals running along its edges.
- **Arch reveals and a circle wipe**: Sections open through an arch that widens to fill the window; a teal disc grows to cover the screen before the tech stack.
- **Code scene**: A pinned editor window types a short Python class as you scroll.
- **Project Showcase**: A numbered index of nine projects with descriptions, technology tags and GitHub links. On wide screens one sticky arch previews the project under the cursor.
- **Spotlight**: In the story section a circle follows the cursor and shows a teal copy of the section with the illustration.
- **Variable type**: The large titles get heavier letter by letter near the cursor, using the font's weight axis.
- **Contact**: A form that hands the message to the visitor's email app, plus copy-to-clipboard for the address.
- **Responsive**: One layout from phones to large displays; the header folds into a pill menu on small screens.
- **Accessible**: Semantic headings, visible focus states, readable without JavaScript.

## 💻 Running Locally

Since this is a static website, you can run it without any complex installation:

1. **Option 1: Open Directly**
   Double-click `index.html` to open it in your default browser.

2. **Option 2: Using a local server (Recommended)**
   If you have Node.js installed, run:
   ```bash
   npx serve .
   ```
   Then visit `http://localhost:3000`.

## 📂 Project Structure

```text
├── index.html        # Main entry point
├── style.css         # Design tokens, layout and responsive styles
├── main.js           # Scroll scenes, hero canvas, menu, contact form
├── src/
│   ├── png/          # Logos, icons and avatars
│   ├── webp/         # Optimized photos and project previews
│   ├── svg/          # Icons and preloader
│   ├── mp3/          # Background audio
│   └── pdf/          # Resume / CV
└── README.md         # Project documentation
```

## 🚀 Deployment

The site is deployed on [Vercel](https://alikhamiscv.vercel.app/) and redeploys automatically on every push to `main`.

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).

---

**Built with ❤️ by Ali Khamis**
[GitHub Profile](https://github.com/Ali-Khamis45) | [LinkedIn](https://www.linkedin.com/in/ali-mohammed-khamis/)
