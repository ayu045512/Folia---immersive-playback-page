import { clipSeconds } from './recognition-fingerprint.mjs';
import { captureFingerprint, captureSystemFingerprint, recognize, recognitionQuery } from './recognition-audio.mjs';
import { createRecognitionResults, resultStyles } from './recognition-results.mjs';

// Folia 0.8.2 exposes home tabs but has no registration point beside the search box.
const pageSelector = '[data-ponder-page-scope="grid-page"]';
const inputSelector = 'input[type="text"][aria-controls="home-search-history"]';
const formSelector = 'form[data-home-search-layer]';
const anchorSelector = `${pageSelector} :is(${formSelector}:has(> ${inputSelector}), button[data-testid="home-search-toggle"])`;

const styles = `
.ayu-home-mic {
  -webkit-app-region: no-drag;
  flex: 0 0 36px;
  display: grid;
  place-items: center;
  inline-size: 36px;
  block-size: 36px;
  margin-inline-start: 8px;
  padding: 0;
  border: 1px solid color-mix(in srgb, currentColor 8%, transparent);
  border-radius: 50%;
  background: color-mix(in srgb, currentColor 6%, transparent);
  color: var(--text-primary, #e9eeee);
  cursor: pointer;
  transition: background-color .16s, border-color .16s;
}
.ayu-home-mic:hover, .ayu-home-mic[aria-expanded="true"] {
  background: color-mix(in srgb, currentColor 15%, transparent);
  border-color: color-mix(in srgb, currentColor 16%, transparent);
}
.ayu-home-mic > svg { opacity: .72; }
.ayu-home-mic:hover > svg, .ayu-home-mic[aria-expanded="true"] > svg { opacity: 1; }
.ayu-home-mic:focus-visible, .ayu-match button:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.justify-end:has(> .ayu-home-mic) > form[data-home-search-layer] { min-width: 0; }
.ayu-match {
  --ayu-match-accent: var(--accent-color, #8dd7ca);
  -webkit-app-region: no-drag;
  position: fixed;
  inset: 0;
  margin: auto;
  box-sizing: border-box;
  inline-size: min(530px, calc(100vw - 36px));
  block-size: fit-content;
  max-block-size: calc(100dvh - 48px);
  overflow: auto;
  border: 1px solid color-mix(in srgb, currentColor 14%, transparent);
  border-radius: 28px;
  padding: clamp(18px, 3vw, 28px);
  color: var(--text-primary, #eff5f5);
  background: color-mix(in srgb, var(--bg-color, #253137) 41%, transparent);
  backdrop-filter: blur(32px) saturate(1.32);
  box-shadow: 0 20px 74px #0005;
  font-size: 14px;
  line-height: 1.5;
  white-space: normal;
  text-align: center;
}
.ayu-match[data-results="single"] { inline-size: min(590px, calc(100vw - 34px)); }
.ayu-match[data-results="multiple"] { inline-size: min(1060px, calc(100vw - 34px)); }
.ayu-match::backdrop { background: #0a101436; backdrop-filter: blur(4px); }
.ayu-match-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.ayu-match-head h2 { margin: 0; font-size: 18px; font-weight: 650; }
.ayu-match p { margin: 6px 0 0; }
.ayu-match-help { opacity: .72; }
.ayu-match-help { max-inline-size: 32ch; margin-inline: auto !important; font-size: 12px; }
.ayu-match-stage {
  position: relative;
  display: grid;
  place-items: center;
  isolation: isolate;
  block-size: clamp(142px, 29vh, 212px);
}
.ayu-match-ring, .ayu-match-emblem {
  grid-area: 1 / 1;
  inline-size: 76px;
  block-size: 76px;
  border-radius: 50%;
}
.ayu-match-ring {
  pointer-events: none;
  opacity: 0;
  background: radial-gradient(circle, transparent 60%, color-mix(in srgb, var(--ayu-match-accent) 30%, transparent));
  border: 1px solid color-mix(in srgb, var(--ayu-match-accent) 38%, transparent);
}
.ayu-match[data-listening="true"] .ayu-match-ring {
  animation: ayu-match-recede 2.4s linear infinite;
  animation-delay: var(--ayu-ring-delay, 0s);
}
.ayu-match-emblem {
  position: relative;
  display: grid;
  place-items: center;
  background: var(--ayu-match-accent);
  color: #0e302d;
  font-size: 32px;
  box-shadow: 0 8px 25px color-mix(in srgb, var(--ayu-match-accent) 22%, transparent);
}
.ayu-match-countdown {
  display: inline-block;
  margin-inline-start: 7px;
  opacity: .8;
  font-variant-numeric: tabular-nums;
}
.ayu-match-status { font-weight: 550; }
.ayu-match button {
  border-radius: 999px;
  padding: 8px 15px;
  background: color-mix(in srgb, currentColor 10%, transparent);
  color: inherit;
  cursor: pointer;
}
.ayu-match button:hover { background: color-mix(in srgb, currentColor 18%, transparent); }
.ayu-match button:disabled { opacity: .55; cursor: wait; }
.ayu-match button[data-primary] { background: var(--ayu-match-accent); color: #0e302d; font-weight: 600; }
.ayu-match button[data-primary]:hover { background: color-mix(in srgb, var(--ayu-match-accent) 88%, white); }
.ayu-match-head button { padding: 0; inline-size: 30px; block-size: 30px; font-size: 20px; line-height: 1; }
.ayu-match-actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.ayu-match [hidden] { display: none; }
@keyframes ayu-match-recede {
  0% { transform: scale(2.5); opacity: .18; }
  25% { opacity: .85; }
  78% { opacity: .46; }
  100% { transform: scale(1); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .ayu-home-mic { transition: none; }
  .ayu-match[data-listening="true"] .ayu-match-ring { animation: none; opacity: .5; transform: scale(1.75); }
}
`;

