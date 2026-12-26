import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import MeshCall from './MeshCall';

const IDLE = { status: 'idle', participants: [], streams: {}, peerStates: {}, speaking: {}, messages: [], reactions: [], local: {} };
const noopSubscribe = () => () => {};

/**
 * Owns one MeshCall for the lifetime of the room page. `joinWith` is null
 * until the user clicks "Join" in the lobby; then it carries the lobby's
 * stream and mic/camera choices.
 */
export default function useMeshCall(roomId, joinWith, history) {
  const [call, setCall] = useState(null);
  const historyRef = useRef(history);
  historyRef.current = history;

  useEffect(() => {
    if (!joinWith) return undefined;
    const instance = new MeshCall(roomId, joinWith);
    let started = false;
    // Deferred one tick: StrictMode's mount/unmount/mount in dev cancels this
    // before it runs, so the lobby's camera stream isn't stopped by a ghost call.
    const timer = setTimeout(() => {
      started = true;
      setCall(instance);
      instance.join(historyRef.current || []);
    }, 0);
    const onUnload = () => started && instance.leave({ explicit: false });
    window.addEventListener('pagehide', onUnload);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', onUnload);
      if (started) instance.leave();
      setCall(null);
    };
  }, [roomId, joinWith]);

  const state = useSyncExternalStore(
    call ? call.subscribe : noopSubscribe,
    call ? call.getSnapshot : () => IDLE,
  );
  return [state, call];
}
