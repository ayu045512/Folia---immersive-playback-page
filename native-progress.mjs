import { findRecentLine, timedParts } from './lyrics-timing.mjs';

const clamp = (value, maximum) => Math.max(0, Math.min(maximum, value));

function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  return minutes + ':' + String(total % 60).padStart(2, '0');
}

export function makeProgressPreview(host, playback, context, preferences) {
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  const tip = doc.createElement('div');
  tip.className = 'ag-native-progress-tip';
  tip.hidden = true;
  tip.setAttribute('aria-hidden', 'true');

  const timeOnly = doc.createElement('span');
  const details = doc.createElement('div');
  details.className = 'ag-native-progress-lyric';
  details.hidden = true;
  const number = doc.createElement('span');
  number.className = 'ag-native-progress-count';
  const text = doc.createElement('span');
  text.className = 'ag-native-progress-text';
  const translation = doc.createElement('span');
  translation.className = 'ag-native-progress-translation';
  text.dir = translation.dir = 'auto';
  const meter = doc.createElement('progress');
  meter.max = 1;
  const times = doc.createElement('div');
  times.className = 'ag-native-progress-times';
  const startTime = doc.createElement('span');
  const endTime = doc.createElement('span');
  times.append(startTime, endTime);
  details.append(number, text, translation, meter, times);
  tip.append(timeOnly, details);
  host.append(tip);

  let track, input, listeners;
  let displayedLine;
  let segments = [];
  let dragging = null;
  let lastX = 0;

  function update(clientX, fromInput = false) {
    const prefs = preferences.get();
    const { duration, position } = playback.getState();
    const bounds = track.getBoundingClientRect();
    if (!prefs.progressPreview || input.disabled || !Number.isFinite(duration) || duration <= 0 || !bounds.width) {
      tip.hidden = true;
      return;
    }
    const time = fromInput ? clamp(input.valueAsNumber, duration)
      : clamp((clientX - bounds.left) / bounds.width, 1) * duration;
    if (!Number.isFinite(time)) return;

    const offset = context.lyricTime.get() - position + prefs.lyricOffset;
    const lyricTime = time + offset;
    const lines = context.lines;
    const index = findRecentLine(lines, lyricTime);
    const line = lines[index];
    const start = line?.startTime;
    const end = Number.isFinite(line?.endTime) && line.endTime > start
      ? line.endTime : lines[index + 1]?.startTime ?? duration + offset;
    const hasLine = Boolean(line?.fullText?.trim() && end > start && lyricTime <= end);

    details.hidden = !hasLine;
    timeOnly.hidden = hasLine;
    if (hasLine) {
      const count = (index + 1) + ' / ' + lines.length;
      if (number.textContent !== count) number.textContent = count;
      if (displayedLine !== line) {
        displayedLine = line;
        const translated = line.translation || line.alternateTexts?.find(item => item.role === 'translation')?.text || '';
        translation.textContent = translated;
        translation.hidden = !translated.trim();
        segments = timedParts(line).map(part => {
          const node = doc.createElement('span');
          node.className = 'ag-native-progress-word';
          node.textContent = part.text;
          return { ...part, node, progress: -1 };
        });
        if (segments.length) text.replaceChildren(...segments.map(segment => segment.node));
        else text.textContent = line.fullText;
      }
      for (const segment of segments) {
        const duration = segment.endTime - segment.startTime;
        const amount = duration > 0 ? clamp((lyricTime - segment.startTime) / duration, 1)
          : Number(lyricTime >= segment.startTime);
        const progress = Math.round(amount * 100);
        if (progress === segment.progress) continue;
        segment.node.style.setProperty('--ayu-word-progress', progress + '%');
        segment.progress = progress;
      }
      startTime.textContent = formatTime(start - offset);
      endTime.textContent = formatTime(end - offset);
      meter.value = clamp((lyricTime - start) / (end - start), 1);
    } else {
      timeOnly.textContent = formatTime(time);
    }

    tip.hidden = false;
    const half = tip.offsetWidth / 2 + 8;
    tip.style.left = Math.max(half, Math.min(win.innerWidth - half, clientX)) + 'px';
    tip.style.top = bounds.top - 14 + 'px';
  }

  function move(event) {
    if (dragging === null ? event.pointerType === 'touch' : event.pointerId !== dragging) return;
    lastX = event.clientX;
    update(lastX, dragging !== null);
  }

  function start(event) {
    if (dragging !== null || event.button !== 0 || input.disabled) return;
    dragging = event.pointerId;
    lastX = event.clientX;
    track.setAttribute('data-ayu-progress-dragging', '');
    update(lastX);
  }

  function end(event) {
    if (dragging !== event.pointerId) return;
    dragging = null;
    track.removeAttribute('data-ayu-progress-dragging');
    const { left, right, top, bottom } = input.getBoundingClientRect();
    const { clientX, clientY } = event;
    if (event.type === 'pointerup' && event.pointerType !== 'touch' && clientX >= left && clientX <= right
      && clientY >= top && clientY <= bottom) update(clientX, true);
    else tip.hidden = true;
  }

  function setTrack(next) {
    const nextInput = next?.querySelector('input[type="range"]');
    if (!preferences.get().progressPreview || nextInput?.disabled) tip.hidden = true;
    if (next === track && nextInput === input) return;
    listeners?.abort();
    track?.removeAttribute('data-ayu-progress-dragging');
    dragging = null;
    tip.hidden = true;
    track = next;
    input = nextInput;
    if (!input) return;
    listeners = new win.AbortController();
    const options = { signal: listeners.signal, passive: true };
    track.addEventListener('pointermove', move, options);
    track.addEventListener('pointerleave', () => { if (dragging === null) tip.hidden = true; }, options);
    input.addEventListener('pointerdown', start, options);
    input.addEventListener('input', () => { if (dragging !== null) update(lastX, true); }, options);
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) input.addEventListener(event, end, options);
  }

  return {
    setTrack,
    dispose() {
      setTrack();
      tip.remove();
    },
  };
}
