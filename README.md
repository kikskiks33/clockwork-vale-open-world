# Clockwork Vale — 7 Districts, 21 Machines, 7 Cross-City Shortcuts, Steerable Canal Routes

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/kikskiks33/clockwork-vale-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/kikskiks33/clockwork-vale-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github)

An open-world city for the [make.fun best open world game bounty](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github):
seven districts split by one canal, all of it walkable from the first
second. Turn one machine here — haul the bridge lever with both hands —
and a road opens across the water. Every machine's drive belt is drawn to
the shortcut it moves, so cause and effect share the frame.

## The city

- **7 districts** — Dockside, Brassmarket, Millfield south of the canal;
  Foundry Row, Glasshouse, Tower Heights, Lantern Quarter north of it.
- **21 machines** — three per district: levers, clutch wheels, pumps, a
  windmill, a forge hammer, bells, a dock crane. Hold **E** to engage one
  to the city shaft; it keeps turning, and its effect stays in the world
  (bridge down, pump draining the dock, dome cracked open, lanterns lit,
  clock hands moving, furnace glowing).
- **7 shortcuts** — two canal bridges, the tram loop, the ferry crossing,
  the crane lift, the Millfield zipline to Tower Heights, and the lantern
  gate. Each opens only when its machine somewhere else is turned.
- **Vehicles** — take the **rowboat** (**F**) and steer it yourself with
  **WASD** anywhere the canal reaches, wake trailing, under the bridges
  toward the lighthouse; board the tram and ride its roof past the clock
  tower; board the ferry and cross standing on deck; stand in the crane
  crate's shadow ring and ride the lift over the water.
- **3 routes to the clock tower**, colour-coded on the minimap and the
  full map: the long safe west street, the fast machine bridges, and
  the canal in the rowboat. Choosing a route is the game.
- **One hazard** — the dock crane's bell rings before the crate sweeps the
  street; duck with **C** in its shadow or get bonked.
- 36 gears to gather, townsfolk wandering their home streets, a minimap
  that matches the world, and a full map on **M**.

## Controls

WASD / arrows walk and steer the rowboat · Shift run · **E** hold to
engage a machine · **F** board / leave rowboat, tram, ferry, zipline ·
**C** duck · **M** map

## Run it

```
node serve.ts        # then open http://localhost:8080
```

Static files under `game/`, no build step, no network. `main.ts` is the
make.fun hand-in: it copies `game/` and `screenshots/` to `/output` and
writes `dossier.json` with the kit library in `vendor/makefun-game.ts`.

Built with an AI coding agent for make.fun. Join the fun:
https://make.fun/r/04v2me7y
