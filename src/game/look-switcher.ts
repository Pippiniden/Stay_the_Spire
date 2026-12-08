import type { App } from './app.ts';
import type { ScreenId } from './registry-names.ts';

/* 見た目の案を切り替えて見比べる道具（?look か ?dev で開く）。
   パックの styles/looks/index.json に並べた CSS を、パックの CSS の後ろに足す。
   ?look=<id> で最初からその案を出せる。普段の遊びには何も足さない。 */

interface Look { id: string; name: string; file: string; note?: string }

const NONE = '';
const KEY = 'rlce-look-preview';

export async function installLookSwitcher(app: App) {
  const dirs = [...new Set(app.content.styles.map(s => s.path.replace(/\/styles\/[^/]+$/, '')))];
  const looks: (Look & { dir: string })[] = [];
  for (const dir of dirs) {
    try {
      const r = await fetch(`${dir}/styles/looks/index.json`, { cache: 'no-cache' });
      if (r.ok) for (const l of (await r.json()) as Look[]) looks.push({ ...l, dir });
    } catch { /* 案の無いパック */ }
  }
  if (!looks.length) return;

  const el = document.createElement('style');
  el.dataset.look = '';
  document.head.appendChild(el);

  const box = document.createElement('div');
  box.className = 'look-box';
  box.innerHTML = `
    <button type="button" class="look-toggle">見た目</button>
    <div class="look-panel" hidden>
      <div class="look-h">デザイン案</div>
      <div class="look-list"></div>
      <p class="look-note"></p>
      <div class="look-h">画面</div>
      <div class="look-screens"></div>
    </div>`;
  document.body.appendChild(box);
  const panel = box.querySelector<HTMLElement>('.look-panel')!;
  const list = box.querySelector<HTMLElement>('.look-list')!;
  const note = box.querySelector<HTMLElement>('.look-note')!;
  const toggle = box.querySelector<HTMLButtonElement>('.look-toggle')!;
  toggle.addEventListener('click', () => { panel.hidden = !panel.hidden; });

  const all = [{ id: NONE, name: '現行', file: '', note: 'いまのパックの見た目。', dir: '' }, ...looks];
  const buttons = new Map<string, HTMLButtonElement>();
  const apply = async (id: string) => {
    const l = all.find(x => x.id === id) ?? all[0];
    el.textContent = l.file ? await (await fetch(`${l.dir}/styles/looks/${l.file}`, { cache: 'no-cache' })).text() : '';
    document.documentElement.dataset.look = l.id;
    for (const [k, b] of buttons) b.classList.toggle('on', k === l.id);
    note.textContent = l.note ?? '';
    toggle.textContent = `見た目: ${l.name}`;
    try { localStorage.setItem(KEY, l.id); } catch { /* 保存できなくても見比べられる */ }
  };
  for (const l of all) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = l.name;
    b.addEventListener('click', () => { panel.hidden = true; void apply(l.id); });
    buttons.set(l.id, b);
    list.appendChild(b);
  }

  // 画面へ飛ぶ。戦闘・購買部・イベントは本編と同じ始め方（エディタの試遊と同じ口）を使う
  const c = app.content;
  const char = [...c.characters.keys()][0];
  const startFn = (window as unknown as { rlceStart: (s: unknown) => void }).rlceStart;
  const jumps: [string, () => void][] = [
    ['タイトル', () => app.go('TITLE' as ScreenId)],
    ['キャラ選択', () => app.go('CHARSELECT' as ScreenId)],
    ['マップ', () => startFn({ run: { char } })],
    ['戦闘', () => startFn({ battle: { encounter: [...c.encounters.keys()][0], char } })],
    ['購買部', () => startFn({ shop: { char, gold: 300 } })],
    ['イベント', () => { const id = [...c.events.keys()][0]; if (id) startFn({ event: { id, char } }); }],
    ['泉', () => { startFn({ run: { char } }); app.go('REST' as ScreenId); }],
  ];
  const sc = box.querySelector<HTMLElement>('.look-screens')!;
  for (const [name, fn] of jumps) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = name;
    b.addEventListener('click', () => { panel.hidden = true; try { fn(); } catch (e) { console.warn(e); } });
    sc.appendChild(b);
  }

  const q = new URLSearchParams(location.search).get('look');
  let saved = NONE;
  try { saved = localStorage.getItem(KEY) ?? NONE; } catch { /* ignore */ }
  await apply(q && all.some(l => l.id === q) ? q : saved);
}
