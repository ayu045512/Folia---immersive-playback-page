// Progress buttons can live inside the separate shadow roots of other mods.
export const dockWidgetStyles = `
button[data-ayu-native-feedback] {
  display: grid !important; place-items: center !important;
  padding: 0 !important; border: 0 !important; box-shadow: none !important;
  border-radius: 50% !important; background: transparent !important; color: var(--ayu-ink) !important;
  opacity: 1 !important; transform: none !important; scale: none !important; translate: none !important;
  transition: background-color var(--ayu-control-motion) ease, color var(--ayu-control-motion) ease,
    opacity var(--ayu-control-motion) ease !important;
}
button[data-ayu-native-widget-inner] { width: 100% !important; height: 100% !important; }
button[data-ayu-native-feedback="circle"] { width: 34px !important; height: 34px !important; }
button[data-ayu-native-feedback="circle"]:not(:disabled, [aria-disabled="true"], [aria-busy="true"], [data-ayu-native-like-disabled]):is(:hover, :focus-visible) {
  background-color: var(--ayu-control-hover) !important;
}
button[data-ayu-native-feedback="circle"]:not(:disabled, [aria-disabled="true"], [aria-busy="true"], [data-ayu-native-like-disabled]):active {
  background-color: var(--ayu-control-pressed) !important;
}
button[data-ayu-native-feedback="ink"] { opacity: .62 !important; }
button[data-ayu-native-feedback="ink"]:not(:disabled, [aria-disabled="true"], [data-ayu-native-like-disabled]):is(:hover, :focus-visible, :active) {
  opacity: 1 !important;
}
button[data-ayu-native-feedback]:is(:disabled, [aria-disabled="true"], [data-ayu-native-like-disabled]) { opacity: .4 !important; }
button[data-ayu-native-feedback] > svg { display: block; width: 16px; height: 16px; margin: 0 !important; }
button[data-ayu-native-widget-button="play"] > svg { width: 19px; height: 19px; }
button[data-ayu-native-feedback] > svg[viewBox="0 0 36 36"] { display: none; }
button[data-ayu-native-widget-button="heartbeat"] { position: relative; }
button[data-ayu-native-widget-button="heartbeat"] svg { display: none; }
button[data-ayu-native-widget-button="heartbeat"]::after {
  content: ''; pointer-events: none; width: 17px; height: 17px; background-color: currentColor;
  transition: background-color var(--ayu-control-motion) ease, opacity var(--ayu-control-motion) ease;
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='1.9' stroke-linejoin='round'%3E%3Cpath d='M21 8.6C21 4.4 15.8 3 12 6.7 8.2 3 3 4.4 3 8.6c0 4.1 4.4 8 9 11.6 4.6-3.6 9-7.5 9-11.6Z'/%3E%3Cpath d='M4 12h4l1.7-3.2 2.7 6.4 2-3.2H20'/%3E%3C/svg%3E") center / contain no-repeat;
}
button[data-ayu-native-widget-button="heartbeat"][aria-pressed="true"]::after {
  background-color: color-mix(in srgb, var(--ayu-scene-accent) 72%, var(--ayu-ink));
}
button[data-ayu-native-widget-button="heartbeat"][aria-busy="true"]::after { opacity: .48; }
button[data-ayu-native-like="off"] { color: #fff !important; }
button[data-ayu-native-like="off"] svg { fill: none !important; filter: var(--ayu-like-outline-shadow, none); }
button[data-ayu-native-like="on"] { color: #ff475c !important; }
button[data-ayu-native-like="on"] svg { fill: currentColor !important; }
`;

