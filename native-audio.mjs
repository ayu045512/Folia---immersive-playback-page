const labels = { standard: '标准', high: '极高', ultra: '超高', lossless: '无损', hires: 'Hi-Res' };
const assetNames = /^(providerRegistry|omni|useAppViewStore)-[\w-]+\.js$/;

// Folia 0.8.2 does not expose a quality setter or an equalizer opener in Folium.
// Use the host's own loaded audio modules so their writes reach the live player.
export async function loadHostAudio(doc) {
  const assets = new URL('./assets/', doc.baseURI).href;
  const preloaded = [...doc.querySelectorAll('link[rel="modulepreload"]')].map(link => link.href);
  const timing = doc.defaultView.performance.getEntriesByType('resource').map(entry => entry.name);
  const modules = new Map();
  for (const href of [...preloaded, ...timing]) {
    if (!href.startsWith(assets)) continue;
    const name = assetNames.exec(href.slice(assets.length));
    if (name) modules.set(name[1], href);
  }
  if (!modules.has('providerRegistry') || !modules.has('omni')) return null;
  const [{ D: playback }, { t: omni }, { l: view }] = await Promise.all([
    import(modules.get('providerRegistry')),
    import(modules.get('omni')),
    modules.has('useAppViewStore') ? import(modules.get('useAppViewStore')).catch(() => ({})) : {},
  ]);
  const state = playback?.getState?.();
  const viewStore = view?.getState && view.setState && view.subscribe ? view : undefined;
  if (!state?.setAudioQuality || !state.openAudioEqualizer || !playback.subscribe
    || !omni?.getAudioQualityLevels || !omni.resolveAudioQuality || !omni.getActiveProviderSummary || !omni.audioQualityNoticeKey) return null;
  return { playback, omni, view: viewStore };
}

