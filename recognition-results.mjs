import { loadHostAudio } from './native-audio.mjs';

export const resultStyles = `
.ayu-match-result {
  --ayu-card-width: min(clamp(194px, 53vw, 332px), max(194px, calc(100dvh - 255px)));
  --ayu-card-gap: clamp(12px, 1.8vw, 23px);
  margin-top: 13px;
}
.ayu-result-carousel {
  overflow: clip;
  padding-block: 5px 20px;
}
.ayu-result-track {
  display: flex;
  align-items: flex-start;
  width: max-content;
  gap: var(--ayu-card-gap);
  margin-inline-start: calc((100% - var(--ayu-card-width)) / 2);
  transform: translateX(calc((var(--ayu-card-width) + var(--ayu-card-gap)) * var(--ayu-slide-offset, 0)));
}
.ayu-result-track[data-ready] {
  transition: transform .3s cubic-bezier(.22, .68, .22, 1);
}
.ayu-result-card {
  box-sizing: border-box;
  flex: 0 0 var(--ayu-card-width);
  width: var(--ayu-card-width);
  transform: translateY(13px);
  transition: transform .3s cubic-bezier(.22, .68, .22, 1), border-color .2s, background-color .2s;
  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  border-radius: 18px;
  overflow: hidden;
  background: color-mix(in srgb, var(--bg-color, #253235) 36%, transparent);
}
.ayu-result-card[data-selected="true"] {
  transform: translateY(0);
  border-color: color-mix(in srgb, var(--ayu-match-accent) 39%, transparent);
  background: color-mix(in srgb, var(--bg-color, #253235) 59%, transparent);
}
.ayu-result-cover {
  position: relative;
  aspect-ratio: 1;
  overflow: hidden;
  background: linear-gradient(140deg, color-mix(in srgb, var(--ayu-match-accent) 17%, #152327), #142024);
  color: #f0f7f6;
}
.ayu-result-cover .ayu-result-version {
  display: grid;
  place-items: center;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  border-radius: 0;
  background: transparent;
}
.ayu-result-cover .ayu-result-version:hover { background: transparent; }
.ayu-result-cover .ayu-result-version:focus-visible {
  outline-offset: -3px;
}
.ayu-result-cover img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
}
.ayu-result-version > span { font-size: 3rem; opacity: .5; }
.ayu-result-version:has(img:not([hidden])) > span { visibility: hidden; }
.ayu-result-cover .ayu-result-play {
  position: absolute;
  top: 13px;
  left: 13px;
  display: grid;
  place-items: center;
  inline-size: 44px;
  block-size: 44px;
  padding: 0;
  color: #102d2a;
  background: #d5f4ed;
  box-shadow: 0 3px 14px #0005;
}
.ayu-result-cover .ayu-result-play:hover { background: #f0fffc; }
.ayu-result-info { padding: 12px 13px 4px; text-align: start; user-select: text; }
.ayu-result-info h3, .ayu-result-info p { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ayu-result-info h3 { margin: 0; font-size: 16px; font-weight: 650; }
.ayu-match .ayu-result-info p { margin: 2px 0 0; opacity: .72; font-size: 12px; }
.ayu-result-controls { display: flex; justify-content: center; gap: clamp(8px, 2vw, 17px); padding: 7px 0 11px; }
.ayu-result-controls button {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid color-mix(in srgb, currentColor 17%, transparent);
  background: color-mix(in srgb, currentColor 6%, transparent);
}
.ayu-result-controls button[aria-pressed="true"] { color: #ff7583; }
.ayu-result-controls button[aria-pressed="true"] svg { fill: currentColor; }
.ayu-result-playlists {
  max-height: 140px;
  overflow-y: auto;
  margin-top: 7px;
  border-radius: 10px;
  background: color-mix(in srgb, currentColor 7%, transparent);
}
.ayu-result-playlists button { display: block; width: 100%; text-align: start; border-radius: 8px; background: transparent; }
@media (prefers-reduced-motion: reduce) {
  .ayu-result-track[data-ready], .ayu-result-card { transition: none; }
}
`;

