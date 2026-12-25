# Cessna 172 Parts ID — AMT Learning & Evaluation Tool

Web-based learning and evaluation platform built for the study:
**"Development and Evaluation of a Web-Based Cessna 172 Parts Identification Learning Tool for AMT Students."**

Now built with **React 18**, **Vite 6**, **Tailwind CSS v3**, and **Three.js (`0.168.0`)** (bundled via `npm` — no runtime CDN scripts for Tailwind or Three.js).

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
    - **Cessna 172** (`cessna172.glb`) — full aircraft with spinning propeller & spinner (~1 rev/sec), navigation/strobe/beacon/landing lights, detailed interior, clickable per-part highlighting, X-Ray cutaway mode, and world-space Exploded View.
    - **Wing** — interactive multi-part procedural airfoil with spars, ribs, fuel tank, flap, aileron, strut, pitot tube, and lights.
    - **Engine** (`engine.glb`, lazy-loaded) — horizontally opposed 4-cylinder (H-O-4) engine with procedural firewall, oil cooler, 24V battery, air intake, and alternator belt.
    - **Landing Gear** (`landing_gear.glb`, lazy-loaded) — tricycle gear with shimmy dampener, brake master cylinders, spring-steel main legs, discs, calipers, and hydraulic lines.
    - **Cockpit** — interactive flight deck with canvas-rendered instruments (ASI, Attitude Indicator, Altimeter), avionics stack, circuit breakers, fuel selector valve, yokes, levers, and seats.
  - **Controls & Performance:**
    - Camera presets (*Iso*, *Front*, *Top*, *Side*, *Cockpit*, *Engine*) adapted per model, unobstructed overhead `Top` view, and double-click to reset view.
    - Toolbar toggles (*Prop*, *Lights*, *X-Ray*, *Auto-Orbit*, *Pins*, *Key Pins / All 62 Pins*, *Grid*, *Reset*) with hover tooltips.
    - Live search bar and category filter inside **Parts Inspector** (62 parts).
    - **Exploded View** slider and **3D Find-It Challenge** mode (automatically switches to Cessna 172 and displays clickable blue pins).
    - Selected part **Definition & How It Works** and **AMT Inspection Check** panel displayed outside the 3D viewport for readability.
    - Demand-driven rendering, paused off-tab/off-view WebGL loop, frozen static shadows & hangar matrices, rAF-throttled hover raycasting, and `webglcontextlost` recovery.
- **Quiz & Study Evaluation**
  - Supports **Practice**, **Pre-Test (Baseline)**, and **Post-Test (Evaluation)** modes scoped to all categories or a single category (5, 10, or 15 questions).
  - Keyboard shortcuts (`A–D` / `1–4` to answer, `Enter` for next), live timer, answer review breakdown, attempt history table, and formula-safe **CSV Export** (`cessna172_amt_evaluation_log.csv`).

---

## Project Structure

```text
Airlink/
├── package.json                         # Scripts: dev, build, preview
├── vite.config.js                       # Vite + React build configuration
├── tailwind.config.js                   # Tailwind CSS v3 config (amt slate palette & Inter font)
├── postcss.config.js                    # PostCSS + Autoprefixer
├── vercel.json                          # Vite build settings, security headers, GLB cache rules
├── index.html                           # Entry HTML (favicon, OG tags, Google Fonts)
├── public/
│   └── assets/
│       ├── images/
│       │   ├── cessna-172-hero.jpg      # Dashboard hero banner
│       │   └── hangar-bg.jpg            # Dark hangar background
│       └── models/
│           ├── cessna172.glb            # Main Cessna 172 (43.61 MB)
│           ├── engine.glb               # H-O-4 Engine (59.95 MB, lazy-loaded)
│           └── landing_gear.glb         # Landing Gear (2.94 MB, lazy-loaded)
└── src/
    ├── main.jsx                         # React root mount
    ├── index.css                        # @tailwind directives + hangar & animation styles
    ├── App.jsx                          # App shell, navigation, state, toasts, localStorage
    ├── data/
    │   └── cessnaData.js                # 3 AMT categories / 62 Cessna 172 parts dataset
    ├── three/
    │   ├── modelViewer.js               # Three.js viewer, hangar, raycasting, animation, cleanup
    │   └── subModels.js                 # Procedural Wing & Cockpit (+ fallback Engine/Gear)
    ├── utils/
    │   ├── icons.jsx                    # Inline SVG category icons
    │   └── storage.js                   # Validated localStorage helpers + CSV formula escaping
    └── components/
        ├── Navbar.jsx                   # Top navigation bar (desktop + mobile)
        ├── DashboardView.jsx            # Hero, 4-step guide, KPIs, search, category cards
        ├── CategoryModal.jsx            # Part breakdown modal + auto-saved AMT notes
        ├── ExplorerView.jsx             # 3D workspace, toolbar, Inspector search, definitions
        ├── QuizView.jsx                 # Pre/Post-Test & Practice quiz + history + CSV export
        └── AboutView.jsx                # Study info, FAA/ATA references, CC BY 4.0 credit
```