export const nativeDockStyles = `
${dockWidgetStyles}
[data-ayu-native-part="outer"] { width: min(calc(100vw - 48px), 1800px) !important; max-width: none !important; padding: 0 !important; }
[data-ayu-native-part="outer"][data-ayu-native-layout="flush"] { width: 100vw !important; bottom: 0 !important; }
[data-ayu-native-part="outer"][data-ayu-native-wallpaper] { bottom: var(--ayu-wallpaper-inset) !important; }
:root[data-ayu-dock-quality-open] [data-ayu-native-part="outer"] { z-index: 61 !important; }
[data-ayu-native-part="motion"],
[data-ayu-native-part="bar"] > [data-ayu-native-part="contents"] {
  transform: none !important; translate: none !important; scale: none !important;
}
[data-ayu-native-part="motion"][data-ayu-native-pinned="true"],
:root:is([data-ayu-dock-queue], [data-ayu-dock-quality-open]) [data-ayu-native-part="motion"] {
  opacity: 1 !important; pointer-events: auto !important;
}
[data-ayu-native-part="hover"] {
  --ayu-height: 83px;
  --ayu-row: 11px;
  --ayu-edge-width: 1px;
  --ayu-ink: #e9f5f3;
  --ayu-control-motion: 160ms;
  --ayu-control-hover: color-mix(in srgb, var(--ayu-ink) 18%, transparent);
  --ayu-control-pressed: color-mix(in srgb, var(--ayu-ink) 28%, transparent);
}
[data-ayu-native-part="hover"][data-ayu-native-day="true"] {
  --ayu-ink: #183032;
  --ayu-like-outline-shadow: drop-shadow(0 1px 1px #1d2b32a0);
}
[data-ayu-native-part="hover"][data-ayu-native-edge="bottom"] { --ayu-height: 91px; --ayu-row: 36px; }
[data-ayu-native-part="hover"][data-ayu-native-layout="flush"] { --ayu-height: 88px; --ayu-row: 20px; --ayu-edge-width: 0px; }
[data-ayu-native-part="bar"] {
  --ayu-line: 15px;
  --ayu-border: #c4e7e02c;
  --ayu-effect-label: #172c2d;
  --ayu-scene: color-mix(in srgb, var(--ayu-scene-tint, #263f45) 76%, var(--ayu-scene-accent, #a8ded0));
  --ayu-tint: color-mix(in srgb, var(--ayu-scene) 65%, #08121a);
  --ayu-bg: linear-gradient(110deg, color-mix(in srgb, var(--ayu-tint) 59%, transparent),
    color-mix(in srgb, var(--ayu-tint) 70%, transparent) 58%, color-mix(in srgb, var(--ayu-tint) 54%, transparent));
  position: relative; width: 100% !important; max-width: none !important; height: var(--ayu-height);
  padding: 0 !important; border: var(--ayu-edge-width) solid var(--ayu-border); border-radius: 17px !important;
  color: var(--ayu-ink);
  background: linear-gradient(to bottom, #ffffff14, color-mix(in srgb, var(--ayu-tint) 17%, transparent)) !important;
  box-shadow: 0 6px 22px #06101833 !important;
  overflow: visible !important; isolation: isolate; transform: none !important; translate: none !important; scale: none !important;
  backdrop-filter: blur(18px) saturate(1.16) !important;
}
[data-ayu-native-part="bar"][data-ayu-native-day="true"] {
  --ayu-border: #263c3d33;
  --ayu-effect-label: #f2faf8;
  --ayu-tint: color-mix(in srgb, var(--ayu-scene) 32%, #e4f1ef);
}
[data-ayu-native-part="bar"]:not(.cursor-grab) { cursor: default !important; }
[data-ayu-native-part="bar"][data-ayu-native-layout="flush"] {
  border-radius: 0 !important; box-shadow: none !important; backdrop-filter: none !important;
  background: linear-gradient(to bottom, transparent, color-mix(in srgb, var(--ayu-tint) 6%, transparent)) !important;
}
:root:not([data-ayu-dock-queue], [data-ayu-dock-quality-open]) [data-ayu-native-part="hover"]:not(:hover, :focus-within) [data-ayu-native-idle="true"] { opacity: 0 !important; }
[data-ayu-native-part="bar"] [data-ayu-native-part="contents"] { display: contents !important; }
[data-ayu-native-part="bar"] [data-folium-part="progress.root"] { position: static !important; }
[data-ayu-native-part="bar"] [data-folium-part="progress.track"] {
  position: absolute !important; inset: var(--ayu-line) 64px auto !important;
  height: 4px !important; border-radius: 50px; background-color: transparent !important;
  --ayu-progress-scale: 1; --ayu-progress-thumb-opacity: 0; --ayu-progress-thumb-scale: .75;
}
[data-ayu-native-part="bar"][data-ayu-native-edge="bottom"][data-ayu-native-expanded="true"] [data-folium-part="progress.track"] { inset-block: auto var(--ayu-line) !important; }
[data-ayu-native-part="bar"][data-ayu-native-layout="flush"] [data-folium-part="progress.track"] { inset: 0 0 auto !important; border-radius: 0; }
[data-ayu-native-part="bar"][data-ayu-native-layout="flush"] [data-folium-part="progress.fill"] { border-radius: 0; }
[data-ayu-native-part="bar"] [data-folium-part="progress.track"]:has(> input[type="range"]:enabled):is(:hover, [data-ayu-progress-dragging], :has(> input:focus-visible)) {
  --ayu-progress-scale: 2; --ayu-progress-thumb-opacity: 1; --ayu-progress-thumb-scale: 1;
}
[data-ayu-native-part="bar"] [data-folium-part="progress.track"]::before {
  content: ''; position: absolute; inset: 0; border-radius: inherit;
  background-color: var(--folium-progress-track); pointer-events: none;
}
[data-ayu-native-part="bar"] [data-folium-part="progress.track"]::before,
[data-ayu-native-part="bar"] [data-folium-part="progress.fill"] {
  scale: 1 var(--ayu-progress-scale);
  transition: scale var(--ayu-control-motion) ease;
}
[data-ayu-native-part="bar"] [data-folium-part="progress.thumb"] {
  width: 20px; height: 20px; opacity: var(--ayu-progress-thumb-opacity);
  scale: var(--ayu-progress-thumb-scale); background-color: #fff; pointer-events: none;
  box-shadow: 0 1px 5px #0b111855;
  transition: opacity var(--ayu-control-motion) ease, scale var(--ayu-control-motion) ease;
}
[data-ayu-native-part="bar"] [data-folium-part="progress.track"] input[type="range"] { inset: -8px 0 !important; height: 20px !important; }
[data-ayu-native-part="bar"] :is([data-folium-part="progress.time"], [data-folium-part="progress.duration"]) {
  display: block !important; position: absolute; top: 8px; bottom: auto; opacity: .84; width: auto; font-size: 11px;
}
[data-ayu-native-part="bar"] [data-folium-part="progress.time"] { left: 19px; }
[data-ayu-native-part="bar"] [data-folium-part="progress.duration"] { right: 19px; }
[data-ayu-native-part="bar"][data-ayu-native-edge="bottom"][data-ayu-native-expanded="true"]
  :is([data-folium-part="progress.time"], [data-folium-part="progress.duration"]) { top: auto; bottom: 8px; }
[data-ayu-native-part="bar"][data-ayu-native-layout="flush"] :is([data-folium-part="progress.time"],[data-folium-part="progress.duration"]) {
  top: auto; bottom: calc(var(--ayu-row) + 8px); left: auto; font-size: 11px;
  color: var(--ayu-ink); opacity: .74;
}
[data-ayu-native-part="bar"][data-ayu-native-layout="flush"] [data-folium-part="progress.time"] { right: calc(var(--ayu-right-controls, 78px) + 42px); }
[data-ayu-native-part="bar"][data-ayu-native-layout="flush"] [data-folium-part="progress.time"]::after { content: " /"; padding-inline: 2px; }
[data-ayu-native-part="bar"][data-ayu-native-layout="flush"] [data-folium-part="progress.duration"] { right: calc(var(--ayu-right-controls, 78px) + 4px); }
@media (max-width: 1120px) {
  [data-ayu-native-part="bar"][data-ayu-native-layout="flush"] :is([data-folium-part="progress.time"],[data-folium-part="progress.duration"]) { top: 9px; bottom: auto; }
  [data-ayu-native-part="bar"][data-ayu-native-layout="flush"] [data-folium-part="progress.time"] { right: 66px; }
  [data-ayu-native-part="bar"][data-ayu-native-layout="flush"] [data-folium-part="progress.duration"] { right: 22px; }
}
[data-ayu-native-part="bar"] [data-ayu-native-part="title"] { display: none !important; }
[data-ayu-native-part="bar"] :is([data-ayu-native-center],[data-ayu-native-side]) {
  position: absolute !important; top: auto !important; bottom: var(--ayu-row) !important;
  margin: 0 !important; width: 34px; height: 34px; display: grid; place-items: center;
  translate: none !important; scale: none !important;
}
[data-ayu-native-part="bar"] [data-ayu-native-center] {
  left: calc(50% + var(--ayu-x, 0px) - 17px) !important; right: auto !important; z-index: 2; opacity: 1 !important;
}
[data-ayu-native-part="bar"] [data-ayu-native-center]:is([data-ayu-native-center="prev"],[data-ayu-native-center="next"]) { padding: 0 !important; transform: none !important; }
[data-ayu-native-part="bar"] :is([data-ayu-native-center], [data-ayu-native-side]) > button[data-ayu-native-feedback] {
  width: 100%; height: 100%;
}
:root[data-reduce-motion~="uiMicroMotion"] [data-ayu-native-part="hover"] { --ayu-control-motion: 0ms; }
@media (prefers-reduced-motion: reduce) {
  [data-ayu-native-part="hover"] { --ayu-control-motion: 0ms; }
}
[data-ayu-native-part="bar"] [data-ayu-native-side="left"] { left: var(--ayu-x) !important; right: auto !important; }
[data-ayu-native-part="bar"] [data-ayu-native-side="right"] { right: var(--ayu-x) !important; left: auto !important; }
[data-ayu-native-part="bar"][data-ayu-native-expanded="false"] > :is([data-ayu-native-center], [data-ayu-native-side]),
[data-ayu-native-part="bar"][data-ayu-native-expanded="false"] [data-folium-slot]:is([data-folium-slot="progress.leading"],[data-folium-slot="progress.trailing"]) { visibility: hidden; pointer-events: none; }
[data-ayu-native-part="quick-parent"] {
  inset: calc(var(--ayu-height) - var(--ayu-row) - 34px - var(--ayu-edge-width)) auto auto var(--ayu-x, 15px) !important;
  z-index: 4; width: max-content;
}
:root:not([data-ayu-dock-queue]) [data-ayu-native-part="hover"]:not(:hover, :focus-within):has([data-ayu-native-idle="true"]) [data-ayu-native-part="quick-parent"] { visibility: hidden; }
[data-ayu-native-part="quick-parent"] [data-testid="capsule-quick-actions"] {
  padding: 0 !important; transform: none !important; translate: none !important; opacity: 1 !important; transition: none !important;
}
[data-ayu-native-part="quick-parent"] [role="group"] {
  background: transparent !important; box-shadow: none !important; border: 0 !important; padding: 0 !important; backdrop-filter: none !important;
}
:is([data-ayu-native-part="bar"],[data-ayu-native-part="quick-parent"]) [data-ayu-native-duplicate] { display: none !important; }
:root[data-ayu-dock-integrated] [data-testid="panel-toggle"] { opacity: 0 !important; }
:root[data-ayu-dock-integrated] [data-testid="panel-toggle"],
:root[data-ayu-dock-integrated] [data-testid="panel-toggle"] * { visibility: hidden !important; pointer-events: none !important; }
:root[data-ayu-dock-integrated] :has(> .dock-companion--panel-surface) {
  inset: auto var(--ayu-side-panel-right) var(--ayu-side-panel-bottom) auto !important;
}
:root[data-ayu-dock-integrated] .dock-companion--panel-surface {
  padding: 0 !important; transform: none !important; translate: none !important; scale: none !important;
  transition: none !important;
}
:root[data-ayu-dock-integrated] .dock-companion--panel-surface [data-testid="unified-panel-surface"] {
  --pn-under: 0px !important;
  --pn-room: calc(100dvh - var(--ayu-side-panel-bottom) - 128px) !important;
  margin-bottom: 0 !important; max-height: calc(100dvh - var(--ayu-side-panel-bottom) - 56px) !important;
  transform-origin: calc(100% - 24px) calc(100% + 10px) !important;
}
:root[data-ayu-dock-effects-open] .dock-companion--panel-surface {
  opacity: 0 !important; visibility: hidden !important; pointer-events: none !important;
}
.ayu-dock-button { cursor: pointer; }
[data-ayu-dock-quality] > span {
  padding: 1px 3px; border: 1px solid currentColor; border-radius: 2px; white-space: nowrap;
  font: 10px/1.05 system-ui;
}
.ayu-dock-quality-menu {
  position: absolute; z-index: 8; bottom: calc(100% + 9px); width: 156px; padding: 4px;
  border: 1px solid #ffffff26; border-radius: 12px; background: #27282bf5; color: #f3f3f5;
  box-shadow: 0 6px 18px #08090b4d; backdrop-filter: blur(18px);
}
.ayu-dock-quality-menu[hidden] { display: none; }
.ayu-dock-quality-menu button {
  display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: 31px;
  padding: 4px 9px; border: 0; border-radius: 7px; background: transparent; color: inherit;
  font: 500 13px/1.35 system-ui; text-align: left; cursor: pointer;
}
.ayu-dock-quality-menu button:is(:hover, :focus-visible, [aria-checked="true"]) { background: #ffffff17; }
.ayu-dock-quality-menu [aria-checked="true"]::after { content: '✓'; }
.ayu-dock-quality-empty { padding: 7px; font: 12px/1.4 system-ui; }
[data-ayu-native-part="bar"][data-ayu-native-day="true"] .ayu-dock-quality-menu {
  border-color: #12171c25; background: #f4f4f5f5; color: #2c3034;
}
[data-ayu-native-part="bar"][data-ayu-native-day="true"] .ayu-dock-quality-menu button:is(:hover, :focus-visible, [aria-checked="true"]) {
  background: #141b2214;
}
[data-ayu-dock-effects] > span { display: none; }
[data-ayu-dock-effects][data-ayu-effects-on] > span {
  position: absolute; display: block; inset: auto 1px 2px auto;
  padding: 1px 2px; border-radius: 3px; background: var(--ayu-ink); color: var(--ayu-effect-label);
  font: 600 6px/1 system-ui;
}
:is([data-ayu-queue-frame], :root[data-ayu-dock-queue="opening"] [data-folia-keyboard-window]:has([data-testid="command-palette-panel"])) {
  inset: auto var(--ayu-queue-right) var(--ayu-queue-bottom) auto !important;
  display: block !important;
  width: min(520px, calc(100vw - var(--ayu-queue-right) - 16px));
  padding: 0 !important;
  background: transparent !important;
  backdrop-filter: none !important;
  & > div { width: 100% !important; max-width: 100% !important; min-width: 0; transform: none !important; }
  & > div > div { transform: none !important; clip-path: none !important; }
  & [data-testid="command-palette-pinned-row"] { display: none; }
  & [data-testid="command-palette-panel"] { backdrop-filter: blur(22px); }
  & [data-testid="command-palette-body"] {
    height: clamp(118px, calc(100dvh - var(--ayu-queue-bottom) - 116px), 450px) !important;
  }
  &:not([data-palette-frame]) [data-testid="command-palette-panel"] {
    display: flex; flex-direction: column-reverse;
  }
  &:not([data-palette-frame]) [data-testid="command-palette-panel"] > :first-child {
    border-bottom-width: 0; border-top-width: 1px;
  }
}
[data-ayu-queue-cover] {
  position: relative; display: inline-grid; place-items: center; overflow: hidden;
  width: 32px; height: 32px; flex: 0 0 32px; margin-inline-end: 3px; border-radius: 5px;
  background: var(--st-fill, #ffffff12); pointer-events: none;
}
[data-ayu-queue-cover] img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.ayu-dock-volume {
  position: absolute; z-index: 8; bottom: calc(100% + 9px); left: var(--ayu-volume-anchor, 50%); transform: translateX(-50%);
  width: 38px; height: 144px; border: 1px solid var(--ayu-border); border-radius: 20px;
  color: var(--ayu-ink); background: var(--ayu-bg); backdrop-filter: blur(10px);
  box-shadow: 0 6px 17px #0710153f; display: grid; align-items: center; justify-items: center;
}
.ayu-dock-volume[hidden] { display: none; }
.ayu-dock-volume input {
  appearance: none; writing-mode: vertical-lr; direction: rtl; outline-offset: 4px;
  height: 111px; width: 6px; margin: 0; padding: 0; border: 0; border-radius: 10px; cursor: pointer;
  background: linear-gradient(to top, var(--ayu-scene-accent) 0%, var(--ayu-scene-accent) var(--ayu-volume-fill, 0%), #d4eae645 var(--ayu-volume-fill, 0%), #d4eae645 100%);
}
.ayu-dock-volume input::-webkit-slider-thumb {
  appearance: none; width: 15px; height: 15px; border: 1px solid #d8e6e4; border-radius: 50%; background: #f6fffe;
  box-shadow: 0 1px 5px #020c0f60;
}
.ayu-dock-volume output { font: 10px/1.2 system-ui; margin-top: -4px; }
`;
