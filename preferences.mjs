import { createFontPicker } from './font-picker.mjs';

export const label = (zh, en) => ({ 'zh-CN': zh, en });

const option = (value, zh, en) => ({ value, label: label(zh, en) });
const field = (key, type, zh, en, defaultValue, props = {}) => ({
  key, type, label: label(zh, en), defaultValue, ...props,
});

const secondaryOptions = [
  option('host', '跟随 Folia', 'Follow Folia'), option('both', '译文和音译', 'Both'),
  option('translation', '仅译文', 'Translation'), option('romanization', '仅音译', 'Romanization'),
  option('none', '关闭', 'Off'),
];

export const legacySettings = [
  field('artwork', 'boolean', '显示封面与歌曲信息', 'Show cover and track info', true),
  field('atmosphere', 'boolean', '封面氛围背景', 'Cover atmosphere', true),
  field('motion', 'boolean', '平滑动效', 'Smooth motion', true),
  field('karaoke', 'boolean', '逐词高亮', 'Timed highlights', true),
  field('secondary', 'select', '歌词副行', 'Secondary lyrics', 'host', { options: secondaryOptions.filter(item => item.value !== 'both') }),
];

export const sections = [
  { title: label('外观', 'Appearance'), fields: [
    field('layout', 'select', '显示内容', 'Show', 'all', { options: [
      option('all', '全部', 'All'), option('lyrics', '仅歌词', 'Lyrics'), option('cover', '仅封面', 'Cover'),
    ] }),
    field('colorMode', 'select', '颜色模式', 'Color mode', 'host', { options: [
      option('host', '跟随 Folia', 'Follow Folia'), option('dark', '暗色', 'Dark'), option('light', '亮色', 'Light'),
      option('system', '系统', 'System'),
    ] }),
    field('atmosphereStyle', 'select', '封面氛围', 'Cover atmosphere', 'soft', { options: [
      option('off', '关闭', 'Off'), option('vivid', '鲜艳', 'Vivid'), option('soft', '柔和', 'Soft'), option('tint', '主题色', 'Theme'),
    ] }),
    field('textShadow', 'boolean', '文字阴影', 'Text shadow', true),
    field('textGlow', 'boolean', '文字辉光', 'Text glow', false),
    field('refinedDock', 'boolean', '优化底栏', 'Enhanced controls', false, {
      description: label('适用于 Folia 0.8.2 的宽屏播放页。', 'Available in the wide player view on Folia 0.8.2.'),
    }),
    field('dockStyle', 'select', '底栏样式', 'Control bar style', 'flush', { options: [
      option('flush', '贴底', 'Edge to edge'), option('floating', '悬浮', 'Floating'),
    ] }),
    field('dockPinned', 'boolean', '不自动隐藏底栏', 'Keep controls visible', true),
    field('progressBottom', 'boolean', '悬浮底栏进度条贴底', 'Progress at lower edge of floating bar', false),
    field('progressPreview', 'boolean', '进度条悬停预览', 'Timeline lyric preview', true),
  ] },
  { title: label('封面', 'Cover'), fields: [
    field('coverHorizontal', 'select', '封面水平对齐', 'Horizontal alignment', 'center', { options: [
      option('start', '居左', 'Start'), option('center', '居中', 'Center'),
    ] }),
    field('coverVertical', 'select', '封面垂直对齐', 'Vertical alignment', 'center', { options: [
      option('end', '居下', 'Bottom'), option('center', '居中', 'Center'),
    ] }),
    field('squareCover', 'boolean', '直角专辑封面', 'Square corners', false),
    field('coverSize', 'number', '封面显示尺寸', 'Cover display size', 360, { min: 120, max: 800, step: 10, unit: 'px' }),
    field('coverShadow', 'boolean', '封面弥散阴影', 'Diffuse cover shadow', true),
  ] },
  { title: label('背景', 'Background'), fields: [
    field('backgroundType', 'select', '背景类型', 'Background type', 'cover', { options: [
      option('fluid', '流体', 'Fluid'), option('cover', '模糊', 'Blur'),
      option('gradient', '渐变', 'Gradient'), option('solid', '纯色', 'Solid'), option('off', '无', 'Off'),
    ] }),
    field('backgroundBlur', 'number', '背景模糊', 'Background blur', 60, { min: 0, max: 120, step: 1, unit: 'px' }),
    field('backgroundDim', 'number', '背景暗化', 'Background dimming', 56, { min: 0, max: 100, step: 1 }),
    field('backgroundOpacity', 'number', '背景透明度', 'Background transparency', 8, { min: 0, max: 100, step: 1 }),
    field('backgroundColor', 'color', '纯色颜色', 'Solid background color', '#172a2a'),
  ] },
  { title: label('歌词', 'Lyrics'), fields: [
    field('secondary', 'select', '译文和音译', 'Translation and romanization', 'host', { options: secondaryOptions }),
    field('karaoke', 'boolean', '逐词高亮', 'Timed highlights', true),
    field('clickSeek', 'boolean', '点击歌词跳播', 'Click lyrics to seek', true),
    field('motion', 'boolean', '平滑滚动', 'Smooth scrolling', true),
    field('boldLyrics', 'boolean', '加粗首行', 'Bold main lyrics', true),
    field('fontScale', 'number', '主歌词字号', 'Main lyric size', 100, { min: 25, max: 400, step: 1 }),
    field('secondaryScale', 'number', '副歌词总字号', 'Secondary lyric size', 100, { min: 25, max: 400, step: 1 }),
    field('romanizationScale', 'number', '音译字号微调', 'Romanization size', 100, { min: 25, max: 250, step: 1 }),
    field('translationScale', 'number', '翻译字号微调', 'Translation size', 100, { min: 25, max: 250, step: 1 }),
    field('secondaryGap', 'number', '翻译与音译间距', 'Gap between lyric tracks', 3, { min: 0, max: 24, step: 1, unit: 'px' }),
    field('fadeLyrics', 'boolean', '歌词渐隐', 'Fade distant lyrics', true),
    field('zoomLyrics', 'boolean', '歌词缩放', 'Scale inactive lyrics', true),
    field('blurLyrics', 'boolean', '歌词模糊', 'Blur distant lyrics', false),
    field('rotateLyrics', 'boolean', '歌词旋转', 'Curve lyric lines', false),
    field('rotation', 'number', '旋转角度', 'Rotation', 6, { min: 1, max: 20, step: 1, unit: '°' }),
    field('karaokeStyle', 'select', '逐字动画', 'Karaoke animation', 'slide', { options: [
      option('float', '上浮', 'Float'), option('slide', '滑动', 'Slide'),
    ] }),
    field('activePosition', 'select', '当前歌词位置', 'Active line position', 'upper', { options: [
      option('upper', '靠上', 'Upper'), option('center', '居中', 'Center'),
    ] }),
    field('stagger', 'boolean', '错位滚动动画', 'Stagger line transitions', true),
    field('curve', 'select', '动画曲线', 'Easing', 'smooth', { options: [
      option('smooth', '平滑', 'Smooth'), option('quick', '急促', 'Quick'),
      option('gentle', '温和', 'Gentle'), option('out', '缓出', 'Ease out'),
    ] }),
    field('longNoteGlow', 'boolean', '长音发光动画', 'Glow on sustained notes', false),
    field('lyricOffset', 'number', '阿虞歌词偏移', 'Ayu lyric offset', 0, { min: -10, max: 10, step: 0.1, unit: 's' }),
    field('resumeAfter', 'number', '滚动后回到当前句', 'Resume following after', 8, {
      min: 0, max: 30, step: 1, unit: 's', description: label('设为 0 秒时，手动返回当前歌词。', 'Set to 0 to resume manually.'),
    }),
    field('alignment', 'select', '对齐', 'Align', 'start', { options: [
      option('start', '靠左', 'Start'), option('center', '居中', 'Center'),
    ] }),
    field('lineGap', 'number', '行距', 'Line spacing', 100, { min: 55, max: 160, step: 5 }),
    field('inactiveOpacity', 'number', '未唱歌词亮度', 'Inactive lyric brightness', 100, { min: 20, max: 150, step: 5 }),
  ] },
  { title: label('字体', 'Typography'), fields: [
    field('customFont', 'boolean', '自定义字体', 'Use a custom font', false),
    field('fontName', 'text', '本机字体名称', 'System font name', '', { placeholder: 'Microsoft YaHei' }),
    field('fontStyle', 'select', '歌词字体', 'Lyric font', 'system', { options: [
      option('system', '系统', 'System'), option('serif', '衬线', 'Serif'), option('mono', '等宽', 'Monospace'),
    ] }),
  ] },
  { title: label('杂项', 'More'), fields: [
    field('localBackground', 'boolean', '局部背景', 'Background behind lyrics', false),
  ] },
  { title: label('实验', 'Experimental'), fields: [
    field('fluidFps', 'select', '流体帧率上限', 'Fluid frame rate', '60', { options:
      ['5', '10', '30', '60', 'unlimited'].map(value => value === 'unlimited' ? option(value, '不限', 'Unlimited') : option(value, value, value)),
    }),
    field('fluidBlur', 'number', '流体模糊度', 'Fluid blur', 64, { min: 32, max: 128, step: 1, unit: 'px' }),
    field('hideDock', 'boolean', '闲置时隐藏整个阿虞底栏', 'Hide all Ayu controls when idle', false),
    field('demoMode', 'boolean', '演示模式', 'Presentation mode', false),
  ] },
  { title: label('关于', 'About'), fields: [] },
];

