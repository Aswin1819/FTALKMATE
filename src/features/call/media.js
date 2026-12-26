/**
 * getUserMedia that cannot hang forever. Chrome leaves the promise pending when
 * the device is held by another app or blocked by the OS; after `ms` we give
 * up with a TimeoutError and release the stream if it shows up later.
 */
export function captureMedia(constraints, ms = 12000) {
  return new Promise((resolve, reject) => {
    let done = false;
    const timer = setTimeout(() => {
      done = true;
      reject(Object.assign(new Error('Media device did not respond'), { name: 'TimeoutError' }));
    }, ms);
    navigator.mediaDevices.getUserMedia(constraints).then(
      (stream) => {
        if (done) { stream.getTracks().forEach((t) => t.stop()); return; }
        clearTimeout(timer); done = true; resolve(stream);
      },
      (err) => { if (!done) { clearTimeout(timer); done = true; reject(err); } },
    );
  });
}

/** Short, human reason for a capture failure. */
export function mediaErrorReason(err) {
  if (err?.name === 'TimeoutError') return 'busy';
  if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') return 'denied';
  if (err?.name === 'NotFoundError' || err?.name === 'OverconstrainedError') return 'missing';
  if (err?.name === 'NotReadableError') return 'busy';
  return 'failed';
}
