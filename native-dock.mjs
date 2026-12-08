import { dockWidgetStyles, nativeDockStyles } from './native-dock-styles.mjs';
import { keepExpanded, nativeElementFiber, omitBarClick } from './native-hover.mjs';
import { makeDockControls } from './native-dock-controls.mjs';
import { makeProgressPreview } from './native-progress.mjs';

// Folia 0.8.2 layout adapter. Original React-owned elements stay in place.
const barSelector = '[data-ponder="player-bar"]:not([data-compact-phase])';
const progressSelector = '[data-folium-part="progress.root"]';
const trackSelector = '[data-folium-part="progress.track"]';
const progressActions = new Map([
  ['more-progress-buttons:shuffle', 'shuffle'],
  ['more-progress-buttons:like', 'like'],
  ['more-progress-buttons:volume', 'volume'],
  ['heartbeat-mode:toggle', 'heartbeat'],
  ['song-comments:song-comments-btn', 'comments'],
]);
const rightOrder = ['quality', 'effects', 'comments', 'volume', 'queue'];
const centerSlots = new Map([['loop', -98], ['prev', -49], ['next', 49], ['heartbeat', 98]]);
const rightSpacing = 48;
const findButton = node => node?.matches('button') ? node : node?.querySelector('button');
const sessions = new WeakMap();

function nativeSlotContext(bar) {
  const slot = bar.querySelector('[data-ponder-slot]');
  for (let fiber = nativeElementFiber(slot), i = 0; fiber && i < 10; fiber = fiber.return, i++) {
    const props = fiber.memoizedProps;
    if (props?.actionId === slot.dataset.ponderSlot && typeof props.context?.canInvokeCommandById === 'function') {
      return props.context;
    }
  }
  return null;
}

function wallpaperBottomInset(win) {
  const { height, availHeight, availTop } = win.screen;
  const windowHeight = win.outerHeight || win.innerHeight;
  const workAreaBottom = availTop + availHeight;
  const covered = win.screenY + windowHeight - workAreaBottom;
  const inset = Math.min(height - availHeight, covered);
  return Math.round(Math.max(0, inset) * win.innerHeight / windowHeight);
}