export const preferencesSchema = [
  ...sections.flatMap(section => section.fields),
  field('importedLegacy', 'boolean', '已导入旧版设置', 'Migrated previous settings', false),
];

export function withLegacy(settings, legacy) {
  if (settings.importedLegacy || !legacy || !Object.keys(legacy).length) return settings;
  return {
    ...settings,
    layout: legacy.artwork === false ? 'lyrics' : settings.layout,
    backgroundType: legacy.atmosphere === false ? 'off' : settings.backgroundType,
    motion: legacy.motion ?? settings.motion,
    karaoke: legacy.karaoke ?? settings.karaoke,
    secondary: legacy.secondary ?? settings.secondary,
  };
}

const preferenceCacheKey = 'playback-page-settings';

export function attachPreferenceCache(access, storage, reportError) {
  if (!storage?.get || !storage?.set) return () => {};
  const keys = preferencesSchema.map(({ key }) => key);
  const pending = new Map();
  let previous = access.get();
  let ready = false;
  let stopped = false;

  function cache(values) {
    const snapshot = Object.fromEntries(keys.map(key => [key, values[key]]));
    void storage.set(preferenceCacheKey, snapshot).catch(reportError);
  }

  const stop = access.onChange(() => {
    const values = access.get();
    const changed = keys.filter(key => values[key] !== previous[key]);
    if (!ready) for (const key of changed) pending.set(key, values[key]);
    else if (changed.length) cache(values);
    previous = values;
  });
  void storage.get(preferenceCacheKey).then(saved => {
    if (stopped) return;
    const values = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : null;
    const hasEdits = pending.size > 0;
    if (values) {
      // Keep the Folium settings view in sync for playback previews and exported scenes.
      access.set({ ...values, ...Object.fromEntries(pending) });
    }
    pending.clear();
    ready = true;
    if (!values || hasEdits) cache(access.get());
  }).catch(reportError);
  return () => { stopped = true; stop(); };
}

