# EmberLeaf — Multiplayer 2D Monster RPG

A 2D monster-catching RPG inspired by *Pokémon FireRed* featuring trainer accounts, shareable room invite links, live co-op exploration, Gym battles with Badges, and real-time turn-based friend PvP!

## Controls
- **Move:** Arrow Keys or `W A S D`
- **Interact / Talk / Challenge Friend in front of you (A):** `Z`, `Enter`, or `Space`
- **Cancel / Back (B):** `X` or `Escape`
- **Party & Badges Menu:** `P` or `M`

## Features
- **Accounts & Invite Link Multiplayer:** Register a trainer account, click **Invite Friend** to copy your room URL (`?room=SUNLEAF-1`), and share it so your friend can sign up and jump straight into your world.
- **Co-op Exploration & Room Chat:** See your friends and their partner monsters walking live on the map with nameplates and badge counts, plus a built-in Room Chat.
- **Link Battles (Friend PvP):** Press **A** while facing a friend or click **Fight** next to their name in the **Online Trainers** panel to battle head-to-head turn-by-turn.
- **6 Connected Zones & 2 Gyms:**
  - Prof. Alder's Lab → Sunleaf Town → **Sunleaf Gym** (*Leader Aria — Solar Badge*)
  - Route 1 → Summit Outpost → **Summit Gym** (*Leader Vex — Storm Badge*)

## Running Multiplayer Server
```bash
node server.js
```
Then open `http://localhost:8080` in your browser.

### Playing with a Friend on Another Device
- **Same Wi-Fi / LAN:** Replace `localhost` in the Invite URL with your PC's local IPv4 address (e.g. `http://192.168.1.10:8080/?room=SUNLEAF-1`).
- **Over the Internet:** Expose port `8080` with a tunnel such as `cloudflared tunnel --url http://localhost:8080` (or deploy `server.js` to any Node host) and share that public link!

## Running Tests
```bash
node --test tests/game.test.mjs
```
