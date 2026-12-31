COIN HUNTER MULTIPLAYER — DEPLOYMENT NOTES

FILES
- public/index.html : game client (CrazyGames upload build)
- server.js         : realtime multiplayer server
- package.json      : Node.js dependencies

IMPORTANT
CrazyGames hosts game files but does NOT provide your multiplayer server.
You must deploy server.js to a Node.js host (for example Render, Railway, or your own VPS),
then replace SERVER_URL in public/index.html with the deployed HTTPS server URL.
Until this is done, online rooms and matchmaking will not connect.

DEPLOY SERVER
1. Create a Node.js web service from this folder/repository.
2. Build command: npm install
3. Start command: npm start
4. The service listens on process.env.PORT.
5. Test https://YOUR-SERVER-URL/health and expect JSON with "ok": true.
6. In public/index.html replace:
   const SERVER_URL = "https://YOUR-SERVER-URL";
   with your real server URL, e.g. https://your-app.onrender.com
7. Upload the contents of the public folder to CrazyGames (index.html and any assets).

FEATURES
- Create room with a 6-character room code
- Join room using a code
- Quick Match queue (pairs two waiting players)
- Live opponent score updates
- CrazyGames room update / invite integration when SDK is available

CURRENT PROTOTYPE LIMITATIONS
- This is a playable multiplayer prototype, not yet production-hardened.
- The game session is synchronized for lobby, scores and match result; each player catches coins locally.
- Quick Match requires another player to be online at the same time.
- Add server-authoritative gameplay, reconnect handling, rate limiting, and testing before a public launch.
- CrazyGames approval and multiplayer requirements still apply.
