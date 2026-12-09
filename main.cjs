const { spawn } = require('node:child_process');
const path = require('node:path');

const workerPath = path.join(__dirname, 'windows-loopback.exe');
const pcmRate = 8000;
const statusChannel = 'recognition.system.status';
const requestIdPattern = /^[0-9a-f-]{36}$/;

function recordPlayback(job, seconds, previewSeconds, onRecording, onPreview) {
  return new Promise((resolve, reject) => {
    const worker = spawn(workerPath, ['--capture', String(seconds), String(previewSeconds)], {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    job.worker = worker;
    const limit = pcmRate * seconds * 2;
    const previewBytes = pcmRate * previewSeconds * 2;
    const pcm = Buffer.alloc(limit);
    let length = 0;
    let diagnostic = '';
    let announced = false;
    const deadline = setTimeout(() => {
      reject(new Error('capture-timeout'));
      worker.kill();
    }, seconds * 1000 + 7000);
    worker.stdout.on('data', chunk => {
      const offset = length;
      length += chunk.length;
      if (length > limit) {
        reject(new Error('invalid-pcm'));
        worker.kill();
        return;
      }
      chunk.copy(pcm, offset);
      if (offset < previewBytes && length >= previewBytes) onPreview(pcm.subarray(0, previewBytes));
    });
    worker.stderr.on('data', chunk => {
      if (diagnostic.length < 256) diagnostic += chunk.toString('utf8').slice(0, 256 - diagnostic.length);
      if (!announced && diagnostic.includes('RECORDING')) {
        announced = true;
        onRecording();
      }
    });
    worker.once('error', error => {
      clearTimeout(deadline);
      reject(new Error(error.code === 'ENOENT' ? 'component-missing' : 'capture-failed'));
    });
    worker.once('close', code => {
      clearTimeout(deadline);
      job.worker = undefined;
      if (code !== 0) {
        let failure = 'capture-failed';
        if (diagnostic.includes('WASAPI 80070490')) failure = 'no-playback-device';
        if (diagnostic.includes('WASAPI 8889000A')) failure = 'exclusive-playback';
        reject(new Error(failure));
      } else if (length !== limit) {
        reject(new Error('invalid-pcm'));
      } else {
        resolve(pcm);
      }
    });
  });
}

function decodePcm(pcm) {
  const samples = new Float32Array(pcm.length / 2);
  for (let i = 0; i < samples.length; i++) samples[i] = pcm.readInt16LE(i * 2) / 32768;
  return samples;
}

module.exports = function activateRecognition(api) {
  let active;
  function cancel() {
    const job = active;
    active = undefined;
    job?.worker?.kill();
  }

  async function identify(job) {
    function send(phase, fields = {}) {
      if (active === job) api.rpc.send(statusChannel, { id: job.id, phase, ...fields });
    }

    try {
      const { clipSeconds, earlyClipSeconds, createFingerprint } = await import('./recognition-fingerprint.mjs');
      if (active !== job) return;
      const pcm = await recordPlayback(job, clipSeconds, earlyClipSeconds, () => send('recording'), early => {
        if (active !== job) return;
        void createFingerprint(decodePcm(early), pcmRate, earlyClipSeconds)
          .then(fingerprint => send('preview', { fingerprint }))
          .catch(() => {});
      });
      if (active !== job) return;
      send('processing');
      const fingerprint = await createFingerprint(decodePcm(pcm), pcmRate);
      send('complete', { fingerprint });
    } catch (error) {
      send('error', { code: error.message });
    } finally {
      if (active === job) active = undefined;
    }
  }

  api.rpc.handle('recognition.system.start', id => {
    if (process.platform !== 'win32') return 'unsupported';
    if (typeof id !== 'string' || !requestIdPattern.test(id)) return 'invalid-request';
    if (active) return 'busy';
    active = { id };
    void identify(active);
    return 'started';
  });
  api.rpc.handle('recognition.system.cancel', id => {
    if (active?.id === id) cancel();
  });
  api.onDispose(cancel);
};
