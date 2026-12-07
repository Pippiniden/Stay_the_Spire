/* npm run sim:train -- char=connla [acts=1,2,3 decks=1500 fights=4 bot=honest refit=1]
   Trains the deck model (deckmodel.ts) the model pick policy uses (policy/model.ts, pick=model).
   For each act: random decks of a size that act sees (starting deck, a few starters removed, cards added — often
   cards linked to ones already added, so builds and multiple copies show up) fight the act's elites and bosses
   `fights` times each; the mean score per deck is the target. Fight i uses the same dice for every deck.
   The raw results are kept in sim-out/train-<char>-act<n>.json (refit=1 fits again from them without fighting),
   the model goes to tools/sim/models/<char>.json. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { loadNodeContent } from '../node-content.ts';
import { Rng } from '../../src/engine/rng.ts';
import { makePolicy, type SimArgs } from './policies.ts';
import { findLinks } from './links.ts';
import { setupStudy, runDecks, mean } from './study.ts';
import { counts, cvR2, featureValue, ridge, toActModel, predict, type ActModel, type DeckModel, type Feature } from './deckmodel.ts';

const args: SimArgs = Object.fromEntries(process.argv.slice(2).map(a => a.split('=')));
const { content: c } = await loadNodeContent();
const acts = (args.acts ?? '1,2,3').split(',').map(Number);
const DECKS = Number(args.decks ?? 1500);
const name = (id: string) => c.cards.get(id)?.name ?? id;

// cards added and starters removed, by act (about what a run has by that act's boss)
const ADD: Record<number, [number, number]> = { 1: [0, 9], 2: [4, 16], 3: [8, 22] };
const REMOVE: Record<number, number> = { 1: 1, 2: 2, 3: 3 };
const RARITY: [string, number][] = [['common', 50], ['uncommon', 35], ['rare', 15]];

const models: ActModel[] = [];
let charId = '', botName = '';
for (const act of acts) {
  const s = setupStudy(c, { ...args, act: String(act), fights: args.fights ?? '4' });
  charId = s.charId; botName = makePolicy(s.bot, args).name;
  const pool = s.pool;
  const links = findLinks(c, pool);
  const linked = new Map<string, string[]>(pool.map(id => [id, links.filter(l => l.a === id || l.b === id).map(l => (l.a === id ? l.b : l.a))]));
  const file = new URL(`../../sim-out/train-${s.charId}-act${act}.json`, import.meta.url);
  let data: { decks: string[][]; y: number[] };
  const t0 = Date.now();
  if (args.refit === '1' && existsSync(file)) data = JSON.parse(readFileSync(file, 'utf8'));
  else {
    const rng = new Rng(Number(args.seed ?? 1) * 7919 + act);
    const byRarity = (r: string) => pool.filter(id => c.cards.get(id)!.rarity === r);
    const decks: string[][] = [];
    for (let d = 0; d < DECKS; d++) {
      const deck = [...s.ch.deck];
      for (let r = rng.int(0, REMOVE[act] ?? 2); r > 0; r--) deck.splice(rng.int(0, deck.length - 1), 1);
      const added: string[] = [];
      for (let k = rng.int(...(ADD[act] ?? [4, 16])); k > 0; k--) {
        const roll = rng.next();
        let id: string | undefined;
        if (added.length && roll < 0.15) id = rng.pick(added);                       // another copy
        else if (added.length && roll < 0.5) {                                        // a partner of something added
          const partners = [...new Set(added.flatMap(x => linked.get(x) ?? []))];
          if (partners.length) id = rng.pick(partners);
        }
        if (!id) { const r = rng.weighted(RARITY, ([, w]) => w)![0]; const cands = byRarity(r); id = rng.pick(cands.length ? cands : pool); }
        added.push(id);
      }
      decks.push(rng.shuffle([...deck, ...added]));
    }
    const res = await runDecks(s, decks, decks.map(() => []));
    data = { decks, y: decks.map((_, d) => mean(s.encs.flatMap(e => res.get(`${d}|${e}`)!.score))) };
    mkdirSync(new URL('../../sim-out/', import.meta.url), { recursive: true });
    writeFileSync(file, JSON.stringify(data));
  }

  // features: every card seen (linear + square), linked pairs, size²; then the pairs that best explain what is left
  const seen = [...new Set(data.decks.flat().map(x => x.replace(/\+$/, '')))];
  const N = data.decks.map(counts);
  const build = (feats: Feature[]) => data.decks.map((d, i) => feats.map(f => featureValue(f, N[i], d.length)));
  let feats: Feature[] = [
    ...seen.map(id => ({ kind: 'w', id }) as Feature),
    ...seen.filter(id => pool.includes(id)).map(id => ({ kind: 'q', id }) as Feature),
    ...links.map(l => ({ kind: 'p', a: l.a, b: l.b }) as Feature),
    { kind: 'size2' },
  ];
  const LAMBDAS = [1, 3, 10, 30, 100, 300];
  const fit = (fs: Feature[]) => {
    const X = build(fs);
    let best = { lambda: LAMBDAS[0], r2: -Infinity };
    for (const lambda of LAMBDAS) { const r2 = cvR2(X, data.y, lambda); if (r2 > best.r2) best = { lambda, r2 }; }
    return { X, ...best, beta: ridge(X, data.y, best.lambda) };
  };
  let f1 = fit(feats);
  const resid = data.y.map((v, i) => v - f1.beta[0] - f1.X[i].reduce((s2, x, j) => s2 + x * f1.beta[j + 1], 0));
  const have = new Set(links.map(l => [l.a, l.b].sort().join('|')));
  const cand: { a: string; b: string; corr: number }[] = [];
  for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) {
    const a = pool[i], b = pool[j];
    if (have.has([a, b].sort().join('|'))) continue;
    const x = N.map(n => (n.get(a) ?? 0) * (n.get(b) ?? 0));
    if (x.filter(v => v > 0).length < 25) continue;
    const mx = mean(x), mr = mean(resid);
    let sxy = 0, sxx = 0, syy = 0;
    x.forEach((v, k) => { sxy += (v - mx) * (resid[k] - mr); sxx += (v - mx) ** 2; syy += (resid[k] - mr) ** 2; });
    cand.push({ a, b, corr: sxy / Math.sqrt(sxx * syy || 1) });
  }
  cand.sort((p, q) => Math.abs(q.corr) - Math.abs(p.corr));
  const extra = cand.slice(0, Number(args.extraPairs ?? 30)).map(p => ({ kind: 'p', a: p.a, b: p.b }) as Feature);
  const f2 = fit([...feats, ...extra]);
  if (f2.r2 > f1.r2) { feats = [...feats, ...extra]; f1 = f2; }
  const m = toActModel(act, feats, f1.beta, f1.r2, f1.lambda, data.decks.length);
  models.push(m);

  // report: fit quality, the card weights and the strongest pairs
  console.log(`\n■ 第${act}幕（${s.encs.join(' ')}）· ${data.decks.length}デッキ×${s.encs.length}遭遇×${s.fights}戦 · 交差検証R² ${f1.r2.toFixed(2)}（λ=${f1.lambda}）· ${Math.round((Date.now() - t0) / 1000)}秒`);
  const base = predict(m, s.ch.deck);
  const one = pool.map(id => ({ id, v: predict(m, [...s.ch.deck, id]) - base, two: predict(m, [...s.ch.deck, id, id]) - predict(m, [...s.ch.deck, id]) })).sort((p, q) => q.v - p.v);
  console.log(`  初期デッキの予測 ${base.toFixed(1)}。初期デッキに足したときの伸び（2枚目の伸び）:`);
  console.log('  ' + one.map(o => `${name(o.id)} ${o.v >= 0 ? '+' : ''}${o.v.toFixed(1)}(${o.two >= 0 ? '+' : ''}${o.two.toFixed(1)})`).join('  '));
  const strong = [...m.pairs].sort((p, q) => Math.abs(q[2]) - Math.abs(p[2])).slice(0, 10);
  console.log('  相性の大きい組: ' + strong.map(([a, b, w]) => `${name(a)}＋${name(b)} ${w >= 0 ? '+' : ''}${w.toFixed(1)}`).join('  '));
}

if (args.acts && existsSync(new URL(`./models/${charId}.json`, import.meta.url))) {
  // training some acts only: keep the other acts of the saved model
  const old = JSON.parse(readFileSync(new URL(`./models/${charId}.json`, import.meta.url), 'utf8')) as DeckModel;
  for (const m of old.acts) if (!models.some(x => x.act === m.act)) models.push(m);
}
models.sort((a, b) => a.act - b.act);
mkdirSync(new URL('./models/', import.meta.url), { recursive: true });
const out: DeckModel = { char: charId, bot: botName, acts: models };
writeFileSync(new URL(`./models/${charId}.json`, import.meta.url), JSON.stringify(out, null, 1));
console.log(`\n保存: tools/sim/models/${charId}.json`);
