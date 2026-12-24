# New York rebuild — asset sources

The browser game loads authored GLB models rather than generating character/building silhouettes from primitive meshes.

## Authored environment and vehicle models

These Mint originals are published under CC0 1.0 Universal. The source pages identify the downloadable GLB and the license.

| In-game asset | Source |
|---|---|
| New York City Block | https://mint.gg/free-3d-models/new-york-city-block |
| Apartment Tower Block | https://mint.gg/free-3d-models/apartment-tower-block |
| Downtown Storefront Row | https://mint.gg/free-3d-models/downtown-storefront-row |
| Realistic City Building | https://mint.gg/free-3d-models/realistic-city-building |
| Vintage Yellow Taxi | https://mint.gg/free-3d-models/vintage-yellow-taxi |
| Green Metal Dumpster | https://mint.gg/free-3d-models/green-metal-dumpster |

## Rigged characters

The character runtime uses Ara 3D Gen's `ara3d` JavaScript library to build rigged, animated Three.js characters from deterministic character parameters. Only the animation clips needed for the player and NPCs are requested at runtime.

- Documentation: https://ara3dgen.com/docs/library/
- Character schema: https://ara3dgen.com/schemas/character.v1.json

## Visual quality gate

Do not substitute primitive humanoid or building placeholders if a required authored asset fails to load. Fail visibly, diagnose the asset request, and fix the asset pipeline. Keep the world browser-native and profile the high-detail player model separately from medium-detail NPCs.
