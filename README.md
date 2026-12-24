# New York Showdown — Browser Game

A browser-native, third-person 3D New York sandbox built with Babylon.js and Vite. The browser build is the active product direction; the earlier Godot prototype is retained as legacy work and is not the browser runtime.

## Run locally
- Install Node.js 20 or newer.
- Run `npm install`.
- Run `npm run dev` and open the local URL shown by Vite.
- Run `npm run build` to create the static production site in `dist/`.
- Run `npm test` after building for the output smoke test.

## Controls
- WASD: move; mouse: orbit camera / aim (click game to capture pointer)
- Shift: sprint; Ctrl + Shift: slide; Space: jump
- Left mouse: fire; Q: toggle build mode; left mouse in build mode: place wall
- R: reload or rotate a build piece; E: talk / interact; 1–5: hotbar; Esc: pause

## Current browser foundation
- Babylon.js real-time 3D scene with third-person follow camera, lighting, fog, shadows, and quality scaling.
- Procedural Manhattan-inspired street grid, building facades, windows, storefront landmarks, parked cars, street trees, and lamps.
- Original procedural humanoid character rigs with walk cycles and a small passive character cast.
- Title screen, HUD, vitality/shield meters, hotbar, pause menu, and settings.
- Sprinting, jumping, sliding, basic hitscan feedback, reload, interaction prompts, and placeable wall pieces.
- Open-ended free roam: no storm, shrinking zone, match objective, forced combat, or victory condition.

## Development status
This is an early playable browser foundation, not yet a finished Fortnite-quality game. The current character and environment geometry is procedural placeholder art. Remaining production work includes bespoke skinned character assets and likeness work, full animation sets, detailed enterable interiors, vehicle driving, a complete building/editing system, weapon variety and effects, ambient audio, robust collision/navigation, persistence, accessibility, mobile touch controls, performance profiling, and broad browser/device testing.

The goal is a polished, original third-person sandbox inspired by the breadth of Fortnite's systems and presentation. It will not copy Fortnite's proprietary maps, assets, UI artwork, or protected content. No storm and no required objective remain intentional design constraints.