export function mountHomeRecognition(folium, doc = document) {
  const win = doc.defaultView;
  if (!win || folium.host?.folia !== '0.8.2' || !folium.net?.fetch) return;
  const systemAudio = /^Win/i.test(win.navigator.platform);

  function element(parent, tag, className, text = '') {
    const node = doc.createElement(tag);
    node.className = className;
    node.textContent = text;
    parent?.append(node);
    return node;
  }
  function control(parent, className, text, run) {
    const button = element(parent, 'button', className, text);
    button.type = 'button';
    button.onclick = run;
    return button;
  }

  const button = control(null, 'ayu-home-mic', '🎙︎', event => event.stopPropagation());
  button.dataset.ayuHomeRecognition = '';
  button.title = '听歌识曲';
  button.setAttribute('aria-label', button.title);
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-expanded', 'false');
  function loadIcon(node, size) {
    Promise.resolve().then(() => folium.ui?.icon?.('mic', { size, strokeWidth: 1.65 }))
      .then(icon => { if (icon) node.replaceChildren(icon); })
      .catch(() => {});
  }
  loadIcon(button, 17);
  const panel = element(null, 'section', 'ayu-match');
  panel.id = 'ayu-recognition-panel';
  panel.dataset.ayuRecognitionPanel = '';
  panel.setAttribute('popover', 'auto');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-labelledby', 'ayu-recognition-title');
  button.setAttribute('popovertarget', panel.id);
  button.setAttribute('aria-controls', panel.id);
  const head = element(panel, 'div', 'ayu-match-head');
  element(head, 'h2', '', '听歌识曲').id = 'ayu-recognition-title';
  const close = control(head, '', '×', () => { panel.hidePopover(); button.focus(); });
  close.setAttribute('aria-label', '关闭听歌识曲');
  const stage = element(panel, 'div', 'ayu-match-stage');
  stage.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < 3; index++) {
    const ring = element(stage, 'span', 'ayu-match-ring');
    ring.style.setProperty('--ayu-ring-delay', `${index * -.8}s`);
  }
  loadIcon(element(stage, 'div', 'ayu-match-emblem', '🎙︎'), 34);
  const feedback = element(panel, 'p', '');
  const status = element(feedback, 'span', 'ayu-match-status');
  status.setAttribute('role', 'status');
  const countdown = element(feedback, 'span', 'ayu-match-countdown');
  countdown.setAttribute('aria-hidden', 'true');
  const help = element(panel, 'p', 'ayu-match-help', systemAudio
    ? `从电脑默认播放设备采集最多 ${clipSeconds} 秒，提交指纹给网易云匹配。`
    : `通过麦克风听最多 ${clipSeconds} 秒，将音频指纹发给网易云匹配。`);
  const results = createRecognitionResults(folium, panel, setStatus, () => setStatus('已开始播放此版本。'));
  const actions = element(panel, 'div', 'ayu-match-actions');
  const cancel = control(actions, '', '停止识别', () => cancelRecording(true));
  const start = control(actions, '', '开始识曲', identify);
  start.autofocus = true;
  start.dataset.primary = '';
  const search = control(actions, '', '在当前音源搜索', searchMatch);
  const copy = control(actions, '', '复制歌名和歌手', copyMatch);

  let anchor;
  let watchedHeader;
  let pending;
  let playbackHold;
  let retry;
  let timer;
  let attempts = 0;
  let view;
  let disposed = false;

  function setStatus(message) {
    status.textContent = message;
    status.hidden = !message;
  }
  function showVersions(matches) {
    const found = matches.length > 0;
    panel.dataset.results = matches.length > 1 ? 'multiple' : found ? 'single' : 'none';
    results.show(matches);
    stage.hidden = help.hidden = found;
    search.hidden = copy.hidden = !found;
    start.textContent = found ? '继续识别' : '开始识曲';
    start.toggleAttribute('data-primary', !found);
  }
  function setListening(listening) {
    win.clearInterval(timer);
    panel.dataset.listening = String(listening);
    countdown.hidden = !listening;
    if (!listening) return;
    const deadline = win.performance.now() + clipSeconds * 1000;
    function tick() {
      const remaining = Math.max(0, Math.ceil((deadline - win.performance.now()) / 1000));
      countdown.textContent = `${remaining} 秒`;
    }
    tick();
    timer = win.setInterval(tick, 250);
  }
  function setBusy(busy) {
    cancel.hidden = !busy;
    start.hidden = busy;
    if (!busy) setListening(false);
  }
  function songKey(song) {
    return song?.id && song.source ? `${song.source}:${song.id}` : song?.ref;
  }
  async function pauseFolia() {
    const playback = folium.playback;
    const before = playback?.getState?.();
    const key = songKey(before?.song);
    if (playbackHold && playbackHold.key === key && before?.state !== 'playing') return playbackHold.ready;
    if (!playback?.pause || before?.state !== 'playing') return;
    playback.pause();
    const ready = (async () => {
      const expires = win.performance.now() + 950;
      while (win.performance.now() < expires) {
        const current = playback.getState();
        if (songKey(current.song) !== key) throw new Error('Folia 切换了歌曲，请重新开始识曲。');
        if (current.state === 'paused') return current;
        if (current.state !== 'playing') return undefined;
        await new Promise(resolve => win.setTimeout(resolve, 25));
      }
      throw new Error('Folia 的歌曲未能暂停，请稍后重试。');
    })();
    playbackHold = { key, ready };
    return ready;
  }
  function resumeFolia() {
    const hold = playbackHold;
    if (!hold) return;
    void hold.ready.then(paused => {
      if (playbackHold !== hold || pending) return;
      playbackHold = undefined;
      const current = folium.playback.getState();
      if (paused && hold.key && songKey(current.song) === hold.key && current.state === 'paused'
        && Math.abs(current.position - paused.position) < 1) folium.playback.play?.();
    }).catch(() => {
      if (playbackHold === hold && !pending) playbackHold = undefined;
    });
  }
  function cancelRecording(report) {
    if (!pending) return;
    pending.abort();
    pending = undefined;
    resumeFolia();
    setBusy(false);
    setStatus(report ? '已取消。' : '');
    if (report) start.focus();
  }
  async function identify() {
    if (pending || !panel.matches(':popover-open')) return;
    const request = new win.AbortController();
    const { signal } = request;
    pending = request;
    showVersions([]);
    setBusy(true);
    cancel.focus();
    try {
      setStatus('正在暂停 Folia 播放…');
      await pauseFolia();
      signal.throwIfAborted();
      setStatus(systemAudio ? '正在接入电脑播放音频…' : '正在打开麦克风…');
      const onRecording = () => {
        setStatus(systemAudio ? '正在采集电脑音频，请让歌曲继续播放…' : '正在录音，请让歌曲继续播放…');
        setListening(true);
      };
      const onProcessing = () => {
        setListening(false);
        setStatus('正在处理录音…');
      };
      const capture = (active, onPreview) => systemAudio
        ? captureSystemFingerprint(win, folium.rpc, active, onRecording, onProcessing, onPreview)
        : captureFingerprint(win, active, onRecording, onProcessing, onPreview);
      const match = await recognize(folium.net, capture, signal, seconds => {
        setStatus(seconds < clipSeconds ? '正在匹配，采集仍在继续…' : '正在匹配歌曲…');
      });
      if (match.state === 'quiet') {
        setStatus(systemAudio ? '没收到足够的播放音频。请在 Windows 默认播放设备上播放歌曲后重试。'
          : '麦克风收到的声音过小，请用扬声器外放或靠近音源重试。');
        return;
      }
      if (match.state === 'matched') {
        showVersions(match.versions);
        setStatus(match.versions.length > 1 ? `匹配到 ${match.versions.length} 个版本` : '');
      } else {
        setStatus('没有找到匹配的歌曲，请换一段人声或主旋律重试。');
      }
    } catch (error) {
      if (!signal.aborted) setStatus(error.message || '识曲失败，请重试。');
    } finally {
      if (pending === request) {
        const returnFocus = doc.activeElement === cancel;
        pending = undefined;
        resumeFolia();
        setBusy(false);
        if (returnFocus) {
          if (results.current()) results.focus();
          else start.focus();
        }
      }
    }
  }

  async function copyMatch() {
    const song = results.current();
    if (!song) return;
    try {
      await win.navigator.clipboard.writeText(recognitionQuery(song));
      setStatus('已复制歌名和歌手。');
    } catch {
      setStatus('剪贴板暂不可用。可以手动选中并复制识别结果。');
    }
  }
  function searchMatch() {
    const song = results.current();
    const page = anchor?.closest(pageSelector);
    const form = page?.querySelector(`${formSelector}:has(> ${inputSelector})`);
    const input = form?.querySelector(inputSelector);
    if (!song || !input) {
      setStatus('暂时无法打开搜索，请用歌名搜索。');
      copy.hidden = !song;
      return;
    }
    const query = recognitionQuery(song);
    const { set } = Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value');
    set.call(input, query);
    input.dispatchEvent(new win.Event('input', { bubbles: true }));
    panel.hidePopover();
    win.requestAnimationFrame(() => {
      if (!disposed && form.isConnected && (view === undefined || view === 'home')) form.requestSubmit();
    });
  }

  panel.addEventListener('beforetoggle', event => {
    const open = event.newState === 'open';
    button.setAttribute('aria-expanded', String(open));
    if (!open) cancelRecording(false);
  });
  function hidePanel() {
    if (panel.matches(':popover-open')) panel.hidePopover();
    cancelRecording(false);
  }
  const observer = new win.MutationObserver(sync);
  function detach() {
    observer.disconnect();
    watchedHeader = anchor = undefined;
    hidePanel();
    panel.remove();
    button.remove();
  }
  function sync() {
    win.clearTimeout(retry);
    if (disposed || (view !== undefined && view !== 'home')) return;
    const next = [...doc.querySelectorAll(anchorSelector)].find(node => node.parentElement.matches('.justify-end'));
    if (!next) {
      detach();
      if (attempts++ < 30) retry = win.setTimeout(sync, 70);
      return;
    }
    const header = next.closest('.overflow-x-clip') ?? next.parentElement;
    if (header !== watchedHeader) {
      observer.disconnect();
      observer.observe(header, { childList: true, subtree: true });
      watchedHeader = header;
    }
    if (anchor !== next || next.nextElementSibling !== button || button.nextElementSibling !== panel) {
      hidePanel();
      anchor = next;
      anchor.after(button, panel);
    }
  }

  const style = element(doc.head, 'style', '', styles + resultStyles);
  showVersions([]);
  setStatus('');
  setBusy(false);
  const offView = folium.events.on('app.viewChanged', event => {
    view = event.view;
    attempts = 0;
    if (view === 'home') sync();
    else {
      win.clearTimeout(retry);
      detach();
    }
  });
  function onResize() { attempts = 0; sync(); }
  win.addEventListener('resize', onResize);
  win.addEventListener('pagehide', hidePanel);
  sync();
  return () => {
    disposed = true;
    offView();
    win.clearTimeout(retry);
    win.removeEventListener('resize', onResize);
    win.removeEventListener('pagehide', hidePanel);
    detach();
    results.dispose();
    style.remove();
  };
}
