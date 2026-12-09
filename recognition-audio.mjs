import { clipSeconds, earlyClipSeconds, createFingerprint } from './recognition-fingerprint.mjs';

function recordAudio(win, stream, signal, onRecording, onPreview) {
  return new Promise((resolve, reject) => {
    const recorder = new win.MediaRecorder(stream);
    const chunks = [];
    let stopTimer;
    let previewSent = false;
    function cleanup() {
      win.clearTimeout(stopTimer);
      signal.removeEventListener('abort', abort);
      recorder.ondataavailable = recorder.onstop = recorder.onerror = null;
    }
    function abort() {
      cleanup();
      if (recorder.state !== 'inactive') recorder.stop();
      reject(signal.reason);
    }
    recorder.ondataavailable = ({ data }) => {
      if (!data.size) return;
      chunks.push(data);
      if (!previewSent && recorder.state === 'recording') {
        previewSent = true;
        onPreview(new win.Blob(chunks, { type: recorder.mimeType }));
      }
    };
    recorder.onstop = () => {
      cleanup();
      resolve(new win.Blob(chunks, { type: recorder.mimeType }));
    };
    recorder.onerror = () => {
      cleanup();
      reject(new Error('录音失败，请检查麦克风后重试。'));
    };
    try {
      recorder.start(earlyClipSeconds * 1000);
      signal.addEventListener('abort', abort, { once: true });
      stopTimer = win.setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, clipSeconds * 1000);
      onRecording();
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}

async function fingerprintRecording(win, recording, seconds) {
  if (!recording.size) return '';
  const decoder = new win.OfflineAudioContext(1, 1, 8000);
  const audio = await decoder.decodeAudioData(await recording.arrayBuffer());
  return createFingerprint(audio.getChannelData(0), audio.sampleRate, seconds);
}

export async function captureFingerprint(win, signal, onRecording, onProcessing, onPreview) {
  if (!win.navigator.mediaDevices?.getUserMedia || !win.MediaRecorder || !win.OfflineAudioContext) {
    throw new Error('此窗口无法使用麦克风录音。');
  }
  let stream;
  try {
    stream = await win.navigator.mediaDevices.getUserMedia({
      audio: { channelCount: { ideal: 1 }, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      video: false,
    });
  } catch (error) {
    const message = ({
      NotAllowedError: '麦克风权限未开启，请检查系统的麦克风权限。',
      SecurityError: '系统未允许此窗口访问麦克风。',
      NotFoundError: '未找到麦克风，请连接后重试。',
      NotReadableError: '麦克风暂时无法读取，请检查设备。',
    })[error.name] || '无法打开麦克风，请检查设备。';
    throw new Error(message, { cause: error });
  }
  let recording;
  try {
    signal.throwIfAborted();
    recording = await recordAudio(win, stream, signal, onRecording, audio => {
      void fingerprintRecording(win, audio, earlyClipSeconds).then(fingerprint => {
        if (!signal.aborted) onPreview(fingerprint);
      }).catch(() => {});
    });
  } finally {
    for (const track of stream.getTracks()) track.stop();
  }
  signal.throwIfAborted();
  onProcessing();
  try {
    return await fingerprintRecording(win, recording, clipSeconds);
  } catch (error) {
    throw new Error('无法读取这段录音，请重试。', { cause: error });
  }
}

const captureErrors = {
  unsupported: '此设备暂不支持 Windows 音频采集。',
  'component-missing': '电脑音频采集组件缺失，请重新导入并启用阿虞。',
  'no-playback-device': 'Windows 没有可用的播放设备。',
  'exclusive-playback': '播放设备正在独占输出。切换为共享输出后可识别电脑音频。',
  'capture-timeout': '连接电脑音频超时，请重试。',
  busy: '上一次采集仍在进行，请稍等。',
};

export function captureSystemFingerprint(win, rpc, signal, onRecording, onProcessing, onPreview) {
  if (!rpc?.on || !rpc?.call) throw new Error('电脑音频采集组件未加载，请重新启用阿虞。');
  signal.throwIfAborted();
  const id = win.crypto.randomUUID();
  return new Promise((resolve, reject) => {
    let settled = false;
    const failed = code => finish(reject, new Error(captureErrors[code] || '无法采集电脑音频，请检查 Windows 的播放设备后重试。'));
    function cancel() {
      void rpc.call('recognition.system.cancel', id).catch(() => {});
    }
    function abort() {
      cancel();
      finish(reject, signal.reason);
    }
    function finish(complete, value) {
      if (settled) return;
      settled = true;
      win.clearTimeout(deadline);
      signal.removeEventListener('abort', abort);
      offStatus();
      complete(value);
    }
    const offStatus = rpc.on('recognition.system.status', event => {
      if (event?.id !== id) return;
      if (event.phase === 'recording') onRecording();
      else if (event.phase === 'preview') onPreview(event.fingerprint);
      else if (event.phase === 'processing') onProcessing();
      else if (event.phase === 'complete') finish(resolve, event.fingerprint);
      else if (event.phase === 'error') failed(event.code);
    });
    const deadline = win.setTimeout(() => { cancel(); failed('capture-timeout'); }, (clipSeconds + 11) * 1000);
    signal.addEventListener('abort', abort, { once: true });
    void rpc.call('recognition.system.start', id).then(status => {
      if (status !== 'started') failed(status);
      else if (settled && signal.aborted) cancel();
    }).catch(error => {
      if (String(error.message).includes('rpc-not-found')) failed('component-missing');
      else failed('capture-failed');
    });
  });
}

function rateLimitError() {
  return Object.assign(new Error('网易云暂时限制识曲请求，请稍后再试。'), { code: 'rate-limited' });
}

function matchingVersions(data) {
  const results = [];
  const seen = new Set();
  for (const item of Array.isArray(data?.result) ? data.result : []) {
    const song = item?.song;
    const title = typeof song?.name === 'string' ? song.name.trim() : '';
    if (!title) continue;
    const artists = Array.isArray(song.artists)
      ? song.artists.map(artist => artist?.name).filter(name => typeof name === 'string' && name.trim())
      : [];
    const album = typeof song.album?.name === 'string' ? song.album.name.trim() : '';
    const neteaseId = typeof song.id === 'number' || typeof song.id === 'string' ? String(song.id) : null;
    const key = neteaseId ?? JSON.stringify([title, artists, album]);
    if (seen.has(key)) continue;
    seen.add(key);
    let coverUrl = '';
    try {
      const url = new URL(song.album?.picUrl || song.album?.coverUrl || song.picUrl);
      if ((url.protocol === 'https:' || url.protocol === 'http:') && /(^|\.)music\.126\.net$/i.test(url.hostname)) {
        url.protocol = 'https:';
        coverUrl = url.href;
      }
    } catch {}
    results.push({ title, artists, album, neteaseId, coverUrl });
    if (results.length === 8) break;
  }
  return results;
}

export async function matchSongs(net, fingerprint, seconds, signal) {
  signal.throwIfAborted();
  const body = new URLSearchParams({
    sessionId: crypto.randomUUID().replaceAll('-', '').slice(0, 16),
    algorithmCode: 'shazam_v2',
    duration: String(seconds),
    rawdata: fingerprint,
    times: '1',
    decrypt: '1',
  });
  let response;
  let result;
  try {
    response = await net.fetch('https://interface.music.163.com/api/music/audio/match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      timeoutMs: 12000,
    });
    signal.throwIfAborted();
    result = response.json();
  } catch (error) {
    signal.throwIfAborted();
    if (response?.status === 429) throw rateLimitError();
    throw new Error('无法连接网易云识曲，请稍后重试。', { cause: error });
  }
  if (response.status === 429 || result?.code === 429) throw rateLimitError();
  if (!response.ok || result?.code !== 200) throw new Error('网易云暂时无法识曲，请稍后重试。');
  return matchingVersions(result.data);
}

export async function recognize(net, capture, signal, onMatching) {
  const running = new AbortController();
  const active = AbortSignal.any([signal, running.signal]);
  let matchNow;
  const firstMatch = new Promise(resolve => { matchNow = resolve; });
  let preview;
  async function attempt(fingerprint, seconds) {
    if (!fingerprint || active.aborted) return { state: 'quiet' };
    try {
      onMatching(seconds);
      const versions = await matchSongs(net, fingerprint, seconds, active);
      if (versions.length) matchNow({ state: 'matched', versions });
      return { state: 'no-match' };
    } catch (error) {
      const failure = { state: 'error', error };
      if (error.code === 'rate-limited') matchNow(failure);
      return failure;
    }
  }

  const finished = (async () => {
    let fingerprint;
    try {
      fingerprint = await capture(active, early => { preview ??= attempt(early, earlyClipSeconds); });
    } catch (error) {
      if (!active.aborted) await preview;
      throw error;
    }
    const outcomes = await Promise.all([attempt(fingerprint, clipSeconds), preview]);
    return outcomes.find(value => value?.state === 'no-match')
      ?? outcomes.find(value => value?.state === 'error')
      ?? { state: 'quiet' };
  })();

  try {
    const outcome = await Promise.race([firstMatch, finished]);
    signal.throwIfAborted();
    if (outcome.state === 'error') throw outcome.error;
    return outcome;
  } finally {
    running.abort();
  }
}

export function recognitionQuery(match) {
  return [match.title, match.artists[0]].filter(Boolean).join(' ');
}
