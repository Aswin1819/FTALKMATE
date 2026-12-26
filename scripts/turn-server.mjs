// Local TURN server for testing calls that cannot connect directly.
//
// Auth follows coturn's `use-auth-secret` scheme (the "TURN REST API"):
// the backend hands out username = "<unix expiry>:<user id>" and
// password = base64(HMAC-SHA1(TURN_SECRET, username)). Nothing is stored
// here, and the same backend settings work with coturn in production.
//
//   npm run turn                       # 127.0.0.1:3478, this machine only
//   TURN_HOST=192.168.1.20 npm run turn  # reachable from phones on the LAN
import crypto from 'node:crypto';
import Turn from 'node-turn';

const SECRET = process.env.TURN_SECRET || 'parley-local-turn-secret';
const HOST = process.env.TURN_HOST || '127.0.0.1';
const PORT = Number(process.env.TURN_PORT || 3478);
const REALM = process.env.TURN_REALM || 'parley.local';
const MIN_PORT = Number(process.env.TURN_MIN_PORT || 49160);
const MAX_PORT = Number(process.env.TURN_MAX_PORT || 49200);

function passwordFor(username) {
  if (typeof username !== 'string') return undefined;
  const expiry = Number(username.split(':')[0]);
  if (!Number.isFinite(expiry) || expiry * 1000 < Date.now()) return undefined;
  return crypto.createHmac('sha1', SECRET).update(username).digest('base64');
}

// node-turn reads credentials[username]; answer from the secret instead of a table.
const credentials = new Proxy({}, { get: (_, username) => passwordFor(username) });

const server = new Turn({
  authMech: 'long-term',
  realm: REALM,
  credentials,
  listeningIps: [HOST],
  relayIps: [HOST],
  listeningPort: PORT,
  minPort: MIN_PORT,
  maxPort: MAX_PORT,
  debugLevel: process.env.TURN_DEBUG || 'WARN',
});

server.start();
console.log(`TURN listening on ${HOST}:${PORT} (relay ports ${MIN_PORT}-${MAX_PORT}, realm ${REALM})`);

const stop = () => { server.stop(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
