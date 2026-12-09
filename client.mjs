import { styles } from './styles.mjs';
import { createCollections } from './collections.mjs';
import { mountNativeDock } from './native-dock.mjs';
import { mountHomeRecognition } from './home-recognition.mjs';
import { findRecentLine, timedParts } from './lyrics-timing.mjs';
import {
  label, legacySettings, preferencesSchema, preferenceStyles, makePreferencesPanel, attachPreferenceCache,
  translationFlags, translationMode, withLegacy,
} from './preferences.mjs';

const unit = value => Math.max(0, Math.min(1, value));

export default function activate(folium) {
  const live = folium.env.context === 'main';
  let legacySnapshot;
  let section;
  const defaults = Object.fromEntries(preferencesSchema.map(field => [field.key, field.defaultValue]));
  const preferences = {
    get: () => withLegacy(section.settings.get(), legacySnapshot),
    set(patch) {
      section.settings.set({ ...preferences.get(), ...patch, importedLegacy: true });
    },
    reset() { section.settings.set({ ...defaults, importedLegacy: true }); },
    onChange: listener => section.settings.onChange(listener),
  };
  function settingsPanel(container, context) {
    const sheet = element(container.ownerDocument, 'style', '', preferenceStyles);
    container.append(sheet);
    const stop = makePreferencesPanel(container, preferences, context.locale);
    return () => { stop(); sheet.remove(); };
  }
  section = folium.registries.settingsSections.register({
    id: 'preferences',
    label: label('阿虞播放页设置', 'Ayu player settings'),
    settings: preferencesSchema,
    settingsPanel,
  });
  const stopCache = live ? attachPreferenceCache(section.settings, folium.storage, error => {
    console.warn('[阿虞] 设置缓存读写失败', error);
  }) : undefined;
  const mode = folium.registries.visualizers.register({
    id: 'afterglow',
    label: label('阿虞', 'Ayu'),
    description: label('封面氛围背景与同步滚动歌词', 'Cover atmosphere and synced scrolling lyrics'),
    hostLayers: { background: true, subtitles: false },
    settings: legacySettings,
    settingsPanel(container, context) {
      legacySnapshot = context.settings.get();
      return settingsPanel(container, context);
    },
    mount(container, context) {
      legacySnapshot = context.getSettings();
      return mount(container, context, preferences, live && {
        seek: time => folium.playback.seekToLyricTime(time),
        folium,
      });
    },
  });
  const stopHomeRecognition = live ? mountHomeRecognition(folium) : undefined;
  return () => { stopHomeRecognition?.(); stopCache?.(); mode.unregister(); section.unregister(); };
}

function element(doc, tag, className, content = '') {
  const node = doc.createElement(tag);
  node.className = className;
  node.textContent = content;
  return node;
}

