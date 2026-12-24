# New York Showdown — Browser Game

A browser-native third-person 3D New York sandbox built with Babylon.js and Vite. The browser build is the active product direction; the earlier Godot prototype is retained as legacy work and is not the browser runtime.

## Run locally
- Install Node.js 20 or newer.
- Run `npm install`.
- Run `npm run dev` and open the local URL shown by Vite.
- Run `npm run build` to create the static production site in `dist/`.
- Run `npm test` for the build-output smoke test.
- Run `npm run test:e2e` for headless Chromium startup, character selection, inventory, and movement tests. CI also checks the deployed Vercel preview.

## Controls
- WASD: move; mouse: orbit camera / aim (click game to capture pointer)
- Shift: sprint; Ctrl + Shift: slide; Space: jump
- Left mouse: fire; R: reload
- Q: toggle wall building; hotbar 3/4: wall or ramp; R: rotate; F: edit/remove nearby piece
- E: talk / interact / enter or exit interiors and taxis; I: inventory; 1–5: hotbar; M: expand map; Esc: pause
- Touch devices: virtual joystick, swipe camera, and action buttons

## Current browser foundation
- Lightweight title shell lazy-loads the Babylon.js 3D runtime only when the player starts; third-person follow camera, lighting, fog, shadows, and quality scaling.
- Procedural Manhattan-inspired street grid, building facades, windows, storefront landmarks, a Central Park recreation area, parked cars, street trees, and lamps.
- Character selection and original procedural rigs for Jerry, George, Elaine, Kramer, Newman, Frank, Estelle, Morty, Helen, Puddy, Peterman, and the Soup Vendor, with distinctive silhouettes, facial details, walk cycles, passive roaming, and original dialogue.
- Enterable Monk's Cafe, Jerry's apartment, Bodega, and Peterman's interiors with furnishings.
- Enterable, drivable city taxis.
- Title screen, HUD, vitality/shield meters, hotbar, live minimap, pause menu, and settings.
- Sprinting, jumping, sliding, pistol/shotgun ammunition, optional target damage, synthesized sound effects, reload, collectible supplies, wall/ramp placement, structure editing, and interaction prompts.
- Inventory/loadout screen, character selection, and automatic local session saving.
- Installable PWA manifest and service worker shell caching.
- Open-ended free roam: no storm, shrinking zone, match objective, forced combat, or victory condition.

## Development status
This remains an early playable browser foundation, not a finished Fortnite-quality game. Current characters and city assets are procedural original geometry, not final skinned production models. Remaining production work includes bespoke high-detail character models and animation sets, substantially richer city art and enterable buildings, a complete weapon and inventory system, robust combat feedback, advanced construction/editing, vehicle physics and traffic, ambient audio, save persistence, accessibility, mobile performance tuning, and broad real-device/browser testing.

The goal is an original third-person sandbox inspired by the breadth of Fortnite's systems and presentation. It will not copy Fortnite's proprietary maps, assets, UI artwork, or protected content. No storm and no required objective remain intentional design constraints.


Browser CI uses the runner's preinstalled Chrome and runs independent browser validation jobs against the current Vercel preview.
