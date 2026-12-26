import { captureMedia, mediaErrorReason } from '../media';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Mic, MicOff, Users, Video, VideoOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { StreamVideo } from './MediaElements';

/** Mic level meter so people can see their mic works before joining. */
function useLevel(stream, enabled) {
  const [level, setLevel] = useState(0);
  useEffect(() => {
    const track = stream?.getAudioTracks()[0];
    if (!track || !enabled) { setLevel(0); return undefined; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const src = ctx.createMediaStreamSource(new MediaStream([track]));
    const an = ctx.createAnalyser();
    an.fftSize = 256;
    src.connect(an);
    const buf = new Uint8Array(an.frequencyBinCount);
    let raf;
    const tick = () => {
      an.getByteFrequencyData(buf);
      setLevel(Math.min(1, buf.reduce((a, b) => a + b, 0) / buf.length / 90));
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => { cancelAnimationFrame(raf); ctx.close().catch(() => {}); };
  }, [stream, enabled]);
  return level;
}

export default function Lobby({ room, onJoin, joining }) {
  const [stream, setStream] = useState(null);
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [permission, setPermission] = useState('pending'); // pending | ok | partial | denied
  const streamRef = useRef(null);
  const joinedRef = useRef(false);
  const level = useLevel(stream, mic);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const md = navigator.mediaDevices;
      if (!md?.getUserMedia) { setPermission('denied'); setMic(false); setCam(false); return; }
      try {
        const s = await captureMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: { width: { ideal: 1280 }, height: { ideal: 720 } } });
        if (cancelled || joinedRef.current) { s.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = s; setStream(s); setPermission('ok');
      } catch (err) {
        // A hung/busy device won't recover by retrying audio-only right away.
        if (mediaErrorReason(err) === 'busy') { if (!cancelled) { setPermission('busy'); setMic(false); setCam(false); } return; }
        try {
          const s = await captureMedia({ audio: true });
          if (cancelled || joinedRef.current) { s.getTracks().forEach((t) => t.stop()); return; }
          streamRef.current = s; setStream(s); setCam(false); setPermission('partial');
        } catch {
          setPermission('denied'); setMic(false); setCam(false);
        }
      }
    })();
    return () => {
      cancelled = true;
      // If we unmount without joining, release the devices.
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    stream?.getAudioTracks().forEach((t) => { t.enabled = mic; });
  }, [stream, mic]);

  const join = () => {
    joinedRef.current = true;
    const s = streamRef.current || new MediaStream();
    // Hand the stream to the call; it now owns stopping it.
    streamRef.current = null;
    if (!cam) s.getVideoTracks().forEach((t) => { t.stop(); s.removeTrack(t); });
    onJoin({ initialStream: s, initialAudio: mic && s.getAudioTracks().length > 0, initialVideo: cam && s.getVideoTracks().length > 0 });
  };

  const hasVideo = cam && stream?.getVideoTracks().length > 0;
  const count = room?.participant_count ?? 0;

  return (
    <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-6 py-10 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <Link to="/dashboard/explore" className="mb-6 inline-flex items-center gap-2 text-sm text-paper/55 hover:text-paper">
          <ArrowLeft className="h-4 w-4" /> Back to rooms
        </Link>
        <div className="relative aspect-video overflow-hidden rounded-3xl border border-white/[0.06] bg-ink-900">
          {hasVideo
            ? <StreamVideo stream={stream} mirror className="absolute inset-0 h-full w-full" />
            : (
              <div className="absolute inset-0 grid place-items-center text-center">
                <div>
                  <VideoOff className="mx-auto h-8 w-8 text-paper/30" />
                  <p className="mt-3 text-sm text-paper/45">
                    {permission === 'pending' ? 'Asking for your camera…'
                      : permission === 'denied' ? 'No camera or mic access. You can still join and listen.'
                        : permission === 'busy' ? 'Your camera isn’t responding. Another app may be using it. You can still join and listen.'
                          : 'Camera is off'}
                  </p>
                </div>
              </div>
            )}
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-3">
            <button type="button" onClick={() => setMic((v) => !v)} disabled={!stream?.getAudioTracks().length}
              className={cn('relative grid h-12 w-12 place-items-center overflow-hidden rounded-full transition disabled:opacity-40', mic ? 'bg-paper text-ink-950' : 'bg-ember-500 text-ink-950')}
              aria-label={mic ? 'Mute microphone' : 'Unmute microphone'}>
              {mic && <span className="absolute inset-x-0 bottom-0 bg-mint-400/60 transition-[height] duration-75" style={{ height: `${level * 100}%` }} />}
              <span className="relative">{mic ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}</span>
            </button>
            <button type="button" onClick={() => setCam((v) => !v)} disabled={!stream?.getVideoTracks().length}
              className={cn('grid h-12 w-12 place-items-center rounded-full transition disabled:opacity-40', cam ? 'bg-paper text-ink-950' : 'bg-ember-500 text-ink-950')}
              aria-label={cam ? 'Turn camera off' : 'Turn camera on'}>
              {cam ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      <div>
        <p className="eyebrow mb-4">{room?.language_name || 'Live room'}{room?.room_type_name ? ` · ${room.room_type_name}` : ''}</p>
        <h1 className="text-4xl leading-tight text-paper md:text-5xl">{room?.title || 'Joining…'}</h1>
        {room?.description && <p className="mt-4 text-paper/60">{room.description}</p>}
        <div className="mt-6 flex items-center gap-2 text-sm text-paper/55">
          <Users className="h-4 w-4" />
          {count === 0 ? 'Nobody here yet. Start the conversation.' : `${count} ${count === 1 ? 'person' : 'people'} talking · hosted by ${room?.host_username || '—'}`}
        </div>
        <button type="button" onClick={join} disabled={joining} className="btn-ember mt-10 h-14 w-full text-base">
          {joining ? 'Joining…' : 'Join room'}
        </button>
        <p className="mt-3 text-center text-xs text-paper/40">You can change mic and camera any time inside the room.</p>
      </div>
    </div>
  );
}
