/**
 * Turn on Opus DTX (send almost nothing during silence: less bandwidth, CPU
 * and battery) and in-band FEC (repair lost audio on a lossy link) for our
 * own encoder. The browser configures its encoder from the fmtp line of the
 * description it receives, so each side adds them to the remote description.
 */
export function preferOpusDtx(description) {
  if (!description?.sdp) return description;
  const pt = description.sdp.match(/a=rtpmap:(\d+) opus\/48000/i)?.[1];
  if (!pt) return description;
  const sdp = description.sdp.replace(new RegExp(`a=fmtp:${pt} ([^\r\n]*)`), (line, params) => {
    let p = params;
    if (!/usedtx=/.test(p)) p += ';usedtx=1';
    if (!/useinbandfec=/.test(p)) p += ';useinbandfec=1';
    return `a=fmtp:${pt} ${p}`;
  });
  return { type: description.type, sdp };
}
