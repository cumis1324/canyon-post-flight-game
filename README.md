# Canyon Post — Red Mesa Mail Run

A small browser flight game: fly a mail plane through a red-mesa canyon,
thread the rings, drop cargo on target, rescue through a storm, and land.
Canvas 2D rendering with WebAudio sound, no external assets, no network
requests — plain static files.

Built in December 2026 as an entry to a make.fun "best flight game"
competition (free entry, $100 prize pool shared by the top 50). It finished
unranked in a field of about eleven thousand entries and won no prize; it is
published here as a portfolio piece, as submitted.

## Play

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Keyboard and mouse. `main.ts` is the competition hand-in program: it copies
`game/` and `screenshots/` to the output directory and writes the dossier
with the vendored `vendor/makefun-game.ts` library.

## Layout

- `game/` — the game (`index.html` + ES modules under `game/src/`)
- `screenshots/` — four staged screenshots of real gameplay
- `serve.ts` — zero-dependency static server for local play
- `main.ts` — hand-in / dossier builder

MIT licensed.