export function createRecognitionResults(folium, container, setStatus, afterPlay) {
  const doc = container.ownerDocument;
  const root = doc.createElement('section');
  root.className = 'ayu-match-result';
  root.hidden = true;
  container.append(root);

  function add(parent, tag, className, text = '') {
    const node = doc.createElement(tag);
    node.className = className;
    node.textContent = text;
    parent.append(node);
    return node;
  }
  function action(parent, className, label, run) {
    const node = add(parent, 'button', className);
    node.type = 'button';
    node.title = label;
    node.setAttribute('aria-label', label);
    node.onclick = run;
    return node;
  }
  function icon(node, name, fallback, size = 16) {
    node.textContent = fallback;
    Promise.resolve().then(() => folium.ui?.icon?.(name, { size, strokeWidth: 1.7 }))
      .then(svg => { if (svg) node.replaceChildren(svg); })
      .catch(() => {});
  }
  function sizedCover(url) {
    if (!url) return '';
    try {
      const parsed = new URL(url, doc.baseURI);
      if (/^p\d+\.music\.126\.net$/i.test(parsed.hostname)) parsed.searchParams.set('param', '512y512');
      return parsed.href;
    } catch {
      return '';
    }
  }
  function showCover(item, source) {
    const url = sizedCover(source);
    if (!url || item.cover === url) return;
    item.cover = url;
    item.image?.remove();
    const img = add(item.selector, 'img', '');
    item.image = img;
    img.alt = '';
    img.draggable = false;
    img.hidden = true;
    img.decoding = 'async';
    img.loading = Math.abs(item.index - (selected?.index ?? 0)) <= 1 ? 'eager' : 'lazy';
    img.fetchPriority = item === selected ? 'high' : 'auto';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => { if (item.image === img) img.hidden = false; };
    img.onerror = () => {
      if (item.image !== img) return;
      if (item.fallbackCover && sizedCover(item.fallbackCover) !== url) showCover(item, item.fallbackCover);
      else item.coverFailed = true;
    };
    item.coverFailed = false;
    img.src = url;
  }

  const carousel = add(root, 'div', 'ayu-result-carousel');
  const track = add(carousel, 'div', 'ayu-result-track');
  track.setAttribute('role', 'group');
  track.setAttribute('aria-label', '歌曲版本');
  const playlists = add(root, 'div', 'ayu-result-playlists');
  playlists.hidden = true;

  let entries = [];
  let selected;
  let batch;
  let resolving;
  let nativeOmni;

  function createCard(item) {
    const { match, index } = item;
    item.card = add(track, 'article', 'ayu-result-card');
    const cover = add(item.card, 'div', 'ayu-result-cover');
    const edition = match.album || match.artists.join(' / ') || `版本 ${index + 1}`;
    item.selector = action(cover, 'ayu-result-version', `展示 ${match.title} · ${edition}`, () => select(item));
    add(item.selector, 'span', '', '♪').setAttribute('aria-hidden', 'true');
    item.selector.onkeydown = event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const next = entries[index + (event.key === 'ArrowLeft' ? -1 : 1)];
      if (!next) return;
      event.preventDefault();
      select(next);
      next.selector.focus({ preventScroll: true });
    };
    item.play = action(cover, 'ayu-result-play', '播放此版本', () => {
      select(item);
      void run(item, item.play, playVersion);
    });
    icon(item.play, 'play', '▶', 18);
    const info = add(item.card, 'div', 'ayu-result-info');
    const title = add(info, 'h3', 'ayu-match-title', match.title);
    title.title = match.title;
    const meta = add(info, 'p', '', [match.artists.join(' / '), match.album].filter(Boolean).join(' · '));
    meta.title = meta.textContent;
    const actions = add(item.card, 'div', 'ayu-result-controls');
    function libraryAction(name, glyph, fallback, callback) {
      const button = action(actions, '', name, () => {
        select(item);
        void run(item, button, callback);
      });
      icon(button, glyph, fallback);
      return button;
    }
    item.like = libraryAction('喜欢', 'heart', '♡', toggleLike);
    item.like.setAttribute('aria-pressed', 'false');
    item.save = libraryAction('收藏', 'list-plus', '＋', openPlaylists);
    item.save.setAttribute('aria-expanded', 'false');
    item.queue = libraryAction('加入播放队列', 'list-music', '≡', enqueue);
  }

  function select(item) {
    if (selected === item) return;
    closePlaylists();
    selected = item;
    track.style.setProperty('--ayu-slide-offset', String(-item.index));
    for (const choice of entries) {
      const isSelected = choice === item;
      choice.card.dataset.selected = String(isSelected);
      choice.selector.setAttribute('aria-pressed', String(isSelected));
      for (const btn of [choice.selector, choice.play, choice.like, choice.save, choice.queue]) {
        btn.tabIndex = isSelected ? 0 : -1;
      }
      if (choice.image) {
        if (Math.abs(choice.index - item.index) <= 1) choice.image.loading = 'eager';
        choice.image.fetchPriority = isSelected ? 'high' : 'auto';
      }
    }
    refreshLike(item);
  }
  function refreshLike(item) {
    const state = Boolean(item.match.neteaseId && nativeOmni?.isSongLiked?.(songIdentity(item)));
    item.like.setAttribute('aria-pressed', String(state));
    item.like.setAttribute('aria-label', state ? '取消喜欢' : '喜欢');
    item.like.title = state ? '取消喜欢' : '喜欢';
  }
  function closePlaylists() {
    playlists.hidden = true;
    playlists.replaceChildren();
    selected?.save.setAttribute('aria-expanded', 'false');
  }
  function songIdentity(item) {
    return item.native ?? { id: item.match.neteaseId, sourceRef: { kind: 'online', providerId: 'netease', mediaId: item.match.neteaseId } };
  }
  function notify(item, text) {
    if (item === selected && root.isConnected && root.closest(':popover-open')) setStatus(text);
  }
  async function run(item, button, operation) {
    if (button.disabled) return;
    button.disabled = true;
    try {
      await operation(item);
    } catch (error) {
      if (error.name !== 'AbortError') notify(item, error.message || '这项操作暂不可用。');
    } finally {
      button.disabled = false;
    }
  }

  async function resolveTrack(item) {
    await resolving;
    return item.track;
  }
  async function playVersion(item) {
    const track = await resolveTrack(item);
    if (selected !== item || !root.closest(':popover-open')) return;
    if (track?.ref && await folium.playback?.playSong?.(track)) afterPlay(item.match);
    else notify(item, '这个版本暂时无法播放，可以搜索或复制歌名。');
  }
  async function enqueue(item) {
    const track = await resolveTrack(item);
    if (selected !== item || !root.closest(':popover-open')) return;
    const playing = folium.playback?.getState?.().song;
    if (playing?.id === track?.id && playing?.source === track?.source && track?.ref) {
      notify(item, '这个版本正在播放。');
      return;
    }
    if (track?.ref && folium.playback?.enqueue?.(track)) notify(item, '已加入播放队列。');
    else notify(item, '这个版本暂时无法加入队列。');
  }
  async function resolveNative(item) {
    if (!item.match.neteaseId) throw new Error('网易云没有返回这个版本的曲目 ID。');
    nativeOmni ??= (await loadHostAudio(doc).catch(() => null))?.omni;
    if (!nativeOmni?.getSongDetails) throw new Error('当前版本的 Folia 无法打开此曲目的收藏操作。');
    if (!item.native) {
      const [detail] = await nativeOmni.getSongDetails('netease', [item.match.neteaseId]);
      if (detail?.status !== 'found') throw new Error('暂时无法读取这个版本的歌曲信息。');
      item.native = detail.song;
    }
    return item.native;
  }
  async function toggleLike(item) {
    const song = await resolveNative(item);
    if (selected !== item || !root.closest(':popover-open')) return;
    if (!nativeOmni.canLikeSong(song)) throw new Error('这个版本的喜欢操作暂不可用。');
    const next = !nativeOmni.isSongLiked(song);
    await nativeOmni.likeSong(song, next);
    refreshLike(item);
    notify(item, next ? '已标记喜欢。' : '已取消喜欢。');
  }
  async function openPlaylists(item) {
    if (!playlists.hidden) { closePlaylists(); return; }
    const song = await resolveNative(item);
    if (selected !== item || !root.closest(':popover-open')) return;
    const choices = nativeOmni.getPlaylistsForSong(song).filter(list => !list.isLiked);
    if (!choices.length) throw new Error('当前网易云账号没有可收藏到的歌单。');
    for (const list of choices) {
      const button = action(playlists, '', list.name, () => run(item, button, async () => {
        await nativeOmni.addSongToPlaylist(song, list);
        if (item === selected) closePlaylists();
        notify(item, `已收藏到「${list.name}」。`);
      }));
      button.textContent = list.name;
    }
    playlists.hidden = false;
    item.save.setAttribute('aria-expanded', 'true');
    playlists.querySelector('button')?.focus();
  }

  function show(matches) {
    batch?.abort();
    batch = new AbortController();
    const request = batch;
    closePlaylists();
    entries = matches.map((match, index) => ({ match, index }));
    const currentEntries = entries;
    selected = undefined;
    resolving = undefined;
    delete track.dataset.ready;
    track.replaceChildren();
    root.hidden = entries.length === 0;
    if (root.hidden) return;
    entries.forEach(createCard);
    select(entries[0]);
    entries.forEach(item => showCover(item, item.match.coverUrl));
    doc.defaultView.requestAnimationFrame(() => {
      if (!request.signal.aborted) track.dataset.ready = '';
    });
    const keyed = entries.filter(item => item.match.neteaseId);
    if (keyed.length && folium.omni?.resolveSongs) {
      resolving = folium.omni.resolveSongs(keyed.map(item => ({ source: 'netease', id: item.match.neteaseId })), {
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(6500)]),
      }).then(resolved => {
        if (request.signal.aborted) return;
        resolved.forEach((record, index) => {
          const item = keyed[index];
          if (record.status !== 'found' || record.song.id !== item.match.neteaseId || record.song.source !== 'netease') return;
          item.track = record.song;
          item.fallbackCover = folium.omni.describeSong?.(record.song)?.coverUrl ?? '';
          if (!item.cover || item.coverFailed) showCover(item, item.fallbackCover);
        });
      }).catch(() => {});
    }
    void loadHostAudio(doc).then(host => {
      if (!host?.omni || currentEntries !== entries) return;
      nativeOmni = host.omni;
      entries.forEach(refreshLike);
    }).catch(() => {});
  }

  return {
    show,
    current: () => selected?.match,
    focus: () => selected?.selector.focus({ preventScroll: true }),
    dispose() { batch?.abort(); root.remove(); },
  };
}