export function translationFlags(mode, display) {
  if (mode === 'host') {
    mode = display.showSubtitleTranslation && !display.hideTranslationSubtitle ? display.subtitleContentMode : 'none';
  }
  return { translation: mode === 'both' || mode === 'translation', romanization: mode === 'both' || mode === 'romanization' };
}

export function translationMode({ translation, romanization }) {
  if (translation && romanization) return 'both';
  if (translation) return 'translation';
  return romanization ? 'romanization' : 'none';
}

export function makePreferencesPanel(container, access, locale = 'zh-CN') {
  const doc = container.ownerDocument;
  const zh = locale.toLowerCase().startsWith('zh');
  const translate = text => zh ? text['zh-CN'] : text.en;
  const panel = doc.createElement('div');
  panel.className = 'ag-settings';
  const tabs = doc.createElement('nav');
  tabs.className = 'ag-settings-tabs';
  tabs.setAttribute('aria-label', zh ? '设置分类' : 'Settings sections');
  const content = doc.createElement('div');
  content.className = 'ag-settings-body';
  content.tabIndex = 0;
  const reset = doc.createElement('button');
  reset.type = 'button';
  reset.className = 'ag-settings-reset';
  reset.textContent = zh ? '恢复默认' : 'Restore defaults';
  reset.onclick = () => access.reset();
  panel.append(tabs, content);
  container.append(panel);
  const tabButtons = [];
  const groups = [];
  const read = [];
  let fontPicker;
  function select(index) {
    tabButtons.forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    });
  }
  function syncSection() {
    const view = content.getBoundingClientRect();
    let index = groups.findLastIndex(group => group.getBoundingClientRect().top <= view.top + 20);
    if (content.scrollTop > 0 && content.scrollTop + content.clientHeight >= content.scrollHeight - 2) index = groups.length - 1;
    select(Math.max(0, index));
  }
  content.addEventListener('scroll', syncSection, { passive: true });
  sections.forEach(({ title, fields }, i) => {
    const button = doc.createElement('button');
    button.type = 'button';
    button.textContent = translate(title);
    button.onclick = () => {
      const view = content.getBoundingClientRect();
      const offset = groups[i].getBoundingClientRect().top - view.top;
      content.scrollTo({ top: offset + content.scrollTop });
      select(i);
    };
    tabs.append(button);
    tabButtons.push(button);
    const group = doc.createElement('section');
    group.className = 'ag-settings-group';
    const heading = doc.createElement('h3');
    heading.textContent = translate(title);
    group.append(heading);
    groups.push(group);
    content.append(group);
    for (const { key, type, label: fieldLabel, options, min, max, step, unit = '%', description, placeholder } of fields) {
      if (key === 'fontName') {
        fontPicker = createFontPicker(doc, access, zh);
        group.append(fontPicker.region);
        read.push(fontPicker.update);
        continue;
      }
      const row = doc.createElement(type === 'select' ? 'div' : 'label');
      row.className = 'ag-settings-field';
      row.dataset.type = type;
      const title = doc.createElement('span');
      title.textContent = translate(fieldLabel);
      if (type === 'select') {
        const choices = doc.createElement('div');
        choices.className = 'ag-settings-choices';
        choices.dataset.preference = key;
        choices.setAttribute('role', 'group');
        choices.setAttribute('aria-label', title.textContent);
        const buttons = options.map(({ value, label: optionLabel }) => {
          const button = doc.createElement('button');
          button.type = 'button';
          button.textContent = translate(optionLabel);
          button.onclick = () => access.set({ [key]: value });
          choices.append(button);
          return { button, value };
        });
        read.push(settings => buttons.forEach(({ button, value }) =>
          button.setAttribute('aria-pressed', String(settings[key] === value))));
        row.append(title, choices);
        group.append(row);
        continue;
      }
      const input = doc.createElement('input');
      input.dataset.preference = key;
      if (type === 'boolean') input.type = 'checkbox';
      if (type === 'text' || type === 'color') input.type = type;
      if (placeholder) input.placeholder = placeholder;
      if (type === 'number') {
        input.type = 'range';
        Object.assign(input, { min, max, step });
      }
      const value = doc.createElement('output');
      const write = () => {
        const next = type === 'boolean' ? input.checked : type === 'number' ? input.valueAsNumber : input.value;
        access.set({ [key]: next });
      };
      input.addEventListener(type === 'number' ? 'input' : 'change', write);
      row.append(title, input);
      if (type === 'number') row.append(value);
      if (description) {
        const help = doc.createElement('small');
        help.textContent = translate(description);
        row.append(help);
      }
      group.append(row);
      read.push(settings => {
        if (type === 'boolean') input.checked = settings[key];
        else input.value = settings[key];
        if (type === 'number') value.textContent = input.value + unit;
      });
    }
  });
  const about = groups.at(-1);
  const version = doc.createElement('p');
  version.textContent = zh ? '阿虞 1.5.0 · ayu045512' : 'Ayu 1.5.0 · ayu045512';
  const reference = doc.createElement('a');
  reference.href = 'https://github.com/solstice23/refined-now-playing-netease';
  reference.target = '_blank';
  reference.rel = 'noopener noreferrer';
  reference.textContent = zh ? '参考项目 · Refined Now Playing' : 'Reference project · Refined Now Playing';
  const changes = doc.createElement('details');
  const summary = doc.createElement('summary');
  summary.textContent = zh ? '更新日志' : 'Changelog';
  const notes = doc.createElement('p');
  notes.textContent = zh ? '1.5.0 改用大封面轮播，采集时自动暂停 Folia 播放。'
    : '1.5.0 adds a cover carousel and pauses Folia playback during recognition.';
  changes.append(summary, notes);
  about.append(version, reference, changes, reset);
  function refresh() {
    const settings = access.get();
    read.forEach(update => update(settings));
  }
  const off = access.onChange(refresh);
  select(0);
  refresh();
  return () => { off(); fontPicker?.dispose(); panel.remove(); };
}

