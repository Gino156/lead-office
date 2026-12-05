#  AI Lead-Gen Virtual Office (3D Showcase)

An interactive, low-poly 3D web application inspired by **SkyOffice** and cozy indie game aesthetics. Built for AI automation agencies and B2B builders, this project replaces static pitch decks with a live, bustling virtual office where autonomous AI agents execute an end-to-end lead generation pipeline in real time.

---

## ✨ Features

- **Isometric 3D Office Diorama:** Orbitable and zoomable low-poly workspace featuring server racks, workstation pods, a coffee station, potted plants, and a live wall-mounted pipeline & revenue board.
- **4 Autonomous AI Agents:**
  - **Scout (Cyan)** — Scrapes raw B2B company data and buying signals from the Server Rack Terminal and delivers batches to Nova.
  - **Nova (Violet)** — Verifies work emails, scores Ideal Customer Profile (ICP) fit, and hands off qualified leads.
  - **Blaze (Amber)** — Writes hyper-personalized cold emails/DMs, takes occasional espresso breaks, and launches multi-channel sequences.
  - **Ace (Emerald)** — Triages positive replies, handles objections, and books discovery calls on the calendar board.
- **Interactive Client HUD:**
  - **Live KPI Ticker:** Real-time metrics for *Leads Scraped*, *ICP Qualified*, *Emails Sent*, *Meetings Booked*, and *Est. Pipeline Value*.
  - **Control Dock:** Playback speed controls (`1x Live`, `3x Fast-Forward`, `Pause`), niche switcher (`B2B SaaS`, `Real Estate`, `Marketing Agencies`, `Medical Clinics`), and a **⚡ Simulate Lead Surge** trigger for live sales demos.
  - **Agent Inspector Drawer:** Click any 3D agent to focus the camera and inspect live terminal logs, tasks, and efficiency metrics.
  - **Collapsible Activity Feed:** Real-time timestamped log of pipeline actions.
- **Swappable 3D Assets (`AssetWrapper`):** Clean procedural low-poly meshes out of the box, structured so you can easily drop in custom `.glb` / `.gltf` models (e.g., KayKit or Kenney packs).
- **Automation-Ready Engine:** Central `SimEngine` state store designed to ingest real webhook/Realtime events from **n8n**, Make, or Supabase.

---

## 🛠️ Tech Stack

- **Framework:** React + TypeScript + Vite
- **3D Rendering:** Three.js, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`
- **Styling & Icons:** Tailwind CSS, `lucide-react`

---

## 📁 Project Structure

```text
src/
├── components/
│   ├── scene/          # 3D office environment, camera rig, lighting, data packets, AssetWrapper
│   ├── agents/         # AI worker meshes, animations, waypoint navigation, 3D speech bubbles
│   └── ui/             # Glassmorphic HUD (KPI bar, control dock, inspector drawer, activity feed)
├── data/
│   └── simulation.ts   # Agent definitions, station coordinates, niche datasets, pathfinding
├── hooks/
│   └── useLeadSimulation.ts  # Core SimEngine state store and tick loop
└── App.tsx             # Canvas setup and UI overlay composition
```

## 🏗️ Getting Started

Prerequisites:
- Node.js (v18+ recommended)
- npm or pnpm

Installation
# 1. Clone the repository
```
git clone [https://github.com/](https://github.com/)<your-username>/<your-repo-name>.git
cd <your-repo-name>
```
# 2. Install dependencies
```
npm install
```

# 3. Start the development server
```
npm run dev
```

Open http://localhost:5173 in your browser to explore the 3D office.

## Customizing 3D Models (.glb / .gltf)

To replace the default low-poly procedural characters or props with custom models (such as KayKit or Kenney asset packs):

1. Place your .glb files inside public/models/ (e.g., public/models/scout.glb).
2. Pass the modelUrl prop to the AssetWrapper component in your scene/agent files:
```tsx
<AssetWrapper modelUrl="/models/scout.glb" scale="{1}"/>
```

## Connecting to n8n (Optional Live Mode)

The simulation engine (src/hooks/useLeadSimulation.ts) can be wired to real automation workflows using n8n + Supabase Realtime (or WebSockets):

1. Create an office_events table in Supabase with Realtime enabled.
2. Add a Supabase / HTTP Request node at the end of your n8n workflow steps (scrape, qualify, send, book).
3. Subscribe to INSERT events in your React app and forward payloads to the simulation engine to animate agents and update KPIs live.

## License

MIT License — feel free to use and adapt for client demos, agency portfolios, or internal automation dashboards.