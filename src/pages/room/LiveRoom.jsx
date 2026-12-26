import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, Link2, Loader2, WifiOff } from 'lucide-react';
import roomApi from '@/api/roomApi';
import followApi from '@/api/followApi';
import { toast } from '@/hooks/use-toast';
import { LogoMark } from '@/components/brand/Logo';
import { cn } from '@/lib/utils';
import useMeshCall from '@/features/call/useMeshCall';
import Lobby from '@/features/call/components/Lobby';
import Stage from '@/features/call/components/Stage';
import ControlBar from '@/features/call/components/ControlBar';
import SidePanel from '@/features/call/components/SidePanel';
import { RemoteAudio } from '@/features/call/components/MediaElements';
import ReportDialog from '@/features/call/components/ReportDialog';

const ERRORS = {
  room_full: ['This room is full', 'Rooms are kept small so everyone gets to talk. Try another one.'],
  room_not_found: ['This room has ended', 'The conversation wrapped up before you got here.'],
  room_ended: ['The host ended the room', 'Thanks for talking. Your minutes have been added to your streak.'],
  password_required: ['This room is private', 'Join it from the rooms list so you can enter the password.'],
  removed: ['You were removed from this room', 'The host removed you. You can join any other live room.'],
  connection_closed: ['Lost connection', 'We couldn’t reach the room. Check your network and try again.'],
};

