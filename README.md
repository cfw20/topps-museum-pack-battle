# Museum Pack Battle

Unofficial fan game for the 2025–26 Topps Museum Collection UEFA Club Competitions. It is not affiliated with Topps, Fanatics, UEFA, or the players. No real money is charged.

The production site is a static Vite build. Pack ripping, the card gallery, scoring, AI battles, tournaments, pass-and-play, challenge codes, the vault, the sandbox store, and the Owner Lab all run in the browser. Progress is stored in `localStorage`.

A normal Hobby Box is 8 cards and always exactly 4 numbered cards: 4 unnumbered base cards, 1 numbered base parallel, and 3 serial-numbered hits (autograph, relic, autograph relic). Roll of Honor or The Grail, when it hits, replaces one plain base and stays unnumbered so it does not become a fifth serial. Hat-Trick packs and the Museum Gold Jackpot can carry more numbered cards. Player cutouts are transparent files bundled in the repo. `node scripts/fetch-cutouts.mjs` refreshes them from TheSportsDB, then Wikimedia Commons with rembg. `node scripts/fetch-signatures.mjs` bundles real Wikimedia signatures. Players with no public signature are left blank.

The Card Gallery shows every subset, parallel, and 1/1 before you rip. Click any card in a pack, battle, or the vault to open the full-size tilt view and its point breakdown. Scoring modes in the Owner Lab are Standard Museum, High-Roller Chase, Rookie Hunter, and Custom.

Packs on the floor: Hobby, Single Vault, Hat-Trick, Hat-Trick Box, Rookie Spotlight, Relic Hunter, Legends Vault, Mini-Case, Full Case, Pick-Your-Club, and Museum Gold Jackpot. Battles add Best-of-3, Hat-Trick Showdown, Mini-Case War, a High-Roller wager, and 4- and 8-player knockouts. Modifiers are Rookie Surge, Double-or-Nothing, Relic Rampage, Low-Numbered Bounty, Legend Boost, and Sudden Death Always On. Rip speed is Dramatic, Fast, or Instant. Display sleeves are Obsidian Gold, Emerald Vault, Royal Sapphire, and Crimson Velvet.

GitHub Pages: [https://cfw20.github.io/topps-museum-pack-battle/](https://cfw20.github.io/topps-museum-pack-battle/)

## Local server

```bash
npm install
npm run dev
```

Open `http://localhost:4173`. `npm run dev` and `npm start` also keep the Express API, including live multiplayer rooms. The first browser session is the owner. A second session joins as a guest.

`npm run build` writes the static site to `dist/`. `npm run check` checks pack structure, odds, and scoring.

Identity on the local server uses the Grok Build app headers (`x-grok-user-id`, `x-grok-user-name`, `x-grok-user-email`, `x-grok-app-role`) when a host sends them. Local play uses an HttpOnly session cookie. Set `MUSEUM_STRICT_IDENTITY=1` to refuse anonymous sessions.