export function bindDockAudio(doc, folium, quality, badge, effects) {
  const menu = doc.createElement('div');
  menu.className = 'ayu-dock-quality-menu';
  menu.hidden = true;
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', '音质');
  quality.setAttribute('aria-haspopup', 'menu');
  quality.setAttribute('aria-expanded', 'false');
  let bar, host, loading, offPlayback, offView, disposed = false, menuRequested = false;
  let effectsPanel, panelExit;
  let menuKey;

  function showPanelAfterEffects() {
    doc.defaultView.clearTimeout(panelExit);
    panelExit = undefined;
    doc.documentElement.removeAttribute('data-ayu-dock-effects-open');
  }

  function restoreEffectsPanel() {
    const prior = effectsPanel;
    effectsPanel = undefined;
    const current = host.view.getState();
    if (current.view !== 'player' || current.panelTab !== 'controls' || !current.isPanelOpen) {
      showPanelAfterEffects();
      return;
    }
    // Keep the temporary surface hidden through Folia's exit animation.
    panelExit = doc.defaultView.setTimeout(showPanelAfterEffects, 400);
    host.view.setState(prior);
  }

  function refresh() {
    if (!host || disposed) return;
    const source = host.omni.getActiveProviderSummary()?.providerId;
    const options = source && !host.omni.audioQualityNoticeKey(source)
      ? host.omni.getAudioQualityLevels(source).filter(level => Object.hasOwn(labels, level)) : [];
    const state = host.playback.getState();
    const selected = options.length ? host.omni.resolveAudioQuality(source, state.audioQuality) : undefined;
    const label = labels[selected] ?? '音质';
    if (badge.textContent !== label) badge.textContent = label;
    if (effectsPanel && !state.isAudioEqualizerOpen) restoreEffectsPanel();
    if (menu.hidden) return;
    const key = JSON.stringify([source, options, selected]);
    if (menuKey === key) return;
    menuKey = key;
    menu.replaceChildren();
    menu.tabIndex = -1;
    if (!options.length) {
      const notice = doc.createElement('div');
      notice.className = 'ayu-dock-quality-empty';
      notice.textContent = '当前音源没有可选的音质';
      menu.append(notice);
      return;
    }
    for (const level of options) {
      const button = doc.createElement('button');
      button.type = 'button';
      button.textContent = labels[level];
      button.setAttribute('role', 'menuitemradio');
      button.setAttribute('aria-checked', String(level === selected));
      button.tabIndex = -1;
      button.onclick = () => {
        closeMenu(true);
        if (host.omni.getActiveProviderSummary()?.providerId === source && level !== selected) {
          host.playback.getState().setAudioQuality(level);
        }
      };
      menu.append(button);
    }
  }

  function resolveHost() {
    if (host) return host;
    if (!loading) {
      loading = loadHostAudio(doc).catch(() => null).then(result => {
        if (disposed || !result) return null;
        host = result;
        const view = host.view?.getState();
        const playback = host.playback.getState();
        if (playback.isAudioEqualizerOpen && view?.view === 'player' && (!view.isPanelOpen || view.panelTab !== 'controls')) {
          playback.closeAudioEqualizer();
        }
        offPlayback = host.playback.subscribe(refresh);
        offView = host.view?.subscribe?.(next => {
          if (panelExit && next.isPanelOpen && !effectsPanel) showPanelAfterEffects();
        });
        refresh();
        return host;
      }).finally(() => { loading = undefined; });
    }
    return loading;
  }

  function layoutMenu() {
    if (!bar || menu.hidden) return;
    const bounds = bar.getBoundingClientRect();
    const anchor = quality.getBoundingClientRect();
    const midpoint = (anchor.left + anchor.right) / 2 - bounds.left;
    const left = Math.max(8, Math.min(midpoint - menu.offsetWidth / 2, bounds.width - menu.offsetWidth - 8));
    menu.style.left = Math.round(left) + 'px';
  }
  function closeMenu(focus = false) {
    menuRequested = false;
    menu.hidden = true;
    doc.documentElement.removeAttribute('data-ayu-dock-quality-open');
    quality.setAttribute('aria-expanded', 'false');
    if (focus && quality.isConnected) quality.focus({ preventScroll: true });
  }
  quality.onclick = async event => {
    event.stopPropagation();
    if (menuRequested || !menu.hidden) { closeMenu(); return; }
    menuRequested = true;
    const audio = await resolveHost();
    if (disposed || !bar || !menuRequested) return;
    menuRequested = false;
    if (!audio) { folium.ui.toast('暂时无法读取 Folia 的音质设置'); return; }
    menu.hidden = false;
    doc.documentElement.setAttribute('data-ayu-dock-quality-open', '');
    quality.setAttribute('aria-expanded', 'true');
    menuKey = undefined;
    refresh();
    layoutMenu();
    (menu.querySelector('[aria-checked="true"]') ?? menu.firstElementChild?.closest('button') ?? menu).focus({ preventScroll: true });
  };
  effects.onclick = async event => {
    event.stopPropagation();
    closeMenu();
    const audio = await resolveHost();
    if (disposed || !bar) return;
    const current = audio?.view?.getState?.();
    if (!current || current.view !== 'player') { folium.ui.toast('暂时无法打开 Folia 的音效面板'); return; }
    const playback = audio.playback.getState();
    if (effectsPanel || (playback.isAudioEqualizerOpen && current.isPanelOpen && current.panelTab === 'controls')) return;
    showPanelAfterEffects();
    // The native equalizer is a portal mounted by the Controls tab.
    effectsPanel = { isPanelOpen: current.isPanelOpen, panelTab: current.panelTab };
    doc.documentElement.setAttribute('data-ayu-dock-effects-open', '');
    audio.view.setState({ isPanelOpen: true, panelTab: 'controls' });
    if (!playback.isAudioEqualizerOpen) playback.openAudioEqualizer();
  };
  menu.addEventListener('keydown', event => {
    const options = [...menu.querySelectorAll('button')];
    const current = options.indexOf(doc.activeElement);
    let next;
    if (event.key === 'Escape') closeMenu(true);
    else if (event.key === 'ArrowDown') next = options[(current + 1) % options.length];
    else if (event.key === 'ArrowUp') next = options[(Math.max(0, current) + options.length - 1) % options.length];
    else if (event.key === 'Home') next = options[0];
    else if (event.key === 'End') next = options.at(-1);
    else if (event.key === 'Tab') {
      closeMenu(true);
      return;
    } else return;
    event.preventDefault();
    event.stopPropagation();
    next?.focus({ preventScroll: true });
  });
  function outside(event) {
    if ((menuRequested || !menu.hidden) && !event.composedPath().includes(menu) && !event.composedPath().includes(quality)) closeMenu();
  }
  doc.addEventListener('pointerdown', outside, true);
  menu.addEventListener('click', event => event.stopPropagation());
  const offAccount = folium.events.on('account.changed', refresh);
  void resolveHost();
  return {
    closeMenu,
    isPanelOpen: fallback => effectsPanel?.isPanelOpen ?? host?.view?.getState().isPanelOpen ?? fallback,
    closePanel() {
      if (!host?.view) return false;
      showPanelAfterEffects();
      host.view.getState().setIsPanelOpen(false);
      return true;
    },
    update(nextBar) {
      if (bar !== nextBar) {
        closeMenu();
        bar = nextBar;
        if (bar) bar.append(menu);
        else menu.remove();
      }
      refresh();
      layoutMenu();
    },
    dispose() {
      disposed = true;
      closeMenu();
      menu.remove();
      if (effectsPanel) {
        restoreEffectsPanel();
        host.playback.getState().closeAudioEqualizer();
      }
      showPanelAfterEffects();
      doc.removeEventListener('pointerdown', outside, true);
      offPlayback?.();
      offView?.();
      offAccount();
    },
  };
}
