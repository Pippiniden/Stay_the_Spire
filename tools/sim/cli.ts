/* npm run sim [-- runs=300 char=thief bot=greedy seed=1000]
   A bot plays whole runs with the current packs and reports balance numbers. Design notes: docs/sim-design.md */
import { loadNodeContent } from '../node-content.ts';
import { actCount } from '../../src/engine/run.ts';
import { playRun, TURN_CAP, type RunResult } from './runner.ts';
import { greedy } from './policy/greedy.ts';
import type { Policy } from './policy/types.ts';

const POLICIES: Record<string, Policy> = { greedy };

const args = Object.fromEntries(process.argv.slice(2).map(a => a.split('=')));
const RUNS = Number(args.runs ?? 300);
const SEED = Number(args.seed ?? 1000);
const policy = POLICIES[String(args.bot ?? 'greedy')];
if (!policy) throw new Error(`bot=${args.bot} はありません（${Object.keys(POLICIES).join(' / ')}）`);
const { content: c } = await loadNodeContent();
const charId = String(args.char ?? [...c.characters.keys()][0]);
if (!c.characters.has(charId)) throw new Error(`char=${charId} はありません（${[...c.characters.keys()].join(' / ')}）`);

const t0 = Date.now();
const results: RunResult[] = [];
// the bot's seed keeps the original simulator's numbering (77 + run index), so results stay comparable
for (let r = 0; r < RUNS; r++) results.push(playRun(c, charId, policy, { seed: SEED + r, botSeed: 77 + (SEED - 1000) + r }));

/* ----- report ----- */
const sum = (f: (r: RunResult) => number) => results.reduce((s, r) => s + f(r), 0);
const pct = (n: number) => `${(n / RUNS * 100).toFixed(1)}%`;
/** 95% margin of error of a rate, in percentage points */
const moe = (n: number) => { const p = n / RUNS; return `±${(1.96 * Math.sqrt(p * (1 - p) / RUNS) * 100).toFixed(1)}%`; };
const wins = sum(r => +r.won), battles = sum(r => r.battles), shops = sum(r => r.shops);
const deaths = new Map<string, number>();
for (const r of results) if (r.deathEnc) deaths.set(r.deathEnc, (deaths.get(r.deathEnc) || 0) + 1);
const acts = Array.from({ length: actCount(c) }, (_, i) => sum(r => +(r.actsCleared > i)));

console.log(`${RUNS} ラン（${Date.now() - t0}ms · ${charId} · ${policy.name}）: 勝率 ${pct(wins)}（${moe(wins)}） · 平均到達 ${(sum(r => r.floor) / RUNS).toFixed(1)}階 · 1戦の平均 ${(sum(r => r.turns) / battles).toFixed(1)}ターン`);
console.log('幕ごとの突破率: ' + acts.map((n, i) => `第${i + 1}幕 ${pct(n)}`).join(' / '));
console.log(`ショップ ${(shops / RUNS).toFixed(1)}回/ラン（平均 ${shops ? Math.round(sum(r => r.spent) / shops) : 0}ゴールド使用・削除 ${sum(r => r.removed)}回）· イベント ${(sum(r => r.events) / RUNS).toFixed(1)}回/ラン`);
console.log('負けた遭遇: ' + [...deaths].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' / '));
const capped = new Map<string, number>();
for (const r of results) for (const e of r.capped) capped.set(e, (capped.get(e) || 0) + 1);
if (capped.size) console.log(`⚠ ${TURN_CAP} ターンで決着せず打ち切った戦闘（勝ち扱いで進む）: ` + [...capped].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' / '));
