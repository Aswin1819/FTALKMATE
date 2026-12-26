import { useEffect, useRef } from 'react';

/** <video> bound to a MediaStream. Always muted: audio plays via RemoteAudio. */
export function StreamVideo({ stream, mirror = false, className, fit = 'cover' }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.srcObject !== stream) el.srcObject = stream || null;
    if (stream) el.play().catch(() => {});
  }, [stream]);
  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted
      className={className}
      style={{ transform: mirror ? 'scaleX(-1)' : undefined, objectFit: fit }}
    />
  );
}

/** Hidden <audio> per remote peer, so audio survives camera tiles unmounting. */
export function RemoteAudio({ stream }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.srcObject !== stream) el.srcObject = stream || null;
    if (stream) el.play().catch(() => {});
  }, [stream]);
  return <audio ref={ref} autoPlay playsInline className="hidden" />;
}

/** True when the stream carries a video track that is actually producing frames. */
export function hasLiveVideo(stream) {
  const t = stream?.getVideoTracks?.()[0];
  return !!t && t.readyState === 'live' && !t.muted;
}
