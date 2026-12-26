# Parley web

React 19 + Vite + Tailwind. Run the API first (see the backend README), then:

```powershell
npm install
npm run dev     # http://localhost:5173, proxies /api and /ws to :8000
```

## Where things live

```
src/config/env.js          API / WebSocket origins (one place)
src/features/call/         the call engine
  RoomSocket.js            reconnecting room WebSocket
  MeshCall.js              full-mesh WebRTC, perfect negotiation, active speaker
  useMeshCall.js           React binding (useSyncExternalStore)
  components/              Lobby, Stage, VideoTile, ControlBar, SidePanel
src/pages/room/LiveRoom.jsx  the room page
src/components/landing/    marketing page
src/components/brand/      logo
tailwind.config.js         Parley palette (ember, saffron, mint, ink, paper)
```

## Testing a call on one machine

Open `http://localhost:5173` and `http://127.0.0.1:5173` side by side. Different
hosts keep separate logins. Sign in as two demo users (from `seed_demo`) and join
the same room. For phones on your Wi-Fi, use `http://<your-LAN-IP>:5173`; the
camera needs HTTPS off localhost, so use a tunnel for that.

## Testing relayed (TURN) calls

`npm run turn` starts a local TURN relay that accepts the backend's expiring
logins (see the backend README for the `.env` lines). To force every link
through it, the way people on strict networks connect, run this in each
browser tab's console and rejoin the room:

```js
localStorage.setItem('parley:forceRelay', '1')
```

or build with `VITE_FORCE_RELAY=true`. `window.__parley.state.network.relayed`
shows which links go through the relay. Remove the key to go back to normal.
The local relay is for development only; production uses coturn.

