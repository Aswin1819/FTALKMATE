import { captureMedia, mediaErrorReason } from './media';
import RoomSocket, { CLOSE } from './RoomSocket';
import { LEVEL, classify, sample, settle } from './quality';
import { preferOpusDtx } from './sdp';

/**
 * Full-mesh WebRTC call: every participant holds one RTCPeerConnection to
 * every other participant. Good up to ~6-8 people with video; past that you
 * want an SFU, which this class's surface (join/leave/toggle) would hide.
 *
 * Negotiation follows the W3C "perfect negotiation" pattern, so either side
 * may (re)offer at any time and glare is resolved deterministically:
 * the peer with the lower user id is "polite" and yields.
 *
 * Who connects to whom: the newcomer receives `welcome` with the current
 * participants and opens a connection to each. Existing members create
 * their side lazily when the first signal arrives.
 *
 * Camera on/off and screen share use sender.replaceTrack(), so they never
 * need renegotiation; the camera light really goes off when video is off.
 */

const AUDIO_CONSTRAINTS = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
// 540p is plenty for a mesh tile and costs far less CPU/battery to capture and encode than 720p.
const VIDEO_CONSTRAINTS = { width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 20, max: 24 } };
const SPEAKING_THRESHOLD = 0.035;
const REACTION_TTL = 3500;
const MAX_MESSAGES = 300;
const MONITOR_MS = 2000;          // stats cadence while visible
const MONITOR_HIDDEN_MS = 5000;   // and while the tab is in the background
const REBUILD_AFTER_MS = 10000;   // ICE restart didn't help: start the link over

// Upload budget shared across all outgoing video senders (bits/s).
const UPLINK_BUDGET = 2_500_000;
const MIN_VIDEO_BITRATE = 150_000;
const MAX_VIDEO_BITRATE = 1_200_000;

// Relay-only sends every link through TURN, the way people on strict
// networks connect. To test it: VITE_FORCE_RELAY=true, or run
// localStorage.setItem('parley:forceRelay', '1') in the console and rejoin.
function forceRelay() {
  try {
    return import.meta.env.VITE_FORCE_RELAY === 'true' || localStorage.getItem('parley:forceRelay') === '1';
  } catch {
    return false;
  }
}

export default class MeshCall {
  constructor(roomId, { initialAudio = false, initialVideo = false, initialStream = null } = {}) {
    this.roomId = roomId;
    this.listeners = new Set();
    this.peers = new Map(); // userId -> Peer
    this.iceServers = [{ urls: 'stun:stun.l.google.com:19302' }];
    this.selfId = null;
    this.localStream = initialStream || new MediaStream();
    this.cameraTrack = initialStream?.getVideoTracks()[0] || null;
    this.screenTrack = null;
    this.audioCtx = null;
    this.analysers = new Map(); // userId|'self' -> {analyser, source, buf}
    this.speakingTimer = null;
    this.quality = new Map(); // userId -> { send: {level}, recv: {level}, counters }
    this.monitorTimer = null;
    this.onOnline = () => this.handleOnline();
    this.onOffline = () => this.set({ offline: true });
    this.onVisibility = () => this.handleVisibility();

    this.state = {
      status: 'idle', // idle | connecting | live | reconnecting | ended | replaced | error
      error: null,
      selfId: null,
      participants: [], // server records, joined order
      streams: {}, // userId -> MediaStream
      peerStates: {}, // userId -> RTCPeerConnectionState
      speaking: {}, // userId|'self' -> bool
      messages: [],
      reactions: [],
      screenSharer: null,
      notice: null, // { text, at } transient toast-style message
      offline: typeof navigator !== 'undefined' && navigator.onLine === false,
      network: { send: {}, recv: {}, relayed: {} }, // userId -> LEVEL up/down; relayed = via TURN
      local: {
        stream: this.localStream,
        audio: initialAudio,
        video: initialVideo && !!this.cameraTrack,
        screen: false,
        hasMic: !!initialStream?.getAudioTracks().length,
      },
    };
    this.localStream.getAudioTracks().forEach((t) => { t.enabled = initialAudio; });
    if (import.meta.env.DEV) window.__parley = this; // debugging handle in dev only
  }

