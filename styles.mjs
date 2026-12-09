export const styles = `
.afterglow,
.afterglow * { box-sizing: border-box; }

.afterglow [hidden] { display: none !important; }

.afterglow {
  --ag-scale: 1;
  --ag-secondary-scale: 1;
  --ag-gap: 1;
  --ag-dim: 1;
  --ag-accent: #9ed4c5;
  --ag-ink: #f7faf9;
  --ag-muted: #c4cdca;
  --ag-unsung: #a5b4af;
  position: absolute;
  inset: 0;
  isolation: isolate;
  overflow: hidden;
  container: afterglow / size;
  color: var(--ag-ink);
  font-family: "Microsoft YaHei UI", "PingFang SC", "Noto Sans CJK SC", system-ui, sans-serif;
  pointer-events: none;
  text-shadow: 0 2px 12px #0008;
}

.ag-backdrop {
  --ag-scene-base: color-mix(in oklab, var(--ag-bg-theme, #292c30) 68%, #101216);
  --ag-scene-light: color-mix(in oklab, var(--ag-scene-base) 77%, var(--ag-accent));
  --ag-scene-dark: color-mix(in oklab, var(--ag-scene-base) 53%, #0c0e11);
  --ag-scene-shade: color-mix(in oklab, var(--ag-scene-base) 22%, #101216);
  --ag-scene-dim: calc(var(--ag-bg-dim, .56) * .92);
  --ag-scene-saturation: .93;
  --ag-scene-cover-opacity: .94;
  --ag-scene-blur: calc(var(--ag-bg-blur, 60px) * 1.3);
  --ag-scene-bleed: calc(var(--ag-scene-blur) * 3.1);
  position: absolute;
  inset: 0;
  overflow: hidden;
  opacity: var(--ag-bg-opacity, 1);
  background-color: var(--ag-bg-color, #172a2a);
}

.ag-backdrop::before, .ag-backdrop::after {
  content: '';
  position: absolute;
  inset: 0;
}

.ag-backdrop::before {
  background-color: var(--ag-scene-base);
  background-image: linear-gradient(135deg in oklab, var(--ag-scene-light), var(--ag-scene-base) 54%, var(--ag-scene-dark));
}

.ag-backdrop-cover {
  /* Cover the visible stage with the interior of the blur, including every corner. */
  position: absolute;
  inset: calc(-1 * var(--ag-scene-bleed));
  width: calc(100% + 2 * var(--ag-scene-bleed));
  height: calc(100% + 2 * var(--ag-scene-bleed));
  object-fit: cover;
  filter: blur(var(--ag-scene-blur)) saturate(var(--ag-scene-saturation));
  opacity: var(--ag-scene-cover-opacity);
}

.ag-backdrop::after {
  background-color: var(--ag-scene-shade);
  /* Repeat a nearly transparent pixel pattern to soften 8-bit color bands. */
  background-image: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgAQMAAABJtOi3AAAABlBMVEUAAAD///+l2Z/dAAAAAnRSTlMCAqqrzpYAAACrSURBVHicAaAAX/8A5nZaXwByS6PhALQ3jGMAYbrT4QCdbd6LADOjprMAq/VgkgAfreYAAOgEc5QA+WiscACqtgIUAElj6lAAWozS8QCxeFJxAB+KhBEAHXbgDwAuxADAAHXkDX4Am0SpjQAFyWT+APgEFNsAyzlUPgDk7G7jAHJB6iUAxHyp7QCBEb/VAMMgnfgAkwl79QAn3rypADhIwAAAx/JIkADRsz1R/NhDEwtAWdkAAAAASUVORK5CYII=');
  opacity: var(--ag-scene-dim);
}

.afterglow[data-background="solid"] .ag-backdrop::before,
.afterglow[data-background="off"] .ag-backdrop { opacity: 0; }
.afterglow[data-background="solid"] .ag-backdrop::after { background-image: none; }
.afterglow:is([data-background="solid"], [data-background="gradient"]) .ag-backdrop-cover { opacity: 0; }

.afterglow[data-motion="true"] .ag-backdrop,
.afterglow[data-motion="true"] .ag-backdrop::before,
.afterglow[data-motion="true"] .ag-backdrop::after { transition: opacity 300ms ease, background-color 300ms ease; }
.afterglow[data-motion="true"] .ag-backdrop-cover { transition: opacity 300ms ease; }

.afterglow[data-background="fluid"] .ag-backdrop { --ag-scene-blur: calc(var(--ag-fluid-blur, 64px) * 1.45); }
.afterglow[data-motion="true"][data-background="fluid"] .ag-backdrop-cover {
  animation: ag-drift 30s var(--ag-fluid-curve) infinite alternate;
}
.afterglow[data-paused="true"] .ag-backdrop-cover { animation-play-state: paused; }
.afterglow[data-atmosphere="vivid"] .ag-backdrop {
  --ag-scene-saturation: 1.27;
  --ag-scene-cover-opacity: .98;
}
.afterglow[data-atmosphere="off"] .ag-backdrop { --ag-scene-saturation: 1; }
.afterglow[data-atmosphere="tint"] .ag-backdrop {
  --ag-scene-light: color-mix(in oklab, var(--ag-scene-base) 65%, var(--ag-accent));
  --ag-scene-saturation: .84;
  --ag-scene-cover-opacity: .72;
}
.afterglow[data-local-background="true"] .ag-backdrop {
  --ag-local-direction: to right;
  mask-image: linear-gradient(var(--ag-local-direction), transparent 34%, #0002 45%, #0008 56%, #000d 67%, #000 78%);
}

@keyframes ag-drift {
  from { transform: translate(-1.3%, .9%) scale(1.06); }
  to { transform: translate(2%, -1.6%) scale(1.12); }
}

.ag-composition {
  position: absolute;
  inset: clamp(40px, 9cqh, 82px) clamp(28px, 8cqi, 136px) clamp(68px, 14cqh, 122px);
  display: grid;
  grid-template-columns: minmax(0, 4fr) minmax(0, 6fr);
  align-items: center;
  gap: clamp(32px, 7cqi, 112px);
}

.ag-record {
  min-width: 0;
  width: min(100%, var(--ag-cover-size, 360px), 67cqh);
  justify-self: center;
}
.afterglow[data-cover-x="start"] .ag-record { justify-self: start; }
.afterglow[data-cover-y="end"] .ag-record { align-self: end; }
.afterglow[data-square-cover="true"] .ag-jacket { border-radius: 0; }
.afterglow[data-cover-shadow="false"] .ag-record .ag-jacket { box-shadow: none; }

.ag-jacket {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: clamp(13px, 2cqi, 24px);
  background: radial-gradient(ellipse at 14% 12%, color-mix(in srgb, var(--ag-accent) 63%, #142424), transparent 68%),
              linear-gradient(148deg, #33454c, #111c22);
  box-shadow: inset 0 0 0 1px #ffffff22, 0 24px 76px 3px #080a104d;
}

.ag-cover { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.ag-note { font-size: clamp(30px, 8cqi, 100px); font-weight: 300; color: #f9fffcce; }

.ag-details { margin-top: clamp(15px, 3cqh, 26px); }
.ag-title, .ag-artist, .ag-album { margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ag-title { font-size: clamp(19px, 2.6cqi, 38px); line-height: 1.25; letter-spacing: -.035em; font-weight: 710; }
.ag-artist { margin-top: .46em; font-size: clamp(13px, 1.25cqi, 18px); color: var(--ag-muted); }
.ag-album { margin-top: .32em; font-size: clamp(12px, 1.02cqi, 15px); color: var(--ag-muted); opacity: .76; }
.ag-details button { display: block; max-width: 100%; padding: 0; border: 0; background: none; font-family: inherit; text-align: inherit; pointer-events: auto; cursor: pointer; }
.ag-details button:hover, .ag-details button:focus-visible { color: var(--ag-ink); text-decoration: underline; text-underline-offset: .24em; }

.ag-viewport {
  min-width: 0;
  height: 100%;
  position: relative;
  overflow: hidden;
  mask-image: linear-gradient(transparent 1%, #000 17%, #000 76%, transparent 100%);
}
.afterglow[data-wheel="true"] .ag-viewport { pointer-events: auto; }
.afterglow[data-fade="false"] .ag-viewport { mask-image: none; }

.ag-list { position: absolute; inset: 0 0 auto; }
.afterglow[data-curve="quick"] { --ag-curve: cubic-bezier(.18,.86,.36,1); }
.afterglow[data-curve="gentle"] { --ag-curve: cubic-bezier(.42,0,.58,1); }
.afterglow[data-curve="out"] { --ag-curve: cubic-bezier(.16,1,.3,1); }
.afterglow[data-motion="true"][data-ready="true"]:not([data-browsing="true"]) .ag-list { transition: transform .52s var(--ag-curve, cubic-bezier(.22,.72,.22,1)); }

.ag-line {
  display: block;
  width: 100%;
  font: inherit;
  color: inherit;
  text-align: inherit;
  background: none;
  border: 0;
  border-radius: 12px;
  padding: calc(clamp(8px, 1.75cqh, 18px) * var(--ag-gap)) 8px;
  opacity: 0;
  transform-origin: left center;
  transform: translateX(var(--ag-line-x, 0px)) scale(var(--ag-line-scale, 1)) rotate(var(--ag-line-angle, 0deg));
}

.afterglow[data-motion="true"][data-ready="true"] .ag-line {
  transition: opacity .36s ease, transform .42s var(--ag-curve, cubic-bezier(.2,.72,.22,1)), filter .25s ease;
}
.afterglow[data-stagger="true"][data-motion="true"]:not([data-browsing="true"]) .ag-line[data-distance="1"] { transition-delay: .035s; }
.afterglow[data-stagger="true"][data-motion="true"]:not([data-browsing="true"]) .ag-line[data-distance="2"] { transition-delay: .07s; }
.afterglow[data-zoom="true"] .ag-line[data-distance]:not([aria-current]) { --ag-line-scale: .96; }
.afterglow[data-rotate="true"] .ag-line[data-distance]:not([aria-current]) { --ag-line-angle: calc(var(--ag-line-min, 0.22) * var(--ag-rotation) * var(--ag-distance)); }
.afterglow[data-blur="true"]:not([data-browsing="true"]) .ag-line:is([data-distance="2"], [data-distance="3"], [data-distance="4"], [data-distance="5"]):not([aria-current]) { filter: blur(1.4px); }

.ag-line[data-distance="0"] { opacity: calc(.68 * var(--ag-dim)); }
.ag-line[data-distance="1"] { opacity: calc(.52 * var(--ag-dim)); }
.ag-line[data-distance="2"] { opacity: calc(.34 * var(--ag-dim)); }
.ag-line[data-distance="3"] { opacity: calc(.22 * var(--ag-dim)); }
.ag-line[data-distance="4"] { opacity: calc(.13 * var(--ag-dim)); }
.ag-line[data-distance="5"] { opacity: calc(.08 * var(--ag-dim)); }
.afterglow[data-fade="false"] .ag-line[data-distance]:not([aria-current]) { opacity: calc(.62 * var(--ag-dim)); }
.ag-line[aria-current] { opacity: 1; --ag-line-x: clamp(2px, .48cqi, 7px); padding-right: 9px; }
.afterglow[data-seek="true"] .ag-line[data-seekable][data-distance] {
  pointer-events: auto;
  cursor: pointer;
}
.afterglow[data-seek="true"] .ag-line[data-seekable]:is(:hover, :focus-visible) {
  background: color-mix(in srgb, currentColor 8%, transparent);
  opacity: 1;
}

.ag-primary {
  display: block;
  font-family: var(--ag-custom-font, var(--ag-lyric-font, inherit));
  font-size: calc(clamp(16px, 3.35cqi, 68px) * var(--ag-scale));
  font-weight: var(--ag-font-weight, 700);
  line-height: 1.28;
  letter-spacing: -.025em;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  text-wrap: pretty;
}
.afterglow[data-align="center"] .ag-line { text-align: center; transform-origin: center; }
.afterglow[data-font="serif"] { --ag-lyric-font: "Noto Serif CJK SC", "Songti SC", SimSun, Georgia, serif; }
.afterglow[data-font="mono"] { --ag-lyric-font: "IBM Plex Mono", Consolas, monospace; }
.afterglow[data-shadow="false"] { text-shadow: none; }
.afterglow[data-glow="true"] .ag-primary { filter: drop-shadow(0 0 7px color-mix(in srgb, var(--ag-ink) 43%, transparent)); }

.ag-timed {
  --ag-fill-angle: 90deg;
  color: transparent;
  background-image: linear-gradient(var(--ag-fill-angle), var(--ag-ink) var(--ag-fill, 0%), var(--ag-unsung) var(--ag-fill, 0%));
  background-clip: text;
  text-shadow: none;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}
.ag-primary:dir(rtl) .ag-timed { --ag-fill-angle: 270deg; }
.afterglow[data-motion="true"][data-karaoke-style="float"] .ag-timed {
  display: inline-block;
  transform: translateY(calc(var(--ag-fill, 0%) * -.11));
  transition: transform .09s ease-out;
}
.ag-timed[data-sustained="true"] { filter: drop-shadow(0 0 6px var(--ag-accent)); }

.ag-secondary {
  display: block;
  margin-top: .32em;
  color: var(--ag-muted);
  font-family: var(--ag-custom-font, var(--ag-lyric-font, inherit));
  font-size: calc(clamp(11px, 1.26cqi, 25px) * var(--ag-secondary-scale) * var(--ag-track-size, 1));
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.ag-romanization { --ag-track-size: var(--ag-romanization-scale); color: color-mix(in srgb, var(--ag-muted) 80%, var(--ag-accent)); }
.ag-translation { --ag-track-size: var(--ag-translation-scale); }
.afterglow[data-translation="true"][data-romanization="true"]
  .ag-romanization:not([hidden]) + .ag-translation { margin-top: var(--ag-secondary-gap, 3px); }
.afterglow[data-translation="false"] .ag-translation,
.afterglow[data-romanization="false"] .ag-romanization { display: none; }

.ag-composition[data-layout="artwork"] { grid-template-columns: 1fr; text-align: center; }
.ag-composition[data-layout="lyrics"] { grid-template-columns: 1fr; justify-items: center; }
.ag-composition[data-layout="lyrics"] .ag-viewport { width: min(100%, 870px); }

.afterglow[data-daylight="true"] {
  --ag-ink: #1c2424;
  --ag-muted: #384747;
  --ag-unsung: #596d6b;
  text-shadow: 0 1px 8px #fff6;
}
.afterglow[data-daylight="true"] .ag-backdrop {
  --ag-scene-base: color-mix(in oklab, #e9e8e5 70%, var(--ag-bg-theme, #e4e5e6));
  --ag-scene-dark: color-mix(in oklab, var(--ag-scene-base) 65%, #ebe9e6);
  --ag-scene-shade: color-mix(in oklab, var(--ag-scene-base) 24%, #f7f6f4);
  --ag-scene-dim: calc(.49 + var(--ag-bg-dim, .56) * .42);
}
.afterglow[data-daylight="true"] .ag-jacket { box-shadow: 0 18px 58px #25262926; }
.afterglow[data-transparent="true"] .ag-jacket { box-shadow: none; }
.afterglow[data-daylight="true"][data-shadow="false"] { text-shadow: none; }

.ag-gear, .ag-quick, .ag-flyout, .ag-follow {
  --ag-edge: clamp(12px, 2.45cqi, 35px);
  position: absolute;
  right: var(--ag-edge);
  z-index: 3;
}

.ag-gear, .ag-quick button, .ag-close {
  pointer-events: auto;
  display: grid;
  place-content: center;
  padding: 0;
  width: 33px;
  min-height: 31px;
  color: var(--ag-ink);
  font: 600 13px/1 system-ui, sans-serif;
  cursor: pointer;
  border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
  border-radius: 9px;
  background: color-mix(in srgb, var(--ag-ink) 10%, transparent);
  backdrop-filter: blur(7px);
}
.ag-gear { top: clamp(56px, 8.5cqh, 88px); font-size: 19px; }
.ag-quick { bottom: clamp(71px, 13cqh, 124px); display: grid; gap: 5px; }
.ag-quick button[aria-pressed="true"], .ag-gear[aria-expanded="true"] {
  background: color-mix(in srgb, var(--ag-accent) 72%, #f7fffc);
  color: #172f2b;
}
.ag-quick button:disabled { opacity: .34; cursor: default; }
.ag-gear:hover, .ag-quick button:not(:disabled):hover, .ag-close:hover { outline: 1px solid var(--ag-ink); }
.ag-follow { bottom: clamp(71px, 13cqh, 124px); right: calc(var(--ag-edge) + 43px); padding: 5px 10px; border-radius: 8px; color: var(--ag-ink); background: #122323d6; border: 1px solid #c8efdc50; font: 12px/1.4 system-ui, sans-serif; cursor: pointer; pointer-events: auto; }
.afterglow[data-daylight="true"] .ag-follow { background: #e4f1edd6; }
.afterglow[data-native-dock="true"] :is(.ag-quick, .ag-follow) { bottom: var(--ag-native-clearance); }
.ag-native-progress-tip {
  position: fixed; z-index: 5; pointer-events: none; width: max-content; max-width: calc(100vw - 16px);
  color: #f3f5f5; background: #111518f2; padding: 8px 11px; border: 1px solid #f5f8ff20;
  border-radius: 10px; font: 12px/1.4 system-ui, sans-serif; transform: translate(-50%, -100%);
  box-shadow: 0 5px 18px #0003; text-shadow: none;
}
.ag-native-progress-tip:has(.ag-native-progress-lyric:not([hidden])) { width: 246px; padding: 10px 12px; }
.ag-native-progress-lyric { display: grid; gap: 4px; }
.ag-native-progress-count, .ag-native-progress-times {
  color: #f3f5f58c; font-size: 11px; font-variant-numeric: tabular-nums;
}
.ag-native-progress-text, .ag-native-progress-translation {
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
  overflow-wrap: anywhere; white-space: pre-wrap; text-align: start;
}
.ag-native-progress-text { font-size: 14px; font-weight: 600; }
.ag-native-progress-translation { color: #f3f5f5b8; }
.ag-native-progress-word {
  background-image: linear-gradient(var(--ayu-word-angle, 90deg), #f3f5f5 var(--ayu-word-progress, 0%),
    #f3f5f56b var(--ayu-word-progress, 0%));
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
.ag-native-progress-text:dir(rtl) .ag-native-progress-word { --ayu-word-angle: 270deg; }
.ag-native-progress-lyric progress {
  appearance: none; width: 100%; height: 5px; border: 0; margin-top: 3px; border-radius: 999px;
}
.ag-native-progress-lyric progress::-webkit-progress-bar {
  background: #ffffff25; border-radius: 999px;
}
.ag-native-progress-lyric progress::-webkit-progress-value {
  background: #f3f5f5bd; border-radius: 999px;
}
.ag-native-progress-times {
  display: flex; justify-content: space-between;
}
.afterglow[data-native-dock="true"] .ag-flyout {
  max-height: calc(100cqh - clamp(56px, 8.5cqh, 88px) - 40px - var(--ag-native-clearance));
}
.afterglow[data-demo="true"] .ag-gear:not(:hover, :focus-visible, [aria-expanded="true"]) { opacity: 0; }
.ag-flyout {
  z-index: 6;
  top: calc(clamp(56px, 8.5cqh, 88px) + 40px);
  height: min(610px, calc(100cqh - clamp(56px, 8.5cqh, 88px) - 53px));
  width: min(400px, calc(100cqi - var(--ag-edge) * 2));
  padding: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color-scheme: dark;
  color: var(--ag-ink);
  background: rgb(15 25 28 / .52);
  backdrop-filter: blur(24px) saturate(1.3);
  border: 1px solid color-mix(in srgb, var(--ag-ink) 18%, transparent);
  border-radius: 18px;
  box-shadow: 0 16px 50px #0109085e;
  pointer-events: auto;
}
.ag-flyout .ag-settings { flex: 1; max-height: none; }
.afterglow[data-daylight="true"] .ag-flyout { color-scheme: light; background: rgb(219 236 230 / .66); }
.ag-flyout-head { display: flex; align-items: center; justify-content: flex-end; margin-bottom: 3px; text-shadow: none; }
.ag-close { font-size: 20px; width: 26px; min-height: 26px; }

@container afterglow (max-width: 740px) {
  .ag-composition { inset-inline: 6cqi max(6cqi, 52px); gap: 5cqi; }
}

@container afterglow (max-width: 560px) and (min-height: 430px) {
  .afterglow[data-local-background="true"] .ag-backdrop { --ag-local-direction: to bottom; }
  .ag-composition[data-layout="split"] { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr); gap: 12px; }
  .ag-composition[data-layout="split"] .ag-record {
    width: 100%; display: grid; grid-template-columns: min(23cqi, 112px) minmax(0, 1fr);
    align-items: center; gap: 14px;
  }
  .ag-composition[data-layout="split"] .ag-details { margin: 0; }
}

@container afterglow (max-height: 430px) {
  .ag-composition { inset-block: 11cqh 16cqh; }
  .ag-details { margin-top: 8px; }
  .ag-title { font-size: clamp(15px, 5cqh, 23px); }
  .ag-artist, .ag-album { font-size: clamp(10px, 3.7cqh, 14px); }
  .ag-primary { font-size: calc(clamp(14px, 7cqh, 36px) * var(--ag-scale)); }
  .ag-secondary { font-size: calc(clamp(10px, 3.5cqh, 18px) * var(--ag-secondary-scale) * var(--ag-track-size, 1)); }
  .ag-line { padding-block: calc(1.5cqh * var(--ag-gap)); }
}
`;