function mount(container, context, preferences, actions) {
  const doc = container.ownerDocument;
  const root = element(doc, 'div', 'afterglow');
  const style = element(doc, 'style', '', styles + preferenceStyles);
  const interactive = Boolean(actions && !context.isPreview && !context.staticMode && !context.getSurface().transparent);
  const collections = interactive ? createCollections(actions.folium, root) : null;
  const backdrop = element(doc, 'div', 'ag-backdrop');
  const backdropCover = element(doc, 'img', 'ag-backdrop-cover');
  backdrop.setAttribute('aria-hidden', 'true');
  backdrop.append(backdropCover);

  const composition = element(doc, 'div', 'ag-composition');
  const record = element(doc, 'div', 'ag-record');
  const jacket = element(doc, 'div', 'ag-jacket');
  const cover = element(doc, 'img', 'ag-cover');
  const placeholder = element(doc, 'span', 'ag-note', '♪');
  placeholder.setAttribute('aria-hidden', 'true');
  jacket.append(placeholder, cover);
  const details = element(doc, 'div', 'ag-details');
  const title = element(doc, 'h2', 'ag-title', context.song?.title || '');
  const artist = element(doc, interactive ? 'button' : 'p', 'ag-artist', context.song?.artist || '');
  const album = element(doc, interactive ? 'button' : 'p', 'ag-album', context.song?.album || '');
  for (const node of [title, artist, album]) {
    node.hidden = !node.textContent;
    node.title = node.textContent;
  }
  details.append(title, artist, album);
  record.append(jacket, details);
  if (interactive) {
    artist.type = album.type = 'button';
    artist.onclick = () => collections.open('artist', context.song);
    album.onclick = () => collections.open('album', context.song);
  }

  const viewport = element(doc, 'div', 'ag-viewport');
  const list = element(doc, 'div', 'ag-list');
  viewport.append(list);
  const rows = context.lines.map(line => {
    const row = element(doc, interactive ? 'button' : 'div', 'ag-line');
    const primary = element(doc, 'span', 'ag-primary', line.fullText);
    const romanization = element(doc, 'span', 'ag-secondary ag-romanization',
      line.romanization || line.alternateTexts?.find(item => item.role === 'romanization')?.text || '');
    const translation = element(doc, 'span', 'ag-secondary ag-translation',
      line.translation || line.alternateTexts?.find(item => item.role === 'translation')?.text || '');
    primary.dir = 'auto';
    romanization.dir = translation.dir = 'auto';
    romanization.hidden = !romanization.textContent;
    translation.hidden = !translation.textContent;
    if (interactive) {
      row.type = 'button';
      row.tabIndex = -1;
      if (Number.isFinite(line.startTime) && line.startTime >= 0) {
        row.dataset.seekable = '';
        row.onclick = () => {
          if (root.dataset.seek !== 'true') return;
          exitBrowse();
          actions.seek(Math.max(0, line.startTime - settings.lyricOffset));
        };
      }
    }
    row.append(primary, romanization, translation);
    list.append(row);
    return { row, primary, line, romanization, translation };
  });
  composition.append(record, viewport);
  root.append(style, backdrop, composition);
  container.append(root);

  const toolbar = element(doc, 'div', 'ag-quick');
  const panel = element(doc, 'aside', 'ag-flyout');
  const control = (parent, className, text, hint, run) => {
    const button = element(doc, 'button', className, text);
    button.type = 'button';
    button.title = hint;
    button.setAttribute('aria-label', hint);
    button.onclick = run;
    parent.append(button);
    return button;
  };
  const gear = control(root, 'ag-gear', '⚙', '播放页设置', () => showPanel(panel.hidden));
  gear.setAttribute('aria-expanded', 'false');
  const follow = control(root, 'ag-follow', '回到当前歌词', '回到当前歌词', exitBrowse);
  follow.hidden = true;
  const hasTrack = type => rows.some(row => row[type].textContent);
  function toggleTranslation(type) {
    const flags = translationFlags(preferences.get().secondary, context.getDisplay());
    preferences.set({ secondary: translationMode({ ...flags, [type]: !flags[type] }) });
  }
  const translated = control(toolbar, '', '译', '显示译文', () => toggleTranslation('translation'));
  const romanized = control(toolbar, '', '音', '显示音译', () => toggleTranslation('romanization'));
  const timed = control(toolbar, '', '逐字', '逐词高亮', () => preferences.set({ karaoke: !preferences.get().karaoke }));
  translated.disabled = !hasTrack('translation');
  romanized.disabled = !hasTrack('romanization');
  timed.disabled = !context.lines.some(line => timedParts(line).length > 0);
  const heading = element(doc, 'div', 'ag-flyout-head');
  const close = control(heading, 'ag-close', '×', '关闭设置', () => showPanel(false, true));
  panel.append(heading);
  panel.hidden = true;
  panel.setAttribute('aria-label', '播放页设置');
  root.append(gear, toolbar, panel);
  let stopPanel = null;
  function showPanel(open, returnFocus = false) {
    if (panel.hidden === !open) return;
    panel.hidden = !open;
    gear.setAttribute('aria-expanded', String(open));
    if (open) {
      clearTimeout(resumeTimer);
      stopPanel = makePreferencesPanel(panel, preferences, doc.documentElement.lang || 'zh-CN');
      close.focus();
    } else {
      stopPanel?.();
      stopPanel = null;
      if (returnFocus) gear.focus();
      scheduleFollow();
    }
  }
  function guardClick(event) {
    if (event.target.closest('button, .ag-flyout, .ag-collection-dialog')) event.stopPropagation();
  }
  if (interactive) {
    root.addEventListener('pointerdown', guardClick);
    root.addEventListener('click', guardClick);
    root.addEventListener('keydown', guardClick);
    panel.addEventListener('wheel', event => {
      event.stopPropagation();
      if (!event.target.closest('.ag-settings-body')) {
        const scroll = panel.querySelector('.ag-settings-body');
        if (scroll) { event.preventDefault(); scroll.scrollTop += wheelDelta(event, scroll.clientHeight); }
      }
    }, { passive: false });
    panel.addEventListener('keydown', event => {
      event.stopPropagation();
      if (event.key === 'Escape') { event.preventDefault(); showPanel(false, true); }
    });
  }

  for (const img of [cover, backdropCover]) {
    img.alt = '';
    img.draggable = false;
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.hidden = true;
    img.addEventListener('load', () => { img.hidden = false; });
    img.addEventListener('error', () => { img.hidden = true; });
  }

  let artUrl;
  let settings;
  let secondaryMode;
  let active = -1;
  let anchor = -1;
  let segments = [];
  let renderedKaraoke;
  let renderedSeek;
  let focused = -1;
  let focusedSeek;
  let manualY = null;
  let resumeTimer;
  let positioned = false;
  let sizeObserver;
  let dock;

  function position() {
    if (anchor < 0 || viewport.hidden || !viewport.clientHeight) return;
    const center = viewport.clientHeight * (settings.activePosition === 'center' ? 0.5 : 0.36);
    if (manualY !== null) {
      const first = rows[0].row;
      const last = rows.at(-1).row;
      const firstY = Math.min(center, first.offsetHeight / 2);
      const lastY = Math.max(last.offsetTop + last.offsetHeight / 2, list.offsetHeight - (viewport.clientHeight - center));
      manualY = Math.max(firstY, Math.min(lastY, manualY));
    }
    const y = manualY ?? lineCenter(anchor);
    const offset = Math.round(center - y);
    list.style.transform = `translateY(${offset}px)`;
    decorate(manualY === null ? anchor : nearestLine(y));
    if (!positioned) {
      // Apply the first position before enabling transitions.
      list.getBoundingClientRect();
      root.dataset.ready = 'true';
      positioned = true;
    }
  }

  function lineCenter(index) {
    const row = rows[index].row;
    return row.offsetTop + row.offsetHeight / 2;
  }

  function nearestLine(y) {
    let low = 0;
    let high = rows.length - 1;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (y < (lineCenter(mid) + lineCenter(mid + 1)) / 2) high = mid;
      else low = mid + 1;
    }
    return low;
  }

  function decorate(index) {
    const focusable = root.dataset.seek === 'true';
    if (focused === index && focusedSeek === focusable) return;
    for (const { row } of rows.slice(Math.max(0, focused - 5), focused + 6)) {
      delete row.dataset.distance;
      if (interactive) row.tabIndex = -1;
    }
    focused = index;
    focusedSeek = focusable;
    for (let i = Math.max(0, index - 5); i < Math.min(rows.length, index + 6); i++) {
      const { row } = rows[i];
      row.dataset.distance = String(Math.abs(i - index));
      row.style.setProperty('--ag-distance', String(Math.max(-5, Math.min(5, i - index))));
      if (focusable && Math.abs(i - index) < 4 && 'seekable' in row.dataset) row.tabIndex = 0;
    }
  }

  function exitBrowse() {
    clearTimeout(resumeTimer);
    manualY = null;
    root.dataset.browsing = 'false';
    follow.hidden = true;
    position();
  }

  function wheelDelta(event, height) {
    return event.deltaY * (event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? height : 1);
  }

  function scheduleFollow() {
    clearTimeout(resumeTimer);
    if (manualY !== null && settings.resumeAfter > 0) resumeTimer = setTimeout(exitBrowse, settings.resumeAfter * 1000);
  }

  function browse(event) {
    if (event.ctrlKey || !event.deltaY || anchor < 0 || viewport.hidden || !panel.hidden) return;
    event.preventDefault();
    event.stopPropagation();
    if (manualY === null) {
      const center = viewport.clientHeight * (settings.activePosition === 'center' ? 0.5 : 0.36);
      manualY = center - (list.getBoundingClientRect().top - viewport.getBoundingClientRect().top);
      root.dataset.browsing = 'true';
      follow.hidden = false;
    }
    manualY += wheelDelta(event, viewport.clientHeight);
    position();
    scheduleFollow();
  }
  if (interactive) viewport.addEventListener('wheel', browse, { passive: false });

  function showLine(nextActive, nextAnchor) {
    const karaoke = settings.karaoke !== false;
    const seekable = root.dataset.seek === 'true';
    if (renderedSeek === seekable && renderedKaraoke === karaoke && active === nextActive && anchor === nextAnchor) return;
    renderedSeek = seekable;
    renderedKaraoke = karaoke;
    if (active >= 0) {
      const previous = rows[active];
      previous.primary.textContent = previous.line.fullText;
      previous.row.removeAttribute('aria-current');
    }
    active = nextActive;
    anchor = nextAnchor;
    segments = [];

    if (active >= 0) {
      const current = rows[active];
      current.row.setAttribute('aria-current', 'true');
      if (karaoke) {
        const parts = timedParts(current.line);
        if (parts.length) {
          segments = parts.map(part => ({
            ...part,
            node: element(doc, 'span', 'ag-timed', part.text),
            progress: -1,
          }));
          current.primary.replaceChildren(...segments.map(segment => segment.node));
        }
      }
    }
    position();
  }

  function readTime() {
    if (viewport.hidden) return;
    const time = context.lyricTime.get() + (context.staticMode ? 0 : settings.lyricOffset);
    const reported = context.staticMode ? context.staticLineIndex ?? context.getLineIndex() : context.getLineIndex();
    const recent = findRecentLine(context.lines, time);
    const line = context.lines[recent];
    const shifted = !context.staticMode && settings.lyricOffset !== 0;
    const nextActive = shifted ? (line && time <= (line.renderHints?.renderEndTime ?? line.endTime) ? recent : -1)
      : rows[reported] ? reported : -1;
    const nextAnchor = nextActive >= 0 ? nextActive : Math.max(0, recent);
    showLine(nextActive, nextAnchor);
    const animated = root.dataset.motion === 'true';
    for (const segment of segments) {
      const duration = segment.endTime - segment.startTime;
      const amount = context.staticMode ? 1 : !animated || duration <= 0
        ? Number(time >= segment.startTime) : unit((time - segment.startTime) / duration);
      const progress = Math.round(amount * 100);
      if (progress === segment.progress) continue;
      segment.node.style.setProperty('--ag-fill', `${progress}%`);
      segment.node.dataset.sustained = String(settings.longNoteGlow && duration >= 0.7 && progress > 0 && progress < 100);
      segment.progress = progress;
    }
  }

  function refresh() {
    const display = context.getDisplay();
    const nextSettings = preferences.get();
    const theme = context.getTheme();
    const surface = context.getSurface();
    const animate = nextSettings.motion !== false && !context.staticMode && !reducedMotion?.matches;
    root.dataset.motion = String(animate);
    root.dataset.paused = String(context.isPaused());
    root.dataset.transparent = String(surface.transparent);
    root.dataset.daylight = String(nextSettings.colorMode === 'light' || (nextSettings.colorMode === 'host' && theme.isDaylight)
      || (nextSettings.colorMode === 'system' && systemLight?.matches));
    root.dataset.atmosphere = nextSettings.atmosphereStyle;
    root.dataset.background = nextSettings.backgroundType;
    root.dataset.localBackground = String(nextSettings.localBackground);
    root.dataset.coverX = nextSettings.coverHorizontal;
    root.dataset.coverY = nextSettings.coverVertical;
    root.dataset.squareCover = String(nextSettings.squareCover);
    root.dataset.coverShadow = String(nextSettings.coverShadow);
    root.dataset.fade = String(nextSettings.fadeLyrics);
    root.dataset.zoom = String(nextSettings.zoomLyrics);
    root.dataset.blur = String(nextSettings.blurLyrics);
    root.dataset.rotate = String(nextSettings.rotateLyrics);
    root.dataset.stagger = String(nextSettings.stagger);
    root.dataset.karaokeStyle = nextSettings.karaokeStyle;
    root.dataset.demo = String(nextSettings.demoMode);
    root.dataset.curve = nextSettings.curve;
    root.dataset.seek = String(interactive && nextSettings.clickSeek && !display.isPanelOpen);
    root.dataset.shadow = String(nextSettings.textShadow);
    root.dataset.glow = String(nextSettings.textGlow);
    root.dataset.font = nextSettings.fontStyle;
    root.dataset.align = nextSettings.alignment;
    const accent = globalThis.CSS?.supports('color', theme.accentColor) ? theme.accentColor : '#9ed4c5';
    root.style.setProperty('--ag-accent', accent);
    root.style.setProperty('--ag-scale', (display.lyricsFontScale || 1) * nextSettings.fontScale / 100);
    root.style.setProperty('--ag-secondary-scale', (display.subtitleFontScale || 1) * nextSettings.secondaryScale / 100);
    root.style.setProperty('--ag-romanization-scale', nextSettings.romanizationScale / 100);
    root.style.setProperty('--ag-translation-scale', nextSettings.translationScale / 100);
    root.style.setProperty('--ag-secondary-gap', nextSettings.secondaryGap + 'px');
    root.style.setProperty('--ag-cover-size', nextSettings.coverSize + 'px');
    root.style.setProperty('--ag-font-weight', nextSettings.boldLyrics ? 700 : 500);
    const font = nextSettings.fontName.trim();
    root.style.setProperty('--ag-custom-font',
      nextSettings.customFont && font && globalThis.CSS?.escape ? `${CSS.escape(font)}, system-ui` : '');
    root.style.setProperty('--ag-bg-blur', nextSettings.backgroundBlur + 'px');
    root.style.setProperty('--ag-bg-dim', nextSettings.backgroundDim / 100);
    root.style.setProperty('--ag-bg-opacity', 1 - nextSettings.backgroundOpacity / 100);
    root.style.setProperty('--ag-bg-color', nextSettings.backgroundColor);
    root.style.setProperty('--ag-bg-theme', globalThis.CSS?.supports('color', theme.backgroundColor) ? theme.backgroundColor : '');
    root.style.setProperty('--ag-fluid-blur', nextSettings.fluidBlur + 'px');
    root.style.setProperty('--ag-fluid-curve', nextSettings.fluidFps === 'unlimited' ? 'ease-in-out' : `steps(${Number(nextSettings.fluidFps) * 30})`);
    root.style.setProperty('--ag-rotation', nextSettings.rotation + 'deg');
    root.style.setProperty('--ag-gap', nextSettings.lineGap / 100);
    root.style.setProperty('--ag-dim', nextSettings.inactiveOpacity / 100);

    viewport.hidden = !display.showText || !rows.length || nextSettings.layout === 'cover';
    record.hidden = nextSettings.layout === 'lyrics';
    composition.dataset.layout = !rows.length || nextSettings.layout === 'cover' ? 'artwork' : record.hidden ? 'lyrics' : 'split';
    backdrop.hidden = surface.transparent;
    const hasControls = interactive && display.showText && !display.isPanelOpen;
    root.dataset.wheel = String(hasControls);
    gear.hidden = !hasControls;
    toolbar.hidden = !hasControls || viewport.hidden || nextSettings.demoMode;
    follow.hidden = !hasControls || viewport.hidden || manualY === null || nextSettings.demoMode;
    if (!hasControls) showPanel(false);

    const showDock = interactive && nextSettings.refinedDock && !nextSettings.demoMode;
    if (showDock && !dock) dock = mountNativeDock(root, actions.folium, context, preferences);
    if (!showDock && dock) { dock(); dock = null; }
    const nextArt = context.getCoverUrl();
    if (artUrl !== nextArt) {
      artUrl = nextArt;
      for (const img of [cover, backdropCover]) {
        img.hidden = true;
        if (artUrl) img.src = artUrl;
        else img.removeAttribute('src');
      }
    }

    const flags = translationFlags(nextSettings.secondary, display);
    const nextSecondary = translationMode(flags);
    if (secondaryMode !== nextSecondary) {
      secondaryMode = nextSecondary;
      root.dataset.translation = String(flags.translation);
      root.dataset.romanization = String(flags.romanization);
      translated.setAttribute('aria-pressed', String(flags.translation));
      romanized.setAttribute('aria-pressed', String(flags.romanization));
    }
    timed.setAttribute('aria-pressed', String(nextSettings.karaoke));
    settings = nextSettings;
    readTime();
    position();
  }

  const reducedMotion = doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)');
  const systemLight = doc.defaultView?.matchMedia('(prefers-color-scheme: light)');
  const Resize = doc.defaultView?.ResizeObserver;
  if (Resize) {
    sizeObserver = new Resize(position);
    sizeObserver.observe(viewport);
    sizeObserver.observe(list);
  }
  reducedMotion?.addEventListener('change', refresh);
  systemLight?.addEventListener('change', refresh);
  refresh();
  const offClock = context.onLyricTime(readTime);
  const offChange = context.onChange(refresh);
  const offPreferences = preferences.onChange(refresh);
  return () => {
    offClock();
    offChange();
    offPreferences();
    dock?.();
    collections?.dispose();
    clearTimeout(resumeTimer);
    stopPanel?.();
    sizeObserver?.disconnect();
    reducedMotion?.removeEventListener('change', refresh);
    systemLight?.removeEventListener('change', refresh);
    root.remove();
  };
}
