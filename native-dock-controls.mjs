import { makeNativeQueue } from './native-queue.mjs';
import { bindDockAudio } from './native-audio.mjs';

const findButton = element => element?.matches('button') ? element
  : element?.shadowRoot?.querySelector('button') || element?.querySelector('button');

const commentsTab = '[data-ponder-panel-tab-button*="song-comments"]';
const activeComments = '[data-folium-owner="song-comments"][data-folium-kind="panel-tab"]';
const panelToggle = '[data-testid="panel-toggle"] button';

function dockButton(doc, label, icon) {
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'ayu-dock-button';
  button.title = label;
  button.setAttribute('aria-label', label);
  button.innerHTML = '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + icon + '</svg>';
  return button;
}

export function makeDockControls(doc, folium, context) {
  const { playback } = folium;
  const queuePanel = makeNativeQueue(doc, folium);
  const side = dockButton(doc, '侧边面板开关', '<path d="M4 7h7m4 0h5M4 17h3m4 0h9"/><circle cx="13" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>');
  side.setAttribute('data-ayu-dock-panel', '');
  const queue = dockButton(doc, '播放队列', '<path d="M3 6h14M3 11h14M3 16h7m7 2V8l4-1"/><ellipse cx="15" cy="18" rx="2" ry="1.5"/>');
  const previous = dockButton(doc, '上一首', '<path d="m14 7-5 5 5 5"/>');
  const effects = dockButton(doc, '音效', '<path d="M3 6.5c3.5-1.5 7 1 9 4.5 2-3.5 5.5-6 9-4.5 0 4.7-3.5 6.5-7 6.5 1.1 3.4.3 5.8-2 6.5-2.3-.7-3.1-3.1-2-6.5-3.5 0-7-1.8-7-6.5Z"/>');
  effects.setAttribute('data-ayu-dock-effects', '');
  const effectsState = doc.createElement('span');
  effectsState.setAttribute('aria-hidden', 'true');
  effectsState.textContent = 'ON';
  effects.append(effectsState);
  function paintEffects(state) {
    const enabled = state?.enabled === true && state.hostPlaysAudio !== false;
    effects.toggleAttribute('data-ayu-effects-on', enabled);
    effects.title = enabled ? '音效（已开启）' : '音效';
    effects.setAttribute('aria-label', effects.title);
  }
  paintEffects(folium.equalizer?.getState());
  const offEffects = folium.events.on('equalizer.changed', ({ state }) => paintEffects(state));
  const quality = doc.createElement('button');
  quality.className = 'ayu-dock-button';
  quality.type = 'button';
  quality.title = '选择音质';
  quality.setAttribute('aria-label', quality.title);
  quality.setAttribute('data-ayu-dock-quality', '');
  const badge = doc.createElement('span');
  badge.textContent = '音质';
  quality.append(badge);
  const audio = bindDockAudio(doc, folium, quality, badge, effects);
  const volume = doc.createElement('div');
  volume.className = 'ayu-dock-volume';
  volume.hidden = true;
  const slider = doc.createElement('input');
  Object.assign(slider, { type: 'range', min: '0', max: '100', step: '1' });
  slider.setAttribute('aria-label', '播放音量');
  slider.setAttribute('aria-orientation', 'vertical');
  const caption = doc.createElement('output');
  volume.append(slider, caption);
  let volumeHost, volumeButton, priorExpanded, commentHost, commentButton;
  let queueButton, nativePrev, routedBar, invokeCommand;
  const isPanelOpen = () => audio.isPanelOpen(context.getDisplay().isPanelOpen);
  function setPanel(open) {
    if (open && folium.ui.openPlayerPanel) folium.ui.openPlayerPanel();
    else if (open || (!audio.closePanel() && !folium.ui.back?.())) doc.querySelector(panelToggle)?.click();
  }
  function wrapPrevious() {
    const current = playback.getQueue?.({ limit: 1 });
    if (current?.kind !== 'queue' || current.currentIndex !== 0 || current.length < 1) return false;
    playback.playQueueItem(current.length - 1).catch(() => folium.ui.toast('无法播放队列最后一首', { type: 'error' }));
    return true;
  }
  function routeClick(event) {
    const path = event.composedPath();
    if (queueButton && path.includes(queueButton)) queuePanel.toggle(() => invokeCommand('queue'));
    else if (!nativePrev || !path.includes(nativePrev) || !wrapPrevious()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  side.onclick = event => {
    event.stopPropagation();
    setPanel(!isPanelOpen());
  };
  queue.onclick = event => {
    event.stopPropagation();
    queuePanel.toggle(() => invokeCommand('queue'));
  };
  effects.addEventListener('click', () => closeVolume());
  quality.addEventListener('click', () => closeVolume());
  previous.onclick = event => {
    event.stopPropagation();
    if (!wrapPrevious()) playback.previous();
  };

  function refreshVolume() {
    if (volume.hidden) return;
    const { volume: level, muted } = playback.getVolume();
    const value = muted ? 0 : Math.round(100 * level);
    slider.value = String(value);
    slider.style.setProperty('--ayu-volume-fill', value + '%');
    caption.textContent = value + '%';
    slider.setAttribute('aria-valuetext', caption.textContent);
  }
  function closeVolume(restoreFocus = false) {
    if (volume.hidden) return;
    volume.hidden = true;
    volumeButton?.setAttribute('aria-expanded', 'false');
    if (restoreFocus) volumeButton?.focus({ preventScroll: true });
  }
  function clickVolume(event) {
    if (!event.composedPath().includes(volumeButton)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!volume.hidden) { closeVolume(); return; }
    audio.closeMenu();
    volume.hidden = false;
    volumeButton?.setAttribute('aria-expanded', 'true');
    refreshVolume();
    layout(volume.parentElement, volumeHost);
    slider.focus({ preventScroll: true });
  }
  function clickComments(event) {
    if (!event.composedPath().includes(commentButton) || !isPanelOpen()) return;
    const tab = doc.querySelector(commentsTab);
    const selected = tab?.matches('[aria-pressed="true"], [aria-selected="true"], [data-state="on"], [data-state="active"]');
    if (!selected && !doc.querySelector(activeComments)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    setPanel(false);
  }
  function onOutside(event) {
    if (!volume.hidden && !event.composedPath().includes(volume) && !event.composedPath().includes(volumeHost)) closeVolume();
  }
  function onEscape(event) {
    if (volume.hidden || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    closeVolume(true);
  }
  function bindVolume(next) {
    const button = findButton(next);
    if (volumeHost === next && volumeButton === button) return;
    closeVolume();
    volumeHost?.removeEventListener('click', clickVolume, true);
    if (volumeButton) {
      if (priorExpanded === null) volumeButton.removeAttribute('aria-expanded');
      else volumeButton.setAttribute('aria-expanded', priorExpanded);
    }
    volumeHost = next;
    volumeButton = button;
    if (volumeButton) {
      priorExpanded = volumeButton.getAttribute('aria-expanded');
      volumeButton.setAttribute('aria-expanded', 'false');
      volumeHost.addEventListener('click', clickVolume, true);
    }
  }
  function bindComments(next) {
    const button = findButton(next);
    if (commentHost === next && commentButton === button) return;
    commentHost?.removeEventListener('click', clickComments, true);
    commentHost = next;
    commentButton = button;
    if (commentButton) commentHost.addEventListener('click', clickComments, true);
  }
  function layout(bar, control) {
    if (!bar || !control || !volumeButton) { closeVolume(); volume.remove(); return; }
    if (volume.parentElement !== bar) bar.append(volume);
    if (volume.hidden) return;
    const bounds = volumeButton.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2 - bar.getBoundingClientRect().left;
    volume.style.setProperty('--ayu-volume-anchor', Math.round(x) + 'px');
  }
  slider.addEventListener('input', () => {
    const value = slider.valueAsNumber / 100;
    if (playback.getVolume().muted && value > 0) playback.setMuted(false);
    playback.setVolume(value);
    refreshVolume();
  });
  volume.addEventListener('click', event => event.stopPropagation());
  volume.addEventListener('pointerdown', event => event.stopPropagation());
  volume.addEventListener('keydown', event => event.stopPropagation());
  doc.addEventListener('pointerdown', onOutside, true);
  doc.addEventListener('keydown', onEscape, true);
  const offVolume = folium.events.on('playback.volumeChanged', refreshVolume);
  function update(bar, nextVolume, comments, nativeQueue, prev, command) {
    if (routedBar !== bar) {
      routedBar?.removeEventListener('click', routeClick, true);
      routedBar = bar;
      bar?.addEventListener('click', routeClick, true);
    }
    queueButton = findButton(nativeQueue);
    invokeCommand = command;
    audio.update(bar);
    queuePanel.update(bar, bar ? queueButton || queue : undefined);
    nativePrev = findButton(prev);
    side.setAttribute('aria-expanded', String(isPanelOpen()));
    if (!bar) {
      side.remove(); queue.remove(); previous.remove();
      quality.remove(); effects.remove();
    }
    bindVolume(nextVolume);
    bindComments(comments);
    layout(bar, nextVolume);
  }
  return {
    side, queue, previous, quality, effects, update,
    dispose() {
      update();
      queuePanel.dispose();
      audio.dispose();
      offEffects();
      offVolume();
      doc.removeEventListener('pointerdown', onOutside, true);
      doc.removeEventListener('keydown', onEscape, true);
    },
  };
}
