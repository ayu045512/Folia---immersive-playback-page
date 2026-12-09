// Audio-match format and spectral parameters documented by XiaoMengXinX:
// https://github.com/XiaoMengXinX/NeteaseCloudMusic-Audio-Recognize-Reverse/blob/master/REVERSE_ENGINEERING.md
export const clipSeconds = 15;
export const earlyClipSeconds = 6;
const sampleRate = 8000;
const transformSize = 2048;
const hop = 160;
const firstBin = 25;
const binCount = transformSize / 2 - firstBin;

function spectrum(pcm) {
  const reversed = new Uint16Array(transformSize);
  const window = new Float64Array(transformSize);
  const cosine = new Float64Array(transformSize / 2);
  const sine = new Float64Array(transformSize / 2);
  for (let i = 0; i < transformSize; i++) {
    reversed[i] = (reversed[i >> 1] >> 1) | ((i & 1) * transformSize / 2);
    window[i] = 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (transformSize - 1));
  }
  for (let i = 0; i < cosine.length; i++) {
    const theta = -2 * Math.PI * i / transformSize;
    cosine[i] = Math.cos(theta);
    sine[i] = Math.sin(theta);
  }
  const real = new Float64Array(transformSize);
  const imaginary = new Float64Array(transformSize);
  const frameCount = Math.floor((pcm.length - transformSize) / hop) + 1;
  const frames = [];
  let sum = 0;
  for (let offset = 0; frames.length < frameCount; offset += hop) {
    imaginary.fill(0);
    for (let n = 0; n < transformSize; n++) real[reversed[n]] = pcm[offset + n] * window[n];
    for (let span = 2; span <= transformSize; span *= 2) {
      const half = span / 2;
      const stride = transformSize / span;
      for (let start = 0; start < transformSize; start += span) {
        for (let k = 0; k < half; k++) {
          const a = start + k, b = a + half, angle = k * stride;
          const re = real[b] * cosine[angle] - imaginary[b] * sine[angle];
          const im = real[b] * sine[angle] + imaginary[b] * cosine[angle];
          real[b] = real[a] - re;
          imaginary[b] = imaginary[a] - im;
          real[a] += re;
          imaginary[a] += im;
        }
      }
    }
    const frame = new Float32Array(binCount);
    for (let k = 0; k < binCount; k++) {
      const bin = k + firstBin;
      frame[k] = Math.log(Math.max(Math.hypot(real[bin], imaginary[bin]), 1.119209287026024e-6));
      sum += frame[k];
    }
    frames.push(frame);
  }
  const mean = sum / (frameCount * binCount);
  for (const frame of frames) for (let bin = 0; bin < binCount; bin++) frame[bin] -= mean;
  return frames;
}

function hasHigherValue(frames, frame, bin, timeRadius, binRadius) {
  const center = frames[frame][bin];
  for (let t = Math.max(0, frame - timeRadius); t <= Math.min(frame + timeRadius, frames.length - 1); t++) {
    const row = frames[t];
    for (let k = Math.max(0, bin - binRadius); k <= Math.min(bin + binRadius, binCount - 1); k++) {
      if (row[k] > center) return true;
    }
  }
  return false;
}

function nearbyMean(frames, frame, bin) {
  const left = Math.max(0, bin - 10), right = Math.min(binCount - 1, bin + 10);
  const top = Math.max(0, frame - 5), bottom = Math.min(frames.length - 1, frame + 5);
  let sum = 0;
  for (let t = top; t <= bottom; t++) for (let k = left; k <= right; k++) sum += frames[t][k];
  return sum / ((bottom - top + 1) * (right - left + 1));
}

function findPeaks(frames) {
  const peaks = [];
  for (let bin = 1; bin < binCount - 1; bin++) {
    for (let frame = 1; frame < frames.length - 1; frame++) {
      if (hasHigherValue(frames, frame, bin, 1, 1)) continue;
      const level = frames[frame][bin];
      if (level > 0 && !hasHigherValue(frames, frame, bin, 8, 30)) {
        const mean = nearbyMean(frames, frame, bin);
        if (mean > 2 || level - mean > 1) peaks.push({ bin: bin + firstBin, frame, level });
      }
      frame++;
    }
  }
  return peaks.sort((a, b) => a.frame - b.frame || a.bin - b.bin);
}

function packPeaks(peaks, seconds) {
  const encoder = new TextEncoder();
  const version = encoder.encode('hyai_1.2.0_client_1.0.0');
  const packet = new Uint8Array(33 + 2 * version.length + 12 * peaks.length);
  const view = new DataView(packet.buffer);
  let offset = 0;
  const putInt = value => { view.setUint32(offset, value, true); offset += 4; };
  const putFloat = value => { view.setFloat32(offset, value, true); offset += 4; };
  const putBytes = bytes => { packet.set(bytes, offset); offset += bytes.length; };
  putInt(version.length);
  putBytes(version);
  putInt(0);
  putFloat(0);
  putFloat(seconds);
  putBytes(encoder.encode('FPVER'));
  putInt(version.length);
  putBytes(version);
  putBytes(encoder.encode('Peak'));
  putInt(peaks.length);
  for (const peak of peaks) {
    putInt(peak.bin);
    putInt(peak.frame);
    putFloat(peak.level);
  }
  return packet;
}

async function encodePacket(packet) {
  const deflated = new Blob([packet]).stream().pipeThrough(new CompressionStream('deflate'));
  const bytes = new Uint8Array(await new Response(deflated).arrayBuffer());
  const padding = 16 - bytes.length % 16;
  const output = new Uint8Array(bytes.length + padding);
  output.set(bytes);
  output.fill(padding, bytes.length);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('4B97221F27F02907'), 'AES-CBC', false, ['encrypt']);
  const algorithm = { name: 'AES-CBC', iv: new Uint8Array(16) };
  // Each first CBC block with a zero IV is the required single-block AES operation.
  const blocks = [];
  for (let i = 0; i < output.length; i += 16) {
    blocks.push(crypto.subtle.encrypt(algorithm, key, output.subarray(i, i + 16)));
  }
  const encrypted = await Promise.all(blocks);
  encrypted.forEach((block, i) => output.set(new Uint8Array(block, 0, 16), i * 16));
  let binary = '';
  for (let offset = 0; offset < output.length; offset += 16384) {
    binary += String.fromCharCode(...output.subarray(offset, offset + 16384));
  }
  return btoa(binary);
}

export async function createFingerprint(samples, fromRate, seconds = clipSeconds) {
  const pcm = new Float32Array(sampleRate * seconds);
  let energy = 0;
  for (let i = 0; i < pcm.length; i++) {
    const sample = samples[Math.floor(i * fromRate / sampleRate)] ?? 0;
    pcm[i] = sample;
    energy += sample * sample;
  }
  if (Math.sqrt(energy / pcm.length) < 0.002) return '';
  const peaks = findPeaks(spectrum(pcm));
  return peaks.length ? encodePacket(packPeaks(peaks, seconds)) : '';
}