  // ---- store plumbing (for useSyncExternalStore) --------------------------
  subscribe = (fn) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getSnapshot = () => this.state;

  set(patch) {
    this.state = { ...this.state, ...(typeof patch === 'function' ? patch(this.state) : patch) };
    this.listeners.forEach((fn) => fn());
  }

  setLocal(patch) {
    this.set((s) => ({ local: { ...s.local, ...patch } }));
  }

  // ---- lifecycle -----------------------------------------------------------
  async join(history = []) {
    this.set({ status: 'connecting', messages: history });
    this.ensureAudioContext();
    this.watchSpeaking('self', this.localStream);
    this.socket = new RoomSocket(this.roomId, {
      onMessage: (m) => this.handle(m),
      onStatus: (status, code) => this.onSocketStatus(status, code),
    });
    window.addEventListener('online', this.onOnline);
    window.addEventListener('offline', this.onOffline);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.scheduleMonitor();
    await this.socket.open();
  }

  /**
   * explicit: the person chose to leave (button, navigating away), so the
   * server frees their seat now. A page unload is not explicit: the server
   * holds the seat briefly in case it was a refresh.
   */
  leave({ explicit = true } = {}) {
    if (explicit) this.socket?.send({ type: 'leave' });
    this.socket?.close();
    this.peers.forEach((_, id) => this.closePeer(id));
    this.localStream.getTracks().forEach((t) => t.stop());
    this.screenTrack?.stop();
    clearInterval(this.speakingTimer);
    clearTimeout(this.monitorTimer);
    window.removeEventListener('online', this.onOnline);
    window.removeEventListener('offline', this.onOffline);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.audioCtx?.close().catch(() => {});
    this.set({ status: 'ended' });
  }

  onSocketStatus(status, code) {
    if (status === 'reconnecting') this.set({ status: 'reconnecting' });
    if (status === 'closed') {
      if (code === CLOSE.REPLACED) this.set({ status: 'replaced' });
      else if (this.state.status !== 'ended' && this.state.status !== 'error') {
        this.set({ status: 'error', error: this.state.error || 'connection_closed' });
      }
    }
  }

  // ---- signaling messages --------------------------------------------------
  handle(msg) {
    switch (msg.type) {
      case 'welcome': return this.onWelcome(msg);
      case 'peer_joined': return this.onPeerJoined(msg.participant);
      case 'peer_left': return this.onPeerLeft(msg.user_id);
      case 'signal': return this.onSignal(msg.from, msg.data);
      case 'media': return this.patchParticipant(msg.user_id, { is_muted: msg.is_muted, video_enabled: msg.video_enabled });
      case 'hand': return this.onHand(msg);
      case 'moderated': return this.onModerated(msg);
      case 'host_changed': return this.onHostChanged(msg);
      case 'chat': return this.set((s) => ({
        messages: s.messages.some((m) => m.id === msg.message_id) ? s.messages : [...s.messages.slice(-(MAX_MESSAGES - 1)), {
          id: msg.message_id, user: msg.user_id, username: msg.username, content: msg.message, sent_at: msg.timestamp,
        }],
      }));
      case 'reaction': return this.addReaction(msg.user_id, msg.emoji);
      case 'screen': return this.set({ screenSharer: msg.sharing ? msg.user_id : (this.state.screenSharer === msg.user_id ? null : this.state.screenSharer) });
      case 'room_ended': this.leave(); return this.set({ status: 'ended', error: 'room_ended' });
      case 'replaced': return this.set({ status: 'replaced' });
      case 'error':
        if (['room_full', 'room_not_found', 'password_required', 'removed'].includes(msg.code)) {
          this.set({ status: 'error', error: msg.code });
        }
        return undefined;
      default: return undefined;
    }
  }

  onWelcome({ self, participants, ice_servers: iceServers }) {
    if (iceServers?.length) this.iceServers = iceServers;
    this.selfId = self.user_id;
    // A (re)welcome means a fresh session on the server: rebuild every link.
    this.peers.forEach((_, id) => this.closePeer(id));
    // Keep the server's join order as the hand-raise order for hands already up.
    const ordered = participants.map((p, i) => ({ ...p, hand_raised_at: p.hand_raised ? i : null }));
    this.set({ status: 'live', error: null, selfId: self.user_id, participants: ordered });
    this.announceMedia();
    participants
      .filter((p) => p.user_id !== this.selfId)
      .forEach((p) => this.createPeer(p.user_id, { initiator: true }));
    this.tuneBitrates();
  }

