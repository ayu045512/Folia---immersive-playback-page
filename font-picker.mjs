const presets = [
  ['微软雅黑', 'Microsoft YaHei'], ['微软正黑体', 'Microsoft JhengHei'],
  ['思源黑体', 'Source Han Sans SC', 'Noto Sans CJK SC', 'Noto Sans SC'],
  ['思源宋体', 'Source Han Serif SC', 'Noto Serif CJK SC', 'Noto Serif SC'],
  ['苹方', 'PingFang SC'], ['MiSans', 'MiSans'], ['等线', 'DengXian'],
  ['黑体', 'SimHei'], ['宋体', 'SimSun'], ['新宋体', 'NSimSun'],
  ['楷体', 'KaiTi'], ['仿宋', 'FangSong'], ['华文细黑', 'STXihei'],
  ['华文中宋', 'STZhongsong'], ['中易宋体扩展', 'SimSun-ExtB'],
  ['冬青黑体', 'Hiragino Sans GB'], ['文泉驿微米黑', 'WenQuanYi Micro Hei'],
];

const byWindow = new WeakMap();
const fold = value => value.trim().toLocaleLowerCase();

function fallbackFamilies(win) {
  if (!win.FontFace) return Promise.resolve([]);
  return Promise.all(presets.map(async ([label, ...names], index) => {
    for (const name of [...new Set([...names, label])]) {
      try {
        await new win.FontFace('AyuLocalProbe' + index, 'local(' + JSON.stringify(name) + ')').load();
        return name;
      } catch { /* Try the next local name. */ }
    }
    return null;
  })).then(found => found.filter(Boolean));
}

function localFamilies(win, retry = false) {
  if (!byWindow.has(win) || retry) {
    const request = async () => {
      let names;
      try {
        names = (await win.queryLocalFonts()).map(item => item.family?.trim()).filter(Boolean);
      } catch {
        names = await fallbackFamilies(win);
        return { names, limited: true };
      }
      return { names, limited: false };
    };
    byWindow.set(win, request());
  }
  return byWindow.get(win);
}

function recommended(families) {
  const normalized = new Map(families.map(family => [fold(family), family]));
  const selected = new Map();
  for (const [label, ...names] of presets) {
    const family = [...names, label].map(name => normalized.get(fold(name))).find(Boolean);
    if (family && !selected.has(family)) selected.set(family, label);
    if (selected.size === 5) break;
  }
  for (const family of families) {
    if (selected.size === 5) break;
    if (!selected.has(family) && /(?:\p{Script=Han}|CJK (?:SC|TC|HK)|(?:Noto|Han).*(?:\bSC\b|\bTC\b)|\bSimSun\b)/u.test(family)) {
      selected.set(family, family);
    }
  }
  return selected;
}

export function createFontPicker(doc, access, zh) {
  const text = (cn, en) => zh ? cn : en;
  const node = (tag, content = '') => {
    const el = doc.createElement(tag);
    el.textContent = content;
    return el;
  };
  const region = node('div');
  region.className = 'ag-font-picker';
  const select = node('select');
  select.setAttribute('aria-label', text('选择本地字体', 'Select an installed font'));
  select.dataset.preference = 'fontName';
  select.onchange = () => { if (select.value) access.set({ fontName: select.value }); };
  const status = node('small');
  status.setAttribute('role', 'status');
  const refresh = node('button', text('读取本机字体', 'Load local fonts'));
  refresh.type = 'button';
  const heading = node('strong', text('本机中文字体', 'Installed Chinese fonts'));
  const examples = node('ul');
  const manual = node('details');
  manual.append(node('summary', text('手动输入字体名', 'Enter a font name')));
  const input = node('input');
  input.type = 'text';
  input.placeholder = 'Microsoft YaHei';
  input.setAttribute('aria-label', text('本机字体名称', 'System font name'));
  input.onchange = () => access.set({ fontName: input.value.trim() });
  manual.append(input);
  region.append(select, status, refresh, heading, examples, manual);

  let pending = false;
  let alive = true;
  let families = [];
  let requested = false;

  function render() {
    const picked = access.get().fontName || '';
    const placeholder = node('option', picked && !families.includes(picked) ? picked : text('选择本地字体', 'Select an installed font'));
    placeholder.value = '';
    select.replaceChildren(placeholder);
    for (const family of families) {
      const option = node('option', family);
      option.value = family;
      select.append(option);
    }
    select.value = families.includes(picked) ? picked : '';
    select.disabled = !families.length;
    if (doc.activeElement !== input && region.getRootNode().activeElement !== input) input.value = picked;
    examples.replaceChildren();
    for (const [family, label] of recommended(families)) {
      const row = node('li');
      const name = node('span', label);
      name.style.fontFamily = win.CSS.escape(family) + ', system-ui';
      const use = node('button', family === picked ? text('已应用', 'Applied') : text('应用', 'Apply'));
      use.type = 'button';
      use.disabled = family === picked;
      use.onclick = () => access.set({ fontName: family });
      row.append(name, use);
      examples.append(row);
    }
    heading.hidden = !examples.childElementCount;
    examples.hidden = heading.hidden;
  }

  const win = doc.defaultView;
  async function scan(retry = false) {
    if (pending) return;
    requested = pending = true;
    refresh.disabled = true;
    status.textContent = text('正在读取字体…', 'Reading installed fonts…');
    try {
      const result = await localFamilies(win, retry);
      if (!alive) return;
      families = [...new Set(result.names)].sort((a, b) => a.localeCompare(b, zh ? 'zh-CN' : 'en'));
      refresh.hidden = !result.limited;
      status.textContent = !families.length ? text('暂未读取到字体，可手动输入已安装的字体名。', 'No fonts were found. You can enter an installed font name.')
        : result.limited ? text('当前只能识别部分本机字体。', 'Only some installed fonts are available.')
          : '';
      render();
    } finally {
      pending = false;
      refresh.disabled = false;
    }
  }
  refresh.onclick = () => { void scan(true); };
  function update(settings) {
    region.hidden = !settings.customFont;
    if (!region.hidden && !requested) void scan();
    if (!region.hidden) render();
  }
  return { region, update, dispose: () => { alive = false; } };
}
