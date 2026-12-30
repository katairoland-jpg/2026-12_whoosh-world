// Parts of the game that can be switched off without losing their code.
// RINKS: all hockey rinks: the ice halls of Hungary, rinks on the land, on the map and from space, the panel, search, keys R and N.
// Off since 2026-12-30. Set it to true and run "npm run build" to bring everything back. Players keep the rinks they have visited.
// Before that: src/rinks.js asks the public Overpass server up to 25 large questions for each new player. Better collect them once into a file.
export const RINKS=false