  onHand({ user_id: userId, raised }) {
    this.patchParticipant(userId, { hand_raised: raised, hand_raised_at: raised ? Date.now() : null });
    const me = this.state.participants.find((p) => p.user_id === this.selfId);
    const who = this.state.participants.find((p) => p.user_id === userId);
    if (raised && userId !== this.selfId && me?.role === 'host' && who) this.notify(`${who.username} raised their hand`);
  }

  onHostChanged({ user_id: userId }) {
    this.set((s) => ({
      participants: s.participants.map((p) => ({ ...p, role: p.user_id === userId ? 'host' : (p.role === 'host' ? 'participant' : p.role) })),
    }));
    const who = this.state.participants.find((p) => p.user_id === userId);
    this.notify(userId === this.selfId ? 'You’re now the host' : `${who?.username || 'Someone'} is now the host`);
  }

  onModerated({ action }) {
    if (action === 'mute') {
      if (this.state.local.audio) this.toggleAudio();
      this.notify('The host muted your microphone');
    } else if (action === 'remove') {
      this.leave();
      this.set({ status: 'error', error: 'removed' });
    }
  }

  notify(text) {
    this.set({ notice: { text, at: Date.now() } });
  }

  /** Host-only actions; the server rejects them from anyone else. */
  moderate(action, userId) {
    this.socket?.send({ type: 'moderate', action, user_id: userId });
  }

  onPeerJoined(participant) {
    // Same id again means that user reloaded; their old link is dead.
    if (this.peers.has(participant.user_id)) this.closePeer(participant.user_id);
    this.set((s) => ({
      participants: [...s.participants.filter((p) => p.user_id !== participant.user_id), participant],
    }));
  }

  onPeerLeft(userId) {
    this.closePeer(userId);
    this.set((s) => ({
      participants: s.participants.filter((p) => p.user_id !== userId),
      screenSharer: s.screenSharer === userId ? null : s.screenSharer,
    }));
    this.tuneBitrates();
  }

  patchParticipant(userId, patch) {
    this.set((s) => ({ participants: s.participants.map((p) => (p.user_id === userId ? { ...p, ...patch } : p)) }));
  }

  // ---- peer connections ----------------------------------------------------
  createPeer(remoteId, { initiator }) {
    const pc = new RTCPeerConnection({
      iceServers: this.iceServers,
      bundlePolicy: 'max-bundle',
      iceTransportPolicy: forceRelay() ? 'relay' : 'all',
    });
    const peer = {
      pc,
      polite: this.selfId < remoteId,
      makingOffer: false,
      ignoreOffer: false,
      stream: new MediaStream(),
      disconnectTimer: null,
    };
    this.peers.set(remoteId, peer);

    if (initiator) {
      // Fixed m-line order (audio, video) so replaceTrack works for the call's lifetime.
      pc.addTransceiver(this.audioTrack() || 'audio', { direction: 'sendrecv', streams: [this.localStream] });
      pc.addTransceiver(this.outgoingVideoTrack() || 'video', { direction: 'sendrecv', streams: [this.localStream] });
    }

    pc.onnegotiationneeded = async () => {
      try {
        peer.makingOffer = true;
        await pc.setLocalDescription();
        this.signal(remoteId, { description: pc.localDescription });
      } catch (err) {
        console.warn('[mesh] offer failed', remoteId, err);
      } finally {
        peer.makingOffer = false;
      }
    };

    pc.onicecandidate = ({ candidate }) => {
      if (candidate) this.signal(remoteId, { candidate });
    };

    pc.ontrack = ({ track }) => {
      // Rebuild the stream object so React sees a new reference.
      const tracks = peer.stream.getTracks().filter((t) => t.kind !== track.kind);
      peer.stream = new MediaStream([...tracks, track]);
      track.onunmute = () => this.publishStream(remoteId, peer);
      track.onmute = () => this.publishStream(remoteId, peer);
      this.publishStream(remoteId, peer);
    };

    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      this.set((s) => ({ peerStates: { ...s.peerStates, [remoteId]: st } }));
      clearTimeout(peer.disconnectTimer);
      if (st === 'connected') { clearTimeout(peer.rebuildTimer); peer.rebuildTimer = null; this.applyEncodings(remoteId); }
      if (st === 'failed') this.restartIce(remoteId);
      if (st === 'failed' || st === 'disconnected') this.armRebuild(remoteId, peer);
      if (st === 'disconnected') {
        peer.disconnectTimer = setTimeout(() => {
          if (pc.connectionState === 'disconnected') this.restartIce(remoteId);
        }, 4000);
      }
    };