---

## Easy Client Handoff — 3 Ways to Use or Run

### Option 1: Open the Live Website (Zero Setup)
Share the live link — works immediately in any modern browser:
- **https://cessna-172-parts-id.vercel.app**

*(Tip: Open it once on the presentation device beforehand so `cessna172.glb` and `engine.glb` cache locally.)*

### Option 2: Run Locally from Source (Requires Node.js 18+)
Unzip the project folder, open a terminal inside it, and run:

```bash
npm install
npm run dev
```

Open the printed `http://127.0.0.1:5173` URL in your browser.

To build and test the production bundle locally:

```bash
npm run build
npm run preview
```

Then open `http://127.0.0.1:4173`.

### Option 3: Host the Pre-Built `dist/` Folder (No Node Build Needed)
If you received the pre-built **`Airlink-Cessna172-dist.zip`** (just the compiled static output), serve it with any static server:

```bash
npx serve .
# or with Python 3:
python -m http.server 4173
```

---

## Deployment & Maintenance Notes

- **Vercel Deployment:** Connect the GitHub repository to Vercel — `vercel.json` is pre-configured with **`framework: "vite"`**, **`buildCommand: "npm run build"`**, **`outputDirectory: "dist"`**, security headers (`nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`), and `model/gltf-binary` headers.
- **Saving Vercel Bandwidth:** In Vercel **Settings → General → Pause Project**, you can pause the deployment anytime between client reviews so zero `.glb` bandwidth is used, then click **Unpause** when ready.
- **GLB Caching (`vercel.json`):** Files under `/assets/models/*.glb` are cached as `immutable`. If you ever replace a 3D model, **give the new file a new filename** and update its path in `src/three/modelViewer.js`.
- **Data Storage:** Student mastery marks, study notes, and quiz logs are stored locally per browser in `localStorage` (no backend database). Students should click **Export Evaluation Log (CSV)** to submit scores for analysis.
- **First-Load Tip:** `cessna172.glb` (43.61 MB) and `engine.glb` (59.95 MB) are large high-detail models. Open the site once on the presentation device beforehand so browsers cache them locally.

---

## References & Technical Sources

Part definitions, ATA chapter groupings, and AMT inspection checks in `src/data/cessnaData.js` are summarized for educational study from the following standard aviation references *(not a substitute for approved manufacturer maintenance manuals)*:

- **FAA-H-8083-30B (2023)** — *Aviation Maintenance Technician Handbook – General*, Federal Aviation Administration ([FAA Handbooks & Manuals](https://www.faa.gov/regulations_policies/handbooks_manuals/aviation))
- **FAA-H-8083-31B (2023)** — *Aviation Maintenance Technician Handbook – Airframe* (Vol. 1 & 2), Federal Aviation Administration ([FAA Handbooks & Manuals](https://www.faa.gov/regulations_policies/handbooks_manuals/aviation))
- **FAA-H-8083-32B (2023)** — *Aviation Maintenance Technician Handbook – Powerplant*, Federal Aviation Administration ([FAA Powerplant Handbook](https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/amt_powerplant_handbook))
- **FAA-H-8083-25C (2023)** — *Pilot's Handbook of Aeronautical Knowledge*, Federal Aviation Administration ([FAA PHAK](https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak))
- **ATA Specification 100 / iSpec 2200** — Chapter numbering scheme (`ATA 32` Landing Gear; `ATA 52/53/55/57` Airframe; `ATA 61/71/72/73/74` Powerplant)
- **Cessna 172 Skyhawk (172R/172S) POH / Maintenance Manual** (Textron Aviation) — Aircraft-specific system overview (24V electrical system, integral wing fuel tanks, spring-steel main gear)
- **3D Model — `Cessna172`:** by **KOG_THORNS** on Sketchfab, licensed under [Creative Commons Attribution 4.0 (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/)
