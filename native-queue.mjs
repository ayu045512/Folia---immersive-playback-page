import { nativeElementFiber } from './native-hover.mjs';

const palette = '[data-testid="command-palette-panel"]';
const queueView = '[data-testid="command-palette-queue-view"]';
const coverMarker = 'data-ayu-queue-cover';

// The 0.8.2 queue DTO has no artwork field. Read covers from the mounted
// native row, whose props already contain the song rendered by Folia.
function coverFor(button, index) {
  for (let fiber = nativeElementFiber(button), depth = 0; fiber && depth < 12; fiber = fiber.return, depth++) {
    const props = fiber.memoizedProps;
    const match = props?.matches?.[props.index]?.command;
    if (match?.queueIndex === index && match.queueSong) {
      return match.queueSong.album?.coverUrl;
    }
  }
}

export function makeNativeQueue(doc, folium) {
  const win = doc.defaultView;
  const root = doc.documentElement;
  let bar, trigger, frame, panel, timer, wantsClose, sawQueue;
  const observer = new win.MutationObserver(sync);

  function layout() {
    if (!bar?.isConnected) return;
    const bounds = bar.getBoundingClientRect();
    root.style.setProperty('--ayu-queue-right', Math.max(16, Math.round(win.innerWidth - bounds.right)) + 'px');
    root.style.setProperty('--ayu-queue-bottom', Math.round(win.innerHeight - bounds.top + 10) + 'px');
  }
  function update(nextBar, nextTrigger) {
    if (trigger !== nextTrigger) {
      trigger?.removeAttribute('aria-expanded');
      trigger = nextTrigger;
    }
    bar = nextBar;
    if (bar && (frame || timer)) layout();
    if (!bar) {
      close();
      reset();
    }
    trigger?.setAttribute('aria-expanded', String(Boolean(frame || timer) && !wantsClose));
  }
  function reset() {
    win.clearTimeout(timer);
    timer = undefined;
    observer.disconnect();
    frame?.removeAttribute('data-ayu-queue-frame');
    panel?.querySelectorAll('[' + coverMarker + ']').forEach(el => el.remove());
    frame = panel = undefined;
    wantsClose = sawQueue = false;
    root.removeAttribute('data-ayu-dock-queue');
    root.style.removeProperty('--ayu-queue-right');
    root.style.removeProperty('--ayu-queue-bottom');
    trigger?.setAttribute('aria-expanded', 'false');
  }
  function close() {
    if ((!frame && !timer) || wantsClose) return;
    wantsClose = true;
    trigger?.setAttribute('aria-expanded', 'false');
    const input = panel?.querySelector('input[name="folia-command-palette-query"]');
    const button = input?.parentElement?.lastElementChild;
    if (button?.matches('button')) button.click();
  }
  function decorate(view) {
    for (const button of view.querySelectorAll('[class~="group/queue-row"] > button[data-active]')) {
      const ordinal = button.children[1];
      const match = /^#(\d+)$/.exec(ordinal?.textContent.trim() ?? '');
      if (!match) continue;
      let box = ordinal.nextElementSibling;
      // Another queue artwork mod may already have decorated this row.
      if (box?.getAttribute('aria-hidden') === 'true' && !box.hasAttribute(coverMarker)) continue;
      if (!box?.hasAttribute(coverMarker)) {
        box = doc.createElement('span');
        box.setAttribute(coverMarker, '');
        box.setAttribute('aria-hidden', 'true');
        box.textContent = '♪';
        ordinal.after(box);
      }
      const src = coverFor(button, Number(match[1]) - 1) || '';
      if ((box.dataset.src || '') === src) continue;
      box.dataset.src = src;
      box.querySelector('img')?.remove();
      if (!src) continue;
      const img = doc.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      img.draggable = false;
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => img.remove(), { once: true });
      img.src = src;
      box.append(img);
    }
  }
  function sync() {
    if (!frame?.isConnected) { reset(); return; }
    const view = panel.querySelector(queueView);
    if (view) {
      sawQueue = true;
      decorate(view);
    } else if (sawQueue) reset();
  }
  function toggle(invoke) {
    if (frame || timer) { close(); return; }
    if (doc.querySelector(palette) || !bar || !invoke) return;
    layout();
    root.setAttribute('data-ayu-dock-queue', 'opening');
    trigger?.setAttribute('aria-expanded', 'true');
    const deadline = win.performance.now() + 1200;
    function locate() {
      panel = doc.querySelector(palette);
      frame = panel?.closest('[data-folia-keyboard-window="true"]');
      if (!frame) {
        if (win.performance.now() < deadline) timer = win.setTimeout(locate, 24);
        else reset();
        return;
      }
      timer = undefined;
      frame.setAttribute('data-ayu-queue-frame', '');
      root.setAttribute('data-ayu-dock-queue', 'open');
      observer.observe(frame.parentElement, { childList: true });
      observer.observe(frame, { childList: true, subtree: true, characterData: true });
      if (wantsClose) { wantsClose = false; close(); }
      if (frame) sync();
    }
    try {
      if (!invoke()) { reset(); return; }
    } catch (error) {
      reset();
      throw error;
    }
    locate();
  }
  function outside(event) {
    if (event.button === 0 && frame && !event.composedPath().some(el => el === trigger || el === frame)) close();
  }
  doc.addEventListener('pointerdown', outside, true);
  const offQueue = folium.events.on('playback.queueChanged', () => { if (frame) sync(); });
  return {
    toggle, update,
    dispose() {
      update();
      offQueue();
      doc.removeEventListener('pointerdown', outside, true);
    },
  };
}

