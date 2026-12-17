# Museum Pack Battle

Unofficial fan game for the 2025–26 Topps Museum Collection UEFA Club Competitions. It is not affiliated with Topps, Fanatics, UEFA, or the players. No real money is charged.

The production site is a static Vite build. Pack ripping, scoring, AI battles, pass-and-play, challenge codes, the vault, the sandbox store, and the Owner Lab all run in the browser. Progress is stored in `localStorage`.

GitHub Pages: [https://cfw20.github.io/topps-museum-pack-battle/](https://cfw20.github.io/topps-museum-pack-battle/)

## Local server

```bash
npm install
npm run dev
```

Open `http://localhost:4173`. `npm run dev` and `npm start` also keep the Express API, including live multiplayer rooms. The first browser session is the owner. A second session joins as a guest.

`npm run build` writes the static site to `dist/`. `npm run check` checks pack structure, odds, and scoring.

Identity on the local server uses the Grok Build app headers (`x-grok-user-id`, `x-grok-user-name`, `x-grok-user-email`, `x-grok-app-role`) when a host sends them. Local play uses an HttpOnly session cookie. Set `MUSEUM_STRICT_IDENTITY=1` to refuse anonymous sessions.
