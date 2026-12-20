# Cessna 172 Parts ID — AMT Learning & Evaluation Tool

Web-based learning and evaluation platform built for the study:
**"Development and Evaluation of a Web-Based Cessna 172 Parts Identification Learning Tool for AMT Students."**

- **Live Site:** https://cessna-172-parts-id.vercel.app
- **Source Repository:** https://github.com/JohnLeaneIbarra/Airlink

---

## Features

- **Dashboard & Progress Tracker**
  - Organized into **3 core AMT categories (62 parts total)**:
    - **Airframe** (`ATA 52 / 53 / 55 / 57`) — 24 parts
    - **Powerplant** (`ATA 61 / 71 / 72 / 73 / 74`) — 30 parts
    - **Landing Gear** (`ATA 32`) — 8 parts
  - Search and status filters (*All*, *In Progress*, *Completed*, *Not Started*), personal auto-saved AMT study notes per category, and a 4-step workflow guide.
- **Interactive 3D Aircraft Explorer**
  - Powered by **Three.js (`0.168.0`)** PBR rendering inside a dark industrial hangar backdrop (toggleable blueprint reference grid).
  - **5 separate 3D assemblies:**
    - **Cessna 172** (`cessna172.glb`) — full aircraft with spinning propeller & spinner, navigation/strobe/beacon/landing lights, detailed interior, clickable per-part highlighting, X-Ray cutaway mode, and world-space Exploded View.
    - **Wing** — interactive multi-part procedural airfoil with spars, ribs, fuel tank, flap, aileron, strut, pitot tube, and lights.
    - **Engine** (`engine_ni_dave.glb`, lazy-loaded) — horizontally opposed 4-cylinder (H-O-4) engine with procedural firewall, oil cooler, 24V battery, air intake, and alternator belt.
    - **Landing Gear** (`landing_gear_ni_dave.glb`, lazy-loaded) — tricycle gear with shimmy dampener, brake master cylinders, spring-steel main legs, discs, calipers, and hydraulic lines.
    - **Cockpit** — interactive flight deck with canvas-rendered instruments (ASI, Attitude Indicator, Altimeter), avionics stack, circuit breakers, fuel selector valve, yokes, levers, and seats.
  - **Controls & Modes:**
    - Camera presets (*Iso*, *Front*, *Top*, *Side*, *Cockpit*, *Engine*) adapted per model, unobstructed overhead `Top` view, and double-click to reset view.
    - Toolbar toggles (*Prop*, *Lights*, *X-Ray*, *Auto-Orbit*, *Pins*, *Key Pins / All 62 Pins*, *Grid*, *Reset*) with hover tooltips.
    - Live search bar and category filter inside **Parts Inspector** (62 parts).
    - **Exploded View** slider and **3D Find-It Challenge** mode (automatically switches to Cessna 172 and displays clickable pins).
    - Selected part **Definition & How It Works** and **AMT Inspection Check** panel displayed outside the 3D viewport for readability.
- **Quiz & Study Evaluation**
  - Supports **Practice**, **Pre-Test (Baseline)**, and **Post-Test (Evaluation)** modes scoped to all categories or a single category (5, 10, or 15 questions).
  - Keyboard shortcuts (`A–D` / `1–4` to answer, `Enter` for next), live timer, answer review breakdown, attempt history table, and one-click **CSV Export** (`cessna172_amt_evaluation_log.csv`).

---

## Project Structure

Zero build step — pure HTML, CSS, ES-module JavaScript, Tailwind CSS CDN, and Three.js via import map.

```text
Airlink/
├── index.html                           # App shell & 4 views (Dashboard, 3D Explorer, Quiz, About)
├── vercel.json                          # Clean URLs & GLB binary MIME / immutable cache headers
├── .gitignore
├── css/
│   └── styles.css                       # Hangar backdrop, animations, and UI styling
├── js/
│   ├── data.js                          # 3 AMT categories / 62 Cessna 172 parts dataset
│   ├── app.js                           # Navigation, progress, modal, search, quiz, CSV export
│   ├── model-viewer.js                  # Three.js viewer, lighting, hangar, raycasting, animation
│   └── sub-models.js                    # Procedural Wing & Cockpit (+ fallback Engine/Gear) models
└── assets/
    ├── images/
    │   ├── cessna-172-hero.jpg          # Dashboard hero banner
    │   └── hangar-bg.jpg                # Website dark hangar background
    └── models/
        ├── cessna172.glb                # Main Cessna 172 (43.61 MB)
        ├── engine_ni_dave.glb           # H-O-4 Engine (59.95 MB, lazy-loaded)
        └── landing_gear_ni_dave.glb     # Landing Gear (2.94 MB, lazy-loaded)
```

---

## Running Locally

Because Three.js uses ES modules and `fetch()` for `.glb` files, serve the folder over HTTP rather than double-clicking `index.html`:

```bash
# Option 1: Node (zero install)
npx serve .

# Option 2: Python 3
python -m http.server 4173
```

Then open the printed `http://localhost:...` URL in a modern browser. (Internet access is required for Tailwind CSS, Google Fonts, and Three.js CDN imports.)

---

## Deployment & Maintenance Notes

- **Vercel Deployment:** Connect the GitHub repository to Vercel with **Framework Preset:** `Other`, **Build Command:** *(empty)*, **Output Directory:** `.`. Pushes to `main` deploy automatically.
- **GLB Caching (`vercel.json`):** Files under `/assets/models/*.glb` are cached with `Cache-Control: public, max-age=31536000, immutable`. If you ever replace a 3D model, **give the new file a new filename** (and update the path in `js/model-viewer.js`) so returning browsers download the updated model.
- **Data Storage:** Student mastery marks, study notes, and quiz logs are stored locally per browser in `localStorage` (no backend database). Students should click **Export Evaluation Log (CSV)** to submit scores for analysis.
- **First-Load Tip:** `cessna172.glb` (43.61 MB) and `engine_ni_dave.glb` (59.95 MB) are large high-detail models. Open the site once on the presentation device beforehand so browsers cache them locally.
- **3D Model Credit:** `"Cessna172"` by **KOG_THORNS** on Sketchfab (`assets/models/cessna172.glb`), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (free for educational, public, and commercial use with attribution; unmodified GLB asset).