export const preferenceStyles = `
.ag-settings, .ag-settings * { box-sizing: border-box; }
.ag-settings [hidden] { display: none !important; }
.ag-settings { display: grid; grid-template-columns: minmax(55px, 70px) minmax(0, 1fr); min-height: 0; max-height: min(58vh, 510px); color: inherit; font: 14px/1.45 "Microsoft YaHei UI", "PingFang SC", system-ui, sans-serif; text-shadow: none; }
.ag-settings-tabs { display: flex; flex-direction: column; gap: 3px; padding: 0 5px 0 0; border-inline-end: 1px solid color-mix(in srgb, currentColor 12%, transparent); overflow: auto; scrollbar-width: none; }
.ag-settings-body { min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scroll-padding-block: 6px; padding: 0 10px 8px 13px; }
.ag-settings-group { padding: 6px 0 15px; }
.ag-settings-group + .ag-settings-group { border-top: 1px solid color-mix(in srgb, currentColor 16%, transparent); margin-top: 7px; }
.ag-settings-group h3 { margin: 1px 0 8px; font-size: 17px; letter-spacing: .02em; }
.ag-settings button, .ag-settings input[type="text"] { color: inherit; font: inherit; background: transparent; border: 0; border-radius: 8px; padding: 6px 9px; }
.ag-settings button { cursor: pointer; }
.ag-settings button[aria-current], .ag-settings button:hover, .ag-settings input[type="text"] { background: color-mix(in srgb, currentColor 13%, transparent); }
.ag-settings button[aria-current] { font-weight: 700; }
.ag-settings input[type="text"] { min-width: 0; width: 100%; }
.ag-settings-field { min-height: 37px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 5px; align-items: center; padding: 5px 0; border-bottom: 1px solid color-mix(in srgb, currentColor 7%, transparent); }
.ag-settings-field :is(small, input[type="text"], .ag-settings-choices) { grid-column: 1 / -1; }
.ag-settings-choices { display: flex; flex-wrap: wrap; gap: 2px; padding: 2px; background: color-mix(in srgb, currentColor 10%, transparent); border-radius: 8px; }
.ag-settings-choices button { flex: 1 0 auto; min-width: 0; padding: 4px 6px; font-size: 12px; border-radius: 6px; }
.ag-settings-choices button[aria-pressed="true"] { color: #10211e; background: #a6d3c7; font-weight: 650; }
.ag-settings-field small { opacity: .8; }
.ag-settings-field input[type="checkbox"] { appearance: none; display: inline-grid; align-items: center; width: 29px; height: 17px; margin: 0; padding: 2px; border: 1px solid color-mix(in srgb, currentColor 30%, transparent); border-radius: 12px; background: color-mix(in srgb, currentColor 14%, transparent); color: inherit; cursor: pointer; }
.ag-settings-field input[type="checkbox"]::before { content: ''; width: 11px; height: 11px; background: #fafefa; border-radius: 50%; box-shadow: 0 1px 4px #0005; }
.ag-settings-field input[type="checkbox"]:checked { background: #45887a; }
.ag-settings-field input[type="checkbox"]:checked::before { transform: translateX(12px); }
.ag-settings-field input[type="range"] { grid-column: 1 / -1; grid-row: 2; width: 100%; margin: 1px 0 5px; }
.ag-settings-field input { accent-color: var(--ag-action, #639e91); }
.ag-settings-field output { grid-column: 2; grid-row: 1; min-width: 3em; text-align: right; font-variant-numeric: tabular-nums; }
.ag-settings a { color: inherit; text-underline-offset: .2em; }
.ag-settings summary { cursor: pointer; margin-top: 8px; }
.ag-settings-reset { margin-top: 8px; }
.ag-font-picker { display: grid; gap: 7px; padding: 9px 0 5px; }
.ag-font-picker select { background: color-mix(in srgb, currentColor 10%, transparent); border: 1px solid color-mix(in srgb, currentColor 20%, transparent); color: inherit; font: inherit; width: 100%; padding: 7px 8px; border-radius: 8px; }
.ag-font-picker option { color: CanvasText; background: Canvas; }
.ag-font-picker small:empty { display: none; }
.ag-font-picker ul { margin: 0; padding: 0; list-style: none; }
.ag-font-picker li { display: flex; align-items: center; justify-content: space-between; padding-block: 3px; gap: 5px; min-height: 29px; }
.ag-font-picker button { justify-self: start; padding: 3px 8px; background: color-mix(in srgb, currentColor 12%, transparent); font-size: 12px; }
.ag-font-picker button:disabled { opacity: .58; cursor: default; }
.ag-font-picker input { margin-top: 5px; }
`;
