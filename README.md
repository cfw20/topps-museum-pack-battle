# Museum Pack Battle

Unofficial private fan game for the 2025–26 Topps Museum Collection UEFA Club Competitions. It is not affiliated with Topps, Fanatics, UEFA, or the players. No real money is charged.

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:4173`. The first browser session is the owner and can open the Owner Lab. A second browser session joins as a guest, which is how private rooms are tested.

`npm start` serves a production build. `npm run check` checks pack structure, odds, and scoring.

Identity uses the Grok Build app headers (`x-grok-user-id`, `x-grok-user-name`, `x-grok-user-email`, `x-grok-app-role`) when a host sends them. Local play uses an HttpOnly session cookie. Set `MUSEUM_STRICT_IDENTITY=1` to refuse anonymous sessions.