    this.set((s) => ({ peerStates: { ...s.peerStates, [remoteId]: 'new' } }));
    // A link that never connects (e.g. the TURN server was down while it
    // gathered) fires no failure event, so give it a deadline from the start.
    this.armRebuild(remoteId, peer);
    return peer;
  }

  // If an ICE restart can't save the link (the network path changed, the relay
  // restarted), start over. The impolite side normally drives; the polite side
  // waits twice as long in case the impolite side's connection died silently.
  armRebuild(remoteId, peer) {
    if (peer.rebuildTimer) return;
    peer.rebuildTimer = setTimeout(() => {
      peer.rebuildTimer = null;
      if (this.peers.get(remoteId) === peer && peer.pc.connectionState !== 'connected') this.rebuildPeer(remoteId);
    }, peer.polite ? REBUILD_AFTER_MS * 2 : REBUILD_AFTER_MS);
  }

  rebuildPeer(remoteId) {
    if (!this.peers.has(remoteId)) return;
    this.closePeer(remoteId);
    this.createPeer(remoteId, { initiator: true });
  }

  restartIce(remoteId) {
    const peer = this.peers.get(remoteId);
    if (!peer) return;
    // Only one side restarts to avoid two simultaneous ICE restarts.
    if (!peer.polite) peer.pc.restartIce();
  }

  publishStream(remoteId, peer) {
    this.set((s) => ({ streams: { ...s.streams, [remoteId]: peer.stream } }));
    this.watchSpeaking(remoteId, peer.stream);
  }

  async onSignal(fromId, { description, candidate }) {
    let peer = this.peers.get(fromId);
    const dead = peer && (peer.pc.signalingState === 'closed' || ['failed', 'closed'].includes(peer.pc.connectionState));
    if (dead && description?.type === 'offer') { this.closePeer(fromId); peer = null; }
    if (!peer) {
      if (!description || description.type !== 'offer') return; // stray candidate/answer from a dead session
      peer = this.createPeer(fromId, { initiator: false });
    }
    const { pc } = peer;
    try {
      if (description) {
        const collision = description.type === 'offer' && (peer.makingOffer || pc.signalingState !== 'stable');
        peer.ignoreOffer = !peer.polite && collision;
        if (peer.ignoreOffer) return;

        await pc.setRemoteDescription(preferOpusDtx(description)); // implicit rollback when polite
        if (description.type === 'offer') {
          this.attachLocalTracks(pc);
          await pc.setLocalDescription();
          this.signal(fromId, { description: pc.localDescription });
        }
      } else if (candidate) {
        try {
          await pc.addIceCandidate(candidate);
        } catch (err) {
          if (!peer.ignoreOffer) throw err;
        }
      }
    } catch (err) {
      console.warn('[mesh] signal handling failed', fromId, err);
    }
  }

  /** On the answering side, put our tracks on the transceivers the offer created. */
  attachLocalTracks(pc) {
    pc.getTransceivers().forEach((tr) => {
      const kind = tr.receiver.track?.kind;
      if (!kind || tr.stopped) return;
      const track = kind === 'audio' ? this.audioTrack() : this.outgoingVideoTrack();
      if (tr.sender.track !== track) {
        tr.sender.replaceTrack(track).then(() => this.tuneBitrates()).catch(() => {});
      }
      if (tr.direction !== 'sendrecv') tr.direction = 'sendrecv';
      tr.sender.setStreams?.(this.localStream);
    });
  }

  closePeer(remoteId) {
    const peer = this.peers.get(remoteId);
    if (!peer) return;
    clearTimeout(peer.disconnectTimer);
    clearTimeout(peer.rebuildTimer);
    this.quality.delete(remoteId);
    peer.pc.ontrack = peer.pc.onicecandidate = peer.pc.onnegotiationneeded = peer.pc.onconnectionstatechange = null;
    peer.pc.close();
    this.peers.delete(remoteId);
    this.unwatchSpeaking(remoteId);
    this.set((s) => {
      const streams = { ...s.streams }; delete streams[remoteId];
      const peerStates = { ...s.peerStates }; delete peerStates[remoteId];
      return { streams, peerStates };
    });
  }

  signal(to, data) {
    // RTCSessionDescription / RTCIceCandidate serialize via toJSON().
    this.socket?.send({ type: 'signal', to, data: JSON.parse(JSON.stringify(data)) });
  }

  /** Split a fixed uplink budget across peers so 6-way video doesn't choke. */
  tuneBitrates() {
    this.peers.forEach((_, id) => this.applyEncodings(id));
  }

  /**
   * Sender settings for one link: share the upload budget across links, then
   * step down for that link's measured quality. On a poor link camera video
   * pauses entirely so the audio stays clear; screen share drops to a crawl
   * instead, because the shared content is usually the point.
   */
  applyEncodings(remoteId) {
    const peer = this.peers.get(remoteId);
    if (!peer) return;
    const n = Math.max(1, this.peers.size);
    const level = this.quality.get(remoteId)?.send.level ?? LEVEL.GOOD;
    const budget = Math.round(Math.min(MAX_VIDEO_BITRATE, Math.max(MIN_VIDEO_BITRATE, UPLINK_BUDGET / n)));
    const baseScale = n >= 5 ? 2 : n >= 3 ? 1.5 : 1;
    peer.pc.getSenders().forEach((sender) => {
      if (sender.track?.kind !== 'video') return;
      const params = sender.getParameters();
      if (!params.encodings?.length) return;
      const enc = params.encodings[0];
      const isScreen = sender.track === this.screenTrack;
      if (isScreen) {
        Object.assign(enc, {
          active: true,
          maxBitrate: level === LEVEL.POOR ? 150_000 : level === LEVEL.FAIR ? 500_000 : Math.max(budget, 800_000),
          maxFramerate: level === LEVEL.POOR ? 2 : level === LEVEL.FAIR ? 5 : 15,
          scaleResolutionDownBy: 1,
        });
      } else {
        Object.assign(enc, {
          active: level !== LEVEL.POOR,
          maxBitrate: level === LEVEL.FAIR ? Math.min(budget, 300_000) : budget,
          maxFramerate: level === LEVEL.FAIR ? 15 : 24,
          scaleResolutionDownBy: level === LEVEL.FAIR ? baseScale * 2 : baseScale,
        });
      }
      sender.setParameters(params).catch(() => {});
    });
  }

  // ---- network monitoring ---------------------------------------------------
  scheduleMonitor() {
    clearTimeout(this.monitorTimer);
    const ms = document.visibilityState === 'hidden' ? MONITOR_HIDDEN_MS : MONITOR_MS;
    this.monitorTimer = setTimeout(() => this.monitorTick().finally(() => {
      if (this.state.status !== 'ended') this.scheduleMonitor();
    }), ms);
  }

  async monitorTick() {
    const send = {}; const recv = {}; const relayed = {};
    let worsened = false; let recovered = false;
    await Promise.all([...this.peers].map(async ([id, peer]) => {
      if (peer.pc.connectionState !== 'connected') return;
      const q = this.quality.get(id) || { send: { level: LEVEL.GOOD }, recv: { level: LEVEL.GOOD }, counters: {} };
      this.quality.set(id, q);
      try {
        const s = await sample(peer.pc, q.counters);
        q.counters = s.counters;
        const before = q.send.level;
        const after = settle(q.send, classify(s.send));
        settle(q.recv, classify(s.recv));
        if (after !== before) {
          this.applyEncodings(id);
          if (after === LEVEL.POOR) worsened = true;
          if (before === LEVEL.POOR) recovered = true;
        }
        send[id] = q.send.level; recv[id] = q.recv.level; relayed[id] = s.relayed;
      } catch { /* peer closed mid-sample */ }
    }));
    const prev = this.state.network;
    const next = { send, recv, relayed };
    if (JSON.stringify(prev) !== JSON.stringify(next)) this.set({ network: next });
    if (worsened && this.state.local.video) this.notify('Weak connection: your video is paused so your voice stays clear');
    else if (recovered && this.state.local.video) this.notify('Connection recovered: your video is back');
  }

  handleOnline() {
    this.set({ offline: false });
    this.socket?.reconnectNow();
    this.peers.forEach((peer, id) => {
      if (peer.pc.connectionState !== 'connected') this.restartIce(id);
    });
  }

  handleVisibility() {
    // Nobody is looking at the speaking rings: stop the analysers to save battery.
    if (document.visibilityState === 'hidden') {
      clearInterval(this.speakingTimer); this.speakingTimer = null;
      this.audioCtx?.suspend?.().catch(() => {});
    } else if (this.audioCtx && !this.speakingTimer) {
      this.audioCtx.resume?.().catch(() => {});
      this.speakingTimer = setInterval(() => this.sampleSpeaking(), 200);
    }
    this.scheduleMonitor();
  }

  // ---- local media ---------------------------------------------------------
  audioTrack() {
    return this.localStream.getAudioTracks()[0] || null;
  }

  outgoingVideoTrack() {
    if (this.screenTrack) return this.screenTrack;
    return this.state.local.video ? this.cameraTrack : null;
  }

  replaceOutgoing(kind, track) {
    const swaps = [];
    this.peers.forEach(({ pc }) => {
      pc.getTransceivers().forEach((tr) => {
        const trKind = tr.receiver.track?.kind;
        if (trKind === kind && !tr.stopped) swaps.push(tr.sender.replaceTrack(track).catch(() => {}));
      });
    });
    // Caps can only be set on a sender that has its track, so wait for the swaps;
    // otherwise new video goes out uncapped at full resolution.
    return Promise.all(swaps).then(() => this.tuneBitrates());
  }

  announceMedia() {
    this.socket?.send({ type: 'media', audio: this.state.local.audio, video: this.state.local.video || this.state.local.screen });
  }

  async toggleAudio() {
    let track = this.audioTrack();
    if (!track) {
      if (this.capturing) return 'pending';
      this.capturing = true;
      try {
        const s = await captureMedia({ audio: AUDIO_CONSTRAINTS });
        track = s.getAudioTracks()[0];
        this.localStream.addTrack(track);
        this.replaceOutgoing('audio', track);
        this.watchSpeaking('self', this.localStream);
        this.setLocal({ hasMic: true, stream: new MediaStream(this.localStream.getTracks()) });
      } catch (err) {
        return mediaErrorReason(err);
      } finally {
        this.capturing = false;
      }
    }
    const next = !this.state.local.audio;
    track.enabled = next;
    this.setLocal({ audio: next });
    this.announceMedia();
    return true;
  }

  async toggleVideo() {
    if (this.state.local.video) {
      this.cameraTrack?.stop();
      if (this.cameraTrack) this.localStream.removeTrack(this.cameraTrack);
      this.cameraTrack = null;
      this.setLocal({ video: false, stream: new MediaStream(this.localStream.getTracks()) });
      if (!this.screenTrack) this.replaceOutgoing('video', null);
    } else {
      if (this.capturing) return 'pending';
      this.capturing = true;
      try {
        const s = await captureMedia({ video: VIDEO_CONSTRAINTS });
        this.cameraTrack = s.getVideoTracks()[0];
        this.localStream.addTrack(this.cameraTrack);
        this.setLocal({ video: true, stream: new MediaStream(this.localStream.getTracks()) });
        if (!this.screenTrack) this.replaceOutgoing('video', this.cameraTrack);
      } catch (err) {
        return mediaErrorReason(err);
      } finally {
        this.capturing = false;
      }
    }
    this.announceMedia();
    return true;
  }

  async toggleScreen() {
    if (this.screenTrack) return this.stopScreen();
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: false });
      this.screenTrack = display.getVideoTracks()[0];
      this.screenTrack.contentHint = 'detail';
      this.screenTrack.onended = () => this.stopScreen();
      this.replaceOutgoing('video', this.screenTrack);
      this.setLocal({ screen: true });
      this.set({ screenSharer: this.selfId });
      this.socket?.send({ type: 'screen', sharing: true });
      this.announceMedia();
      return true;
    } catch {
      return false;
    }
  }

  stopScreen() {
    if (!this.screenTrack) return;
    this.screenTrack.onended = null;
    this.screenTrack.stop();
    this.screenTrack = null;
    this.replaceOutgoing('video', this.state.local.video ? this.cameraTrack : null);
    this.setLocal({ screen: false });
    this.set((s) => ({ screenSharer: s.screenSharer === this.selfId ? null : s.screenSharer }));
    this.socket?.send({ type: 'screen', sharing: false });
    this.announceMedia();
  }

  get screenStream() {
    return this.screenTrack ? new MediaStream([this.screenTrack]) : null;
  }

  // ---- social --------------------------------------------------------------
  sendChat(text) {
    const message = text.trim();
    if (message) this.socket?.send({ type: 'chat', message });
  }

  setHand(raised) {
    this.socket?.send({ type: 'hand', raised });
    this.selfSpokeMs = 0;
    if (this.selfId) this.patchParticipant(this.selfId, { hand_raised: raised, hand_raised_at: raised ? Date.now() : null });
  }

  react(emoji) {
    this.socket?.send({ type: 'reaction', emoji });
  }

  addReaction(userId, emoji) {
    const id = `${userId}-${Date.now()}-${Math.random()}`;
    this.set((s) => ({ reactions: [...s.reactions, { id, userId, emoji }] }));
    setTimeout(() => this.set((s) => ({ reactions: s.reactions.filter((r) => r.id !== id) })), REACTION_TTL);
  }

  // ---- active speaker detection -------------------------------------------
  ensureAudioContext() {
    if (this.audioCtx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.audioCtx = new Ctx();
    // Analysis only (call audio plays through <audio> elements), so it can sleep in the background.
    if (document.visibilityState === 'hidden') { this.audioCtx.suspend?.().catch(() => {}); return; }
    this.audioCtx.resume?.().catch(() => {});
    this.speakingTimer = setInterval(() => this.sampleSpeaking(), 200);
  }

  watchSpeaking(key, stream) {
    if (!this.audioCtx) return;
    const track = stream.getAudioTracks()[0];
    const existing = this.analysers.get(key);
    if (existing?.trackId === track?.id) return;
    this.unwatchSpeaking(key);
    if (!track) return;
    const source = this.audioCtx.createMediaStreamSource(new MediaStream([track]));
    const analyser = this.audioCtx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    this.analysers.set(key, { source, analyser, buf: new Float32Array(analyser.fftSize), trackId: track.id, level: 0 });
  }

  unwatchSpeaking(key) {
    const a = this.analysers.get(key);
    if (!a) return;
    a.source.disconnect();
    this.analysers.delete(key);
  }

  sampleSpeaking() {
    let changed = false;
    const speaking = { ...this.state.speaking };
    const mutedIds = {};
    this.state.participants.forEach((p) => { if (p.is_muted) mutedIds[p.user_id] = true; });
    this.analysers.forEach((a, key) => {
      const muted = key === 'self' ? !this.state.local.audio : !!mutedIds[key];
      let now = false;
      if (!muted) { // no analysis work for people who are muted
        a.analyser.getFloatTimeDomainData(a.buf);
        let sum = 0;
        for (let i = 0; i < a.buf.length; i += 1) sum += a.buf[i] * a.buf[i];
        a.level = a.level * 0.6 + Math.sqrt(sum / a.buf.length) * 0.4; // smooth out flicker
        now = a.level > SPEAKING_THRESHOLD;
      }
      if (!!speaking[key] !== now) { speaking[key] = now; changed = true; }
    });
    if (changed) this.set({ speaking });
    this.autoLowerHand(speaking.self);
  }

  // Once you've had your say (~3 s of speech), your hand comes down by itself.
  autoLowerHand(selfSpeaking) {
    const me = this.state.participants.find((p) => p.user_id === this.selfId);
    if (!me?.hand_raised) { this.selfSpokeMs = 0; return; }
    this.selfSpokeMs = selfSpeaking ? (this.selfSpokeMs || 0) + 200 : this.selfSpokeMs || 0;
    if (this.selfSpokeMs >= 3000) {
      this.setHand(false);
      this.notify('Hand lowered after you spoke');
    }
  }
}
