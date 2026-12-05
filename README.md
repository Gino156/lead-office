# Lead Office: a live 3D showcase of an autonomous AI lead-gen team

React + Vite + TypeScript + react-three-fiber. Four AI agents walk a low-poly office and run a full
lead-gen pipeline (scrape, qualify, outreach, book) while a glass HUD shows the KPIs ticking up.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

## File tree

```
├─ index.html
├─ package.json / tsconfig.json / vite.config.ts / tailwind.config.js / postcss.config.js
├─ public/models/{characters,furniture}/     <- put .glb files here
└─ src/
   ├─ main.tsx, App.tsx, index.css
   ├─ data/
   │  ├─ simulation.ts       agents, stations, waypoint graph + pathfinding, niches, scripted routes, bubbles
   │  └─ assets.ts           model URL map (the swap point for KayKit / Kenney .glb files)
   ├─ hooks/
   │  └─ useLeadSimulation.ts   simulation engine (movement, events, KPIs, surge) + React hook
   └─ components/
      ├─ scene/   OfficeScene, Office, Furniture, AssetWrapper, CameraRig, DataPackets
      ├─ agents/  Agent, CharacterAsset, LowPolyBot
      └─ ui/      TopKpiBar, ControlDock, AgentInspector, ActivityFeed, SurgeBanner, BrandChip, AnimatedNumber
```

## Swapping in itch.io models (KayKit / Kenney)

1. Copy the `.glb` into `public/models/characters/` or `public/models/furniture/`.
2. Open `src/data/assets.ts` and set the URL, for example:
   ```ts
   export const CHARACTER_MODELS = { scout: '/models/characters/Mage.glb', nova: undefined, ... };
   export const FURNITURE_MODELS = { desk: '/models/furniture/desk.glb', ... };
   ```
3. Characters: animation clips are matched by name (`walk`, `idle`, `interact`, `cheer`...). Adjust the
   regexes in `CLIP_MATCH` in `components/agents/CharacterAsset.tsx` if your pack names clips differently.
4. If a model is too big, small or faces the wrong way, change `CHARACTER_TUNING` / `FURNITURE_TUNING`.
5. A missing or broken file automatically falls back to the built-in low-poly mesh.

Furniture models replace the whole piece (a `desk` model replaces the desk body; monitors are separate
slots). Model origin should sit at floor level, centered.

## Things you will likely edit

- `NICHES` in `simulation.ts`: copy, companies, deal sizes per market.
- `SCRIPTS` in `simulation.ts`: each agent's route, durations and speech bubbles.
- `SEED_KPIS` and `PIPELINE_WEIGHT`: starting numbers and how pipeline value is estimated
  (monthly deal x 12 x 0.25 per booked meeting).
- `FONT_URL` in `assets.ts`: the in-world screen text downloads a default font from a CDN. Set a local
  font in `public/fonts/` for fully offline demos.
