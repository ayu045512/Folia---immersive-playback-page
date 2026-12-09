// The playback DTO joins artists with " / ". The stage display can
// render the same artists with commas, including on Folia 0.8.2.
const artistKey = value => (value ?? '').replace(/\s+[/／]\s+|[,，]\s*/g, ',').trim();

const css = `
.ag-collection { width: min(940px, 100%); box-sizing: border-box; margin: auto; padding: 28px clamp(18px, 6vw, 58px) 96px; font: 15px/1.5 system-ui, "Microsoft YaHei UI", sans-serif; color: var(--folium-primary, inherit); }
.ag-collection h1 { margin: 0 0 6px; font-size: clamp(24px, 5vw, 44px); font-weight: 680; overflow-wrap: anywhere; }
.ag-collection h2 { margin: 26px 0 10px; font-size: 19px; }
.ag-collection p { margin: 6px 0; color: var(--folium-secondary, inherit); white-space: pre-wrap; overflow-wrap: anywhere; }
.ag-collection button { color: inherit; border: 0; background: color-mix(in srgb, currentColor 9%, transparent); padding: 8px 14px; border-radius: 9px; font: inherit; cursor: pointer; }
.ag-collection button:hover { background: color-mix(in srgb, currentColor 16%, transparent); }
.ag-collection button:disabled { opacity: .55; cursor: default; }
.ag-collection nav { display: flex; gap: 8px; margin-bottom: 24px; }
.ag-collection header { display: flex; gap: clamp(14px, 4vw, 28px); align-items: flex-start; }
.ag-collection img { width: clamp(64px, 20vw, 180px); aspect-ratio: 1; object-fit: cover; border-radius: 13px; }
.ag-collection ul { list-style: none; padding: 0; margin: 0 0 12px; }
.ag-collection li { border-bottom: 1px solid color-mix(in srgb, currentColor 12%, transparent); padding: 6px 0; }
.ag-collection li button { text-align: start; width: 100%; background: transparent; overflow-wrap: anywhere; }
.ag-collection-dialog {
  box-sizing: border-box; width: min(900px, calc(100vw - 40px)); max-height: min(78vh, 800px);
  min-height: 180px; padding: 0; overflow: auto; overscroll-behavior: contain; pointer-events: auto;
  border: 1px solid #e5fff229; border-radius: 18px;
  color: var(--ag-ink, #eff8f4); background: #172726eb; backdrop-filter: blur(24px);
}
.ag-collection-dialog::backdrop { background: #02091399; }
.ag-collection-dialog .ag-collection { padding-bottom: 32px; }
.afterglow[data-daylight="true"] .ag-collection-dialog { background: #e9f3eff3; color: #17272a; }
`;