function useElapsed(running) {
  const [start] = useState(() => Date.now());
  const [, tick] = useState(0);
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  const s = Math.floor((Date.now() - start) / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function FullScreenMessage({ title, body, action }) {
  return (
    <div className="grid min-h-screen place-items-center px-6 text-center">
      <div className="max-w-md">
        <LogoMark className="mx-auto h-12 w-12" />
        <h1 className="mt-6 text-3xl text-paper">{title}</h1>
        {body && <p className="mt-3 text-paper/60">{body}</p>}
        <div className="mt-8 flex justify-center gap-3">{action}</div>
      </div>
    </div>
  );
}

export default function LiveRoom() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [room, setRoom] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [joinWith, setJoinWith] = useState(null);
  const [panel, setPanel] = useState(null);
  const [seen, setSeen] = useState(0);
  const [following, setFollowing] = useState(new Set());
  const [reportTarget, setReportTarget] = useState(null);
  const [copied, setCopied] = useState(false);

  const [state, call] = useMeshCall(roomId, joinWith, history);
  const live = state.status === 'live' || state.status === 'reconnecting';
  const elapsed = useElapsed(live);

  // Room details + chat history, once.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [details, messages] = await Promise.all([roomApi.getRoomDetails(roomId), roomApi.getRoomMessages(roomId)]);
        if (!alive) return;
        setRoom(details);
        setHistory([...messages].reverse());
      } catch {
        if (alive) setLoadError('room_not_found');
      }
    })();
    followApi.getFollowing().then((d) => alive && setFollowing(new Set(d.map((u) => u.user.id)))).catch(() => {});
    return () => { alive = false; };
  }, [roomId]);

  useEffect(() => {
    document.title = room ? `${room.title} · Parley` : 'Parley';
  }, [room]);

  // Unread counter for the chat badge.
  const unread = panel === 'chat' ? 0 : Math.max(0, (state.messages?.length || 0) - seen);
  useEffect(() => {
    if (panel === 'chat') setSeen(state.messages?.length || 0);
  }, [panel, state.messages]);
  useEffect(() => { setSeen(history.length); }, [history]);

  const self = state.participants.find((p) => p.user_id === state.selfId);
  const handRaised = !!self?.hand_raised;

  const leave = useCallback(() => {
    call?.leave();
    navigate('/dashboard/explore');
  }, [call, navigate]);

  const togglePanel = useCallback((name) => setPanel((p) => (p === name ? null : name)), []);

  const MEDIA_HELP = {
    denied: 'Allow camera and microphone for this site (the icon left of the address bar), then try again.',
    busy: 'Your device didn’t respond. Another app may be using it, or your system privacy settings are blocking it.',
    missing: 'No device found. Check it’s plugged in and enabled.',
    failed: 'Something went wrong starting your device. Try again.',
  };
  const withFeedback = async (fn, failMsg) => {
    const result = await fn();
    if (result === 'pending') return;
    if (result !== true) toast({ title: failMsg, description: MEDIA_HELP[result] || MEDIA_HELP.failed, variant: 'destructive' });
  };

  const noticeAt = state?.notice?.at;
  useEffect(() => {
    if (noticeAt && state?.notice) toast({ title: state.notice.text });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noticeAt]);

  // Keyboard shortcuts (ignored while typing).
  useEffect(() => {
    if (!call || !live) return undefined;
    const onKey = (e) => {
      if (e.target.closest('input, textarea, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'm') withFeedback(() => call.toggleAudio(), 'Microphone unavailable');
      if (k === 'v') withFeedback(() => call.toggleVideo(), 'Camera unavailable');
      if (k === 'h') call.setHand(!handRaised);
      if (k === 'c') togglePanel('chat');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [call, live, handRaised, togglePanel]);

  const toggleFollow = async (p) => {
    const isFollowing = following.has(p.user_id);
    try {
      if (isFollowing) await followApi.unfollowUser(p.user_id); else await followApi.followUser(p.user_id);
      setFollowing((prev) => {
        const next = new Set(prev);
        if (isFollowing) next.delete(p.user_id); else next.add(p.user_id);
        return next;
      });
      toast({ title: isFollowing ? `Unfollowed ${p.username}` : `Following ${p.username}` });
    } catch {
      toast({ title: 'Couldn’t update follow', variant: 'destructive' });
    }
  };

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard blocked */ }
  };

  const { tiles, screenTile } = useMemo(() => {
    const reactionsBy = {};
    state.reactions.forEach((r) => { (reactionsBy[r.userId] ||= []).push(r); });
    const list = state.participants.map((p) => {
      const isSelf = p.user_id === state.selfId;
      return {
        participant: isSelf ? { ...p, is_muted: !state.local.audio, video_enabled: state.local.video } : p,
        stream: isSelf ? state.local.stream : state.streams[p.user_id],
        isSelf,
        speaking: !!state.speaking[isSelf ? 'self' : p.user_id],
        peerState: isSelf ? undefined : state.peerStates[p.user_id],
        // Their tile shows how well we receive them; ours shows the worst of our uplinks.
        network: isSelf
          ? Math.max(0, ...Object.values(state.network?.send || {}))
          : state.network?.recv?.[p.user_id],
        reactions: reactionsBy[p.user_id] || [],
        following: following.has(p.user_id),
        onFollowToggle: () => toggleFollow(p),
        onReport: () => setReportTarget(p),
      };
    });
    let screen = null;
    if (state.screenSharer) {
      const owner = list.find((t) => t.participant.user_id === state.screenSharer);
      if (owner) {
        screen = {
          ...owner,
          stream: owner.isSelf ? call?.screenStream : owner.stream,
          participant: { ...owner.participant, video_enabled: true },
          speaking: false,
          reactions: [],
        };
        // A remote sharer's one video track now carries the screen; showing it
        // again on their own tile would duplicate it, so that tile shows the avatar.
        if (!owner.isSelf) {
          const i = list.indexOf(owner);
          list[i] = { ...owner, participant: { ...owner.participant, video_enabled: false } };
        }
      }
    }
    return { tiles: list, screenTile: screen };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, following, call]);

  // ---- render states -------------------------------------------------------
  const errorKey = loadError || (state.status === 'error' && state.error) || (state.status === 'ended' && state.error);
  if (errorKey) {
    const [title, body] = ERRORS[errorKey] || ERRORS.connection_closed;
    return (
      <FullScreenMessage title={title} body={body} action={(
        <>
          <Link to="/dashboard/explore" className="btn-ember">Find another room</Link>
          {errorKey === 'connection_closed' && <button type="button" onClick={() => window.location.reload()} className="btn-ghost">Retry</button>}
        </>
      )} />
    );
  }
  if (state.status === 'replaced') {
    return (
      <FullScreenMessage title="You’re in this room in another tab" body="Parley keeps one connection per person. Close this tab, or take the call back here."
        action={<button type="button" onClick={() => window.location.reload()} className="btn-ember">Use this tab</button>} />
    );
  }
  if (!joinWith) {
    return <Lobby room={room} onJoin={setJoinWith} joining={false} />;
  }
  if (!live) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="flex items-center gap-3 text-paper/70"><Loader2 className="h-5 w-5 animate-spin text-ember-400" /> Joining {room?.title || 'room'}…</div>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-ink-950">
      {/* header */}
      <header className="flex h-16 shrink-0 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/dashboard" aria-label="Parley dashboard"><LogoMark className="h-8 w-8" /></Link>
          <div className="min-w-0">
            <h1 className="truncate font-display text-base font-semibold tracking-tight text-paper sm:text-lg">{room?.title}</h1>
            <p className="flex items-center gap-2 text-xs text-paper/50">
              <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-mint-400" />{elapsed}</span>
              {room?.language_name && <span>· {room.language_name}</span>}
              <span>· {state.participants.length}/{room?.max_participants ?? '—'}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {state.offline ? (
            <span className="flex items-center gap-1.5 rounded-full bg-ember-500/15 px-3 py-1.5 text-xs text-ember-300" role="status">
              <WifiOff className="h-3.5 w-3.5" /> You’re offline. We’ll reconnect when you’re back
            </span>
          ) : state.status === 'reconnecting' && (
            <span className="flex items-center gap-1.5 rounded-full bg-saffron-400/15 px-3 py-1.5 text-xs text-saffron-300">
              <WifiOff className="h-3.5 w-3.5" /> Reconnecting
            </span>
          )}
          <button type="button" onClick={copyInvite} className="btn-ghost h-9 px-3.5 py-0 text-xs">
            {copied ? <Check className="h-3.5 w-3.5 text-mint-400" /> : <Link2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy invite'}</span>
          </button>
        </div>
      </header>

      {/* stage + panel */}
      <div className="flex min-h-0 flex-1 gap-3 px-3 pb-3 sm:px-6">
        <main className={cn('min-h-0 flex-1', panel && 'hidden sm:block')}>
          <Stage tiles={tiles} screenTile={screenTile} />
        </main>
        {panel && (
          <SidePanel
            panel={panel}
            onTab={setPanel}
            onClose={() => setPanel(null)}
            messages={state.messages}
            participants={state.participants}
            selfId={state.selfId}
            speaking={state.speaking}
            onSend={(t) => call.sendChat(t)}
            onModerate={(action, userId) => call.moderate(action, userId)}
          />
        )}
      </div>

      {/* controls */}
      <footer className="shrink-0 pb-5 pt-1">
        <ControlBar
          local={state.local}
          handRaised={handRaised}
          panel={panel}
          unread={unread}
          onMic={() => withFeedback(() => call.toggleAudio(), 'Microphone unavailable')}
          onCamera={() => withFeedback(() => call.toggleVideo(), 'Camera unavailable')}
          onScreen={() => call.toggleScreen()}
          onHand={() => call.setHand(!handRaised)}
          onReact={(e) => call.react(e)}
          onPanel={togglePanel}
          onLeave={leave}
        />
      </footer>

      {Object.entries(state.streams).map(([id, stream]) => <RemoteAudio key={id} stream={stream} />)}

      <ReportDialog
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmit={async (data) => {
          await roomApi.reportUser(room.id, reportTarget.user_id, data);
          toast({ title: 'Report sent', description: 'Thanks. A moderator will take a look.' });
        }}
      />
    </div>
  );
}
