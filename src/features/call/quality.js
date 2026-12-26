/**
 * Per-link network quality from RTCPeerConnection stats.
 *
 * Levels: 0 good, 1 fair, 2 poor. Downgrades are fast (2 bad samples) and
 * upgrades are slow (5 good samples), so quality doesn't flap on a jittery
 * connection. The caller maps levels to sender settings.
 */

export const LEVEL = { GOOD: 0, FAIR: 1, POOR: 2 };

const DOWN_AFTER = 2;
const UP_AFTER = 5;

/** Classify one stats sample. Pure, so it's easy to reason about and test. */
export function classify({ loss = 0, rtt = 0, outKbps = null }) {
  // The bandwidth estimate only grows as far as the video needs (a still
  // picture needs little), so a low value alone is not a weak link. Only a
  // drop well below its ~300 kbps starting point means real congestion.
  if (loss > 0.1 || rtt > 0.6 || (outKbps !== null && outKbps < 120)) return LEVEL.POOR;
  if (loss > 0.03 || rtt > 0.3) return LEVEL.FAIR;
  return LEVEL.GOOD;
}

/** Apply hysteresis to a stream of raw levels. Returns the new stable level. */
export function settle(track, raw) {
  const t = track;
  if (raw > t.level) {
    t.worse = (t.worse || 0) + 1; t.better = 0;
    if (t.worse >= DOWN_AFTER) { t.level = raw; t.worse = 0; }
  } else if (raw < t.level) {
    t.better = (t.better || 0) + 1; t.worse = 0;
    if (t.better >= UP_AFTER) { t.level -= 1; t.better = 0; } // recover one step at a time
  } else {
    t.worse = 0; t.better = 0;
  }
  return t.level;
}

/**
 * Read what matters from getStats(). `prev` holds the last cumulative
 * counters so loss is measured over the interval, not since the call began.
 */
export async function sample(pc, prev = {}) {
  const report = await pc.getStats();
  let rtt = 0; let estimateKbps = null; let videoBytes = 0;
  let sentLost = 0; let sentTotal = 0;
  let recvLost = 0; let recvTotal = 0;
  let relayed = false;
  const next = {};

  report.forEach((r) => {
    if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') {
      if (typeof r.currentRoundTripTime === 'number') rtt = Math.max(rtt, r.currentRoundTripTime);
      if (typeof r.availableOutgoingBitrate === 'number') estimateKbps = r.availableOutgoingBitrate / 1000;
      // Either end on a TURN relay means the media goes through the relay server.
      const ends = [report.get(r.localCandidateId), report.get(r.remoteCandidateId)];
      if (ends.some((c) => c?.candidateType === 'relay')) relayed = true;
    }
    // What the other side reports about the media we send.
    if (r.type === 'remote-inbound-rtp') {
      if (typeof r.roundTripTime === 'number') rtt = Math.max(rtt, r.roundTripTime);
      if (typeof r.fractionLost === 'number') { sentLost += r.fractionLost; sentTotal += 1; }
    }
    if (r.type === 'outbound-rtp' && r.kind === 'video') videoBytes += r.bytesSent || 0;
    // Media we receive: count loss over this interval.
    if (r.type === 'inbound-rtp' && (r.kind === 'audio' || r.kind === 'video')) {
      const key = `in-${r.kind}`;
      next[key] = { lost: r.packetsLost || 0, recv: r.packetsReceived || 0 };
      const p = prev[key];
      if (p) {
        recvLost += Math.max(0, next[key].lost - p.lost);
        recvTotal += Math.max(0, next[key].recv - p.recv) + Math.max(0, next[key].lost - p.lost);
      }
    }
  });

  // The bandwidth estimate only means something while video is flowing; with
  // the camera off it sits at its starting value and would look like a weak link.
  next.videoBytes = videoBytes;
  const sendingVideo = prev.videoBytes !== undefined && videoBytes > prev.videoBytes;
  const outKbps = sendingVideo ? estimateKbps : null;

  return {
    relayed,
    counters: next,
    send: { loss: sentTotal ? sentLost / sentTotal : 0, rtt, outKbps },
    recv: { loss: recvTotal ? recvLost / recvTotal : 0, rtt },
  };
}