export function createCollections(folium, container) {
  let closeCurrent;
  return {
    open(kind, displaySong) {
      const { song } = folium.playback.getState();
      if (!song?.ref || song.title !== displaySong?.title || artistKey(song.artist) !== artistKey(displaySong?.artist)) {
        return folium.ui.toast('当前歌曲已变更或没有详情。');
      }
      const provider = folium.omni.listProviders().find(item => item.providerId === song.source);
      if (!provider?.supports?.[kind === 'album' ? 'albums' : 'artists']) {
        return folium.ui.toast('当前音源没有提供该详情页。');
      }
      closeCurrent?.();
      const doc = container.ownerDocument;
      const dialog = doc.createElement('dialog');
      dialog.className = 'ag-collection-dialog';
      dialog.setAttribute('aria-label', '歌手或专辑详情');
      container.append(dialog);
      const close = () => {
        if (closeCurrent !== close) return;
        closeCurrent = null;
        dispose();
        dialog.close();
        dialog.remove();
      };
      closeCurrent = close;
      const dispose = mount(dialog, doc.documentElement.lang || 'zh-CN', { kind, song }, close);
      dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
      dialog.addEventListener('click', event => {
        if (event.target === dialog) close();
      });
      dialog.showModal();
    },
    dispose: () => closeCurrent?.(),
  };

  function mount(container, locale, destination, close) {
    const doc = container.ownerDocument;
    const zh = locale.toLowerCase().startsWith('zh');
    const local = (cn, en) => zh ? cn : en;
    const node = (tag, text) => {
      const el = doc.createElement(tag);
      if (text) el.textContent = text;
      return el;
    };
    const button = (text, run) => {
      const el = node('button', text);
      el.type = 'button';
      el.onclick = run;
      return el;
    };
    const style = node('style', css);
    const root = node('section');
    root.className = 'ag-collection';
    const nav = node('nav');
    const main = node('div');
    root.append(style, nav, main);
    container.append(root);
    let task;
    let route;

    function errorText(error) {
      if (['not-signed-in', 'session-expired'].includes(error?.code)) {
        return local('请在 Folia 登录或重新登录这个音源。', 'Sign in to this source in Folia.');
      }
      if (error?.code === 'unsupported') return local('这个音源暂未提供这部分内容。', 'This source does not provide these details.');
      return local('暂时无法读取，请稍后重试。', 'Could not load these details. Try again.');
    }

    function openCollection(collection, parent) { navigate({ collection, parent }); }

    async function navigate(nextRoute) {
      task?.abort();
      task = new AbortController();
      const { signal } = task;
      route = nextRoute;
      nav.replaceChildren(button(local('返回播放页', 'Back to player'), close));
      if (route?.parent) nav.prepend(button(local('返回上一级', 'Back'), () => navigate(nextRoute.parent)));
      main.replaceChildren();
      if (!route) {
        main.append(node('h1', local('歌曲详情', 'Track details')), node('p', local(
          '在阿虞播放页点击歌手或专辑名称，即可查看详情。', 'Select an artist or album on the Ayu player.',
        )));
        return;
      }
      const status = node('p', local('正在获取详情…', 'Loading details…'));
      status.setAttribute('role', 'status');
      main.append(status);
      try {
        let collection = nextRoute.collection;
        if (!collection && nextRoute.kind === 'album') {
          collection = await folium.omni.getAlbum(nextRoute.song, { signal });
        } else if (!collection) {
          const artists = await folium.omni.getArtists(nextRoute.song, { signal });
          if (signal.aborted) return;
          if (artists.length > 1) {
            const list = node('ul');
            for (const artist of artists) {
              const row = node('li');
              row.append(button(artist.name, () => openCollection(artist, nextRoute)));
              list.append(row);
            }
            main.replaceChildren(node('h1', local('选择歌手', 'Choose artist')), list);
            return;
          }
          [collection] = artists;
        }
        if (signal.aborted) return;
        if (!collection) {
          status.textContent = local('音源未返回详情。', 'The source returned no details.');
          return;
        }
        const key = { source: collection.source, kind: collection.kind, id: collection.id };
        // The richer description is optional. Still show the summary and lists
        // when this source has no extra metadata.
        const expanded = await folium.omni.resolveCollection(key, { signal }).catch(() => null);
        if (signal.aborted) return;
        const item = expanded || collection;
        const header = node('header');
        if (item.coverUrl) {
          const img = node('img');
          img.alt = '';
          img.referrerPolicy = 'no-referrer';
          img.addEventListener('error', () => img.remove(), { once: true });
          img.src = item.coverUrl;
          header.append(img);
        }
        const info = node('div');
        info.append(node('h1', item.name));
        if (item.artist) info.append(node('p', item.artist));
        if (item.description) info.append(node('p', item.description));
        header.append(info);
        main.replaceChildren(header);
        addList(item.kind === 'album' ? local('专辑曲目', 'Track list') : local('热门歌曲', 'Popular tracks'),
          options => folium.omni.getTracks(item, options),
          song => button(song.title + (song.artist ? ' · ' + song.artist : ''), async () => {
            if (signal.aborted) return;
            try {
              const played = await folium.playback.playSong(song);
              if (!played && !signal.aborted) folium.ui.toast(local('这首歌暂时无法播放。', 'This track is unavailable.'));
            } catch (error) {
              if (!signal.aborted) folium.ui.toast(errorText(error));
            }
          }), signal);
        if (item.kind === 'artist') {
          addList(local('专辑', 'Albums'), options => folium.omni.getArtistAlbums(item, options),
            album => button(album.name, () => openCollection(album, { collection: item, parent: nextRoute.parent })), signal);
        }
      } catch (error) {
        if (signal.aborted) return;
        status.textContent = errorText(error);
        main.append(button(local('重试', 'Retry'), () => navigate(nextRoute)));
      }
    }

    function addList(title, load, render, signal) {
      const area = node('section');
      const list = node('ul');
      const status = node('p');
      status.setAttribute('role', 'status');
      const more = button(local('加载更多', 'Load more'), loadPage);
      area.append(node('h2', title), list, status, more);
      main.append(area);
      let cursor;
      async function loadPage() {
        if (signal.aborted) return;
        more.hidden = true;
        status.textContent = local('正在加载…', 'Loading…');
        try {
          const page = await load({ cursor, limit: 30, signal });
          if (signal.aborted) return;
          for (const item of page.items) {
            const row = node('li');
            row.append(render(item));
            list.append(row);
          }
          cursor = page.nextCursor || undefined;
          more.textContent = local('加载更多', 'Load more');
          more.hidden = !cursor;
          status.textContent = list.childElementCount ? '' : local('没有可显示的条目。', 'There are no items to show.');
        } catch (error) {
          if (signal.aborted) return;
          status.textContent = errorText(error);
          more.textContent = local('重试', 'Retry');
          more.hidden = error?.code === 'unsupported';
        }
      }
      void loadPage();
    }

    void navigate(destination);
    return () => {
      task?.abort();
      root.remove();
    };
  }
}