export function mountNativeDock(host, folium, context, preferences) {
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  if (!win || folium.host?.folia !== '0.8.2') return () => {};
  sessions.get(doc)?.();
  const style = doc.createElement('style');
  style.textContent = nativeDockStyles;
  doc.head.append(style);
  const progressPreview = makeProgressPreview(host, folium.playback, context, preferences);
  const managed = new Set();
  const widgetStyles = new Map();
  const controls = makeDockControls(doc, folium, context);
  // React can replace the expanded contents during a hover or panel update.
  // Lay out the new nodes in the same turn, before the browser paints them.
  const observer = new win.MutationObserver(sync);
  let watchedOuter;
  let frame = 0;
  let retry;
  let attempts = 0;
  let hover;
  let stopKeeping;
  let boundBar;
  let stopEmptyClick;
  let view;
  let disposed = false;
  let touched;
  let wallpaperMode;
  const isWindows = /^Win/i.test(win.navigator.platform);

  function mark(el, key, value = '') {
    if (!el) return;
    touched.add(el);
    managed.add(el);
    const name = 'data-ayu-native-' + key;
    if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  }
  function clear(el) {
    for (const attr of el.getAttributeNames()) if (attr.startsWith('data-ayu-native-')) el.removeAttribute(attr);
    for (const property of ['--ayu-x', '--ayu-right-controls', '--ayu-scene-accent', '--ayu-scene-tint', '--ayu-wallpaper-inset']) {
      el.style.removeProperty(property);
    }
    widgetStyles.get(el)?.remove();
    widgetStyles.delete(el);
    managed.delete(el);
  }
  function asPosition(el, kind, value, x) {
    el.removeAttribute(kind === 'center' ? 'data-ayu-native-side' : 'data-ayu-native-center');
    mark(el, kind, value);
    el.style.setProperty('--ayu-x', x + 'px');
  }
  function reset() {
    progressPreview.setTrack();
    stopKeeping?.();
    stopKeeping = null;
    stopEmptyClick?.();
    stopEmptyClick = null;
    boundBar = null;
    hover = null;
    observer.disconnect();
    watchedOuter = null;
    controls.update();
    doc.documentElement.removeAttribute('data-ayu-dock-integrated');
    doc.documentElement.style.removeProperty('--ayu-side-panel-bottom');
    doc.documentElement.style.removeProperty('--ayu-side-panel-right');
    host.removeAttribute('data-native-dock');
    host.style.removeProperty('--ag-native-clearance');
    for (const el of managed) clear(el);
  }
  function disableBlankClick(bar) {
    let formerTitle = bar.getAttribute('title');
    function suppressHint() {
      const title = bar.getAttribute('title');
      if (title !== null) {
        formerTitle = title;
        bar.removeAttribute('title');
      }
    }
    function suppress(event) {
      for (const target of event.composedPath()) {
        if (target === bar) break;
        if (target instanceof win.Element && target.matches(
          'button, input, a[href], select, [role="button"], [contenteditable="true"], [data-folium-part="progress.track"]',
        )) return;
      }
      event.stopPropagation();
    }
    const hint = new win.MutationObserver(suppressHint);
    hint.observe(bar, { attributeFilter: ['title'] });
    suppressHint();
    const restoreClick = omitBarClick(bar);
    if (!restoreClick) bar.addEventListener('click', suppress, true);
    return () => {
      hint.disconnect();
      if (restoreClick) restoreClick();
      else bar.removeEventListener('click', suppress, true);
      if (formerTitle !== null && !bar.hasAttribute('title')) bar.setAttribute('title', formerTitle);
    };
  }
  function getExtensions(progress) {
    const extensions = [];
    for (const cluster of progress.querySelectorAll(':scope > [data-folium-slot]')) {
      mark(cluster, 'part', 'contents');
      for (const el of cluster.querySelectorAll(':scope > [data-folium-owner]')) {
        const button = el.shadowRoot?.querySelector('button') || el.querySelector('button');
        if (!button || button.hidden || win.getComputedStyle(button).display === 'none') continue;
        extensions.push({ el, button, widget: el, action: progressActions.get(el.dataset.foliumEntry) });
      }
    }
    return extensions;
  }

  function styleButton(button, feedback, action, widget) {
    if (!button) return;
    mark(button, 'feedback', feedback);
    if (action) mark(button, 'widget-button', action);
    if (action === 'like') {
      const { liked, canLike } = folium.playback.getState();
      mark(button, 'like', liked ? 'on' : 'off');
      button.toggleAttribute('data-ayu-native-like-disabled', canLike === false);
    }
    if (!widget) return;
    mark(button, 'widget-inner');
    if (widget.shadowRoot && !widgetStyles.has(widget)) {
      const sheet = doc.createElement('style');
      sheet.textContent = dockWidgetStyles;
      widget.shadowRoot.append(sheet);
      widgetStyles.set(widget, sheet);
    }
  }

  function schedule() {
    if (disposed || frame) return;
    frame = win.requestAnimationFrame(() => {
      frame = 0;
      sync();
    });
  }

  function watch(outer) {
    if (watchedOuter === outer) return;
    observer.disconnect();
    watchedOuter = outer;
    observer.observe(outer, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-ponder-slot', 'aria-disabled'] });
  }

  function sync() {
    if (disposed) return;
    const display = context.getDisplay();
    const prefs = preferences.get();
    // Keep the original layout in place through the host's fade and panel
    // transitions. The original component is still in charge of visibility.
    const inPlayer = view === 'player' || (!view && (display.showText || display.isPanelOpen));
    const bar = inPlayer && win.innerWidth >= 960 ? doc.querySelector(barSelector) : null;
    const progress = bar?.querySelector(progressSelector);
    const nextHover = bar?.parentElement?.parentElement;
    const outer = nextHover?.parentElement?.parentElement;
    if (!progress || !nextHover || !outer) {
      if (hover) reset();
      if (inPlayer && win.innerWidth >= 960 && !retry && attempts < 15) {
        attempts++;
        retry = win.setTimeout(() => { retry = undefined; schedule(); }, 80);
      }
      return;
    }
    if (retry) { win.clearTimeout(retry); retry = undefined; }
    attempts = 0;
    if (hover !== nextHover) {
      reset();
      hover = nextHover;
      stopKeeping = keepExpanded(hover);
    }
    if (boundBar !== bar) {
      stopEmptyClick?.();
      boundBar = bar;
      stopEmptyClick = disableBlankClick(bar);
    }
    watch(outer);

    touched = new Set();
    const slots = bar.querySelector('[data-ponder-slots]');
    const grid = slots?.parentElement;
    const expanded = Boolean(grid?.contains(progress));
    const variant = prefs.dockStyle === 'floating' ? 'floating' : 'flush';
    const edges = variant === 'floating' && prefs.progressBottom;
    const theme = context.getTheme();
    mark(outer, 'part', 'outer');
    mark(outer, 'layout', variant);
    if (isWindows && (wallpaperMode ?? win.localStorage.getItem('wallpaper_mode') === 'true')) {
      mark(outer, 'wallpaper');
      outer.style.setProperty('--ayu-wallpaper-inset', wallpaperBottomInset(win) + 'px');
    } else {
      outer.removeAttribute('data-ayu-native-wallpaper');
      outer.style.removeProperty('--ayu-wallpaper-inset');
    }
    mark(hover.parentElement, 'part', 'motion');
    mark(hover.parentElement, 'pinned', String(prefs.dockPinned));
    mark(hover, 'part', 'hover');
    mark(hover, 'day', String(host.dataset.daylight === 'true'));
    mark(hover, 'layout', variant);
    mark(hover, 'edge', edges ? 'bottom' : 'top');
    mark(bar.firstElementChild, 'part', 'contents');
    mark(bar, 'part', 'bar');
    mark(bar, 'layout', variant);
    mark(bar, 'day', String(host.dataset.daylight === 'true'));
    mark(bar, 'edge', edges ? 'bottom' : 'top');
    mark(bar, 'expanded', String(expanded));
    mark(bar, 'idle', String(!prefs.dockPinned && prefs.hideDock && !display.isPanelOpen));
    const color = value => win.CSS.supports('color', value) ? value : '';
    const base = color(prefs.backgroundType === 'solid' ? prefs.backgroundColor : theme.backgroundColor);
    bar.style.setProperty('--ayu-scene-tint', base || color(theme.accentColor) || '#263f45');
    bar.style.setProperty('--ayu-scene-accent', color(theme.accentColor) || '#a8ded0');
    progressPreview.setTrack(progress.querySelector(trackSelector));

    const bounds = bar.getBoundingClientRect();
    const panelBottom = Math.ceil(win.innerHeight - bounds.top + 10);
    const panelRight = Math.max(16, Math.round(win.innerWidth - bounds.right) + (variant === 'flush' ? 32 : 0));
    doc.documentElement.style.setProperty('--ayu-side-panel-bottom', panelBottom + 'px');
    doc.documentElement.style.setProperty('--ayu-side-panel-right', panelRight + 'px');
    host.dataset.nativeDock = 'true';
    host.style.setProperty('--ag-native-clearance', Math.ceil(win.innerHeight - bounds.top + 9) + 'px');
    const quick = hover.querySelector('[data-testid="capsule-quick-actions"]');
    doc.documentElement.toggleAttribute('data-ayu-dock-integrated', expanded);
    if (expanded) arrangeExpanded(bar, grid, slots, progress, quick, variant);
    else controls.update();
    for (const el of managed) if (!touched.has(el)) clear(el);
  }

  function arrangeExpanded(bar, grid, slots, progress, quick, variant) {
    mark(grid, 'part', 'contents');
    mark(grid.lastElementChild, 'part', 'contents');
    mark(slots, 'part', 'contents');
    if (grid.children[1]?.tagName === 'BUTTON') {
      asPosition(grid.children[1], 'center', 'play', 0);
      styleButton(grid.children[1], 'circle', 'play');
    }
    const title = grid.firstElementChild;
    const navigator = title?.firstElementChild;
    const navigation = new Set();
    let previous;
    if (navigator?.classList.contains('group/title')) {
      mark(title, 'part', 'contents');
      mark(navigator, 'part', 'contents');
      for (const [i, child] of [...navigator.children].entries()) {
        if (i < 2) {
          const action = i === 0 ? 'prev' : 'next';
          const button = findButton(child);
          if (button) {
            child.removeAttribute('data-ayu-native-part');
            asPosition(child, 'center', action, centerSlots.get(action));
            styleButton(button, 'circle', action);
            navigation.add(action);
            if (action === 'prev') previous = child;
          } else {
            child.removeAttribute('data-ayu-native-center');
            mark(child, 'part', 'title');
          }
        } else mark(child, 'part', 'title');
      }
    } else mark(title, 'part', 'title');

    const extensions = getExtensions(progress);
    const duplicates = new Set(extensions.map(item => item.action).filter(Boolean));
    duplicates.add('shuffle');
    duplicates.add('lyrics-timeline');
    const left = extensions.filter(item => item.action === 'like');
    const heartbeat = extensions.find(item => item.action === 'heartbeat');
    const right = extensions.filter(item => !['like', 'shuffle', 'heartbeat'].includes(item.action));
    const shuffle = extensions.find(item => item.action === 'shuffle');
    if (shuffle) mark(shuffle.el, 'duplicate');
    const center = new Set(navigation);
    const used = new Set();
    for (const el of slots.querySelectorAll('[data-ponder-slot]')) {
      const action = el.dataset.ponderSlot;
      const unavailablePrev = action === 'prev' && el.getAttribute('aria-disabled') === 'true';
      if (duplicates.has(action) || center.has(action) || unavailablePrev) mark(el, 'duplicate');
      else {
        el.removeAttribute('data-ayu-native-duplicate');
        const button = findButton(el);
        if (centerSlots.has(action)) {
          center.add(action);
          asPosition(el, 'center', action, centerSlots.get(action));
          styleButton(button, 'circle', action);
          if (action === 'prev') previous = el;
        } else right.push({ el, action, button });
      }
      used.add(action);
    }
    if (heartbeat) {
      const { el, action, button } = heartbeat;
      asPosition(el, 'center', action, centerSlots.get(action));
      styleButton(button, 'circle', action, el);
    }
    if (!previous) {
      if (controls.previous.parentElement !== bar) bar.append(controls.previous);
      asPosition(controls.previous, 'center', 'prev', centerSlots.get('prev'));
      styleButton(controls.previous, 'circle', 'prev');
      center.add('prev');
    } else controls.previous.remove();
    const nativeQueue = right.find(item => item.action === 'queue')?.el;
    if (!nativeQueue) {
      if (controls.queue.parentElement !== bar) bar.append(controls.queue);
      right.push({ el: controls.queue, button: controls.queue, action: 'queue' });
      used.add('queue');
    } else controls.queue.remove();
    const panelX = variant === 'flush' ? 27 : 15;
    if (controls.side.parentElement !== bar) bar.append(controls.side);
    asPosition(controls.side, 'side', 'right', panelX);
    styleButton(controls.side, 'ink', 'panel');
    for (const action of ['quality', 'effects']) {
      const button = controls[action];
      if (button.parentElement !== bar) bar.append(button);
      right.push({ el: button, button, action });
    }
    left.sort((a, b) => Number(b.action === 'like') - Number(a.action === 'like'));
    for (const [i, { el, action, button }] of left.entries()) {
      asPosition(el, 'side', 'left', 15 + i * 38);
      styleButton(button, 'circle', action, el);
    }
    right.sort((a, b) => rightOrder.indexOf(a.action) - rightOrder.indexOf(b.action));
    const volume = right.find(item => item.action === 'volume');
    const comments = right.find(item => item.action === 'comments');
    const quickVolume = !volume && quick?.querySelector('[data-capsule-action="volume"]');
    const rightStart = panelX + rightSpacing;
    bar.style.setProperty('--ayu-right-controls', rightStart + right.length * rightSpacing + 'px');
    for (const [i, { el, action, button, widget }] of right.reverse().entries()) {
      asPosition(el, 'side', 'right', rightStart + i * rightSpacing);
      styleButton(button, 'ink', action, widget);
    }
    controls.update(bar, volume?.el || quickVolume, comments?.el, nativeQueue, previous, command => {
      const current = nativeSlotContext(bar);
      if (!current?.canInvokeCommandById(command)) return false;
      current.invokeCommandById(command);
      return true;
    });
    if (quick) {
      mark(quick.parentElement, 'part', 'quick-parent');
      quick.parentElement.style.setProperty('--ayu-x', 15 + left.length * 38 + 'px');
      for (const el of quick.querySelectorAll('[data-capsule-action]')) {
        const action = el.dataset.capsuleAction;
        if (duplicates.has(action) || used.has(action) || center.has(action)) mark(el, 'duplicate');
        else {
          el.removeAttribute('data-ayu-native-duplicate');
          styleButton(el, 'circle', action);
        }
      }
    }
  }

  const offView = folium.events.on('app.viewChanged', event => { view = event.view; attempts = 0; schedule(); });
  const offPrefs = preferences.onChange(schedule);
  const offContext = context.onChange(schedule);
  const offLike = ['playback.likeChanged', 'playback.songChanged', 'playback.stateChanged'].map(event => folium.events.on(event, schedule));
  const offWallpaper = isWindows && win.electron?.onWallpaperModeChanged?.(settings => {
    wallpaperMode = settings?.wallpaper_mode;
    schedule();
  });
  const offDisplays = isWindows && win.electron?.onWallpaperDisplaysChanged?.(schedule);
  win.addEventListener('resize', schedule, { passive: true });
  function dispose() {
    if (disposed) return;
    disposed = true;
    offView(); offPrefs(); offContext();
    offLike.forEach(off => off());
    if (offWallpaper) offWallpaper();
    if (offDisplays) offDisplays();
    if (frame) win.cancelAnimationFrame(frame);
    if (retry) win.clearTimeout(retry);
    win.removeEventListener('resize', schedule);
    reset();
    controls.dispose();
    style.remove();
    progressPreview.dispose();
    if (sessions.get(doc) === dispose) sessions.delete(doc);
  }
  sessions.set(doc, dispose);
  sync();
  return dispose;
}
