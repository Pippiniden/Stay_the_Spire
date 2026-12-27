/* npm test — small scenario tests for the combat rules (statuses, choices, plugins).
   Each test builds a battle against a training dummy and checks numbers. */
import { loadNodeContent } from './node-content.ts';
import { Combat } from '../src/engine/combat.ts';
import { registerEffect, EFFECTS } from '../src/engine/effects.ts';
import { describeMove, describeCard, glossary } from '../src/engine/describe.ts';
import { newRun, enterNode, startCombat, finishCombat, takePotion, takeRelic, takeAltRelic, takeKeyRelic, leaveNode, startAct, actMap, actPrologue, withRareOffset, unknownWeights, restActions, doRestAction, runScore, generateMap } from '../src/engine/run.ts';
import { runVars } from '../src/engine/run-effects.ts';
import { usePotionOutside, undoChoice, buyPotion, givePotion, pickEvent, leaveEvent, canEnchant, pickRelic, choiceCandidates } from '../src/engine/run-effects.ts';
import { cardView } from '../src/engine/content.ts';
import { lintCss, cssStarter } from '../src/engine/css-guide.ts';
import { registerRunEffect, runRunEffects, makeShop, buyCard, startRemoval, resolveChoice, removalPrice, shopPrice, startEvent, eventOptions, chooseEventOption, applyPick, makeCtx } from '../src/engine/run-effects.ts';
import { Rng } from '../src/engine/rng.ts';
import { evalNum } from '../src/engine/expr.ts';
import { rulesOf, ascMods } from '../src/engine/ascension.ts';
import type { CardInst, CardDef, EnemyDef } from '../src/engine/types.ts';
import { PlayLogger, battleTotals, replayBattle, cardLabel, type BattleEntry, type StepEntry } from '../src/game/playlog.ts';
import { parseLayoutText, type QEl } from '../src/game/layout.ts';
import { computeFit, squeezedBoxes } from '../src/game/fit.ts';

const { content: c } = await loadNodeContent();
c.enemies.set('dummy', { id: 'dummy', name: '木人', hp: [100, 100], size: 'medium', art: 'enemy.golem', moves: { wait: { name: '待機', intent: 'unknown', effects: [] }, hit: { name: '殴る', intent: 'attack', effects: [{ op: 'damage', amount: 10 }] } }, ai: { type: 'sequence', order: ['hit'] } } as EnemyDef);
const char = [...c.characters.keys()][0];

let uid = 1;
function battle(hand: string[], o: { enemyStatuses?: Record<string, number>; playerHp?: number } = {}) {
  const deck: CardInst[] = hand.map(id => ({ uid: uid++, id: id.replace('+', ''), up: id.endsWith('+') }));
  const cb = new Combat(c, { charId: char, hp: o.playerHp ?? 70, maxHp: 70, deck, relics: [], enemies: ['dummy'], seeds: { battle: 1, ai: 1 } });
  cb.enemies[0].statuses = { ...(o.enemyStatuses ?? {}) };
  cb.start();
  return cb;
}
const play = (cb: Combat, id: string) => { const i = cb.hand.findIndex(x => x.id === id); if (i < 0) throw new Error(`${id} が手札にない`); cb.play(i, cb.enemies[0].uid); };
let fails = 0, passes = 0;
function expect(name: string, got: unknown, want: unknown) {
  if (JSON.stringify(got) === JSON.stringify(want)) { passes++; return; }
  fails++; console.log(`✗ ${name}: ${JSON.stringify(got)}（期待値 ${JSON.stringify(want)}）`);
}

{ const cb = battle(['strike']); play(cb, 'strike'); expect('斬撃 6', cb.enemies[0].hp, 94); }
{ const cb = battle(['strike'], { enemyStatuses: { vulnerable: 2 } }); play(cb, 'strike'); expect('脆弱で1.5倍', cb.enemies[0].hp, 91); }
{ const cb = battle(['shield_bash'], { enemyStatuses: { artifact: 1 } }); play(cb, 'shield_bash'); expect('結界が脆弱を防ぐ', [cb.enemies[0].statuses.vulnerable ?? 0, cb.enemies[0].statuses.artifact ?? 0], [0, 0]); }
{ const cb = battle(['double_strike_stance', 'strike']); play(cb, 'double_strike_stance'); play(cb, 'strike'); expect('連撃の構えで2回', cb.enemies[0].hp, 88); }
{ const cb = battle(['strike'], { enemyStatuses: { thorns: 3 } }); play(cb, 'strike'); expect('棘で3返される', cb.player.hp, 67); }
{ const cb = battle(['strike'], { enemyStatuses: { intangible: 1 } }); play(cb, 'strike'); expect('霊体化で1', cb.enemies[0].hp, 99); }
{ const cb = battle(['twin_slash'], { enemyStatuses: { invincible: 7 } }); play(cb, 'twin_slash'); expect('不壊で7まで', cb.enemies[0].hp, 93); }
{ const cb = battle(['strike', 'strike'], { enemyStatuses: { plated_armor: 4 } }); play(cb, 'strike'); expect('装甲板が1減る', cb.enemies[0].statuses.plated_armor, 3); }
{ const cb = battle(['heavy_blade']); cb.player.statuses.strength = 2; play(cb, 'heavy_blade'); expect('大剣: 筋力3倍', cb.enemies[0].hp, 100 - (14 + 6)); }
{ const cb = battle(['body_slam', 'defend']); play(cb, 'defend'); play(cb, 'body_slam'); expect('体当たり=ブロック', cb.enemies[0].hp, 95); }
{ const cb = battle(['rampage', 'rampage']); play(cb, 'rampage'); const r = cb.discard.find(x => x.id === 'rampage')!; expect('暴走の変数', r.vars?.growth, 5); }
{
  const cb = battle(['burning_pact', 'strike', 'defend', 'strike', 'defend', 'strike']);
  play(cb, 'burning_pact');
  expect('選択待ち', !!cb.choice, true);
  const pick = cb.choice!.cards.find(x => x.id === 'defend')!;
  cb.choose([pick.uid]);
  expect('選んだカードが廃棄', cb.exhaustPile.map(x => x.id), ['defend']);
  expect('選択後に引く（山札の残り1枚）', cb.hand.length, 4);
}
{ // choices that only help may be skipped; paying choices (discard, exhaust) may not
  c.cards.set('t_kw', { id: 't_kw', name: 't', type: 'skill', rarity: 'special', cost: 0, target: 'none', effects: [{ op: 'addKeyword', keyword: 'retain', which: 'hand', count: 1 }] } as CardDef);
  const cb = battle(['t_kw', 'strike', 'defend']);
  play(cb, 't_kw');
  expect('保留を付ける: 選ばなくてもよい', [cb.choice?.min, cb.choice?.max], [0, 1]);
  expect('保留を付ける: 案内文にキーワード名', cb.choice?.prompt, `${c.text.keywords.retain.name}を付けるカードを選ぶ`);
  cb.choose([]);
  expect('選ばずに進むと何も付かない', [!!cb.choice, cb.hand.some(x => cb.view(x).keywords?.includes('retain'))], [false, false]);
  const cb2 = battle(['burning_pact', 'strike', 'defend']);
  play(cb2, 'burning_pact');
  expect('廃棄する選択は選ばずに進めない', cb2.choice?.min, 1);
}
{ const cb = battle(['soul_reaver'], { playerHp: 50 }); play(cb, 'soul_reaver'); expect('プラグイン: 吸収攻撃', [cb.enemies[0].hp, cb.player.hp], [96, 54]); }
{ const cb = battle(['coup_de_grace']); cb.enemies[0].hp = 20; play(cb, 'coup_de_grace'); expect('プラグイン: とどめ', cb.enemies[0].alive, false); }
{ const cb = battle(['dropkick', 'strike', 'strike', 'strike', 'strike'], { enemyStatuses: { vulnerable: 1 } }); const e0 = cb.energy; play(cb, 'dropkick'); expect('跳び蹴り: 脆弱ならエネルギー戻る', cb.energy, e0); }
{ const cb = battle(['strike']); cb.player.statuses.entangled = 1; expect('拘束でアタック不可', cb.canPlay(cb.hand[0]), false); }
{ const cb = battle(['flex', 'strike']); play(cb, 'flex'); cb.endTurn(); expect('力みはターン終了で戻る', cb.player.statuses.strength ?? 0, 0); }
// thief
{ const cb = battle(['blade_dance', 'strike']); play(cb, 'blade_dance'); expect('剣舞: ナイフ3枚', cb.hand.filter(x => x.id === 'knife').length, 3); play(cb, 'knife'); expect('ナイフは4ダメージで廃棄', [cb.enemies[0].hp, cb.exhaustPile.map(x => x.id)], [96, ['knife']]); }
{ const cb = battle(['nimble', 'brace', 'strike']); play(cb, 'nimble'); play(cb, 'brace'); cb.choose([cb.choice!.cards[0].uid]); expect('軽業: 捨てるとブロック', cb.player.block, 8 + 3); }
{ const cb = battle(['catalyst'], { enemyStatuses: { poison: 4 } }); play(cb, 'catalyst'); expect('毒の触媒: 毒が倍', cb.enemies[0].statuses.poison, 8); }
{ const cb = battle(['festering_cut', 'festering_cut'], { enemyStatuses: { poison: 1 } }); play(cb, 'festering_cut'); expect('膿む傷: 毒なら2回', cb.enemies[0].hp, 86); }
{ const cb = battle(['blade_rain', 'strike']); play(cb, 'blade_rain'); cb.enemies[0].intent = 'wait'; cb.endTurn(); expect('刃の雨: ターン開始にナイフ', cb.hand.some(x => x.id === 'knife'), true); }
// monk (plugins/monk.js)
{ const cb = battle(['erupt', 'strike']); play(cb, 'erupt'); expect('激昂撃: 憤怒に入る', cb.player.statuses.wrath, 1); play(cb, 'strike'); expect('憤怒で2倍', cb.enemies[0].hp, 100 - 9 - 12); }
{ const cb = battle(['still_mind', 'empty_fist', 'strike']); play(cb, 'still_mind'); const e = cb.energy; play(cb, 'empty_fist'); expect('平静から出るとエネルギー+2', [cb.energy, cb.player.statuses.calm ?? 0], [e - 1 + 2, 0]); }
{ const cb = battle(['still_mind', 'erupt+', 'strike']); play(cb, 'still_mind'); play(cb, 'erupt'); expect('構えは1つだけ', [cb.player.statuses.calm ?? 0, cb.player.statuses.wrath], [0, 1]); }
{ const cb = battle(['worship', 'worship', 'strike']); cb.energy = 9; play(cb, 'worship'); play(cb, 'worship'); expect('マントラ10で神格', [cb.player.statuses.mantra ?? 0, cb.player.statuses.divinity], [0, 1]); play(cb, 'strike'); expect('神格で3倍', cb.enemies[0].hp, 82); cb.enemies[0].intent = 'wait'; cb.endTurn(); expect('神格はターン終了で解ける', cb.player.statuses.divinity ?? 0, 0); }
{ const cb = battle(['mind_fortress', 'step_in', 'strike']); play(cb, 'mind_fortress'); play(cb, 'step_in'); expect('心の砦: 構えでブロック', cb.player.block, 4); }
{
  const cb = battle(['foresight', 'strike', 'strike', 'strike', 'strike', 'defend', 'defend', 'defend', 'defend']);
  play(cb, 'foresight');
  expect('占術: 上3枚から選ぶ（0枚も可）', [cb.choice?.cards.length, cb.choice?.min], [3, 0]);
  const top = cb.choice!.cards[0];
  cb.choose([top.uid]);
  expect('占術で選んだカードは捨て札へ', cb.discard.some(x => x.uid === top.uid), true);
}
{ const cb = battle(['devotion', 'strike']); cb.player.statuses.mantra = 8; play(cb, 'devotion'); cb.enemies[0].intent = 'wait'; cb.endTurn(); expect('帰依: ターン開始のマントラで神格（そのターン続く）', cb.player.statuses.divinity, 1); }
{ const cb = battle(['defend', 'strike']); cb.player.statuses.barricade = 1; play(cb, 'defend'); cb.enemies[0].intent = 'wait'; cb.endTurn(); expect('防壁でブロック維持', cb.player.block, 5); }

{ // the choice example from docs/plugins.md
  registerEffect('discardThenDraw', {
    label: '選んで捨て、同じ枚数引く', group: 'plugin',
    params: { count: { type: 'int', default: 2, label: '枚数' } },
    defaultTo: null,
    *run(cb, ctx, e) {
      const picked = yield* cb.pickCards(ctx, { pile: 'hand', select: 'choose', count: Number(e.count ?? 2), filter: '', prompt: '捨てるカードを選ぶ' });
      cb.moveCards(picked, 'hand', 'discard');
      cb.draw(picked.length);
    },
  });
  c.cards.set('doc_example', { id: 'doc_example', name: '見本', type: 'skill', rarity: 'special', cost: 0, target: 'none', art: '', effects: [{ op: 'discardThenDraw', count: 2 }] } as unknown as CardDef);
  const cb = battle(['doc_example', 'strike', 'defend', 'strike', 'defend', 'strike', 'defend', 'strike']);
  const handBefore = cb.hand.length;
  play(cb, 'doc_example');
  expect('docs の選択例: 2枚選ばせる', [cb.choice?.min, cb.choice?.max], [2, 2]);
  cb.choose(cb.choice!.cards.slice(0, 2).map(x => x.uid));
  expect('docs の選択例: 捨てて引く', [cb.hand.length, cb.discard.length], [handBefore - 1, 3]);
}

/* ----- shop ----- */
{
  const run = newRun(c, char, 5); run.gold = 500;
  const shop = makeShop(c, run, new Rng(3)); run.shop = shop; run.phase = 'shop';
  const S = c.rules.shop!;
  expect('ショップ: カード 5+2 枚', shop.cards.length, S.cards + S.colorless);
  expect('ショップ: セールは1枚', shop.cards.filter(x => x.sale).length, 1);
  expect('ショップ: レリック3つ', shop.relics.length, 3);
  const inRange = shop.cards.every((x, i) => { if (x.sale) return true; const [a, b] = S.cardPrice[c.cards.get(x.card.id)!.rarity]!; const k = i >= S.cards ? S.colorlessMarkup : 1; return x.price >= Math.round(a * k) && x.price <= Math.round(b * k); });
  expect('ショップ: 値段がレアリティの範囲内', inRange, true);
  const g = run.gold, n = run.deck.length, price = shop.cards[0].price;
  expect('ショップ: 買える', buyCard(c, run, 0).ok, true);
  expect('ショップ: 代金とデッキ', [run.gold, run.deck.length], [g - price, n + 1]);
  expect('ショップ: 売り切れは買えない', buyCard(c, run, 0).ok, false);
  run.gold = 10;
  expect('ショップ: お金が足りない', buyCard(c, run, 1), { ok: false, reason: 'gold' });
  run.gold = 500;
  expect('削除: 最初は75', removalPrice(c, run), 75);
  startRemoval(c, run);
  expect('削除: やめると無料', [resolveChoice(c, run, []).status, run.gold, run.shop.removal.used ?? false], ['done', 500, false]);
  startRemoval(c, run);
  const victim = run.deck.find(x => x.id === 'strike')!;
  resolveChoice(c, run, [victim.uid]);
  expect('削除: 払って1枚減る', [run.gold, run.deck.includes(victim), run.shop.removal.used], [425, false, true]);
  expect('削除: 次は100', removalPrice(c, run), 100);
  run.relics.push('merchant_tally');
  expect('割符で半額', shopPrice(c, run, 150), 75);
  run.relics.push('smiling_mask');
  expect('笑う仮面で削除50', removalPrice(c, run), 50);
}
/* ----- events ----- */
const evRun = (id: string, gold = 200) => { const run = newRun(c, char, 9); run.gold = gold; run.stats.floors = 5; run.at = { floor: 4, col: run.map.floors[4].findIndex(Boolean) }; startEvent(c, run, c.events.get(id)!); return run; };
{
  const run = evRun('ev_gambler', 20);
  expect('イベント: 変数 bet=50', run.event!.vars.bet, 50);
  expect('イベント: お金が足りないと選べない', eventOptions(c, run)[0].enabled, false);
  expect('イベント: 選べない選択肢は無効', chooseEventOption(c, run, 0).status, 'invalid');
}
{
  const outcomes = new Set<string>();
  for (let seed = 0; seed < 30; seed++) {
    const run = evRun('ev_gambler'); run.seed = seed; run.rng.event = seed * 7919;
    chooseEventOption(c, run, 0);
    const page = run.event!.page;
    outcomes.add(page);
    if (page === 'win' && run.gold !== 200 - 50 + 120) expect('賭けに勝つと120', run.gold, 270);
    if (page === 'lose' && run.gold !== 150) expect('賭けに負けると-50', run.gold, 150);
  }
  expect('イベント: 確率で両方のページに分かれる', [...outcomes].sort(), ['lose', 'win']);
}
{
  const run = evRun('ev_smith');
  const r1 = chooseEventOption(c, run, 0);
  expect('イベント: 強化はカードを選ばせる', [r1.status, run.choice?.op], ['choice', 'upgrade']);
  const target = run.deck.find(x => x.id === 'strike')!;
  resolveChoice(c, run, [target.uid]);
  expect('イベント: 選んだカードが強化され次のページへ', [target.up, run.event?.page], [true, 'forged']);
}
{
  const run = evRun('ev_smith');
  const before = JSON.stringify(run);
  chooseEventOption(c, run, 0);
  expect('イベント: 選ばずに済ませられない選択は「戻る」で選択肢へ戻れる', [!!run.choice?.undo, undoChoice(run), JSON.stringify(run) === before, run.choice], [true, true, true, undefined]);
  expect('イベント: 戻ったあともう一度選べる', chooseEventOption(c, run, 0).status, 'choice');
}
{
  const run = evRun('ev_library');
  chooseEventOption(c, run, 0);
  const n = run.deck.length;
  expect('イベント: 3枚から選ぶ', run.choice?.cards?.length, 3);
  resolveChoice(c, run, []);
  expect('イベント: 選ばずに済ませる', [run.deck.length, run.event?.page], [n, 'read']);
}
{
  const run = evRun('ev_ambush');
  expect('イベント: 戦闘になる', [chooseEventOption(c, run, 0).status, run.phase, run.fight?.reward], ['fight', 'battle', 'elite']);
  const cb = startCombat(c, run); cb.start();
  cb.enemies.forEach(e => { e.hp = 0; e.alive = false; });
  (cb as unknown as { phase: string }).phase = 'won';
  finishCombat(c, run, cb);
  expect('イベントの戦闘: エリート扱いでレリック付き', [run.phase, !!run.pending?.relic], ['reward', true]);
}
{
  const run = evRun('ev_spring');
  chooseEventOption(c, run, 2);
  expect('イベント: 立ち去るとマップへ', [run.phase, run.event], ['map', undefined]);
}
{
  const saved = c.rules.unknown;
  c.rules.unknown = { shop: 1 };
  const run = newRun(c, char, 4);
  enterNode(c, run, { floor: 3, col: 0, type: 'event', next: [], x: 0 });
  expect('「？」マスがショップになる', [run.phase, run.resolved, !!run.shop], ['shop', 'shop', true]);
  c.rules.unknown = saved;
}
{
  const run = newRun(c, char, 4);
  const ctx = makeCtx(c, run, 'relic', false);
  applyPick(ctx, { op: 'duplicate', count: 1, prompt: '', from: 'relic' }, [run.deck[0]]);
  expect('複製', run.deck.filter(x => x.id === run.deck[0].id).length >= 2, true);
}

{ // the run-effect example from docs/plugins.md
  registerRunEffect('tithe', {
    label: '所持金の割合を失う', params: { percent: { type: 'num', required: true, default: 25, label: '割合(%)' } }, text: '所持金の{percent}%を失う',
    run(ctx, e) { const vars = { gold: ctx.run.gold, ...ctx.vars }; const n = Math.floor(ctx.run.gold * evalNum(e.percent as never, vars, 25) / 100); ctx.run.gold -= n; ctx.log.push({ t: 'gold', n: -n }); },
  });
  const run = newRun(c, char, 4); run.gold = 200;
  const ctx = makeCtx(c, run, 'event', false);
  runRunEffects(ctx, [{ op: 'tithe', percent: 25 }]);
  expect('docs の冒険の効果の例', [run.gold, ctx.log], [150, [{ t: 'gold', n: -50 }]]);
}

/* ----- potions ----- */
{
  const cb = battle(['strike', 'strike', 'strike', 'strike', 'strike']);
  cb.potions = ['fire_potion', 'block_potion', null];
  cb.usePotion(0, cb.enemies[0].uid);
  expect('火炎瓶で20', cb.enemies[0].hp, 80);
  expect('使った枠は空く', cb.potions[0], null);
  cb.usePotion(1);
  expect('硬化薬でブロック12', cb.player.block, 12);
  expect('空の枠は使えない', cb.canUsePotion(0), false);
  cb.relics.push('apothecary_spoon'); cb.player.hp = 50; cb.potions[2] = 'energy_potion';
  cb.usePotion(2);
  expect('薬師の匙: ポーションで回復5', cb.player.hp, 55);
  expect('ポーションを得る（戦闘中）', [cb.addPotion('weak_potion'), cb.potions.filter(Boolean).length], [true, 1]);
}
{
  const run = newRun(c, char, 3);
  expect('最初は3枠', run.potions, [null, null, null]);
  run.potionChance = 100;
  const node = run.map.floors[0].find(Boolean)!; enterNode(c, run, node);
  const cb = startCombat(c, run); cb.start(); cb.enemies.forEach(e => { e.hp = 0; e.alive = false; }); (cb as unknown as { phase: string }).phase = 'won';
  finishCombat(c, run, cb);
  expect('確率100%でポーションが出て、確率が下がる', [!!run.pending?.potion, run.potionChance], [true, 90]);
  expect('受け取れる', takePotion(run), true);
  run.potions = ['fire_potion', 'fire_potion', 'fire_potion']; run.pending!.potionTaken = false;
  expect('いっぱいだと受け取れない', takePotion(run), false);
  run.potions = ['healing_potion', 'fire_potion', null]; run.hp = 30;
  expect('戦闘の外で癒やしの薬', [usePotionOutside(c, run, 0).status, run.hp], ['done', 44]);
  expect('火炎瓶は戦闘の外で使えない', usePotionOutside(c, run, 1).status, 'invalid');
  run.relics.push('potion_belt'); run.pending = { gold: 0, cards: [], relic: 'potion_belt' };
  run.relics.pop(); takeRelic(c, run);
  expect('薬帯で枠が2つ増える', run.potions!.length, 5);
}
{
  const run = newRun(c, char, 5); run.gold = 500;
  run.shop = makeShop(c, run, new Rng(8)); run.phase = 'shop';
  expect('ショップのポーションは3つ', run.shop.potions?.length, 3);
  run.potions = ['fire_potion', 'fire_potion', 'fire_potion'];
  expect('いっぱいだとポーションを買えない', buyPotion(c, run, 0), { ok: false, reason: 'full' });
  run.potions[0] = null;
  expect('ポーションを買う', [buyPotion(c, run, 0).ok, run.potions[0] === run.shop.potions![0].id], [true, true]);
  expect('givePotion は空きに入れる', givePotion(run, 'fire_potion'), false);
}
/* ----- the player's turn-start triggers can ask (scry from a relic) ----- */
{
  c.relics.set('t_scry', { id: 't_scry', name: '占いの札', rarity: 'special', desc: '', triggers: [{ on: 'turnStart', effects: [{ op: 'scry', count: 1 }] }] });
  const deck: CardInst[] = ['strike', 'strike', 'strike', 'strike', 'strike', 'defend'].map(id => ({ uid: uid++, id, up: false }));
  const cb = new Combat(c, { charId: char, hp: 70, maxHp: 70, deck, relics: ['t_scry'], enemies: ['dummy'], seeds: { battle: 1, ai: 1 } });
  cb.start();
  const top = cb.drawPile[cb.drawPile.length - 1];
  expect('ターン開始の占術: 引く前に選択を待つ', [!!cb.choice, cb.choice?.cards.map(x => x.uid), cb.hand.length], [true, [top.uid], 0]);
  expect('選択中はカードを使えずターンも終われない', cb.endTurn().length, 0);
  cb.choose([top.uid]);
  expect('選んだカードは捨て札へ、そのあと5枚引く', [cb.discard.some(x => x.uid === top.uid), cb.hand.length, !!cb.choice], [true, 5, false]);
  const copy = cb.clone();
  copy.endTurn();
  expect('複製（先読み）は選ばずに自動で進む', [!!copy.choice, copy.hand.length > 0], [false, true]);
  c.cards.set('t_innate', { id: 't_innate', name: 't', type: 'skill', rarity: 'special', cost: 0, target: 'self', keywords: ['innate'], effects: [] } as CardDef);
  const cb2 = new Combat(c, { charId: char, hp: 70, maxHp: 70, deck: [...deck, { uid: uid++, id: 't_innate', up: false }], relics: ['t_scry'], enemies: ['dummy'], seeds: { battle: 1, ai: 1 } });
  cb2.start();
  expect('1ターン目の天賦は先に手札に入り、占術の対象にならない', [cb2.hand.map(x => x.id), cb2.choice?.cards.some(x => x.id === 't_innate')], [['t_innate'], false]);
  cb2.choose([]);
  expect('天賦を含めて引く枚数は変わらない', cb2.hand.length, 5);
  c.cards.delete('t_innate');
  c.relics.delete('t_scry');
}
/* ----- origins (picked before the character), relics after a won fight, run counters, statuses for every fight ----- */
{
  c.relics.set('t_origin', { id: 't_origin', name: '出自の品', rarity: 'special', desc: '' });
  c.relics.set('t_win', { id: 't_win', name: '勝利の記録', rarity: 'special', desc: '',
    onBattleWon: [{ op: 'if', cond: 'elite == 1 && counter.t_win < act', then: [{ op: 'setCounter', name: 't_win', value: 'act' }, { op: 'queueEvent', event: 't_pick' }] }] });
  c.events.set('t_pick', { id: 't_pick', name: '選ぶ', startOnly: true, pages: { start: { text: '', options: [
    { label: '筋力', effects: [{ op: 'gainBattleStatus', status: 'strength', stacks: 1 }] },
    { label: '敏捷', effects: [{ op: 'gainBattleStatus', status: 'dexterity', stacks: 1 }] }] } } });
  c.origins.set('t_o', { id: 't_o', name: '出自', relics: ['t_origin', 't_win'] });
  const run = newRun(c, char, 21, 0, 't_o');
  const own = c.characters.get(char)!.relics;
  expect('出自: 主人公のレリックの後に出自のレリックが足される', [run.origin, run.relics], ['t_o', [...own, 't_origin', 't_win']]);
  const winElite = () => {
    run.at = { floor: 0, col: run.map.floors[0].findIndex(Boolean) }; run.encounter = [...c.encounters.values()].find(e => e.pool === 'normal')!.id; run.fight = { reward: 'elite' };
    const cb = startCombat(c, run); cb.start(); cb.enemies.forEach(e => { e.hp = 0; e.alive = false; }); (cb as unknown as { phase: string }).phase = 'won';
    finishCombat(c, run, cb);
  };
  winElite();
  expect('勝った時: エリートなら報酬のあとのイベントが予約される', [run.phase, run.pending?.thenEvent, run.counters?.t_win], ['reward', 't_pick', 1]);
  leaveNode(run, c);
  expect('報酬を出るとイベントが始まる', [run.phase, run.event?.id], ['event', 't_pick']);
  chooseEventOption(c, run, 0);
  expect('選ぶと毎戦闘の状態が増え、マップへ', [run.phase, run.battleStatuses], ['map', { strength: 1 }]);
  winElite();
  expect('同じ幕の2回目のエリートでは起きない', run.pending?.thenEvent, undefined);
  leaveNode(run, c);
  run.encounter = [...c.encounters.values()].find(e => e.pool === 'normal')!.id;
  const cb = startCombat(c, run); cb.start();
  expect('毎戦闘の開始時に状態を得る', cb.player.statuses.strength, 1);
  c.origins.delete('t_o');
}
{
  c.relics.set('t_keep', { id: 't_keep', name: '失わない品', rarity: 'special', desc: '', keep: true });
  const run = newRun(c, char, 22); run.relics.push('t_keep');
  const ctx = makeCtx(c, run, 'event');
  expect('失わないレリックは数に入らない', runVars(c, run)['relics.losable'], 0);
  runRunEffects(ctx, [{ op: 'loseRelic' }, { op: 'loseRelic', relic: 't_keep' }]);
  expect('ランダムでも指定でも失わない', run.relics.includes('t_keep'), true);
  c.relics.delete('t_keep');
}
/* ----- relics the player uses (RelicDef.use) ----- */
{
  c.relics.set('t_seal', { id: 't_seal', name: '令呪', rarity: 'special', desc: '', use: { effects: [{ op: 'gainEnergy', amount: 3 }], charges: 3 } });
  c.relics.set('t_once', { id: 't_once', name: '毎戦1回', rarity: 'special', desc: '', use: { effects: [{ op: 'gainEnergy', amount: 1 }], charges: 1, per: 'battle', when: 'turn == 1' } });
  const run = newRun(c, char, 23); run.relics.push('t_seal', 't_once');
  run.at = { floor: 0, col: run.map.floors[0][0].col }; run.encounter = [...c.encounters.keys()][0];
  let cb = startCombat(c, run); cb.start();
  const e0 = cb.energy;
  cb.useRelic('t_seal');
  expect('使うとエネルギー+3、残り2', [cb.energy - e0, cb.relicCharges('t_seal')?.left], [3, 2]);
  cb.useRelic('t_once'); cb.useRelic('t_once');
  expect('戦闘ごとの回数は1回まで', [cb.energy - e0, cb.canUseRelic('t_once')], [4, false]);
  cb.enemies.forEach(e => { e.hp = 0; e.alive = false; }); (cb as unknown as { phase: string }).phase = 'won';
  expect('戦闘が終わったら使えない', cb.canUseRelic('t_seal'), false);
  finishCombat(c, run, cb);
  expect('冒険全体の回数だけ記録に残る', run.relicUses, { t_seal: 1 });
  cb = startCombat(c, run); cb.start();
  expect('次の戦闘: 冒険全体の回数は続き、戦闘ごとの回数は戻る', [cb.relicCharges('t_seal')?.left, cb.canUseRelic('t_once')], [2, true]);
  cb.useRelic('t_seal'); cb.useRelic('t_seal'); cb.useRelic('t_seal');
  expect('使い切ったら使えない', [cb.relicCharges('t_seal')?.left, cb.canUseRelic('t_seal')], [0, false]);
  cb.endTurn();
  expect('条件（1ターン目だけ）', cb.canUseRelic('t_once'), false);
  const copy = cb.clone();
  expect('複製にも回数が写る', copy.relicCharges('t_seal')?.left, 0);
  c.relics.delete('t_seal'); c.relics.delete('t_once');
}
{
  c.relics.set('t_pick', { id: 't_pick', name: '選ぶ令呪', rarity: 'special', desc: '', use: { effects: [], options: [{ label: 'エネルギー', effects: [{ op: 'gainEnergy', amount: 3 }] }, { label: 'ブロック', effects: [{ op: 'block', amount: 8, raw: true }] }], charges: 3 } });
  const run = newRun(c, char, 23); run.relics.push('t_pick');
  run.at = { floor: 0, col: run.map.floors[0][0].col }; run.encounter = [...c.encounters.keys()][0];
  const cb = startCombat(c, run); cb.start();
  const e0 = cb.energy, b0 = cb.player.block, got = () => [cb.energy - e0, cb.player.block - b0, cb.relicCharges('t_pick')?.left];
  cb.useRelic('t_pick', 1);
  expect('選択式: 選んだ効果だけが働く', got(), [0, 8, 2]);
  cb.useRelic('t_pick', 5);
  expect('選択式: 無い選択肢では回数が減らない', got(), [0, 8, 2]);
  cb.useRelic('t_pick');
  expect('選択式: 指定が無ければ最初の効果', got(), [3, 8, 1]);
  c.relics.delete('t_pick');
}
/* ----- acts ----- */
{
  const run = newRun(c, char, 6);
  expect('第1幕から', run.act, 0);
  {
    const acts = c.rules.acts!, saved = acts[0].prologues, rng = JSON.stringify(run.rng);
    acts[0].prologues = [['a1', 'a2'], ['b1'], ['c1']];
    const first = actPrologue(c, run);
    expect('幕の語り: 同じ冒険ならいつも同じ候補で、冒険の乱数は動かない', [actPrologue(c, run), JSON.stringify(run.rng)], [first, rng]);
    expect('幕の語り: シードが違えばどの候補も出る', new Set(Array.from({ length: 60 }, (_, i) => actPrologue(c, { ...run, seed: i + 1 })[0])).size, 3);
    delete acts[0].prologues;
    expect('幕の語り: 無ければ空', actPrologue(c, run), []);
    if (saved) acts[0].prologues = saved;
  }
  run.at = { floor: run.map.floors.length, col: run.map.boss.col }; run.encounter = 'b_dragon'; run.hp = 40;
  const cb = startCombat(c, run); cb.start(); cb.enemies.forEach(e => { e.hp = 0; e.alive = false; }); (cb as unknown as { phase: string }).phase = 'won';
  finishCombat(c, run, cb);
  const ch = run.pending?.relicChoices ?? [];
  expect('第1幕のボス: 報酬と次の幕', [run.phase, run.pending?.nextAct, ch.length, ch.every(id => c.relics.get(id)?.rarity === 'boss')], ['reward', true, 3, true]);
  leaveNode(run, c);
  expect('第2幕へ: 幕の始まりのイベント（古代の存在）', [run.act, run.phase, run.event?.id], [1, 'event', 'ev_ancient_archive']);
  leaveEvent(run);
  expect('第2幕へ: 新しい地図・階の通し番号', [run.act, run.phase, run.at, run.floorBase], [1, 'map', null, actMap(c, 0).floors + 1]);
  expect('幕の間の回復（幕の healPercent、原作どおり全快）', run.hp, 40 + Math.ceil((run.maxHp - 40) * (c.rules.acts?.[1]?.healPercent ?? 100) / 100));
  const node = run.map.floors[0].find(Boolean)!; enterNode(c, run, node);
  expect('第2幕の遭遇', c.encounters.get(run.encounter!)?.acts, [2]);
  // packs can add more acts: skip to the last one and fight its boss
  const lastAct = (c.rules.acts?.length ?? 1) - 1;
  if (run.act !== lastAct) startAct(c, run, lastAct);
  const lastBoss = [...c.encounters.values()].find(e => e.pool === 'boss' && e.acts?.includes(lastAct + 1))?.id ?? 'b2_warden';
  run.at = { floor: run.map.floors.length, col: run.map.boss.col }; run.encounter = lastBoss;
  const cb2 = startCombat(c, run); cb2.start(); cb2.enemies.forEach(e => { e.hp = 0; e.alive = false; }); (cb2 as unknown as { phase: string }).phase = 'won';
  finishCombat(c, run, cb2);
  expect('最後の幕のボスでクリア', run.phase, 'won');
}
{
  const run = newRun(c, char, 7); run.stats.floors = 3;
  c.events.set('__act2_only', { id: '__act2_only', name: 't', acts: [2], weight: 1e9, pages: { start: { text: '', options: [] } } });
  expect('第2幕だけのイベントは第1幕に出ない', pickEvent(c, run, new Rng(1))?.id !== '__act2_only', true);
  startAct(c, run, 1); run.stats.floors = 3;
  expect('第2幕では出る', pickEvent(c, run, new Rng(1))?.id, '__act2_only');
  c.events.delete('__act2_only');
}
/* ----- orbs (mercenary) ----- */
type Gen = Generator<{ cards: CardInst[]; max: number }, void, CardInst[]>;
/** run a combat generator to the end, answering any card choice with the first cards offered */
const drain = (g: Gen) => { let r = g.next(); while (!r.done) r = g.next(r.value.cards.slice(0, r.value.max)); };
function orbBattle(hand: string[], o: { enemies?: string[]; slots?: number } = {}) {
  const deck: CardInst[] = hand.map(id => ({ uid: uid++, id: id.replace('+', ''), up: id.endsWith('+') }));
  const cb = new Combat(c, { charId: 'mercenary', hp: 50, maxHp: 70, deck, relics: [], enemies: o.enemies ?? ['dummy'], seeds: { battle: 1, ai: 1 }, potions: [null, null] });
  cb.start();
  if (o.slots !== undefined) cb.orbSlots = o.slots;
  cb.enemies.forEach(e => { e.intent = 'wait'; });
  return cb;
}
const orbIds = (cb: Combat) => cb.orbs.map(o => o.id);
const fireEv = (cb: Combat, ev: string) => (cb as unknown as { fire(e: string, s: unknown): void }).fire(ev, cb.player);
{ const cb = orbBattle(['zap']); play(cb, 'zap'); expect('電撃: 雷のオーブを生成', orbIds(cb), ['spark']); }
{
  const cb = orbBattle(['strike']);
  for (let i = 0; i < 3; i++) drain(cb.channelOrb('frost'));
  drain(cb.channelOrb('spark'));
  expect('枠があふれると一番古いオーブを発動（氷→ブロック5）', [orbIds(cb), cb.player.block], [['frost', 'frost', 'spark'], 5]);
}
{ const cb = orbBattle(['strike']); drain(cb.channelOrb('spark')); cb.player.statuses.focus = 2; fireEv(cb, 'turnEnd'); expect('雷の通常効果は集中で増える（3+2）', cb.enemies[0].hp, 95); }
{
  const cb = orbBattle(['strike']); drain(cb.channelOrb('dark'));
  fireEv(cb, 'turnEnd'); fireEv(cb, 'turnEnd');
  expect('闇のオーブは溜まる（6+6+6）', cb.orbVars(cb.orbs[0]).charge, 18);
  drain(cb.evokeOrb(cb.orbs[0]));
  expect('闇の発動で溜まった分のダメージ', cb.enemies[0].hp, 82);
}
{ const cb = orbBattle(['strike']); drain(cb.channelOrb('plasma')); const e = cb.energy; fireEv(cb, 'turnEnd'); expect('プラズマはターン終了では何もしない', cb.energy, e); fireEv(cb, 'turnStart'); expect('プラズマはターン開始にエネルギー+1', cb.energy, e + 1); }
{ const cb = orbBattle(['dual_cast', 'strike']); drain(cb.channelOrb('spark')); play(cb, 'dual_cast'); expect('連続起動: 同じオーブを2回発動して消す', [cb.enemies[0].hp, cb.orbs.length], [84, 0]); }
{ const cb = orbBattle(['multicast', 'strike']); drain(cb.channelOrb('frost')); cb.energy = 3; play(cb, 'multicast'); expect('一斉起動: Xで3回発動', [cb.player.block, cb.energy], [15, 0]); }
{ const cb = orbBattle(['capacitor', 'strike']); play(cb, 'capacitor'); expect('増設: 枠+2', cb.orbSlots, 5); }
{ const cb = orbBattle(['overload', 'strike']); drain(cb.channelOrb('frost')); drain(cb.channelOrb('spark')); play(cb, 'overload'); expect('全放電: すべて発動して枠+1', [cb.orbs.length, cb.player.block, cb.enemies[0].hp, cb.orbSlots], [0, 5, 92, 4]); }
{
  const cb = orbBattle(['cold_core', 'strike', 'defend', 'strike', 'defend', 'strike', 'defend', 'strike']);
  play(cb, 'cold_core');
  const h0 = cb.hand.length; drain(cb.channelOrb('spark'));
  expect('冷却核: 雷では引かない（トリガーのオーブ指定）', cb.hand.length, h0);
  drain(cb.channelOrb('frost'));
  expect('冷却核: 氷を生成すると引く', cb.hand.length, h0 + 1);
}
{ const cb = orbBattle(['storm', 'defragment', 'strike']); cb.energy = 5; play(cb, 'storm'); play(cb, 'defragment'); expect('嵐: パワーを使うと雷を生成（嵐自身も残像などと同じく数える）', orbIds(cb), ['spark', 'spark']); }
{ const cb = orbBattle(['strike'], { enemies: ['dummy', 'dummy'] }); drain(cb.channelOrb('spark')); cb.player.statuses.electro = 1; fireEv(cb, 'turnEnd'); expect('誘雷: 雷が敵全体に当たる', cb.enemies.map(e => e.hp), [97, 97]); }
{ const cb = orbBattle(['strike']); drain(cb.channelOrb('frost')); drain(cb.channelOrb('spark')); cb.player.statuses.loop = 1; fireEv(cb, 'turnStart'); expect('循環: 一番古いオーブの通常効果', [cb.player.block, cb.enemies[0].hp], [2, 100]); }
{ const cb = orbBattle(['chaos', 'strike']); play(cb, 'chaos'); expect('混沌: ランダムなオーブ', cb.orbs.length === 1 && !c.orbs.get(cb.orbs[0].id)?.noRandom, true); }
{ const cb = orbBattle(['barrage', 'strike']); drain(cb.channelOrb('frost')); drain(cb.channelOrb('frost')); play(cb, 'barrage'); expect('一斉射撃: オーブの数だけ攻撃', cb.enemies[0].hp, 92); }
{ const cb = orbBattle(['biased_cognition', 'strike']); play(cb, 'biased_cognition'); fireEv(cb, 'turnStart'); expect('偏った演算: 集中4、毎ターン1減る', cb.player.statuses.focus, 3); }
{ const cb = orbBattle(['strike']); drain(cb.channelOrb('spark')); cb.player.statuses.focus = 2; expect('オーブの説明文に今の値（集中込み）', cb.orbText(cb.orbs[0]).split('\n')[0], 'ターン終了時: ランダムな敵に5ダメージ'); }
{ const cb = orbBattle(['strike'], { slots: 0 }); drain(cb.channelOrb('spark')); expect('枠が0ならオーブは生成されない', cb.orbs.length, 0); }
{ const cb = orbBattle(['strike']); for (let i = 0; i < 3; i++) drain(cb.channelOrb('frost')); cb.changeOrbSlots(-2); expect('枠が減るとあふれた分は発動せず消える', [cb.orbs.length, cb.player.block], [1, 0]); }
{
  const line = (id: string) => describeCard(c, c.cards.get(id)!).map(l => l.map(p => p.t).join('')).join(' / ');
  expect('説明文: 生成', line('zap'), '雷のオーブを生成する');
  // the pack may rename "オーブ" (text.ja.json → ui["orb.any"]); expect the word it uses
  const orb = (s: string) => s.replaceAll('オーブ', c.text.ui['orb.any'] ?? 'オーブ');
  expect('説明文: 発動', line('dual_cast'), orb('オーブを1つ発動する（2回ずつ）'));
  expect('説明文: すべて発動', line('overload'), orb('オーブをすべて発動する / オーブの枠が1つ増える / 廃棄'));
  expect('説明文: ランダム生成', line('chaos'), orb('ランダムなオーブを生成する'));
  expect('用語の説明にオーブ', glossary(c, c.cards.get('zap')!).map(g => g.name), ['雷のオーブ', '生成', '発動']);
  expect('用語の説明に占術', glossary(c, c.cards.get('foresight')!).map(g => g.name).includes(c.text.keywords.scry?.name ?? '占術'), true);
}

/* every combat effect, run by an orb three ways: passive at the end of the turn (no choices: picked automatically),
   evoked by a card (choices go to the player), and an orb trigger (on cardPlayed). A new effect without a case here fails. */
{
  c.cards.set('t_evoke', { id: 't_evoke', name: 't', type: 'skill', rarity: 'special', cost: 0, target: 'enemy', keywords: ['innate'], effects: [{ op: 'evoke', orb: 't_orb' }] } as CardDef);
  c.cards.set('t_noop', { id: 't_noop', name: 't', type: 'skill', rarity: 'special', cost: 0, target: 'enemy', keywords: ['innate'], effects: [] } as CardDef);
  c.cards.set('t_disc', { id: 't_disc', name: 't', type: 'skill', rarity: 'special', cost: 1, target: 'none', tags: ['t_disc'], effects: [] } as CardDef);
  const potionId = [...c.potions.keys()][0];
  type Snap = { ehp: number; hp: number; maxHp: number; block: number; energy: number; hand: number; exhaust: number; discard: number; gold: number; plasma: number; slots: number; st: Record<string, number> };
  const snap = (cb: Combat): Snap => ({ ehp: cb.enemies[0].hp, hp: cb.player.hp, maxHp: cb.player.maxHp, block: cb.player.block, energy: cb.energy, hand: cb.hand.length, exhaust: cb.exhaustPile.length, discard: cb.discard.length, gold: cb.runDelta.gold, plasma: cb.orbs.filter(o => o.id === 'plasma').length, slots: cb.orbSlots, st: { ...cb.player.statuses } });
  // [effect, check(cb, before, how)] — `card` is 1 when a card left the hand (evoke / trigger)
  type How = 'passive' | 'evoke' | 'trigger';
  const CASES: Record<string, [Record<string, unknown>, (cb: Combat, b: Snap, how: How) => unknown[]]> = {
    damage: [{ op: 'damage', amount: 5, kind: 'raw' }, (cb, b) => [cb.enemies[0].hp, b.ehp - 5]],
    block: [{ op: 'block', amount: 4, raw: true }, (cb, b) => [cb.player.block, b.block + 4]],
    multiplyBlock: [{ op: 'multiplyBlock', factor: 2 }, (cb, b) => [cb.player.block, b.block * 2]],
    heal: [{ op: 'heal', amount: 3 }, (cb, b) => [cb.player.hp, b.hp + 3]],
    loseHp: [{ op: 'loseHp', amount: 2 }, (cb, b) => [cb.player.hp, b.hp - 2]],
    applyStatus: [{ op: 'applyStatus', status: 'vulnerable', stacks: 2 }, cb => [cb.enemies[0].statuses.vulnerable, 2]],
    removeStatus: [{ op: 'removeStatus', status: 'weak', to: 'self' }, cb => [cb.player.statuses.weak ?? 0, 0]],
    removeDebuffs: [{ op: 'removeDebuffs' }, cb => [[cb.player.statuses.weak ?? 0, cb.player.statuses.strength], [0, 2]]],
    multiplyStatus: [{ op: 'multiplyStatus', status: 'strength', factor: 2 }, cb => [cb.player.statuses.strength, 4]],
    draw: [{ op: 'draw', count: 1 }, (cb, b, h) => [cb.hand.length, b.hand - (h === 'passive' ? 0 : 1) + 1]],
    addCard: [{ op: 'addCard', card: 'knife', pile: 'hand' }, cb => [cb.hand.filter(x => x.id === 'knife').length, 1]],
    moveCards: [{ op: 'moveCards', from: 'hand', dest: 'exhaust', select: 'choose', count: 1 }, (cb, b) => [cb.exhaustPile.length, b.exhaust + 1]],
    upgradeCards: [{ op: 'upgradeCards', pile: 'hand', select: 'all' }, cb => [cb.hand.every(x => x.up || !c.cards.get(x.id)?.upgrade), true]],
    modifyCost: [{ op: 'modifyCost', which: 'handAll', mode: 'set', value: 0, duration: 'turn' }, cb => [cb.hand.every(x => cb.costOf(x) === 0 || cb.costOf(x) === null), true]],
    cardVar: [{ op: 'cardVar', name: 'n', add: 1 }, (cb, _b, h) => [cb.discard.find(x => x.id === 't_noop')?.vars?.n ?? 0, h === 'trigger' ? 1 : 0]],
    replayCard: [{ op: 'replayCard' }, () => [true, true]],
    // plays a strike from the hand when there is one (the hand is random here)
    playCard: [{ op: 'playCard', select: 'random', count: 1, filter: 'attack' }, cb => [cb.discard.filter(x => x.id === 'strike').length, [...cb.hand, ...cb.discard].some(x => x.id === 'strike') ? 1 : 0]],
    addKeyword: [{ op: 'addKeyword', keyword: 'retain', which: 'handAll' }, cb => [cb.hand.every(x => cb.view(x).keywords?.includes('retain')), true]],
    discover: [{ op: 'discover', tag: 't_disc', options: 3 }, cb => [cb.hand.filter(x => x.id === 't_disc').length, 1]],
    gainEnergy: [{ op: 'gainEnergy', amount: 1 }, (cb, b) => [cb.energy, b.energy + 1]],
    gainPotion: [{ op: 'gainPotion', potion: potionId }, cb => [cb.potions.includes(potionId), true]],
    gainGold: [{ op: 'gainGold', amount: 5 }, (cb, b) => [cb.runDelta.gold, b.gold + 5]],
    gainMaxHp: [{ op: 'gainMaxHp', amount: 2 }, (cb, b) => [[cb.player.maxHp, cb.player.hp], [b.maxHp + 2, b.hp + 2]]],
    channel: [{ op: 'channel', orb: 'plasma' }, (cb, b) => [orbIds(cb).filter(x => x === 'plasma').length, b.plasma + 1]],
    evoke: [{ op: 'evoke', orb: 'plasma' }, (cb, b) => [[orbIds(cb).filter(x => x === 'plasma').length, cb.energy], [b.plasma - 1, b.energy + 2]]],
    orbPassive: [{ op: 'orbPassive', which: 'all', orb: 'plasma' }, (cb, b) => [cb.energy, b.energy + 1]],
    orbSlots: [{ op: 'orbSlots', amount: 1 }, (cb, b) => [cb.orbSlots, b.slots + 1]],
    orbVar: [{ op: 'orbVar', name: 'n', add: 3 }, cb => [(cb as unknown as { lastTestOrb: { vars?: Record<string, number> } }).lastTestOrb.vars?.n, 3]],
    removeOrb: [{ op: 'removeOrb', orb: 'plasma' }, (cb, b) => [[orbIds(cb).filter(x => x === 'plasma').length, cb.energy], [b.plasma - 1, b.energy]]],
    forEach: [{ op: 'forEach', effects: [{ op: 'damage', amount: 3, kind: 'raw', to: 'target' }] }, (cb, b) => [cb.enemies[0].hp, b.ehp - 3]],
    repeat: [{ op: 'repeat', times: 2, effects: [{ op: 'block', amount: 1, raw: true }] }, (cb, b) => [cb.player.block, b.block + 2]],
    summon: [{ op: 'summon', enemy: 'dummy' }, cb => [cb.enemies.length, 2]],
    if: [{ op: 'if', cond: 'orbs.slots > 0 && orbs.plasma == 1', then: [{ op: 'block', amount: 1, raw: true }], else: [{ op: 'loseHp', amount: 9 }] }, (cb, b) => [cb.player.block, b.block + 1]],
    lifesteal: [{ op: 'lifesteal', amount: 4 }, (cb, b) => [[cb.enemies[0].hp, cb.player.hp], [b.ehp - 4, b.hp + 4]]],
    execute: [{ op: 'execute', amount: 3 }, (cb, b) => [cb.enemies[0].hp, b.ehp - 3]],
    enterWrath: [{ op: 'enterWrath' }, cb => [cb.player.statuses.wrath, 1]],
    enterCalm: [{ op: 'enterCalm' }, cb => [cb.player.statuses.calm, 1]],
    enterDivinity: [{ op: 'enterDivinity' }, (cb, b) => [[cb.player.statuses.divinity, cb.energy], [1, b.energy + 3]]],
    exitStance: [{ op: 'exitStance' }, cb => [cb.player.statuses.wrath ?? 0, 0]],
    mantra: [{ op: 'mantra', amount: 3 }, cb => [cb.player.statuses.mantra, 3]],
    // scry: the player picks when evoked by a card (test picks 2, plus the played card); otherwise only status/curse cards go
    scry: [{ op: 'scry', count: 2 }, (cb, b, h) => [cb.discard.length, b.discard + (h === 'evoke' ? 3 : h === 'trigger' ? 1 : 0)]],
    discardThenDraw: [{ op: 'discardThenDraw', count: 1 }, (cb, b, h) => [[cb.hand.length, cb.discard.length], h === 'passive' ? [b.hand, b.discard + 1] : [b.hand - 1, b.discard + 2]]],
  };
  const missing = Object.keys(EFFECTS).filter(op => !CASES[op]);
  expect('すべての効果にオーブのテストがある', missing, []);
  let ran = 0;
  for (const [op, [eff, check]] of Object.entries(CASES)) {
    for (const how of ['passive', 'evoke', 'trigger'] as How[]) {
      c.orbs.set('t_orb', how === 'passive' ? { id: 't_orb', name: 't', desc: '', passive: [eff as never] } : how === 'evoke' ? { id: 't_orb', name: 't', desc: '', evoke: [eff as never] } : { id: 't_orb', name: 't', desc: '', triggers: [{ on: 'cardPlayed', effects: [eff as never] }] });
      const cb = orbBattle(['t_evoke', 't_noop', 'strike', 'defend', 'strike', 'defend', 'strike', 'defend'], { slots: 4 });
      cb.player.statuses = { weak: 2, strength: 2, ...(op === 'exitStance' ? { wrath: 1 } : {}) };
      cb.player.block = 3;
      drain(cb.channelOrb('plasma'));
      drain(cb.channelOrb('t_orb'));
      (cb as unknown as { lastTestOrb: unknown }).lastTestOrb = cb.orbs.find(o => o.id === 't_orb');
      const b = snap(cb);
      try {
        if (how === 'passive') fireEv(cb, 'turnEnd');
        else {
          play(cb, how === 'evoke' ? 't_evoke' : 't_noop');
          if (cb.choice) cb.choose(cb.choice.cards.slice(0, cb.choice.max).map(x => x.uid));
        }
        const [got, want] = check(cb, b, how);
        expect(`オーブの${how === 'passive' ? '通常効果' : how === 'evoke' ? '発動' : 'トリガー'}で ${op}`, got, want);
        ran++;
      } catch (err) { expect(`オーブの${how}で ${op} が止まらない`, String(err), ''); }
    }
  }
  c.orbs.delete('t_orb'); c.cards.delete('t_evoke'); c.cards.delete('t_noop'); c.cards.delete('t_disc');
  expect('オーブ×全効果のテスト数', ran, Object.keys(CASES).length * 3);
}
{ // choices: an evoke from a card asks the player; the same effect in an end-of-turn passive is decided automatically
  c.orbs.set('t_orb', { id: 't_orb', name: 't', desc: '', passive: [{ op: 'moveCards', from: 'hand', dest: 'exhaust', select: 'choose', count: 1 }], evoke: [{ op: 'moveCards', from: 'hand', dest: 'exhaust', select: 'choose', count: 1 }] });
  c.cards.set('t_evoke', { id: 't_evoke', name: 't', type: 'skill', rarity: 'special', cost: 0, target: 'self', keywords: ['innate'], effects: [{ op: 'evoke', orb: 't_orb' }] } as CardDef);
  const cb = orbBattle(['t_evoke', 'strike', 'defend', 'strike', 'defend', 'strike']);
  drain(cb.channelOrb('t_orb'));
  play(cb, 't_evoke');
  expect('カードからの発動はプレイヤーが選ぶ', !!cb.choice, true);
  cb.choose([cb.choice!.cards[0].uid]);
  drain(cb.channelOrb('t_orb'));
  fireEv(cb, 'turnEnd');
  expect('ターン終了の通常効果は自動で選ぶ', [cb.choice, cb.exhaustPile.length], [null, 2]);
  c.orbs.delete('t_orb'); c.cards.delete('t_evoke');
}

/* ----- ascension ----- */
{
  const lv = c.rules.ascension?.levels ?? [];
  const saved = c.rules.ascension;
  c.rules.ascension = { levels: [
    { name: 'a1', rules: { map: { weights: { elite: 99 } } } },
    { name: 'a2', enemyHp: { normal: 110 }, enemyDamage: { normal: 110 } },
    { name: 'a3', enemyHp: { normal: 110 } },
    { name: 'a4', maxHp: -5, startHp: 50, startCards: ['wound'], rules: { potions: { slots: 1 } } },
    { name: 'a5', actHealPercent: 50, shopPrice: 120, upgradedChance: 50, rules: { unknownRamp: false } },
  ] };
  const base = c.rules.map.weights.elite;
  expect('アセンション: ルール差分は元の rules を変えない', [rulesOf(c, 1).map.weights.elite, c.rules.map.weights.elite, rulesOf(c, 0) === c.rules], [99, base, true]);
  expect('アセンション: 倍率は掛け算で重なる', Math.round(ascMods(c, 3).enemyHp.normal * 100), 121);
  expect('アセンション: レベルは上限で止まる', ascMods(c, 99).level, 5);
  const ch = c.characters.get(char)!;
  const r0 = newRun(c, char, 7), r4 = newRun(c, char, 7, 4);
  expect('アセンション: 開始時の最大HP・HP・呪い・ポーション枠', [r4.asc, r4.maxHp, r4.hp, r4.deck.length - r0.deck.length, r4.deck.at(-1)!.id, r4.potions!.length],
    [4, ch.hp - 5, Math.round((ch.hp - 5) * 0.5), 1, 'wound', 1]);
  expect('アセンション0は今までどおり', [r0.asc, r0.maxHp, r0.hp], [undefined, ch.hp, ch.hp]);
  const fight = (asc: number, pool: 'normal' | 'elite') => { const cb = new Combat(c, { charId: char, hp: 70, maxHp: 70, deck: [], relics: [], enemies: ['dummy'], seeds: { battle: 1, ai: 1 }, asc, pool }); cb.start(); return cb; };
  const n2 = fight(2, 'normal'), e2 = fight(2, 'elite');
  expect('アセンション: 通常敵のHPと攻撃', [n2.enemies[0].maxHp, n2.intentInfo(n2.enemies[0])?.damage], [110, 11]);
  expect('アセンション: 別の pool には効かない', [e2.enemies[0].maxHp, e2.intentInfo(e2.enemies[0])?.damage], [100, 10]);
  expect('アセンション: 式の asc', n2.exprVars({ source: n2.player, vars: {} }).asc, 2);
  const r5 = newRun(c, char, 7, 5);
  expect('アセンション: ショップ価格', shopPrice(c, r5, 100), 120);
  expect('アセンション: 強化済みカードの確率は幕の設定にも掛かる', [ascMods(c, 5).upgradedChance, ascMods(c, 4).upgradedChance], [0.5, 1]);
  // our own run rules ("?" ramp etc.) read the run's ascension rules too
  r5.unknownBonus = { battle: 50 };
  expect('アセンション: ？マスの重みもアセンションのルールを読む', unknownWeights(c, r5).find(([k]) => k === 'battle')?.[1], c.rules.unknown?.battle);
  r5.hp = r5.maxHp - 40; const before = r5.hp;
  startAct(c, r5, 1);
  const pct = (c.rules.acts?.[1]?.healPercent ?? 100) * 0.5;
  expect('アセンション: 幕間の回復', r5.hp - before, Math.ceil(40 * pct / 100));
  c.rules.ascension = saved;
  expect('基本パックのアセンションのカードがある', lv.flatMap(l => l.startCards ?? []).every(id => c.cards.has(id)), true);
  // the curse cannot be removed or transformed, in the shop or by events
  const rb = newRun(c, char, 7, 6);
  const bane = rb.deck.find(x => x.id === 'ascenders_bane')!;
  expect('除去不可: 削除・変化の候補に出ない', [choiceCandidates(c, rb, { op: 'remove', count: 1, prompt: '', from: 'event' }).some(x => x.uid === bane.uid), choiceCandidates(c, rb, { op: 'transform', count: 1, prompt: '', from: 'event' }).some(x => x.uid === bane.uid)], [false, false]);
  const rs = newRun(c, char, 7, 6); rs.deck = rs.deck.filter(x => x.id === 'ascenders_bane'); rs.gold = 999; rs.shop = makeShop(c, rs, new Rng(1));
  expect('除去不可: 外せるカードが無ければショップの削除は始まらない', startRemoval(c, rs), { ok: false, reason: 'empty' });
  // score: +5% per level
  const s0 = newRun(c, char, 7), s4 = newRun(c, char, 7, 4);
  s0.stats.floors = s4.stats.floors = 10; s0.stats.kills = s4.stats.kills = 8; s0.gold = s4.gold;
  expect('スコア: アセンション1につき5%増える', runScore(c, s4), Math.round(runScore(c, s0) * 1.2));
}

/* ----- css ----- */
{
  expect('説明つきのひな形はルールどおり', lintCss(cssStarter('t')).length, 0);
  const bad = lintCss('.t-button { width: 10px; }\n@import url("https://x/y.css");\n[data-bind="hand"] .card { border-radius: 2px; }');
  expect('CSSのルール: 大きさ・外部ファイル', bad.map(i => [i.line, i.rule]), [[1, 'layout'], [2, 'external']]);
}

// every card's text must render during combat too (text params such as a choice prompt are not expressions)
{
  const cb = battle(['strike']);
  const broken: string[] = [];
  for (const d of c.cards.values()) {
    for (const def of [d, { ...d, ...(d.upgrade ?? {}) }]) {
      try { describeCard(c, def, cb, cb.enemies[0]); } catch (e) { broken.push(`${d.id}: ${(e as Error).message}`); }
    }
  }
  expect('戦闘中に全カードの説明文が作れる', broken, []);
  const t = describeCard(c, c.cards.get('ae_aldhelm_prayer')!, cb).map(l => l.map(p => p.t).join('')).join(' / ');
  expect('案内文つきのカードの説明文', t, '捨て札のアタックを1枚選んで手札に戻す / 光の剣を1枚手札に加える');
}
// no card text, in or out of combat, upgraded or enchanted, shows "?", "{…}" or a variable name ("self.block", "target.hp <= 0")
{
  const cb = battle(['strike']);
  const leak = /[?？{}]|[A-Za-z_$][\w$]*[._][\w$]+|==|>=|<=|&&|\|\||undefined|NaN/;
  const txt = (l: { t: string }[][]) => l.map(x => x.map(p => p.t).join('')).join(' / ');
  const bad: string[] = [];
  for (const d of c.cards.values()) for (const up of [false, true]) for (const ench of [undefined, ...Object.keys(c.rules.enchantments ?? {})]) {
    if (up && !d.upgrade) continue;
    const def = cardView(c, { id: d.id, up, ench });
    for (const s of [txt(describeCard(c, def)), txt(describeCard(c, def, cb, cb.enemies[0])), txt(describeCard(c, def, cb))]) if (leak.test(s)) { bad.push(`${d.id}${up ? '+' : ''}${ench ? `(${ench})` : ''}: ${s}`); break; }
  }
  expect('説明文に「?」や変数名が出ない', bad.slice(0, 5), []);
  const line = (id: string, o: { ench?: string } = {}) => txt(describeCard(c, cardView(c, { id, up: false, ...o })));
  expect('戦闘の外: 式の数値は基本の値（暴走）', line('rampage').split(' / ')[0], '8ダメージを与える');
  expect('戦闘の外: 全部が変数の数値は書かない（体当たり）', line('body_slam'), 'ブロック値と同じダメージを与える');
  if (c.rules.enchantments?.overclock) expect('エンチャントしても手書きの説明は残る', line('feed', { ench: 'overclock' }).includes('これで倒すと'), true);
  if (c.rules.enchantments?.overclock) expect('用語の説明にエンチャント', glossary(c, cardView(c, { id: 'strike', up: false, ench: 'overclock' }))[0]?.name, c.rules.enchantments.overclock.name);
  const inst: CardInst = { uid: 999, id: 'rampage', up: false, vars: { growth: 10 } };
  const cb2 = battle(['rampage']); cb2.player.statuses.strength = 2;
  expect('戦闘中: 式の数値にカードの変数と筋力が乗る（暴走）', txt(describeCard(c, cardView(c, inst), cb2, cb2.enemies[0], inst)).split(' / ')[0], '20ダメージを与える');
}

/* ----- Slay the Spire-like run rules ----- */
{
  // the start event (Neow): one option of each kind, plus the boss-relic swap
  const run = newRun(c, char, 11);
  expect('冒険は起動シーケンスから始まる', [run.phase, run.event?.id], ['event', 'ev_boot']);
  expect('起動シーケンスは種類ごとに1つ＋交換', eventOptions(c, run).length, 4);
  const swap = eventOptions(c, run).find(o => o.option.label.includes('最初の礼装'))!;
  const starter = run.relics.find(r => c.relics.get(r)?.rarity === 'starter');
  chooseEventOption(c, run, swap.index, false);
  expect('初期レリックを失いボスのレリックを得る', [run.relics.includes(starter!), run.relics.some(r => c.relics.get(r)?.rarity === 'boss')], [false, true]);
  leaveEvent(run);
  expect('イベントの後はマップ', run.phase, 'map');
  expect('? マスの出るイベントに開始専用は出ない', [...Array(30)].some(() => pickEvent(c, run, new Rng(Math.random() * 1e9 >>> 0))?.startOnly), false);
}
{
  // the boss is chosen with the map and fought at the boss node
  const run = newRun(c, char, 21); leaveEvent(run);
  const boss = run.map.bossEncounter;
  expect('ボスはマップと一緒に決まる', c.encounters.get(boss ?? '')?.pool, 'boss');
  run.at = { floor: run.map.floors.length - 1, col: run.map.floors[run.map.floors.length - 1].findIndex(Boolean) };
  enterNode(c, run, run.map.boss);
  expect('ボスのマスでは予告どおりのボス', run.encounter, boss);
  const seen = new Set([...Array(40)].map((_, i) => newRun(c, char, 100 + i).map.bossEncounter));
  expect('第1幕のボスは複数から選ばれる', seen.size >= 2, true);
}
{
  // rare-card pity
  const w = withRareOffset({ common: 60, uncommon: 37, rare: 3 }, -5);
  expect('レアの補正: 負ならレアが0まで下がる', [w.rare, w.common], [0, 63]);
  const w2 = withRareOffset({ common: 60, uncommon: 37, rare: 3 }, 10);
  expect('レアの補正: 正ならコモンから移る', [w2.rare, w2.common, w2.uncommon], [13, 50, 37]);
  const run = newRun(c, char, 31); leaveEvent(run);
  expect('補正は -5 から', run.rareOffset, -5);
}
{
  // "?" rooms: missed outcomes ramp up, a hit resets
  const run = newRun(c, char, 41); leaveEvent(run);
  const w0 = Object.fromEntries(unknownWeights(c, run));
  expect('? マスの最初の重み', [w0.battle, w0.shop, w0.treasure, w0.event], [10, 3, 2, 85]);
  run.unknownBonus = { battle: 10, shop: 3, treasure: 2 };
  const w1 = Object.fromEntries(unknownWeights(c, run));
  expect('外れが続くと上がり、イベントは残り', [w1.battle, w1.shop, w1.treasure, w1.event], [20, 6, 4, 70]);
}
{
  // relic rarity: rarity first, then a relic of that rarity
  const run = newRun(c, char, 51); leaveEvent(run);
  const n: Record<string, number> = {};
  const rng = new Rng(5);
  for (let i = 0; i < 3000; i++) { const id = pickRelic(c, run, rng)!; const r = c.relics.get(id)!.rarity; n[r] = (n[r] ?? 0) + 1; }
  expect('レリックのレア度は設定の比に近い（レア 17%前後）', Math.abs(n.rare / 3000 - 0.17) < 0.03, true);
}
{
  // treasure chests
  const run = newRun(c, char, 61); leaveEvent(run);
  const t = run.map.floors.flat().find(x => x?.type === 'treasure')!;
  run.at = { floor: t.floor - 1, col: t.col };
  enterNode(c, run, t);
  expect('宝箱には大きさがある', ['small', 'medium', 'large'].includes(run.pending?.chest ?? ''), true);
  expect('宝箱のレリック', !!run.pending?.relic, true);
}
{
  // enchantments
  const inst: CardInst = { uid: 9001, id: 'strike', up: false };
  const base = cardView(c, inst);
  const en = cardView(c, { ...inst, ench: 'overclock' });
  expect('過負荷: 効果が前後に増える', [en.effects.length, en.effects[0].op, en.effects[en.effects.length - 1].op], [base.effects.length + 2, 'loseHp', 'damage']);
  const lw = cardView(c, { ...inst, ench: 'lightweight' });
  expect('軽量化: コスト-1と廃棄', [lw.cost, lw.keywords?.includes('exhaust')], [Math.max(0, (base.cost as number) - 1), true]);
  expect('アタック用はスキルに付かない', canEnchant(c, { uid: 1, id: 'defend', up: false }, 'overclock'), false);
  const cb = new Combat(c, { charId: char, hp: 70, maxHp: 70, deck: [{ ...inst, ench: 'overclock' }], relics: [], enemies: ['dummy'], seeds: { battle: 1, ai: 1 } });
  cb.start();
  const hp = cb.enemies[0].hp; play(cb, 'strike');
  expect('過負荷の打撃: HP2を失い追加4ダメージ', [cb.player.hp, hp - cb.enemies[0].hp], [68, (base.effects[0].amount as number) + 4]);
  const run = newRun(c, char, 71); leaveEvent(run);
  const ctx = makeCtx(c, run, 'event', false);
  runRunEffects(ctx, [{ op: 'enchantCards', ench: 'resident', count: 1 }]);
  expect('イベントでカードにエンチャント', run.deck.filter(x => x.ench === 'resident').length, 1);
}
{
  // rest-site actions from relics
  const run = newRun(c, char, 81); leaveEvent(run);
  const fromRules = new Set((c.rules.rest.actions ?? []).map(a => a.id));
  const fromRelics = () => restActions(c, run).map(a => a.id).filter(id => !fromRules.has(id));
  expect('レリックが無ければ追加の行動は無い', fromRelics().length, 0);
  run.relics.push('training_log');
  const hp = run.maxHp;
  expect('訓練ログで「鍛錬する」', fromRelics(), ['train']);
  doRestAction(c, run, 'train', false);
  expect('鍛錬で最大HP+3', run.maxHp, hp + 3);
}

{
  // keys (Slay the Spire): an act that needs relics (ActDef.when), a fixed map (map.layout), key elite / chest / rest action
  const R = c.rules;
  const saved = { acts: R.acts, keys: R.keys, rest: R.rest };
  const enc = (pool: string) => [...c.encounters.values()].find(e => e.pool === pool)!.id;
  c.relics.set('__key_a', { id: '__key_a', name: 'A', rarity: 'special', desc: '' });
  c.relics.set('__key_b', { id: '__key_b', name: 'B', rarity: 'special', desc: '' });
  c.relics.set('__key_c', { id: '__key_c', name: 'C', rarity: 'special', desc: '' });
  R.acts = [{ name: '1' }, { name: '2', when: 'relic.__key_a == 1 && relic.__key_b == 1 && relic.__key_c == 1', map: { layout: ['rest', 'shop', { type: 'elite', encounter: enc('elite') }] } }];
  R.keys = { elite: { relic: '__key_a', buffs: [{ strength: 5 }] }, treasure: '__key_b' };
  R.rest = { ...R.rest, actions: [{ id: '__forge', label: 'f', when: 'relic.__key_c == 0', effects: [{ op: 'gainRelic', relic: '__key_c' }] }] };
  // key elite: one elite of the map carries the key; its enemies start buffed; beating it adds the key to the reward
  let run = newRun(c, char, 1);
  for (let s = 2; s < 60 && !run.map.floors.flat().some(n => n?.type === 'elite'); s++) run = newRun(c, char, s);
  leaveEvent(run);
  const keyed = run.map.floors.flat().filter(n => n?.key);
  expect('鍵を持つエリートは地図に1つ', [keyed.length, keyed[0]?.type, keyed[0]?.key, keyed[0]?.keyBuff], [1, 'elite', '__key_a', { strength: 5 }]);
  run.at = { floor: keyed[0]!.floor, col: keyed[0]!.col }; run.encounter = enc('elite'); run.phase = 'battle';
  const cb = startCombat(c, run); cb.start();
  const own = c.enemies.get(cb.enemies[0].def)!.statuses?.strength ?? 0;
  expect('鍵を持つエリートは強化されている', cb.enemies[0].statuses.strength, own + 5);
  cb.enemies.forEach(e => { e.hp = 0; e.alive = false; }); (cb as unknown as { phase: string }).phase = 'won';
  finishCombat(c, run, cb);
  expect('鍵は報酬に追加される', [run.pending?.keyRelic, !!run.pending?.relic], ['__key_a', true]);
  takeKeyRelic(c, run);
  expect('鍵を取る', [run.relics.includes('__key_a'), run.pending?.relicTaken ?? false], [true, false]);
  leaveNode(run, c);
  expect('鍵を持っていれば地図に鍵のエリートは出ない', generateMap(c, new Rng(5), 0, undefined, R, run.relics).floors.flat().some(n => n?.key), false);
  // chest: the key in place of the chest's relic
  run.at = null; enterNode(c, run, { floor: 0, col: 0, type: 'treasure', next: [], x: 0.5 });
  const chestRelic = run.pending?.relic;
  expect('宝箱に鍵も入っている', [run.pending?.altRelic, !!chestRelic], ['__key_b', true]);
  takeAltRelic(c, run); takeRelic(c, run);
  expect('鍵を取ると宝箱のレリックは取れない', [run.relics.includes('__key_b'), run.relics.includes(chestRelic!)], [true, false]);
  leaveNode(run, c);
  // rest action
  expect('休憩で鍵を得る行動', restActions(c, run).map(a => a.id), ['__forge']);
  doRestAction(c, run, '__forge', false);
  expect('休憩で鍵を得た・次からは出ない', [run.relics.includes('__key_c'), restActions(c, run).length], [true, 0]);
  // the act's boss: without every key the run ends here, with them the next act opens on a fixed map
  const bossWin = (r: typeof run) => {
    r.at = { floor: r.map.floors.length, col: r.map.boss.col }; r.encounter = enc('boss'); r.phase = 'battle';
    const b = startCombat(c, r); b.start(); b.enemies.forEach(e => { e.hp = 0; e.alive = false; }); (b as unknown as { phase: string }).phase = 'won';
    finishCombat(c, r, b);
  };
  const noKeys = newRun(c, char, 3); leaveEvent(noKeys); noKeys.relics.push('__key_a', '__key_b');
  bossWin(noKeys);
  expect('鍵が揃わなければ第1幕のボスでクリア', noKeys.phase, 'won');
  bossWin(run);
  expect('鍵が揃えば次の幕へ', [run.phase, run.pending?.nextAct], ['reward', true]);
  leaveNode(run, c); leaveEvent(run);
  expect('決まった地図: 1本道', run.map.floors.map(row => row.filter(Boolean).map(n => n!.type).join()), ['rest', 'shop', 'elite']);
  enterNode(c, run, run.map.floors[0].find(Boolean)!); leaveNode(run, c);
  enterNode(c, run, run.map.floors[1].find(Boolean)!); leaveNode(run, c);
  enterNode(c, run, run.map.floors[2].find(Boolean)!);
  expect('決まった地図: 遭遇も決まっている', run.encounter, enc('elite'));
  Object.assign(R, saved);
  if (!saved.keys) delete R.keys;
  for (const k of ['__key_a', '__key_b', '__key_c']) c.relics.delete(k);
}

{
  // Combat.clone (simulator lookahead): independent, and replays identically for every character's real deck
  for (const ch of c.characters.keys()) {
    const run = newRun(c, ch, 91);
    const mk = (headless: boolean) => {
      const cb = new Combat(c, { charId: ch, hp: run.hp, maxHp: run.maxHp, deck: run.deck, relics: run.relics, enemies: ['dummy', 'dummy'], seeds: { battle: 5, ai: 6 } });
      cb.headless = headless; cb.start(); return cb;
    };
    // play the first playable card each step, end the turn when nothing is playable; answer choices with the first cards
    const step = (cb: Combat) => {
      const i = cb.hand.findIndex(x => cb.canPlay(x));
      if (i >= 0) cb.play(i, cb.enemies.find(e => e.alive)?.uid); else cb.endTurn();
      while (cb.choice) cb.choose(cb.choice.cards.slice(0, cb.choice.max).map(x => x.uid));
    };
    const state = (cb: Combat) => JSON.stringify([cb.snapshot(), cb.rng.state, cb.ai.state, cb.tally, cb.relics]);
    const a = mk(false);
    for (let k = 0; k < 7 && !a.over; k++) step(a);
    const b = a.clone();
    expect(`${ch}: 複製は元と同じ状態`, state(b), state(a));
    for (let k = 0; k < 30 && !a.over; k++) { step(a); step(b); }
    expect(`${ch}: 複製と元に同じ手を打つと同じ結果`, state(b), state(a));
    const before = state(a);
    const d = a.clone(); for (let k = 0; k < 10 && !d.over; k++) step(d);
    expect(`${ch}: 複製を動かしても元は変わらない`, state(a), before);
    const h = mk(true); h.eventLog = [];
    const s = mk(false);
    for (let k = 0; k < 40 && !s.over; k++) { step(s); step(h); }
    expect(`${ch}: headless でも同じ結果`, state(h), state(s));
    expect(`${ch}: headless は画面用のフレームを返さない`, h.endTurn().length, 0);
    expect(`${ch}: headless でもイベントは記録できる`, h.eventLog.length > 0, true);
  }
  const cb = battle(['strike']);
  (cb as unknown as { pending: unknown }).pending = { req: {}, gen: null };
  let threw = false; try { cb.clone(); } catch { threw = true; }
  expect('選択待ちの戦闘は複製できない', threw, true);
}

/* ----- cards in hand: handModifiers, tags; forEach; status max; enemies.attacking ----- */
{
  const card = (d: Partial<CardDef> & { id: string }) => c.cards.set(d.id, { name: d.id, type: 'skill', rarity: 'special', cost: 0, target: 'none', effects: [], ...d } as CardDef);
  card({ id: '__shield', tags: ['armor'], keywords: ['retain'], handModifiers: [{ stat: 'attackTaken', op: 'add', value: -2 }], upgrade: { handModifiers: [{ stat: 'attackTaken', op: 'add', value: -3 }] } });
  card({ id: '__spear', tags: ['armor'], keywords: ['retain'], handModifiers: [{ stat: 'attackDealt', op: 'add', value: 3 }] });
  card({ id: '__helm', tags: ['armor'], keywords: ['retain'], handModifiers: [{ stat: 'drawPerTurn', op: 'add', value: 1 }] });
  card({ id: '__contest', type: 'attack', target: 'enemy', effects: [{ op: 'damage', amount: '6 + hand.tag.armor * 5' }] });
  card({ id: '__drop_armor', effects: [{ op: 'moveCards', from: 'hand', dest: 'exhaust', select: 'all', tag: 'armor' }] });
  card({ id: '__volley', type: 'attack', target: 'all_enemies', effects: [{ op: 'forEach', effects: [{ op: 'damage', amount: 1, times: 'target.__lock' }, { op: 'removeStatus', status: '__lock', to: 'target' }] }] });
  card({ id: '__retreat', effects: [{ op: 'block', amount: 'enemies.attacking * 4' }] });
  c.statuses.set('__lock', { id: '__lock', name: '照準', kind: 'buff', stacking: 'intensity', desc: '', max: 12 });

  { const cb = battle(['__shield', 'defend']); cb.endTurn(); expect('手札の盾: 受ける攻撃-2', cb.player.hp, 70 - 8); }
  { const cb = battle(['__shield+', 'defend']); cb.endTurn(); expect('強化した盾: 受ける攻撃-3', cb.player.hp, 70 - 7); }
  { const cb = battle(['__spear', 'strike']); play(cb, 'strike'); expect('手札の槍: 攻撃+3', cb.enemies[0].hp, 100 - 9); }
  { const cb = battle(['__spear', 'strike', '__drop_armor']); play(cb, 'strike'); const hp = cb.enemies[0].hp; play(cb, '__drop_armor'); expect('タグで絞って廃棄', cb.exhaustPile.map(x => x.id), ['__spear']); expect('廃棄後は補正なし', hp, 91); }
  { const cb = battle(['__shield', '__spear', '__contest']); play(cb, '__contest'); expect('hand.tag.armor で威力が伸びる', cb.enemies[0].hp, 100 - (6 + 10 + 3)); }
  {
    const deck = ['__helm', ...Array(9).fill('defend')];
    const cb = battle(deck);
    const h0 = cb.hand.length;
    cb.endTurn();
    expect('手札の兜: 引く枚数+1（保留の兜＋6枚）', [h0, cb.hand.length], [5, 7]);
  }
  {
    const deck: CardInst[] = ['__volley'].map(id => ({ uid: uid++, id, up: false }));
    const cb = new Combat(c, { charId: char, hp: 70, maxHp: 70, deck, relics: [], enemies: ['dummy', 'dummy'], seeds: { battle: 1, ai: 1 } });
    cb.start();
    cb.enemies[0].statuses = { __lock: 2 }; cb.enemies[1].statuses = { __lock: 3 };
    play(cb, '__volley');
    expect('一人ずつ: 敵ごとに照準の数だけ当たる', cb.enemies.map(e => e.hp), [98, 97]);
    expect('一人ずつ: 照準を消費', cb.enemies.map(e => e.statuses.__lock ?? 0), [0, 0]);
  }
  { const cb = battle(['strike']); cb.addStatus(cb.enemies[0], '__lock', 20); expect('状態の上限 12', cb.enemies[0].statuses.__lock, 12); cb.addStatus(cb.enemies[0], '__lock', 1); expect('上限で止まる', cb.enemies[0].statuses.__lock, 12); }
  { const cb = battle(['__retreat']); play(cb, '__retreat'); expect('enemies.attacking: 攻撃予定の敵の数', cb.player.block, 4); }
  { const cb = battle(['__retreat']); cb.enemies[0].intent = 'wait'; play(cb, '__retreat'); expect('攻撃予定でなければ0', cb.player.block, 0); }
  for (const id of ['__shield', '__spear', '__helm', '__contest', '__drop_armor', '__volley', '__retreat']) c.cards.delete(id);
  c.statuses.delete('__lock');
}

/* ----- Odysseus (fate): lock, stealth / ambush, Achilles' arms in hand ----- */
if (c.characters.has('odysseus')) {
  const od = (hand: string[], enemies = 1) => {
    const deck: CardInst[] = hand.map(id => ({ uid: uid++, id: id.replace('+', ''), up: id.endsWith('+') }));
    const cb = new Combat(c, { charId: 'odysseus', hp: 70, maxHp: 70, deck, relics: [], enemies: Array(enemies).fill('dummy'), seeds: { battle: 1, ai: 1 } });
    cb.start();
    return cb;
  };
  const playOn = (cb: Combat, id: string, i = 0) => { const k = cb.hand.findIndex(x => x.id === id); if (k < 0) throw new Error(`${id} が手札にない`); cb.play(k, cb.enemies[i].uid); };
  const armorsInHand = (cb: Combat) => cb.hand.filter(x => c.cards.get(x.id)?.tags?.includes('armor')).length;
  {
    const cb = od(['od_multilock', 'od_pierce']);
    playOn(cb, 'od_multilock'); playOn(cb, 'od_pierce');
    expect('オデュ: 射通しは照準1つにつき3', cb.enemies[0].hp, 94);
    expect('オデュ: 照準を消費して射抜いた数を数える', [cb.enemies[0].statuses.od_lock ?? 0, cb.player.statuses.od_shots], [0, 2]);
  }
  { const cb = od(['od_strike']); cb.addStatus(cb.enemies[0], 'od_lock', 30); expect('オデュ: 照準は12まで', cb.enemies[0].statuses.od_lock, 12); }
  {
    const cb = new Combat(c, { charId: 'odysseus', hp: 70, maxHp: 70, deck: [{ uid: uid++, id: 'od_strike', up: false }], relics: ['iphitos_bow'], enemies: ['dummy', 'dummy'], seeds: { battle: 1, ai: 1 } });
    cb.start();
    expect('オデュ: イピトスの弓で戦闘開始時に敵全体へ照準2', cb.enemies.map(e => e.statuses.od_lock), [2, 2]);
  }
  { const cb = od(['od_strike']); cb.addStatus(cb.enemies[0], 'od_lock', 2); cb.endTurn(); expect('オデュ: 照準2では敵の攻撃は減らない（10）', cb.player.hp, 60); }
  { const cb = od(['od_strike']); cb.addStatus(cb.enemies[0], 'od_lock', 3); cb.endTurn(); expect('オデュ: 照準3で敵の攻撃−2（8）', cb.player.hp, 62); }
  { const cb = od(['od_strike']); cb.addStatus(cb.enemies[0], 'od_lock', 6); cb.endTurn(); expect('オデュ: 照準6で敵の攻撃(10−2)×0.75（6）', cb.player.hp, 64); }
  {
    const cb = od(['od_strike']); cb.addStatus(cb.enemies[0], 'od_lock', 8); cb.gainBlock(cb.enemies[0], 10, true);
    const a = cb.enemies[0].block; cb.enemies[0].block = 0; cb.addStatus(cb.enemies[0], 'od_lock', 1); cb.gainBlock(cb.enemies[0], 10, true);
    expect('オデュ: 照準9以上で敵の得るブロックが半分', [a, cb.enemies[0].block], [10, 5]);
  }
  {
    const cb = od(['od_knee_shot', 'od_knee_shot']); cb.addStatus(cb.enemies[0], 'od_lock', 6); cb.energy = 9; playOn(cb, 'od_knee_shot');
    expect('オデュ: 膝を射抜く 照準6で筋力を3＋2失わせる', cb.enemies[0].statuses.strength, -5);
  }
  {
    const cb = od(['od_wine', 'od_scylla']); cb.addStatus(cb.enemies[0], 'od_lock', 3); cb.energy = 9; playOn(cb, 'od_wine'); playOn(cb, 'od_scylla');
    expect('オデュ: 葡萄酒 照準3で筋力−3、スキュラの矢 弱体2', [cb.enemies[0].statuses.strength, cb.enemies[0].statuses.weak], [-3, 2]);
  }
  {
    const cb = od(['od_siren'], 2); cb.addStatus(cb.enemies[0], 'od_lock', 6); playOn(cb, 'od_siren');
    expect('オデュ: セイレーンの歌 敵ごとの照準で伸びる（照準6は−5、照準0は−3）', [cb.enemies[0].statuses.strength, cb.enemies[1].statuses.strength], [-5, -3]);
  }
  {
    const cb = od(['od_spear', 'od_armor', 'od_shield', 'od_helm']); cb.energy = 9;
    for (const id of ['od_spear', 'od_armor', 'od_shield', 'od_helm']) playOn(cb, id);
    const s = cb.player.statuses;
    expect('オデュ: 武具を使うと筋力1・敏捷1・鉄の意志2・細工は流々1が残る', [s.strength, s.dexterity, s.metallicize, s.od_scheme], [1, 1, 2, 1]);
  }
  {
    const cb = od(['od_horse_shadow', 'od_strike', 'od_strike']);
    playOn(cb, 'od_horse_shadow');
    expect('オデュ: 木馬の影は手札を1枚選んで保留する', cb.choice?.cards.length, 2);
    const kept = cb.choice!.cards[0].uid; cb.choose([kept]);
    expect('オデュ: 隠蔽中はアタック不可', cb.canPlay(cb.hand.find(x => x.id === 'od_strike')!), false);
    cb.player.block = 0; cb.endTurn();
    expect('オデュ: 選んだ札は次のターンも手札に残る', cb.hand.some(x => x.uid === kept), true);
    expect('オデュ: 隠蔽中は受ける攻撃が半分', cb.player.hp, 65);
    expect('オデュ: 隠蔽が解けて奇襲', [cb.player.statuses.od_stealth ?? 0, cb.player.statuses.od_ambush], [0, 1]);
    playOn(cb, 'od_strike');
    expect('オデュ: 奇襲で1.5倍、使うと消える', [cb.enemies[0].hp, cb.player.statuses.od_ambush ?? 0], [91, 0]);
  }
  {
    const cb = od(['od_shield', 'od_horse_shadow']);
    playOn(cb, 'od_horse_shadow'); if (cb.choice) cb.choose([cb.choice.cards[0].uid]); cb.player.block = 0; cb.endTurn();
    expect('オデュ: 武具を持つと隠蔽が効かない（盾の-2だけ）', cb.player.hp, 62);
    expect('オデュ: 武具は保留', cb.hand.some(x => x.id === 'od_shield'), true);
  }
  {
    const cb = od(['od_spear', 'od_armor', 'od_raise_shield']);
    playOn(cb, 'od_raise_shield');
    expect('オデュ: 3つ目の武具で手放す選択', !!cb.choice, true);
    cb.choose([cb.choice!.cards[0].uid]);
    expect('オデュ: 武具は手札に2つまで', [armorsInHand(cb), cb.exhaustPile.length], [2, 1]);
  }
  { const cb = od(['od_spear']); cb.endTurn(); expect('オデュ: 手札の槍がターン終了時に4ダメージ', cb.enemies[0].hp, 96); }
  {
    const cb = od(['od_penelope', 'od_strike'], 2);
    cb.enemies[0].statuses.od_lock = 2; cb.enemies[1].statuses.od_lock = 3;
    playOn(cb, 'od_penelope');
    expect('オデュ: 一矢は敵ごとに照準の数だけ4ダメージ', cb.enemies.map(e => 100 - e.hp), [8, 12]);
    expect('オデュ: 一矢は使うたびに+1', cb.discard.find(x => x.id === 'od_penelope')?.vars?.bonus, 1);
  }
  for (const id of ['od_pierce', 'od_volley', 'od_penelope']) {
    const cb = od([id], 2);
    for (const e of cb.enemies) e.statuses.od_lock = 3;
    cb.enemies[0].hp = 1;
    playOn(cb, id);
    const second = id === 'od_pierce' ? [100, 3] : [id === 'od_volley' ? 91 : 88, 0];
    expect(`オデュ: ${id} で倒しても別の敵の照準はただ消えない`, [cb.enemies[1].hp, cb.enemies[1].statuses.od_lock ?? 0], second);
  }
  {
    const cb = od(['od_emerge', 'od_strike'], 2);
    cb.player.statuses.od_stealth = 1; cb.player.statuses.od_troy = 1;
    playOn(cb, 'od_emerge');
    expect('オデュ: 木馬から出ると奇襲、供物で照準3と脆弱1', [cb.player.statuses.od_ambush, cb.enemies.map(e => [e.statuses.od_lock, e.statuses.vulnerable])], [1, [[3, 1], [3, 1]]]);
  }
  const toHand = (cb: Combat, id: string) => { if (cb.hand.some(x => x.id === id)) return; const k = cb.drawPile.findIndex(x => x.id === id); cb.drawPile.push(cb.hand.pop()!); cb.hand.push(cb.drawPile.splice(k, 1)[0]); };
  { const cb = od(['od_emerge', ...Array(7).fill('od_strike')]); toHand(cb, 'od_emerge'); playOn(cb, 'od_emerge'); expect('オデュ: 木馬から出るは隠蔽中でなければ引かない', cb.hand.length, 4); }
  { const cb = od(['od_emerge', ...Array(7).fill('od_strike')]); toHand(cb, 'od_emerge'); cb.player.statuses.od_stealth = 1; playOn(cb, 'od_emerge'); expect('オデュ: 木馬から出るは隠蔽を消したときだけ1枚引く', cb.hand.length, 5); }
  { const cb = od(['od_scout', ...Array(7).fill('od_strike')]); toHand(cb, 'od_scout'); playOn(cb, 'od_scout'); if (cb.choice) cb.choose([]); const now = cb.hand.length; cb.endTurn(); expect('オデュ: 斥候はその場で引かず、次のターンに1枚多く引く', [now, cb.hand.length], [4, 6]); }
  {
    const cb = od(['od_comrades', 'od_strike']);
    cb.energy = 4; playOn(cb, 'od_comrades');
    expect('オデュ: 戦友で武具4つ・上限なし', armorsInHand(cb), 4);
    playOn(cb, 'od_strike');
    expect('オデュ: 4つそろうと神性でアタック+3', cb.enemies[0].hp, 91);
  }
  {
    const cb = od(['od_take_spear', 'od_take_spear', 'od_strike']);
    playOn(cb, 'od_take_spear'); playOn(cb, 'od_take_spear');
    expect('オデュ: 槍を取れは8ダメージ、槍は1本だけ', [cb.enemies[0].hp, cb.hand.filter(x => x.id === 'od_spear').length], [84, 1]);
  }
  {
    const cb = od(['od_take_spear', 'od_take_spear', 'od_strike']);
    playOn(cb, 'od_take_spear'); playOn(cb, 'od_spear'); playOn(cb, 'od_take_spear');
    expect('オデュ: 使った槍は呼び直せない', cb.hand.some(x => x.id === 'od_spear'), false);
  }
  {
    const cb = od(['od_reunion', 'od_strike']);
    cb.exhaustPile.push({ uid: 9001, id: 'od_strike', up: false }, { uid: 9002, id: 'od_spear', up: false });
    playOn(cb, 'od_reunion');
    expect('オデュ: 鎧との再会は武具だけを選べる', cb.choice?.cards.map(x => x.id), ['od_spear']);
  }
  {
    const cb = od(['od_take_spear', 'od_comrades', 'od_strike']);
    cb.energy = 9; playOn(cb, 'od_take_spear'); playOn(cb, 'od_spear'); playOn(cb, 'od_comrades');
    expect('オデュ: 戦友は使った武具も戻し、重複させない', cb.hand.filter(x => c.cards.get(x.id)?.tags?.includes('armor')).map(x => x.id).sort(), ['od_armor', 'od_helm', 'od_shield', 'od_spear']);
  }
}

/* ----- Aethelstan (fate): light swords ----- */
if (c.characters.has('aethelstan')) {
  const ae = (hand: string[]) => {
    const deck: CardInst[] = hand.map(id => ({ uid: uid++, id: id.replace('+', ''), up: id.endsWith('+') }));
    const cb = new Combat(c, { charId: 'aethelstan', hp: 75, maxHp: 75, deck, relics: [], enemies: ['dummy'], seeds: { battle: 1, ai: 1 } });
    cb.start();
    return cb;
  };
  const playOn = (cb: Combat, id: string) => { const k = cb.hand.findIndex(x => x.id === id); if (k < 0) throw new Error(`${id} が手札にない`); cb.play(k, cb.enemies[0].uid); };
  {
    const cb = ae(['ae_dragon_scale', 'light_sword', 'ae_defend']);
    cb.player.statuses.realm_blessing = 1;
    playOn(cb, 'ae_dragon_scale'); cb.player.block = 0; playOn(cb, 'light_sword');
    expect('エゼル: 王国の祝福で光の剣が最新の紋章（竜）の常時効果を起こす', [cb.player.block, cb.enemies[0].hp], [3, 96]);
  }
  {
    const cb = ae(['ae_converge', 'light_sword', 'light_sword']);
    playOn(cb, 'ae_converge');
    expect('エゼル: 光剣の集束は光の剣1本につき7（加えた1本を含む）', [cb.enemies[0].hp, cb.hand.filter(x => x.id === 'light_sword').length, cb.exhaustPile.filter(x => x.id === 'light_sword').length], [79, 0, 3]);
  }
}

/* ----- Connla (fate): geis of the name, mind's eye ----- */
if (c.characters.has('connla')) {
  const cn = (hand: string[]) => {
    const deck: CardInst[] = hand.map(id => ({ uid: uid++, id: id.replace('+', ''), up: id.endsWith('+') }));
    const cb = new Combat(c, { charId: 'connla', hp: 72, maxHp: 72, deck, relics: [], enemies: ['dummy'], seeds: { battle: 1, ai: 1 } });
    cb.start();
    return cb;
  };
  const playOn = (cb: Combat, id: string) => { const k = cb.hand.findIndex(x => x.id === id); if (k < 0) throw new Error(`${id} が手札にない`); cb.play(k, cb.enemies[0].uid); };
  { const cb = cn(['cn_geis_name', 'cn_geis_name', 'cn_defend']); playOn(cb, 'cn_geis_name'); playOn(cb, 'cn_geis_name'); playOn(cb, 'cn_defend'); expect('コンラ: 名を名乗らぬ誓約1枚ごとにブロック−1', [cb.player.block, cb.player.statuses.strength], [3, 4]); }
  {
    const cb = cn(['cn_geis_name', 'cn_geis_name', 'cn_geis_path', 'cn_geis_challenge', 'cn_duel']); cb.energy = 20;
    playOn(cb, 'cn_geis_name'); playOn(cb, 'cn_geis_name');
    const p = cb.player, turn = () => [cb.applyMods(p, 'drawPerTurn', 5), cb.applyMods(p, 'energyPerTurn', 3)];
    expect('コンラ: 同じ誓約を重ねても誓約は1、引く枚数+1', [p.statuses.geis, ...turn()], [1, 6, 3]);
    playOn(cb, 'cn_geis_path'); expect('コンラ: 誓約2でエネルギー+1（引く枚数は道を変えぬ誓約の分も増える）', [p.statuses.geis, ...turn()], [2, 7, 4]);
    playOn(cb, 'cn_geis_challenge'); expect('コンラ: 誓約3で筋力と敏捷+1', [p.statuses.geis, p.statuses.strength, p.statuses.dexterity], [3, 5, 1]);
    cb.enemies[0].hp = cb.enemies[0].maxHp = 999; const en = cb.energy; playOn(cb, 'cn_duel'); expect('コンラ: 父との決闘は攻撃後に誓約の数だけエネルギーを得る', cb.energy, en - 3 + 3);
  }
  {
    const cb = cn(['cn_geis_bind']); playOn(cb, 'cn_geis_bind'); const shown = cb.pending!.req.cards; cb.choose([shown[0].uid]);
    expect('コンラ: ゲッシュを結ぶは誓約3枚から選び、そのターンはコスト0', [shown.map(x => x.id).sort(), cb.hand.length, cb.costOf(cb.hand[0])], [['cn_geis_challenge', 'cn_geis_name', 'cn_geis_path'], 1, 0]);
  }
  {
    const cb = cn(['cn_weak_point', 'cn_juggle', 'cn_strike', 'cn_defend', 'cn_bronze_boat']); cb.energy = 20;
    playOn(cb, 'cn_weak_point'); playOn(cb, 'cn_juggle');
    const req = cb.pending!.req.cards; cb.choose(req.filter(x => x.id !== 'cn_bronze_boat').map(x => x.uid));
    expect('コンラ: 弱点を突くは捨てるたびに4ダメージ', cb.enemies[0].hp, 92);
    playOn(cb, 'cn_bronze_boat'); expect('コンラ: 青銅船は（2＋捨てた2枚）ダメージを3回', cb.enemies[0].hp, 80);
  }
  { const cb = cn(['cn_bronze_boat', 'cn_strike']); cb.endTurn(); playOn(cb, 'cn_bronze_boat'); expect('コンラ: ターン終了時に捨てられた分は青銅船に数えない', cb.enemies[0].hp, 94); }
  for (const [id, want] of [['cn_bronze_boat', 85], ['cn_bronze_boat+', 79]] as const) { const cb = cn([id]); cb.tally.discardsThisCombat = 3; playOn(cb, 'cn_bronze_boat'); expect(`コンラ: ${id} は3枚捨てていれば ${(100 - want) / 3}×3`, cb.enemies[0].hp, want); }
  { const cb = cn(['cn_shadow_sword', 'cn_strike', 'cn_strike']); playOn(cb, 'cn_shadow_sword'); cb.choose([cb.pending!.req.cards[0].uid]); expect('コンラ: 影の国の剣技は9ダメージと手札1枚捨て（引かない）', [cb.enemies[0].hp, cb.hand.length], [91, 1]); }
  for (const [id, want] of [['cn_geis_challenge', [3, 3]], ['cn_geis_challenge+', [5, 2]]] as const) { const cb = cn([id]); playOn(cb, 'cn_geis_challenge'); const p = cb.player; expect(`コンラ: ${id} の攻撃の増え方と受けるダメージの増え方`, [p.statuses.geis_challenge, cb.applyMods(p, 'attackTaken', 0)], [...want]); }
  {
    const cb = cn(['cn_false_eye']);
    expect('コンラ: テストの敵は攻撃してくる', cb.exprVars({ source: cb.player, vars: {} })['enemies.attacking'], 1);
    playOn(cb, 'cn_false_eye');
    expect('コンラ: 心眼（偽）は攻撃してくる敵がいれば次の守り+3', [cb.player.block, cb.player.statuses.next_block], [5, 8]);
  }
}

/* ----- Raikou (fate): douji_sync stages ----- */
if (c.characters.has('raikou')) {
  const rk = (hand: string[], enemies = 1, seed = 1) => {
    const deck: CardInst[] = hand.map(id => ({ uid: uid++, id: id.replace('+', ''), up: id.endsWith('+') }));
    const cb = new Combat(c, { charId: 'raikou', hp: 80, maxHp: 80, deck, relics: ['mumei_itto'], enemies: Array(enemies).fill('dummy'), seeds: { battle: seed, ai: 1 } });
    cb.start();
    return cb;
  };
  const playOn = (cb: Combat, id: string, i = 0) => { const k = cb.hand.findIndex(x => x.id === id); if (k < 0) throw new Error(`${id} が手札にない`); cb.play(k, cb.enemies[i].uid); };
  { const cb = rk(['rk_defend']); playOn(cb, 'rk_defend'); expect('頼光: 同調2以下はブロック+3', cb.player.block, 8); }
  {
    const cb = rk(['rk_gorei']); playOn(cb, 'rk_gorei');
    const shown = cb.pending!.req.cards; cb.choose([shown.find(x => x.id === 'rk_kintoki')!.uid]);
    expect('頼光: 号令はブロックを得て、四天王4枚から選んだ1枚を手札に加える', [cb.player.block, shown.map(x => x.id).sort(), cb.hand.map(x => x.id)], [6, ['rk_kintoki', 'rk_sadamitsu', 'rk_suetake', 'rk_tsuna'], ['rk_kintoki']]);
  }
  { const cb = rk(['rk_step_in'], 2); playOn(cb, 'rk_step_in'); expect('頼光: 踏み込みは雷気を得てから攻撃し、その攻撃で放つ', [cb.enemies.map(e => e.hp), cb.player.statuses.thunder_charge ?? 0], [[91, 97], 0]); }
  { const cb = rk(['rk_thunder_step']); playOn(cb, 'rk_thunder_step'); expect('頼光: 雷歩は雷気だけを得る', [cb.player.statuses.thunder_charge, cb.player.statuses.douji_sync ?? 0], [3, 0]); }
  { const cb = rk(['rk_defend']); cb.player.statuses.douji_sync = 3; playOn(cb, 'rk_defend'); expect('頼光: 同調3ではブロック補正なし', cb.player.block, 5); }
  {
    let stray = 0, strayMugen = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const a = rk(['rk_strike'], 2, seed); a.player.statuses.douji_sync = 5; playOn(a, 'rk_strike', 1); if (a.enemies[0].hp < 100) stray++;
      const b = rk(['rk_strike'], 2, seed); b.player.statuses.douji_sync = 5; b.player.statuses.mugen_buren = 1; playOn(b, 'rk_strike', 1); if (b.enemies[0].hp < 100) strayMugen++;
    }
    expect('頼光: 同調5以上は対象がランダム、無窮の武練で防げる', [stray > 0, strayMugen], [true, 0]);
  }
  { const cb = rk(['rk_strike']); cb.player.statuses.douji_sync = 7; cb.endTurn(); expect('頼光: 同調7以上はターン終了時に同調+1', cb.player.statuses.douji_sync, 8); }
  {
    const cb = rk(['rk_strike']); cb.player.statuses.douji_sync = 9; cb.addStatus(cb.player, 'douji_sync', 1);
    expect('頼光: 同調10で暴走（敵全体に同調×2、HP−15、同調3）', [cb.enemies[0].hp, cb.player.hp, cb.player.statuses.douji_sync], [80, 65, 3]);
  }
  { const cb = rk(['rk_odachi']); playOn(cb, 'rk_odachi'); expect('頼光: 童子切の攻撃で同調+1', [cb.enemies[0].hp, cb.player.statuses.douji_sync], [86, 1]); }
  { const cb = rk(['rk_seimei_charm']); cb.player.statuses.douji_sync = 8; playOn(cb, 'rk_seimei_charm'); expect('頼光: 同調7以上は晴明の符の下げ幅が半分', cb.player.statuses.douji_sync, 6); }
  { const cb = rk(['rk_strike']); cb.player.statuses.third_eye = 7; cb.endTurn(); expect('頼光: 同調7未満では第三の眼は働かない', cb.player.statuses.thunder_charge ?? 0, 0); }
  const energy = (cb: Combat) => { cb.energy = 20; return cb; };
  { const cb = energy(rk(['rk_shiden'], 2)); cb.player.statuses.thunder_charge = 5; playOn(cb, 'rk_shiden'); expect('頼光: 紫電は先に雷気を放ち、攻撃後に得た雷気2は残る', [cb.enemies.map(e => e.hp), cb.player.statuses.thunder_charge, cb.player.statuses.douji_sync ?? 0], [[91, 91], 2, 0]); }
  { const cb = energy(rk(['rk_thunderclap'])); playOn(cb, 'rk_thunderclap'); expect('頼光: 雷撃は攻撃後に雷気1が残る', [cb.enemies[0].hp, cb.player.statuses.thunder_charge], [96, 1]); }
  { const cb = energy(rk(['rk_bolt_armor', 'rk_strike', 'rk_defend'])); playOn(cb, 'rk_bolt_armor'); cb.player.statuses.thunder_charge = 5; playOn(cb, 'rk_strike'); expect('頼光: 帯電は雷気を半分（切り捨て）残す', [cb.enemies[0].hp, cb.player.statuses.thunder_charge], [89, 2]); }
  { const cb = energy(rk(['rk_bolt_armor', 'rk_strike'])); playOn(cb, 'rk_bolt_armor'); cb.player.statuses.thunder_charge = 1; playOn(cb, 'rk_strike'); expect('頼光: 帯電でも雷気1は残らない', cb.player.statuses.thunder_charge ?? 0, 0); }
  { const cb = energy(rk(['rk_shitenno', 'rk_shitenno_bond', 'rk_tenmou'], 2)); playOn(cb, 'rk_shitenno_bond'); playOn(cb, 'rk_shitenno'); playOn(cb, 'rk_tsuna'); playOn(cb, 'rk_suetake'); expect('頼光: 四天王の絆は四天王のカードだけに働く', [cb.enemies.map(e => e.hp), cb.player.block, cb.player.statuses.shitenno_count], [[88, 96], 4, 2]); playOn(cb, 'rk_tenmou', 1); expect('頼光: 天綱恢々の最後は1＋（使った2回＋このカードの4回）×4', [96 - cb.enemies[1].hp, cb.player.statuses.shitenno_count], [24 + 25, 6]); }
  { const cb = energy(rk(['rk_purify'])); cb.player.statuses.douji_sync = 2; playOn(cb, 'rk_purify'); const cd = energy(rk(['rk_purify'])); cd.player.statuses.douji_sync = 3; playOn(cd, 'rk_purify'); expect('頼光: 祓い清めは同調2以下のときだけ気迫3', [cb.player.statuses.vigor ?? 0, cd.player.statuses.vigor ?? 0], [3, 0]); }
  { const cb = energy(rk(['rk_raijin'])); playOn(cb, 'rk_raijin'); cb.endTurn(); expect('頼光: 雷神の化身はターン開始時に雷気3', cb.player.statuses.thunder_charge, 3); }
}

/* ----- Tiberius (fate): stockpile, tax, retained cards; engine: card.held, playCard, addKeyword, discover, gold, buffs, if.status ----- */
if (c.characters.has('tiberius')) {
  const tb = (hand: string[], o: { relics?: string[]; enemies?: number; gold?: number } = {}) => {
    const deck: CardInst[] = hand.map(id => ({ uid: uid++, id: id.replace('+', ''), up: id.endsWith('+') }));
    const cb = new Combat(c, { charId: 'tiberius', hp: 68, maxHp: 68, deck, relics: o.relics ?? [], enemies: Array(o.enemies ?? 1).fill('dummy'), seeds: { battle: 1, ai: 1 }, gold: o.gold });
    cb.start();
    return cb;
  };
  const playOn = (cb: Combat, id: string, i = 0) => { const k = cb.hand.findIndex(x => x.id === id); if (k < 0) throw new Error(`${id} が手札にない`); cb.play(k, cb.enemies[i].uid); };
  const stock = (cb: Combat) => cb.player.statuses.tib_stock ?? 0;
  { const cb = tb(['tib_strike'], { relics: ['tib_aerarium'] }); playOn(cb, 'tib_strike'); cb.endTurn(); expect('ティベ: 国庫で戦闘開始時の5と余ったエネルギー2の4で備蓄9に', stock(cb), 9); }
  { const cb = tb(['tib_ledger', 'tib_hold_line', 'tib_strike'], { enemies: 2 }); cb.addStatus(cb.player, 'tib_miser', 2); cb.endTurn(); expect('ティベ: 吝嗇家は保留した2枚につき2ダメージずつ、備蓄は増えない', [200 - cb.enemies[0].hp - cb.enemies[1].hp, stock(cb)], [4, 0]); }
  { const cb = tb(['tib_letters', 'tib_ledger', 'tib_hold_line', 'tib_strike']); playOn(cb, 'tib_letters'); expect('ティベ: 山積みの書簡は6＋保留カード2枚×2', cb.enemies[0].hp, 90); }
  { const cb = tb(['tib_finish', 'tib_hold_line', 'tib_tomorrow', 'tib_strike']); playOn(cb, 'tib_finish'); expect('ティベ: 一気に片付けるは保留カード2枚で備蓄2、2枚とも使う', [stock(cb), cb.hand.map(x => x.id), cb.player.block], [2, ['tib_strike'], 14]); }
  { const cb = tb(['tib_strike']); cb.addStatus(cb.enemies[0], 'tib_tax', 3); cb.addStatus(cb.player, 'tib_stock', 5); cb.endTurn(); expect('ティベ: 備蓄5以上なら搾取は減らない', [cb.enemies[0].statuses.tib_tax ?? 0, 100 - cb.enemies[0].hp], [3, 3]); }
  { const cb = tb(['tib_strike']); cb.addStatus(cb.enemies[0], 'tib_tax', 3); cb.endTurn(); expect('ティベ: 備蓄5未満なら搾取が1減る', cb.enemies[0].statuses.tib_tax ?? 0, 2); }
  { const cb = tb(['tib_strike']); cb.addStatus(cb.player, 'tib_treasury', 1); cb.endTurn(); expect('ティベ: 国庫の運用でターン開始時に備蓄1', stock(cb), 1); }
  { const cb = tb(['tib_strike'], { relics: ['tib_aerarium'] }); cb.addStatus(cb.player, 'tib_stock', 30); expect('ティベ: 備蓄は10まで', stock(cb), 10); cb.addStatus(cb.player, 'tib_despot', 1); cb.addStatus(cb.player, 'tib_stock', 5); expect('ティベ: 専制君主で上限なし', stock(cb), 15); }
  {
    const cb = tb(['tib_expense', 'tib_strike']);
    expect('ティベ: 必要経費は備蓄2未満では使えない', cb.canPlay(cb.hand.find(x => x.id === 'tib_expense')!), false);
    cb.addStatus(cb.player, 'tib_stock', 3); playOn(cb, 'tib_expense');
    expect('ティベ: 必要経費で備蓄−2・エネルギー+1', [stock(cb), cb.energy], [1, 4]);
  }
  {
    const cb = tb(['tib_tomorrow']); cb.endTurn();
    expect('ティベ: 保留したターン数を数える', cb.hand[0]?.held, 1);
    playOn(cb, 'tib_tomorrow'); expect('ティベ: 明日やるは持ち越すたびに+3', cb.player.block, 8);
    expect('ティベ: 使うと数え直し', cb.discard[0]?.held, undefined);
  }
  {
    const cb = tb(['tib_strike', 'tib_defend']); cb.addStatus(cb.player, 'tib_recluse', 1); cb.addStatus(cb.player, 'tib_bother', 1); cb.endTurn();
    expect('ティベ: 隠遁で手札を捨てない／保留1枚ごとに備蓄', [cb.hand.length, stock(cb)], [2, 2]);
  }
  {
    const cb = tb(['tib_strike']); cb.addStatus(cb.enemies[0], 'tib_tax', 5); cb.endTurn();
    expect('ティベ: 搾取で敵のHP−5、量−1、備蓄+1', [cb.enemies[0].hp, cb.enemies[0].statuses.tib_tax, stock(cb)], [95, 4, 1]);
  }
  {
    const cb = tb(['tib_strike'], { enemies: 2 }); cb.addStatus(cb.player, 'tib_shepherd', 1);
    cb.addStatus(cb.enemies[0], 'tib_tax', 5); cb.addStatus(cb.enemies[1], 'tib_tax', 5); cb.endTurn();
    expect('ティベ: 良き羊飼い 搾取を持つ敵2体で備蓄+(1+1)×2', stock(cb), 4);
  }
  {
    const cb = tb(['tib_strike_now']); cb.addStatus(cb.player, 'tib_stock', 7); cb.energy = 2; playOn(cb, 'tib_strike_now');
    expect('ティベ: 攻め時だ (X2+備蓄7)×4、備蓄は半分（3）払って4残る', [cb.enemies[0].hp, stock(cb)], [100 - 36, 4]);
  }
  {
    const cb = tb(['tib_reserve']); cb.addStatus(cb.player, 'tib_stock', 5); playOn(cb, 'tib_reserve');
    expect('ティベ: 予備兵力 5＋備蓄5×2＋備蓄5以上の2、備蓄は半分（2）払って3残る', [cb.player.block, stock(cb)], [17, 3]);
  }
  { const cb = tb(['tib_defend']); cb.addStatus(cb.player, 'tib_stock', 4); playOn(cb, 'tib_defend'); expect('ティベ: 備蓄4ではブロックは増えない', cb.player.block, 5); }
  { const cb = tb(['tib_defend']); cb.addStatus(cb.player, 'tib_stock', 5); playOn(cb, 'tib_defend'); expect('ティベ: 備蓄5以上で得るブロック+2', cb.player.block, 7); }
  { const cb = tb(['tib_strike']); cb.addStatus(cb.player, 'tib_stock', 9); playOn(cb, 'tib_strike'); expect('ティベ: 備蓄9では攻撃は増えない', cb.enemies[0].hp, 94); }
  { const cb = tb(['tib_strike']); cb.addStatus(cb.player, 'tib_stock', 10); playOn(cb, 'tib_strike'); expect('ティベ: 備蓄10以上で攻撃のダメージ+2', cb.enemies[0].hp, 92); }
  {
    const cb = tb(['tib_strike'], { enemies: 2 }); cb.addStatus(cb.enemies[0], 'tib_tax', 5); cb.addStatus(cb.enemies[0], 'tib_accused', 1);
    cb.loseHp(cb.enemies[0], 999);
    expect('ティベ: 告発された敵が倒れると搾取が他の敵へ', cb.enemies[1].statuses.tib_tax, 5);
  }
  { const cb = tb(['tib_senate']); cb.addStatus(cb.player, 'tib_fear', 2); playOn(cb, 'tib_senate'); expect('ティベ: 恐怖による支配は弱体のときだけ搾取（状態で絞るトリガー）', cb.enemies[0].statuses.tib_tax, 2); }
  {
    const cb = tb(['tib_frugal_edict', 'tib_strike', 'tib_strike', 'tib_strike']); cb.energy = 9;
    playOn(cb, 'tib_frugal_edict'); playOn(cb, 'tib_strike'); playOn(cb, 'tib_strike');
    expect('ティベ: 倹約令のあとは2枚まで', [stock(cb), cb.canPlay(cb.hand.find(x => x.id === 'tib_strike')!)], [4, false]);
  }
  {
    const cb = tb(['tib_approve', 'tib_pileup']); cb.endTurn();
    const e0 = cb.energy; playOn(cb, 'tib_approve');
    expect('ティベ: 決裁で保留カードを選ぶ', cb.choice?.cards.map(x => x.id), ['tib_pileup']);
    cb.choose([cb.choice!.cards[0].uid]);
    expect('ティベ: 決裁で積み上がる仕事（5+5）をコストなしで', [100 - cb.enemies[0].hp, e0 - cb.energy], [10, 0]);
  }
  {
    const cb = tb(['tib_finish', 'tib_pileup', 'tib_tomorrow', 'tib_strike', 'tib_strike', 'tib_strike']); cb.endTurn();
    playOn(cb, 'tib_finish');
    expect('ティベ: 一気に片付けるで保留カードをすべて使う', [100 - cb.enemies[0].hp, cb.player.block], [10, 8]);
  }
  {
    const cb = tb(['tib_postpone', 'tib_strike', 'tib_defend']); playOn(cb, 'tib_postpone');
    const pick = cb.choice!.cards.find(x => x.id === 'tib_strike')!; cb.choose([pick.uid]);
    cb.endTurn();
    expect('ティベ: 後回しで保留を付けたカードは手札に残る', cb.hand.some(x => x.uid === pick.uid), true);
    expect('ティベ: 付けた保留はカードの表示にも出る', cb.view(pick).keywords?.includes('retain'), true);
  }
  const toHand = (cb: Combat, id: string) => { if (cb.hand.some(x => x.id === id)) return; const k = cb.drawPile.findIndex(x => x.id === id); cb.drawPile.push(cb.hand.pop()!); cb.hand.push(cb.drawPile.splice(k, 1)[0]); };
  { const cb = tb(['tib_postpone', ...Array(7).fill('tib_strike')]); toHand(cb, 'tib_postpone'); playOn(cb, 'tib_postpone'); if (cb.choice) cb.choose([cb.choice.cards[0].uid]); expect('ティベ: 後回しはその場で引かない', cb.hand.length, 4); }
  { const cb = tb(['tib_paperwork', ...Array(7).fill('tib_strike')]); toHand(cb, 'tib_paperwork'); playOn(cb, 'tib_paperwork'); expect('ティベ: 書類の山は使うと廃棄', cb.exhaustPile.map(x => x.id), ['tib_paperwork']); }
  {
    const cb = tb(['tib_privilege']); playOn(cb, 'tib_privilege');
    expect('ティベ: 皇帝特権は3枚から選ぶ', cb.choice?.cards.length, 3);
    const pick = cb.choice!.cards[0]; cb.choose([pick.uid]);
    expect('ティベ: 選んだカードがコスト0で手札に', [cb.hand.some(x => x.uid === pick.uid), cb.costOf(pick)], [true, 0]);
  }
  { const cb = tb(['tib_hoard'], { gold: 300 }); playOn(cb, 'tib_hoard'); expect('ティベ: 所持金を式で読める（6+10）', cb.player.block, 16); }
  {
    const cb = tb(['tib_longinus']); cb.addStatus(cb.enemies[0], 'strength', 2); cb.enemies[0].block = 10; playOn(cb, 'tib_longinus');
    expect('ティベ: 強化状態の敵にはブロック無視で20', [cb.enemies[0].hp, cb.enemies[0].block], [80, 10]);
  }
  {
    const cb = tb(['tib_strike', 'tib_strike', 'tib_strike', 'tib_strike', 'tib_strike'], { relics: ['tib_capri'] }); cb.energy = 9;
    for (let i = 0; i < 4; i++) playOn(cb, 'tib_strike');
    expect('ティベ: カプリ島の別荘でエネルギー4、使えるのは4枚まで', cb.canPlay(cb.hand[0]), false);
  }
}

/* ----- result screen totals ----- */
{
  const at = (me: number, foe: number, block = 0) => ({ me: { hp: me, block }, enemies: [{ uid: 9, hp: foe }] });
  const play = (card: string, ...s: Parameters<typeof at>) => ({ k: 'play', uid: 1, card, ...at(...s) });
  const log = (entries: unknown[]) => ({ entries } as never);
  const setup = { hp: 50 };
  const won = { t: 'battle', result: 'won', turns: 3, setup, log: [{ k: 'turn', ...at(50, 30) }, play('a', 50, 24), play('a+', 50, 24, 12), { k: 'endTurn', ...at(43, 26) }, play('b*x', 43, 0)] };
  const clean = { t: 'battle', result: 'won', turns: 1, setup, log: [{ k: 'turn', ...at(50, 5) }, { k: 'potion', ...at(50, 5) }, play('a', 50, 0)] };
  expect('結果の集計: 強化や刻印の違いは同じカードに数え、途中でやめた戦闘は数えない',
    battleTotals(log([won, { t: 'step', goldChange: 20 }, { t: 'step', goldChange: -15 }, { t: 'battle', setup, log: [play('b', 10, 0)] }, { t: 'resume' }, clean])),
    { fights: 2, turns: 4, cards: 4, potions: 1, dealt: 37, taken: 7, unhurt: 1, block: 12, gold: 20, hit: { id: 'b', n: 26 }, top: { id: 'a', n: 3 } });
  expect('結果の集計: 途中からの記録では出さない', battleTotals(log([{ t: 'resume', partial: true }, won])), null);
}

/* ----- Ieyasu (fate): 天下・装備・木臼・戦闘続行 ----- */
{
  const ie = (hand: string[], o: { hp?: number; enemyStr?: number } = {}) => {
    const deck: CardInst[] = hand.map(id => ({ uid: uid++, id: id.replace('+', ''), up: id.endsWith('+') }));
    const cb = new Combat(c, { charId: 'ieyasu', hp: o.hp ?? 82, maxHp: 82, deck, relics: ['ie_usu'], enemies: ['dummy'], seeds: { battle: 1, ai: 1 } });
    cb.start();
    if (o.enemyStr) cb.enemies[0].statuses.strength = o.enemyStr;
    return cb;
  };
  const playOn = (cb: Combat, id: string) => { const k = cb.hand.findIndex(x => x.id === id); if (k < 0) throw new Error(`${id} が手札にない`); cb.play(k, cb.enemies[0].uid); };
  const txt = (l: { t: string }[][]) => l.map(x => x.map(p => p.t).join('')).join(' / ');
  { const cb = ie(['ie_strike']); expect('家康: 最初は通常装備で天下1', [cb.player.statuses.ie_normal, cb.player.statuses.ie_tenka], [1, 1]); }
  { const cb = ie(['ie_strike']); cb.player.statuses.ie_tenka = 10; playOn(cb, 'ie_strike'); expect('家康: 天下10でダメージ+1', cb.enemies[0].hp, 93); }
  { const cb = ie(['ie_strike']); cb.player.statuses.ie_tenka = 9; playOn(cb, 'ie_strike'); expect('家康: 天下9ではダメージは増えない（10ごとに1）', cb.enemies[0].hp, 94); }
  { const cb = ie(['ie_shogun']); cb.player.statuses.ie_tenka = 40; cb.energy = 3; playOn(cb, 'ie_shogun'); expect('家康: 天下は68まで', cb.player.statuses.ie_tenka, 68); }
  { const cb = ie(['ie_defend']); cb.player.statuses.ie_tenka = 5; playOn(cb, 'ie_defend'); expect('家康: 天下5でブロック+1', cb.player.block, 6); }
  {
    const cb = ie(['ie_to_seki']); cb.player.statuses.ie_tenka = 2;
    expect('家康: 天下2では関ヶ原へを使えない', cb.canPlay(cb.hand[0]), false);
    cb.player.statuses.ie_tenka = 3; playOn(cb, 'ie_to_seki');
    expect('家康: 関ヶ原装備に着替えると通常装備は消える', [cb.player.statuses.ie_seki, cb.player.statuses.ie_normal ?? 0], [1, 0]);
  }
  {
    const cb = ie(['ie_to_seki', 'ie_defend', 'ie_defend', 'ie_strike']); cb.player.statuses.ie_tenka = 3; cb.energy = 9;
    playOn(cb, 'ie_to_seki'); playOn(cb, 'ie_defend'); playOn(cb, 'ie_defend');
    const k = cb.hand.findIndex(x => x.id === 'ie_strike');
    expect('家康: 手札の4枚目のアタックは表示でも+3', txt(describeCard(c, c.cards.get('ie_strike')!, cb, cb.enemies[0], cb.hand[k])), '9ダメージを与える');
    playOn(cb, 'ie_strike');
    expect('家康: 関ヶ原装備で4枚目のアタックは+3', cb.enemies[0].hp, 91);
  }
  {
    const cb = ie(['ie_to_seki']); cb.player.statuses.ie_tenka = 3; playOn(cb, 'ie_to_seki');
    cb.player.statuses.ie_tenka = 2; cb.endTurn();
    expect('家康: 天下が足りなくなると通常装備に戻る', [cb.player.statuses.ie_seki ?? 0, cb.player.statuses.ie_normal], [0, 1]);
  }
  {
    const cb = ie(['ie_to_osaka', 'ie_strike', 'ie_defend', 'ie_defend', 'ie_defend']); cb.player.statuses.ie_tenka = 6; playOn(cb, 'ie_to_osaka'); playOn(cb, 'ie_strike');
    expect('家康: 大阪装備で攻撃が通ると脆弱1', cb.enemies[0].statuses.vulnerable, 1);
    cb.endTurn();
    expect('家康: 大阪装備はエネルギー+1（引く枚数は減らない。大阪へは廃棄で山札4枚）', [cb.energy, cb.hand.length, cb.exhaustPile.length], [4, 4, 1]);
  }
  {
    const cb = ie(['ie_geta', 'ie_defend', 'ie_defend']); playOn(cb, 'ie_defend'); playOn(cb, 'ie_defend');
    const k = cb.hand.findIndex(x => x.id === 'ie_geta');
    expect('家康: 下駄を履く前には表示でも自分を数える', txt(describeCard(c, c.cards.get('ie_geta')!, cb, cb.enemies[0], cb.hand[k])).startsWith('9ダメージ'), true);
    playOn(cb, 'ie_geta'); expect('家康: 下駄を履く前に（3枚目）で9ダメージ', cb.enemies[0].hp, 91);
  }
  {
    const cb = ie(['ie_strike'], { enemyStr: 14 }); cb.player.statuses.ie_tenka = 8; cb.endTurn();
    expect('家康: 1ターンに20失うと天下が0（次のターンの+1込みで1）', [cb.player.hp, cb.player.statuses.ie_tenka], [62, 1]);
  }
  {
    const cb = ie(['ie_strike'], { enemyStr: 13 }); cb.player.statuses.ie_tenka = 8; cb.endTurn();
    expect('家康: 19までなら天下はそのまま', [cb.player.hp, cb.player.statuses.ie_tenka], [63, 9]);
  }
  {
    const cb = ie(['ie_strike'], { hp: 5 }); cb.player.statuses.ie_ikun = 1; cb.endTurn();
    expect('家康: 東照公御遺訓でHP1で踏みとどまる', [cb.player.hp, cb.over, cb.player.statuses.ie_ikun ?? 0], [1, false, 0]);
  }
  {
    const cb = ie(['ie_henkei']); cb.player.statuses.ie_tenka = 6; cb.energy = 3; playOn(cb, 'ie_henkei');
    expect('家康: 変形は最後に通常装備に戻る', [cb.player.statuses.ie_normal, cb.player.statuses.ie_seki ?? 0, cb.player.statuses.ie_osaka ?? 0], [1, 0, 0]);
    expect('家康: 変形のダメージ（天下6で6×3と(14+大阪1)）', [cb.enemies[0].hp, cb.enemies[0].statuses.vulnerable], [100 - 18 - 15, 1]);
  }
  { const cb = ie(['ie_shogun']); cb.player.statuses.ie_tenka = 5; cb.energy = 3; playOn(cb, 'ie_shogun'); expect('家康: 征夷大将軍で天下2倍', cb.player.statuses.ie_tenka, 10); }
  { const cb = ie(['ie_onri']); cb.player.statuses.ie_tenka = 9; playOn(cb, 'ie_onri'); expect('家康: 厭離穢土は天下の半分×4（天下9→4払って16、天下補正なし）', [cb.enemies[0].hp, cb.player.statuses.ie_tenka], [100 - 16, 5]); }
}

/* ----- Vuk (fate): 昼と夜の3ターン周期 ----- */
{
  const setup = () => {
    const deck: CardInst[] = Array.from({ length: 10 }, () => ({ uid: uid++, id: 'vk_defend', up: false }));
    const cb = new Combat(c, { charId: 'vuk', hp: 700, maxHp: 700, deck, relics: ['vk_arm'], enemies: ['dummy'], seeds: { battle: 1, ai: 1 } });
    cb.start();
    return cb;
  };
  const use = (cb: Combat, id: string) => { cb.energy = 9; const inst = { uid: uid++, id, up: false }; cb.hand.push(inst); cb.play(cb.hand.indexOf(inst), cb.enemies[0].uid); };
  const st = (cb: Combat, id: string) => cb.player.statuses[id] ?? 0;
  const stance = (cb: Combat) => [st(cb, 'vk_knight'), st(cb, 'vk_wolf'), st(cb, 'vk_toki')];
  {
    const cb = setup();
    const seen: string[] = [];
    for (let i = 0; i < 8; i++) { seen.push(st(cb, 'vk_wolf') ? '夜' : '昼'); cb.endTurn(); }
    expect('ヴク: 昼3ターン・夜3ターンで入れ替わる', seen.join(''), '昼昼昼夜夜夜昼昼');
  }
  {
    const cb = setup(); cb.endTurn(); cb.endTurn(); const before = cb.enemies[0].hp; cb.endTurn();
    expect('ヴク: 変身で補正なしの4ダメージ', before - cb.enemies[0].hp, 4);
    const hp = cb.enemies[0].hp; use(cb, 'vk_strike'); expect('ヴク: 烈狼竜は攻撃+3', hp - cb.enemies[0].hp, 9);
    cb.player.block = 0; use(cb, 'vk_defend'); expect('ヴク: 烈狼竜はブロック-3', cb.player.block, 2);
    cb.endTurn(); cb.endTurn(); const n = cb.hand.length; cb.endTurn();
    expect('ヴク: 夜明けで黒騎士に戻り、1枚多く引く', [...stance(cb), cb.hand.length], [1, 0, 0, 6]);
  }
  { const cb = setup(); use(cb, 'vk_defend'); expect('ヴク: 黒騎士はブロック+2', cb.player.block, 7); }
  {
    const cb = setup(); use(cb, 'vk_conjuration'); use(cb, 'vk_conjuration'); expect('ヴク: 呪言2回で刻2', stance(cb), [1, 0, 2]);
    use(cb, 'vk_conjuration'); expect('ヴク: 3回目でターン中に変身', stance(cb), [0, 1, 0]);
    for (let i = 0; i < 3; i++) use(cb, 'vk_conjuration');
    expect('ヴク: さらに3回で昼に戻る', stance(cb), [1, 0, 0]);
    const hp = cb.enemies[0].hp; for (let i = 0; i < 3; i++) use(cb, 'vk_conjuration');
    expect('ヴク: 同じターンの再変身は、できるがダメージは出ない', [...stance(cb), hp - cb.enemies[0].hp], [0, 1, 0, 0]);
  }
}

/* ----- Vuk (fate): 報酬カード ----- */
{
  const setup = (enemy = 'dummy') => {
    const deck: CardInst[] = Array.from({ length: 20 }, () => ({ uid: uid++, id: 'vk_defend', up: false }));
    const cb = new Combat(c, { charId: 'vuk', hp: 500, maxHp: 700, deck, relics: ['vk_arm'], enemies: [enemy], seeds: { battle: 1, ai: 1 } });
    cb.start();
    for (const e of cb.enemies) e.hp = e.maxHp = 2000;
    return cb;
  };
  const use = (cb: Combat, id: string, up = false) => { cb.energy = 9; const inst = { uid: uid++, id, up }; cb.hand.push(inst); return cb.play(cb.hand.indexOf(inst), cb.enemies[0].uid); };
  const st = (cb: Combat, id: string) => cb.player.statuses[id] ?? 0;
  const night = (cb: Combat) => { for (let i = 0; i < 3; i++) use(cb, 'vk_conjuration'); };
  const lost = (cb: Combat, f: () => void) => { const h = cb.enemies[0].hp; f(); return h - cb.enemies[0].hp; };

  const ids = [...c.cards.values()].filter(d => d.pools?.includes('vuk') && d.rarity !== 'starter').map(d => d.id);
  expect('ヴク: 報酬カードは36枚', ids.length, 36);
  const stuck: string[] = [];
  for (const id of ids) for (const up of [false, true]) for (const wolf of [false, true]) {
    if ((id === 'vk_beacon' && wolf) || (id === 'vk_catastrophe' && !wolf)) continue;
    const cb = setup(); if (wolf) night(cb);
    const n = cb.hand.length; use(cb, id, up);
    if (cb.hand.some(x => x.id === id) && cb.hand.length > n) stuck.push(id);
  }
  expect('ヴク: 全カードを昼夜・強化の有無で使える', stuck, []);

  { const cb = setup(); expect('ヴク: 双狼牙は昼に2回', lost(cb, () => use(cb, 'vk_twin_fang')), 8); night(cb); expect('ヴク: 双狼牙は夜に3回', lost(cb, () => use(cb, 'vk_twin_fang')), 21); }
  { const cb = setup(); const sin = () => cb.enemies[0].statuses.vk_sin ?? 0;
    use(cb, 'vk_sin_brand'); expect('ヴク: 断罪を与えるアタックは上乗せも消費もしない', [lost(cb, () => use(cb, 'vk_sin_brand')), sin()], [6, 6]);
    cb.endTurn(); expect('ヴク: 断罪はターンをまたいで残る', sin(), 6);
    expect('ヴク: 次のアタックで一気に使い切る', [lost(cb, () => use(cb, 'vk_blitz')), sin()], [15, 0]);
    use(cb, 'vk_judgement'); expect('ヴク: 連続攻撃は最初の1回だけ増える', [lost(cb, () => use(cb, 'vk_rondo')), sin()], [15, 0]);
    use(cb, 'vk_judgement'); const n = cb.hand.length; use(cb, 'vk_karma'); expect('ヴク: 罪過連鎖は引いてから使い切る', [cb.hand.length - n, sin()], [1, 0]);
    use(cb, 'vk_judgement'); night(cb); expect('ヴク: 双貌覚醒は断罪を使わない', [lost(cb, () => use(cb, 'vk_janus')), sin()], [5, 3]); }
  { const cb = setup(); use(cb, 'vk_abyss'); for (let i = 0; i < 3; i++) cb.endTurn(); expect('ヴク: 深淵邪眼の断罪は溜まる', cb.enemies[0].statuses.vk_sin, 3); }
  { const cb = setup(); use(cb, 'vk_scale'); night(cb); cb.player.block = 0; use(cb, 'vk_mantle'); expect('ヴク: 竜鱗重装は夜でもブロックが減らない', cb.player.block, 8); }
  { const cb = setup(); use(cb, 'vk_lycan'); use(cb, 'vk_eclipse'); use(cb, 'vk_obsidian'); use(cb, 'vk_fate');
    const h = cb.player.hp; use(cb, 'vk_conjuration'); use(cb, 'vk_conjuration'); const n = cb.hand.length; cb.energy = 9;
    use(cb, 'vk_ragna'); expect('ヴク: 変身で2枚引き、エネルギーと筋力を得て回復する', [cb.hand.length - n, cb.energy, st(cb, 'strength'), cb.player.hp - h], [2, 9, 1, 4]); }
  { const cb = setup(); use(cb, 'vk_fornax'); use(cb, 'vk_blood_eater'); use(cb, 'vk_blood_eater'); expect('ヴク: 赫焉炉心は各ターン1回', st(cb, 'vk_toki'), 1); cb.endTurn(); use(cb, 'vk_blood_eater'); expect('ヴク: 次のターンはまた働く', st(cb, 'vk_wolf'), 1); }
  { const cb = setup(); const h = cb.player.hp; use(cb, 'vk_crimson'); expect('ヴク: 渇血葬送の回復は固定', cb.player.hp - h, 4); }
  { const cb = setup(); use(cb, 'vk_scarlet'); night(cb); cb.player.block = 0; use(cb, 'vk_drag_drive'); expect('ヴク: 鮮血呪装は夜でも3', cb.player.block, 3); }
  { const cb = setup(); expect('ヴク: 悪滅天命は雑魚に18', lost(cb, () => use(cb, 'vk_executioner')), 18);
    const b = setup('wraith_king'); b.enemies[0].block = 0; expect('ヴク: ボスには30', lost(b, () => use(b, 'vk_executioner')), 30); }
  { const cb = setup(); cb.enemies[0].statuses.strength = 3; expect('ヴク: 烽火は変身4のあと17', lost(cb, () => use(cb, 'vk_beacon')), 21); expect('ヴク: 烽火で筋力が消える', [st(cb, 'vk_wolf'), cb.enemies[0].statuses.strength ?? 0], [1, 0]); }
  { const cb = setup(); night(cb); expect('ヴク: 双貌覚醒の夜は補正なし5', lost(cb, () => use(cb, 'vk_janus')), 5); }
  { const cb = setup(); expect('ヴク: 万魔夜行は3枚目で刻2', (use(cb, 'vk_mantle'), use(cb, 'vk_mantle'), use(cb, 'vk_walpurgis'), st(cb, 'vk_toki')), 2); }
}

/* ----- Karl XII (fate): 加速・急停止・軍勢 ----- */
{
  const setup = (o: { accel?: number; army?: number; hp?: number } = {}) => {
    const deck: CardInst[] = Array.from({ length: 10 }, () => ({ uid: uid++, id: 'ka_defend', up: false }));
    const cb = new Combat(c, { charId: 'karl', hp: o.hp ?? 70, maxHp: 72, deck, relics: ['ka_horse'], enemies: ['dummy'], seeds: { battle: 1, ai: 1 } });
    cb.start();
    if (o.accel !== undefined) { if (o.accel) cb.player.statuses.ka_accel = o.accel; else delete cb.player.statuses.ka_accel; }
    if (o.army) cb.player.statuses.ka_army = o.army;
    cb.energy = 9;
    return cb;
  };
  const add = (cb: Combat, id: string, up = false) => { const inst = { uid: uid++, id, up }; cb.hand.push(inst); return inst; };
  const use = (cb: Combat, id: string, up = false) => { const inst = add(cb, id, up); cb.play(cb.hand.indexOf(inst), cb.enemies[0].uid); return inst; };
  const st = (cb: Combat, id: string) => cb.player.statuses[id] ?? 0;
  { const cb = setup(); expect('カール: 愛馬で加速2から始まる', st(cb, 'ka_accel'), 2); }
  { const cb = setup(); use(cb, 'ka_strike'); expect('カール: 加速2で6+2、使ったあと加速3', [cb.enemies[0].hp, st(cb, 'ka_accel')], [92, 3]); }
    { const cb = setup({ accel: 7 }); use(cb, 'ka_defend'); expect('カール: 加速7以上でブロック-3', cb.player.block, 2); }
  { const cb = setup({ accel: 6 }); use(cb, 'ka_defend'); expect('カール: 加速6ならブロックは減らない', cb.player.block, 5); }
  { const cb = setup({ accel: 4 }); cb.endTurn(); expect('カール: アタックなしで急停止（HP8失い、脆弱1で15受ける。敵の行動が終わると切れる）', [cb.player.hp, st(cb, 'ka_accel'), st(cb, 'vulnerable')], [70 - 8 - 15, 0, 0]); }
  { const cb = setup({ accel: 4 }); use(cb, 'ka_slow'); cb.endTurn(); expect('カール: アタックを使えば急停止しない（次のターン開始時に2減る）', [cb.player.hp, st(cb, 'ka_accel')], [60, 3]); }
  { const cb = setup({ accel: 1 }); use(cb, 'ka_slow'); cb.endTurn(); expect('カール: 加速2から2減ると0', st(cb, 'ka_accel'), 0); }
  { const cb = setup({ accel: 4 }); use(cb, 'ka_rein_pull'); expect('カール: 手綱を引く 加速4→2払ってブロック4', [cb.player.block, st(cb, 'ka_accel'), st(cb, 'ka_rein')], [4, 2, 1]); cb.endTurn(); expect('カール: 手綱で急停止しない（加速2は次のターン開始時に2減る）', [cb.player.hp, st(cb, 'ka_accel'), st(cb, 'ka_rein')], [64, 0, 0]); }
  { const cb = setup({ accel: 9 }); cb.player.statuses.ka_poltava = 1; cb.endTurn(); expect('カール: ポルタヴァの教訓で加速が半分（9→4、次のターン開始時に2減って2）', [cb.player.hp, st(cb, 'ka_accel')], [60, 2]); }
  { const cb = setup({ accel: 4 }); cb.player.statuses.ka_noreturn = 1; cb.endTurn(); expect('カール: 引き返せぬ道で急停止のHPが半分', cb.player.hp, 70 - 4 - 15); }
  { const cb = setup({ accel: 12 }); cb.player.statuses.ka_noreturn = 1; use(cb, 'ka_spur'); expect('カール: 引き返せぬ道で上限15', st(cb, 'ka_accel'), 14); use(cb, 'ka_spur'); expect('カール: 上限15で止まる', st(cb, 'ka_accel'), 15); }
  { const cb = setup({ accel: 10 }); use(cb, 'ka_spur'); expect('カール: 加速は10まで', st(cb, 'ka_accel'), 10); }
  { const cb = setup({ accel: 0, army: 3 }); use(cb, 'ka_strike'); expect('カール: 軍勢3で+2', cb.enemies[0].hp, 92); cb.endTurn(); expect('カール: 一度に5以上HPを失うと軍勢が1減る', st(cb, 'ka_army'), 2); }
  { const cb = setup({ army: 3 }); use(cb, 'ka_slow'); cb.player.block = 6; cb.endTurn(); expect('カール: 軍勢3でターン終了時ブロック3。1しか失わなければ軍勢は減らない', [cb.player.hp, st(cb, 'ka_army')], [69, 3]); }
  { const cb = setup({ army: 5 }); cb.player.statuses.ka_guard = 1; use(cb, 'ka_slow'); cb.endTurn(); expect('カール: 近衛騎兵なら軍勢が減らない', st(cb, 'ka_army'), 5); }
  { const cb = setup({ accel: 4 }); use(cb, 'ka_meteor'); expect('カール: 墜ちよ 8+4×3+加速4、加速の半分を払って2＋使った分1', [cb.enemies[0].hp, st(cb, 'ka_accel')], [76, 3]); }
  { const cb = setup({ accel: 3 }); use(cb, 'ka_bear'); expect('カール: 熊殺し 8+3+加速3', cb.enemies[0].hp, 86); }
  { const cb = setup({ accel: 10 }); use(cb, 'ka_polaris'); expect('カール: 極星墜落 加速10で20+10、加速5払って+1', [cb.enemies[0].hp, st(cb, 'ka_accel')], [70, 6]); }
  { const cb = setup({ accel: 9 }); use(cb, 'ka_polaris'); expect('カール: 極星墜落 加速9なら1体に20+9', [cb.enemies[0].hp, st(cb, 'ka_accel')], [71, 5]); }
  {
    const cb = setup({ accel: 5, army: 2 }); use(cb, 'ka_parade');
    expect('カール: 流星群 5×2+2×3+加速5、HP5失う、加速0・軍勢0・残滓3・廃棄', [cb.enemies[0].hp, cb.player.hp, st(cb, 'ka_accel'), st(cb, 'ka_army'), cb.enemies[0].statuses.ka_trail, cb.exhaustPile.length], [100 - 21, 65, 0, 0, 3, 1]);
  }
  { const cb = setup({ accel: 3 }); use(cb, 'ka_crown'); expect('カール: 自ら戴く王冠で加速2倍', st(cb, 'ka_accel'), 6); }
  { const cb = setup({ accel: 5 }); const n = cb.hand.length; use(cb, 'ka_ponder'); expect('カール: 沈思 加速5で2枚引いて加速0', [cb.hand.length, st(cb, 'ka_accel')], [n + 2, 0]); }
  { const cb = setup(); use(cb, 'ka_bender'); expect('カール: ベンデルの籠城 攻撃予定1体で11', cb.player.block, 11); }
  { const cb = setup({ accel: 2 }); cb.player.statuses.ka_storm = 1; cb.player.statuses.ka_rein = 1; cb.endTurn(); expect('カール: 雪嵐 敵1体で加速+1と弱体1（2減るので2→1）', [st(cb, 'ka_accel'), cb.enemies[0].statuses.weak], [1, 1]); }
  { const cb = setup({ accel: 0 }); cb.player.statuses.ka_front = 2; use(cb, 'ka_slow'); use(cb, 'ka_slow'); cb.endTurn(); expect('カール: 陣頭に立つ王 アタック2枚でブロック4', cb.player.hp, 64); }
  { const cb = setup({ accel: 0, hp: 5 }); use(cb, 'ka_never'); use(cb, 'ka_slow'); cb.endTurn(); expect('カール: 負けを認めぬ王 HP1で踏みとどまり加速が上限に（次のターン開始時に2減って8）', [cb.player.hp, cb.over, st(cb, 'ka_accel')], [1, false, 8]); }
  { const cb = setup(); use(cb, 'ka_banner'); const b = cb.discard.find(x => x.id === 'ka_banner')!; expect('カール: 蒼と金十字 軍勢4、次からコスト2', [st(cb, 'ka_army'), cb.costOf(b)], [4, 2]); }
  { const cb = setup({ accel: 0 }); add(cb, 'ka_strike'); use(cb, 'ka_order'); expect('カール: 進軍命令は選ばなくてもよい', cb.choice?.min, 0); cb.choose([cb.choice!.cards.find(x => x.id === 'ka_strike')!.uid]); expect('カール: 進軍命令でアタックを使う', [cb.enemies[0].hp, cb.energy], [100 - 6, 8]); }
}


/* ----- Ieyasu (fate): 全カードを1枚ずつ使う ----- */
{
  // 山札は防御10枚。調べるカードは手札に直接足す（引く順に左右されない）
  const setup = (o: { tenka?: number; mode?: 'ie_normal' | 'ie_seki' | 'ie_osaka'; hp?: number; enemyHp?: number; enemyStr?: number } = {}) => {
    const deck: CardInst[] = Array.from({ length: 10 }, () => ({ uid: uid++, id: 'ie_defend', up: false }));
    const cb = new Combat(c, { charId: 'ieyasu', hp: o.hp ?? 70, maxHp: 82, deck, relics: ['ie_usu'], enemies: ['dummy'], seeds: { battle: 1, ai: 1 } });
    cb.start();
    if (o.tenka !== undefined) cb.player.statuses.ie_tenka = o.tenka;
    if (o.mode && o.mode !== 'ie_normal') { delete cb.player.statuses.ie_normal; cb.player.statuses[o.mode] = 1; }
    if (o.enemyHp) cb.enemies[0].hp = o.enemyHp;
    if (o.enemyStr) cb.enemies[0].statuses.strength = o.enemyStr;
    cb.energy = 9;
    return cb;
  };
  const add = (cb: Combat, id: string, up = false) => { const inst = { uid: uid++, id, up }; cb.hand.push(inst); return inst; };
  const use = (cb: Combat, id: string, up = false) => { const inst = add(cb, id, up); cb.play(cb.hand.indexOf(inst), cb.enemies[0].uid); return inst; };
  const st = (cb: Combat, id: string) => cb.player.statuses[id] ?? 0;
  const est = (cb: Combat, id: string) => cb.enemies[0].statuses[id] ?? 0;
  const ok = (cb: Combat, id: string) => cb.canPlay(add(cb, id));

  { const cb = setup(); cb.endTurn(); expect('家康: 通常装備は攻撃10を1減らし、ターン終了時のブロック2で受けて7', cb.player.hp, 63); }
  { const cb = setup({ tenka: 10, mode: 'ie_seki' }); cb.endTurn(); expect('家康: 関ヶ原装備では軽減もターン終了時のブロックもない', cb.player.hp, 60); }
  { const cb = setup(); use(cb, 'ie_strike'); expect('家康札: 金陀美の一太刀 6', cb.enemies[0].hp, 94); }
  { const cb = setup(); use(cb, 'ie_strike', true); expect('家康札: 金陀美の一太刀+ 9', cb.enemies[0].hp, 91); }
  { const cb = setup(); use(cb, 'ie_defend'); expect('家康札: 金陀美の守り 5', cb.player.block, 5); }
  { const cb = setup(); use(cb, 'ie_wait'); expect('家康札: 時を待て ブロック6・天下+1', [cb.player.block, st(cb, 'ie_tenka')], [6, 2]); }
  { const cb = setup(); use(cb, 'ie_wait', true); expect('家康札: 時を待て+ ブロック8・天下+2', [cb.player.block, st(cb, 'ie_tenka')], [8, 3]); }
  { const cb = setup(); use(cb, 'ie_sohaya'); expect('家康札: ソハヤノツルキ 通常装備で7と弱体1', [cb.enemies[0].hp, est(cb, 'weak')], [93, 1]); }
  { const cb = setup({ tenka: 3, mode: 'ie_seki' }); use(cb, 'ie_sohaya'); expect('家康札: ソハヤノツルキ 関ヶ原では弱体なし', [cb.enemies[0].hp, est(cb, 'weak')], [93, 0]); }
  { const cb = setup(); const n = cb.hand.length; use(cb, 'ie_okehazama'); expect('家康札: 桶狭間の夜討ち 3と、次のターンに1枚多く引く', [cb.enemies[0].hp, cb.hand.length, cb.energy, st(cb, 'draw_next')], [97, n, 9, 1]); }
  { const cb = setup({ tenka: 3, mode: 'ie_seki' }); const n = cb.hand.length; use(cb, 'ie_okehazama'); expect('家康札: 桶狭間の夜討ち 関ヶ原では引かない', [cb.enemies[0].hp, cb.hand.length, st(cb, 'draw_next')], [97, n, 0]); }
  { const cb = setup(); use(cb, 'ie_falconry'); expect('家康札: 鷹狩り 6と天下+1', [cb.enemies[0].hp, st(cb, 'ie_tenka')], [94, 2]); }
  { const cb = setup(); use(cb, 'ie_thruster'); expect('家康札: スラスター突撃 通常は1回だけで、関ヶ原装備に着替える', [cb.enemies[0].hp, st(cb, 'ie_seki'), st(cb, 'ie_normal')], [96, 1, 0]); }
  { const cb = setup({ tenka: 3, mode: 'ie_seki' }); use(cb, 'ie_thruster'); expect('家康札: スラスター突撃 関ヶ原は2回', [cb.enemies[0].hp, st(cb, 'ie_seki')], [92, 1]); }
  { const cb = setup(); use(cb, 'ie_cannon'); expect('家康札: 砲撃用意 通常は10だけで、大阪装備に着替える', [cb.enemies[0].hp, est(cb, 'vulnerable'), cb.player.block, st(cb, 'ie_osaka'), st(cb, 'ie_normal')], [90, 0, 0, 1, 0]); }
  { const cb = setup({ tenka: 6, mode: 'ie_osaka' }); use(cb, 'ie_cannon'); expect('家康札: 砲撃用意 大阪は10＋大阪1、ブロック8＋天下1。脆弱は大阪装備の1だけ', [cb.enemies[0].hp, cb.player.block, est(cb, 'vulnerable')], [89, 9, 1]); }
  { const cb = setup({ tenka: 10 }); use(cb, 'ie_matchlock'); expect('家康札: 火縄銃 通常は7＋天下1、脆弱なし', [cb.enemies[0].hp, est(cb, 'vulnerable')], [92, 0]); }
  { const cb = setup({ tenka: 10, mode: 'ie_osaka' }); use(cb, 'ie_matchlock'); expect('家康札: 火縄銃 大阪は7＋天下1＋大阪2＋札2', cb.enemies[0].hp, 88); }
  { const cb = setup(); use(cb, 'ie_mikawa'); expect('家康札: 三河武士 敵全体に7', cb.enemies[0].hp, 93); }
  { const cb = setup(); use(cb, 'ie_kirikaeshi'); expect('家康札: 金陀美の斬り返し 5とブロック5', [cb.enemies[0].hp, cb.player.block], [95, 5]); }
  { const cb = setup(); const n = cb.hand.length; use(cb, 'ie_iga'); expect('家康札: 伊賀越え ブロック8と1枚引く', [cb.player.block, cb.hand.length], [8, n + 1]); }
  {
    const cb = setup(); use(cb, 'ie_tanuki');
    expect('家康札: 狸寝入り ブロック7と天下の兆し2', [cb.player.block, st(cb, 'ie_tenka_next')], [7, 2]);
    cb.endTurn(); expect('家康札: 狸寝入り 次のターン天下+2（木臼の+1と合わせて4）', [st(cb, 'ie_tenka'), st(cb, 'ie_tenka_next')], [4, 0]);
  }
  { const cb = setup(); use(cb, 'ie_pill'); expect('家康札: 秘伝の丸薬 HP+2・天下+1・廃棄', [cb.player.hp, st(cb, 'ie_tenka'), cb.exhaustPile.some(x => x.id === 'ie_pill')], [72, 2, true]); }
  {
    const cb = setup({ tenka: 2 }); expect('家康札: 関ヶ原へ 天下2では使えない', ok(cb, 'ie_to_seki'), false);
    const cb2 = setup({ tenka: 3 }); const n = cb2.hand.length; use(cb2, 'ie_to_seki');
    expect('家康札: 関ヶ原へ 着替えてブロック3・1枚引く', [cb2.player.block, st(cb2, 'ie_seki'), st(cb2, 'ie_normal'), st(cb2, 'ie_osaka'), cb2.hand.length], [3, 1, 0, 0, n + 1]);
  }
  { const cb = setup({ tenka: 3 }); const inst = add(cb, 'ie_to_seki'); expect('家康札: 関ヶ原へ コスト0', cb.costOf(inst), 0); }
  { const cb = setup({ tenka: 3 }); const n = cb.hand.length; use(cb, 'ie_to_seki', true); expect('家康札: 関ヶ原へ+ 2枚引く', cb.hand.length, n + 2); }
  { const cb = setup({ tenka: 6, mode: 'ie_seki' }); const inst = add(cb, 'ie_addpack'); expect('家康札: 追加パック コスト1', cb.costOf(inst), 1); }
  {
    const cb = setup({ tenka: 0 }); use(cb, 'ie_cavalry');
    expect('家康札: 直政の赤備え 0コストで敵全体に脆弱1、天下1', [cb.enemies[0].hp, est(cb, 'vulnerable'), st(cb, 'ie_tenka'), cb.energy], [100, 1, 1, 9]);
    const up = setup({ tenka: 0 }); use(up, 'ie_cavalry', true);
    expect('家康札: 直政の赤備え+ 脆弱1、天下2', [est(up, 'vulnerable'), st(up, 'ie_tenka')], [1, 2]);
    expect('家康札: 直政の赤備えは天賦', c.cards.get('ie_cavalry')!.keywords?.includes('innate'), true);
  }
  { const cb = setup({ tenka: 10, mode: 'ie_seki' }); use(cb, 'ie_strike'); expect('家康札: 関ヶ原では攻撃の強化はそのまま（6＋1）', cb.enemies[0].hp, 93); }
  { const cb = setup({ tenka: 10, mode: 'ie_seki' }); use(cb, 'ie_defend'); expect('家康札: 関ヶ原はブロックがさらに増える（5＋1＋2）', cb.player.block, 8); }
  { const cb = setup({ tenka: 10, mode: 'ie_osaka' }); use(cb, 'ie_strike'); expect('家康札: 大阪は攻撃がさらに増える（6＋1＋2）', cb.enemies[0].hp, 91); }
  { const cb = setup({ tenka: 10, mode: 'ie_osaka' }); use(cb, 'ie_defend'); expect('家康札: 大阪ではブロックの強化はそのまま（5＋1）', cb.player.block, 6); }
  { const cb = setup({ tenka: 6 }); use(cb, 'ie_to_seki'); use(cb, 'ie_to_osaka'); expect('家康札: 関ヶ原へ・大阪へは廃棄', cb.exhaustPile.map(x => x.id), ['ie_to_seki', 'ie_to_osaka']); }
  { const cb = setup({ tenka: 6 }); const inst = add(cb, 'ie_to_osaka', true); expect('家康札: 大阪へ+ コスト0', cb.costOf(inst), 0); }
  {
    const cb = setup({ tenka: 6 }); use(cb, 'ie_karakuri'); const n = cb.hand.length;
    use(cb, 'ie_to_seki'); // 着替え: からくり4＋天下1＋関ヶ原1。引くのは札の1枚とからくりの1枚
    expect('家康札: からくり具足 着替えるとブロック4と1枚引く（関ヶ原へのブロック3＋天下の分2も入る）', [cb.player.block, cb.hand.length], [11, n + 2]);
    use(cb, 'ie_quick_change'); // 通常へ: からくり4＋1 と 早着替え5＋1
    expect('家康札: からくり具足 通常装備に戻っても働く', [cb.player.block, cb.hand.length], [11 + 5 + 6, n + 3]);
    use(cb, 'ie_quick_change'); // もう通常装備: 早着替え5＋1 だけ
    expect('家康札: 早着替え 通常装備なら着替えた扱いにならず、からくり具足は働かない', [cb.player.block, cb.hand.length, st(cb, 'ie_normal')], [22 + 6, n + 3, 1]);
  }
  { const cb = setup(); use(cb, 'ie_karakuri'); const n = cb.hand.length; use(cb, 'ie_thruster'); expect('家康札: からくり具足 スラスター突撃で着替えても1枚引く（エネルギーは増えない）', [cb.hand.length, cb.energy], [n + 1, 7]); use(cb, 'ie_thruster'); expect('家康札: からくり具足 着替えないなら引かない', cb.hand.length, n + 1); }
  {
    const mk = () => { const cb = setup(); cb.hand = []; ['ie_strike', 'ie_defend', 'ie_wait'].forEach(id => add(cb, id)); use(cb, 'tib_delegate'); return cb; };
    const a = mk(); expect('ティベリウス札: 委任 0枚から全部まで選べる', [a.choice?.min, a.choice?.max], [0, 3]);
    a.choose([]); expect('ティベリウス札: 委任 選ばなければ捨てず、全部に保留が付いてブロック6', [a.hand.length, a.hand.every(x => a.view(x).keywords?.includes('retain')), a.player.block], [3, true, 6]);
    const b = mk(); b.choose(b.choice!.cards.slice(0, 2).map(x => x.uid)); expect('ティベリウス札: 委任 2枚捨てると残り1枚に保留', [b.hand.length, b.view(b.hand[0]).keywords?.includes('retain'), b.player.block], [1, true, 6]);
  }
  { const cb = setup({ tenka: 6 }); use(cb, 'ie_karakuri', true); use(cb, 'ie_henkei'); expect('家康札: からくり具足+ 変形で3回着替えてブロック(6+1+関ヶ原1)＋(6+1)×2', cb.player.block, 22); }
  {
    const cb = setup({ tenka: 5 }); expect('家康札: 大阪へ 天下5では使えない', ok(cb, 'ie_to_osaka'), false);
    const cb2 = setup({ tenka: 6, mode: 'ie_seki' }); use(cb2, 'ie_to_osaka');
    expect('家康札: 大阪へ 関ヶ原から着替えてブロック6（天下6で+1）', [st(cb2, 'ie_osaka'), st(cb2, 'ie_seki'), st(cb2, 'ie_normal'), cb2.player.block], [1, 0, 0, 7]);
  }
  { const cb = setup({ tenka: 5 }); use(cb, 'ie_settle'); expect('家康札: 腰を据える 4＋天下2につき1（＋天下補正1）', cb.player.block, 7); }
  { const cb = setup(); const n = cb.hand.length; use(cb, 'ie_walk'); expect('家康札: 散歩 今は引かず、次のターンに1枚多く引いて天下1', [cb.hand.length, st(cb, 'draw_next'), st(cb, 'ie_tenka_next'), cb.energy], [n, 1, 1, 9]); }
  { const cb = setup(); use(cb, 'ie_umajirushi'); expect('家康札: 金扇の馬印 弱体2とブロック4', [est(cb, 'weak'), cb.player.block], [2, 4]); }
  {
    expect('家康札: 追加パック 通常装備では使えない', ok(setup({ tenka: 9 }), 'ie_addpack'), false);
    { const x = setup({ tenka: 5, mode: 'ie_seki' }); use(x, 'ie_addpack'); x.endTurn(); expect('家康札: 追加パック 天下5で大阪にしても、ターン終了時に通常装備に戻る', [st(x, 'ie_osaka'), st(x, 'ie_normal')], [0, 1]); }
    const a = setup({ tenka: 6, mode: 'ie_seki' }); use(a, 'ie_addpack'); expect('家康札: 追加パック 関ヶ原→大阪、ブロック5＋天下1', [st(a, 'ie_osaka'), st(a, 'ie_seki'), a.player.block], [1, 0, 6]);
    const b = setup({ tenka: 0, mode: 'ie_osaka' }); use(b, 'ie_addpack'); expect('家康札: 追加パック 大阪→関ヶ原', [st(b, 'ie_seki'), st(b, 'ie_osaka')], [1, 0]);
  }
  {
    expect('家康札: 大筒斉射 通常装備では使えない', ok(setup({ tenka: 9 }), 'ie_ozutsu'), false);
    const cb = setup({ tenka: 6, mode: 'ie_osaka' }); use(cb, 'ie_ozutsu'); expect('家康札: 大筒斉射 10＋大阪1と脆弱2', [cb.enemies[0].hp, est(cb, 'vulnerable')], [89, 2]);
  }
  {
    { const cb = setup(); use(cb, 'ie_hayagake'); expect('家康札: 早駆け 通常装備では0コストで1回', [cb.enemies[0].hp, cb.energy], [98, 9]); }
    const cb = setup({ tenka: 5, mode: 'ie_seki' }); use(cb, 'ie_hayagake'); expect('家康札: 早駆け 2×2（天下5では攻撃は増えない）', cb.enemies[0].hp, 96);
  }
  { const cb = setup(); use(cb, 'ie_geta'); expect('家康札: 下駄を履く前に 1枚目は3', cb.enemies[0].hp, 97); }
  { const cb = setup(); use(cb, 'ie_toi_deppo'); expect('家康札: 問鉄砲 弱体2と脆弱1', [est(cb, 'weak'), est(cb, 'vulnerable')], [2, 1]); }
  { const cb = setup(); use(cb, 'ie_cooling'); cb.choose([cb.choice!.cards[0].uid]); cb.endTurn(); expect('家康札: 砲身冷却 通常ではエネルギーは増えない', cb.energy, 3); }
  { const cb = setup({ tenka: 6, mode: 'ie_osaka' }); use(cb, 'ie_cooling'); expect('家康札: 砲身冷却 ブロック10（＋1）で、手札を1枚捨てる', [cb.player.block, cb.choice?.min], [11, 1]); cb.choose([cb.choice!.cards[0].uid]); cb.endTurn(); expect('家康札: 砲身冷却 大阪なら次のターン3＋大阪1＋充填1', cb.energy, 5); }
  { const cb = setup(); use(cb, 'ie_miso'); expect('家康札: 焼き味噌餅 HP+6・廃棄', [cb.player.hp, cb.exhaustPile.some(x => x.id === 'ie_miso')], [76, true]); }
  { const cb = setup({ tenka: 5 }); use(cb, 'ie_omoni'); expect('家康札: 重荷を負うて 6＋天下5（＋天下補正1）', cb.player.block, 12); }
  { const cb = setup(); use(cb, 'ie_jinchi'); cb.endTurn(); expect('家康札: 陣地作成 ターン開始時に天下+1（木臼と合わせて3）。攻撃10は通常1＋陣地1減ってブロック2で6', [st(cb, 'ie_tenka'), cb.player.hp], [3, 64]); }
  {
    const cb = setup({ enemyHp: 5 }); use(cb, 'ie_heidon'); use(cb, 'ie_strike');
    expect('家康札: 併呑 敵が倒れると天下+2（木臼の+2と合わせて5）', [cb.enemies[0].alive, st(cb, 'ie_tenka')], [false, 5]);
  }
  { const cb = setup(); use(cb, 'ie_kannin'); cb.endTurn(); expect('家康札: 堪忍 アタックなしで天下+2（木臼と合わせて4）', st(cb, 'ie_tenka'), 4); }
  { const cb = setup(); use(cb, 'ie_kannin'); use(cb, 'ie_strike'); cb.endTurn(); expect('家康札: 堪忍 アタックを使ったら増えない', st(cb, 'ie_tenka'), 2); }
  { const cb = setup(); use(cb, 'ie_shikami'); cb.endTurn(); expect('家康札: しかみ像 HPを失うと天下+1（木臼と合わせて3）', [cb.player.hp, st(cb, 'ie_tenka')], [63, 3]); }
  { const cb = setup(); use(cb, 'ie_azumaterasu'); expect('家康札: アズマテラス 結界3', st(cb, 'artifact'), 3); }
  {
    const cb = setup({ tenka: 8, enemyStr: 20 }); use(cb, 'ie_azumaterasu'); cb.endTurn();
    expect('家康札: 結界があっても木臼で天下は0になり、結界は減らない', [st(cb, 'ie_tenka'), st(cb, 'artifact')], [1, 3]);
  }
  { expect('家康札: 変形 天下5では使えない', ok(setup({ tenka: 5 }), 'ie_henkei'), false); }
  { const cb = setup({ tenka: 5 }); use(cb, 'ie_onri'); expect('家康札: 厭離穢土 天下5→2払って8（天下5では補正なし）', [cb.enemies[0].hp, st(cb, 'ie_tenka')], [92, 3]); }
  { const cb = setup({ tenka: 3 }); const inst = add(cb, 'ie_shogun', true); expect('家康札: 征夷大将軍+ コスト1', cb.costOf(inst), 1); }
  { const cb = setup({ tenka: 9 }); use(cb, 'ie_zashite'); cb.endTurn(); expect('家康札: 座して喰らふ 天下10でエネルギー+1・1枚多く引く', [cb.energy, cb.hand.length], [4, 6]); }
  { const cb = setup({ tenka: 8 }); use(cb, 'ie_tanuki'); use(cb, 'ie_zashite'); cb.endTurn(); expect('家康札: 座して喰らふ 後から出した狸寝入りの天下も数える（8+2+1）', [st(cb, 'ie_tenka'), cb.energy], [11, 4]); }
  { const cb = setup({ tenka: 5 }); use(cb, 'ie_zashite'); cb.endTurn(); expect('家康札: 座して喰らふ 天下6では働かない', [cb.energy, cb.hand.length], [3, 5]); }
  { const cb = setup({ tenka: 15 }); use(cb, 'ie_gongen'); cb.endTurn(); expect('家康札: 東照大権現 10−通常1−天下15で3＝6、通常装備のブロック2＋2で2', cb.player.hp, 68); }
  { const cb = setup({ hp: 5 }); use(cb, 'ie_ikun'); cb.endTurn(); expect('家康札: 東照公御遺訓 HP1で残る', [cb.player.hp, cb.player.alive], [1, true]); }
  // 戦闘の外（図鑑・報酬・デッキ）で数字が抜けないこと
  for (const d of c.cards.values()) {
    if (!d.id.startsWith('ie_')) continue;
    for (const up of [false, true]) {
      const inst = { uid: -1, id: d.id, up };
      const t = describeCard(c, cardView(c, inst), undefined, undefined, inst).map(l => l.map(p => p.t).join('')).join(' / ');
      if (/(^|[^0-9])ダメージを与える|ブロックを得る|を得る$|\{\d\}/.test(t)) expect(`家康札: ${d.name}${up ? '+' : ''} の図鑑の文に数字が抜けている: ${t}`, true, false);
    }
  }
}

// 召喚と手下（さまよえるオランダ人）
{
  const make = (seed = 1) => {
    const deck: CardInst[] = Array.from({ length: 8 }, () => ({ uid: uid++, id: 'strike', up: false }));
    const cb = new Combat(c, { charId: char, hp: 500, maxHp: 500, deck, relics: [], enemies: ['flying_dutchman'], seeds: { battle: seed, ai: seed } });
    cb.start();
    return cb;
  };
  const ids = (cb: Combat) => cb.enemies.map(e => e.def);
  const cb = make();
  const boss = cb.enemies[0];
  cb.endTurn();
  expect('召喚: 船長をはさんで亡霊2体', ids(cb), ['drowned_sailor', 'flying_dutchman', 'drowned_sailor']);
  expect('召喚: 出たターンは動かず、予告はカトラス', [cb.player.hp, cb.enemies[0].intent, cb.enemies[0].statuses.death_charge], [500, 'cutlass', 3]);
  boss.intent = 'anchor'; cb.endTurn();
  boss.intent = 'storm'; cb.endTurn();
  expect('亡霊: 3回目の行動は特攻', [cb.enemies[0].intent, cb.enemies[2].intent], ['kamikaze', 'kamikaze']);
  boss.intent = 'storm'; cb.endTurn();
  expect('亡霊: 特攻すると消える', [cb.enemies[0].alive, cb.enemies[2].alive, cb.phase], [false, false, 'player']);
  boss.intent = 'call'; cb.endTurn();
  expect('召喚: 倒れた場所に呼び直し、3体のまま', [cb.enemies.length, cb.enemies.filter(e => e.alive).length], [3, 3]);
  boss.hp = 1; cb.player.statuses = {}; cb.play(cb.hand.findIndex(x => x.id === 'strike'), boss.uid);
  expect('手下: 船長が倒れると亡霊も消えて勝利', [cb.enemies.some(e => e.alive), cb.phase], [false, 'won']);
  const sink = make(3);
  sink.endTurn();
  sink.enemies[1].intent = 'locker'; sink.endTurn();
  expect('墓標: 15ダメージと浸水3枚、船長も亡霊もHPを20失う',
    [500 - 6 * 2 - sink.player.hp, [...sink.hand, ...sink.discard, ...sink.drawPile].filter(x => x.id === 'seawater').length, sink.enemies[1].maxHp - sink.enemies[1].hp, sink.enemies[0].maxHp - sink.enemies[0].hp],
    [15, 3, 20, 20]);
  const hit = make(2);
  hit.endTurn();
  const target = hit.enemies[1];
  for (let i = 0; i < 3; i++) { const k = hit.hand.findIndex(x => x.id === 'strike'); hit.play(k, target.uid); }
  hit.endTurn();
  const k = hit.hand.findIndex(x => x.id === 'strike'); const str = target.statuses.strength ?? 0; hit.play(k, target.uid);
  expect('不屈の意志: 4回目の攻撃で筋力+1', (target.statuses.strength ?? 0) - str, 1);
}

// ===== プレイ記録: 記録した操作だけで、同じ戦闘を最後まで再現できる =====
{
  const picks = new Rng(5);
  for (const id of c.characters.keys()) {
    const run = newRun(c, id, 4242, 10);
    const rec = new PlayLogger(c); rec.begin(run);
    for (const x of ['fire_potion']) if (c.potions.has(x)) givePotion(run, x);
    run.at = { floor: 0, col: run.map.floors[0].findIndex(Boolean) }; run.phase = 'battle';
    run.encounter = [...c.encounters.values()].find(e => e.pool === 'normal')!.id;
    rec.step(run);
    const cb = startCombat(c, run);
    rec.battleStart(run); cb.start(); rec.battleDid(cb, null);
    for (let n = 0; n < 400 && !cb.over; n++) {
      if (cb.choice) {
        const req = cb.choice, uids = req.cards.slice(0, Math.max(req.min, picks.int(0, req.max))).map(x => x.uid);
        const f = cb.choose(uids);
        rec.battleDid(cb, { k: 'choose', prompt: req.prompt, from: req.cards.map(cardLabel), uids, picked: [] }, f); continue;
      }
      const slot = cb.potions.findIndex((p, i) => p && cb.canUsePotion(i)), target = cb.enemies.find(e => e.alive)!.uid;
      if (slot >= 0) { const potion = cb.potions[slot]!; rec.battleDid(cb, { k: 'potion', slot, potion, target }, cb.usePotion(slot, target)); continue; }
      const can = cb.hand.map((x, i) => [x, i] as const).filter(([x]) => cb.canPlay(x));
      if (!can.length || picks.chance(.1)) { rec.battleDid(cb, { k: 'endTurn' }, cb.endTurn()); continue; }
      const [card, i] = picks.pick(can), label = cardLabel(card);
      rec.battleDid(cb, { k: 'play', uid: card.uid, card: label, target }, cb.play(i, target));
    }
    const saved = JSON.parse(JSON.stringify(rec.log!)) as typeof rec.log;
    const b = saved!.entries.find(e => e.t === 'battle') as BattleEntry;
    const again = replayBattle(c, b);
    const state = (x: Combat) => [x.phase, x.turn, x.player.hp, x.energy, x.player.statuses, x.enemies.map(e => [e.hp, e.statuses]), x.hand.map(h => h.uid), x.rng.state];
    expect(`プレイ記録: ${id} の戦闘を記録から再現`, state(again), state(cb));
    expect(`プレイ記録: ${id} の結果とターンの数`, [b.result, b.log.filter(x => x.k === 'turn').length], [cb.phase, cb.phase === 'won' || cb.phase === 'lost' ? new Set(b.log.flatMap(x => x.k === 'turn' ? [x.turn] : [])).size : -1]);
  }
  const run = newRun(c, char, 7), rec = new PlayLogger(c); rec.begin(run);
  rec.step(run);
  run.gold += 30; run.hp -= 5; run.deck[0].up = true; run.deck.push({ uid: run.nextUid++, id: 'strike', up: false });
  rec.note('選んだこと'); rec.step(run); rec.step(run);
  const steps = rec.log!.entries as StepEntry[], last = steps.at(-1)!;
  expect('プレイ記録: 変わったことだけを1回書く', [steps.length, last.did, last.goldChange, last.hpChange, last.cards?.got, last.cards?.changed?.length], [2, '選んだこと', 30, -5, ['strike'], 1]);
  const next = new PlayLogger(c); next.resume(run, JSON.parse(JSON.stringify(rec.log)));
  expect('プレイ記録: 続きから遊ぶと前の記録につながる', [next.log!.entries.length, next.log!.entries.at(-1)], [3, { t: 'resume' }]);
  const other = new PlayLogger(c); other.resume(newRun(c, char, 8), JSON.parse(JSON.stringify(rec.log)));
  expect('プレイ記録: 別のランの記録にはつながない', [other.log!.seed, other.log!.entries], [8, [{ t: 'resume', partial: true }]]);
}

// ----- 画面の大きさ合わせ（src/game/fit.ts）: スマホのブラウザでも横幅いっぱいに出て、縮めても部品どうしが重ならない -----
{
  const L = parseLayoutText(c.layout).layout;
  const inside = (e: QEl, d: QEl) => e.x >= d.x && e.y >= d.y && e.x + e.w <= d.x + d.w && e.y + e.h <= d.y + d.h;
  for (const [W, H, t, b, name] of [[393, 659, 0, 0, 'iPhone 15 の Safari'], [393, 793, 0, 34, 'iPhone 15 のホーム画面から'], [375, 553, 0, 0, '小さい iPhone']] as const) {
    for (const s of L.screens.values()) {
      const f = computeFit(s, L, W, H, { t, b }), boxes = squeezedBoxes(s, L.safe, f.squeeze);
      if (W === 393) expect(`画面合わせ: ${name} で ${s.id} が横幅いっぱい`, f.s * s.w > W * 0.99, true);
      const dialogs = s.els.filter(e => e.attrs.layer === 'overlay');
      const main = s.els.filter(e => !dialogs.some(d => inside(e, d)));
      const bad: string[] = [];
      main.forEach((p, i) => main.slice(i + 1).forEach(q => {
        if (p.x >= q.x + q.w || q.x >= p.x + p.w || (p.y < q.y + q.h && q.y < p.y + p.h)) return;
        const P = boxes.get(p.uid)!, Q = boxes.get(q.uid)!;
        if (P.y < Q.y + Q.h && Q.y < P.y + P.h) bad.push(`${p.id}と${q.id}`);
      }));
      expect(`画面合わせ: ${name} で ${s.id} の部品が重ならない`, bad, []);
    }
  }
}

/* ----- Fate の敵の特性（docs/enemy-ideas.md「行動の作り直し」） ----- */
if (c.enemies.has('x3_cracker')) {
  const foe = (enemies: string[], hand = ['strike', 'defend']) => {
    const cb = new Combat(c, { charId: char, hp: 200, maxHp: 200, deck: hand.map(id => ({ uid: uid++, id, up: false })), relics: [], enemies, seeds: { battle: 1, ai: 1 } });
    cb.start(); return cb;
  };
  { const cb = foe(['shade', 'shade']); cb.loseHp(cb.enemies[0], 999, cb.player); expect('共食い: 味方が倒れると筋力3', cb.enemies[1].statuses.strength, 3); }
  { const cb = foe(['lantern_wraith']); const e = cb.enemies[0]; cb.loseHp(e, 999, cb.player); expect('再起動: 1回だけHP51と筋力3で立ち上がる', [e.alive, e.hp, e.statuses.strength, e.statuses.respawn ?? 0], [true, 51, 3, 0]); cb.loseHp(e, 999, cb.player); expect('再起動: 2回目は倒れる', e.alive, false); }
  { const cb = foe(['x3_cracker']); const e = cb.enemies[0]; e.statuses.charging = 40; e.intent = 'zero_day'; cb.loseHp(e, 25, cb.player); expect('溜め: 失ったHPだけ大技が弱まる', cb.intentInfo(e)?.damage, 14 + 15); cb.loseHp(e, 25, cb.player); expect('溜め: 0より下がらない', cb.intentInfo(e)?.damage, 14); }
  { const cb = foe(['rust_golem']); const e = cb.enemies[0]; e.block = 14; e.intent = 'slam'; expect('LEGACY: ブロックの半分だけ重い', cb.intentInfo(e)?.damage, 18); e.block = 0; expect('LEGACY: 割れば軽い', cb.intentInfo(e)?.damage, 11); }
  { const cb = foe(['drone']); cb.endTurn(); expect('捕捉: 受ける攻撃が2増える', [cb.player.statuses.locked_on, cb.previewAttack(5), cb.intentInfo(cb.enemies[0])!.damage! > 2], [2, 5, true]); }
  { const cb = foe(['x3_trojan']); cb.endTurn(); expect('TROJAN: BOTNETを2体呼ぶ', cb.enemies.filter(e => e.alive && e.def === 'x3_botnet').length, 2); }
  { const cb = foe(['x3_ransom']); cb.endTurn(); expect('身代金要求が手札に来る', cb.hand.filter(x => x.id === 'ransom_note').length, 1); const hp = cb.player.hp; cb.enemies[0].intent = 'encrypt'; cb.endTurn(); expect('身代金: 残すとHPを6失う', cb.player.hp, hp - 6); }
  // --- 助け合う敵 ---
  { const cb = foe(['proxy', 'cron']); const [p, c] = cb.enemies; expect('かばう: 味方だけダメージ半分', [cb.previewAttack(10, p), cb.previewAttack(10, c)], [10, 5]); cb.loseHp(p, 999, cb.player); expect('かばう: 守り役が倒れると戻る', cb.previewAttack(10, c), 10); }
  { const cb = foe(['cron', 'proxy']); expect('かばう: 並びが逆でも効く', cb.previewAttack(10, cb.enemies[0]), 5); cb.endTurn(); expect('CRON: 味方全員に筋力2', cb.enemies.map(e => e.statuses.strength), [2, 2]); }
  { const cb = foe(['loader', 'mortar']); const m = cb.enemies[1]; cb.endTurn(); expect('装填: 砲弾が届くと大砲の予告になる', [m.statuses.loaded, m.intent], [1, 'fire']); cb.player.hp = 80; cb.endTurn(); expect('装填: 撃つと砲弾はなくなる', m.statuses.loaded ?? 0, 0); }
  { const cb = foe(['loader', 'mortar']); cb.loseHp(cb.enemies[0], 999, cb.player); cb.endTurn(); expect('装填: 運び役がいないと弱い攻撃だけ', cb.enemies[1].intent, 'jab'); }
  { const cb = foe(['loader', 'mortar']); cb.loseHp(cb.enemies[1], 999, cb.player); cb.endTurn(); expect('LOADER: 1体になると自爆準備', cb.enemies[0].intent, 'prime'); cb.endTurn(); expect('LOADER: 次は自爆', cb.enemies[0].intent, 'burst'); }
  { const cb = foe(['backup', 'bone_archer']); cb.loseHp(cb.enemies[1], 999, cb.player); cb.endTurn(); cb.endTurn(); const n = () => cb.enemies.filter(e => e.alive && e.def === 'bone_archer').length; expect('復元: 倒れたTRACERが戻る', n(), 1); cb.loseHp(cb.enemies.find(e => e.alive && e.def === 'bone_archer')!, 999, cb.player); cb.player.hp = 80; cb.endTurn(); cb.player.hp = 80; cb.endTurn(); expect('復元: 2回目はない', n(), 0); }
  { const cb = foe(['mirror_a', 'mirror_b']); const [a, b] = cb.enemies; const hp = b.hp; cb.play(cb.hand.findIndex(x => cb.view(x).type === 'attack' && cb.view(x).target === 'enemy'), a.uid); const lost = a.maxHp - a.hp; expect('痛み分け: 失ったHPの半分を相方も失う', [lost > 1, hp - b.hp], [true, Math.floor(lost / 2)]); cb.loseHp(a, 999, cb.player); expect('片割れ: 残りの筋力が6増える', b.statuses.strength, 6); }
  { const cb = foe(['slime', 'spore_cap']); const hp = cb.enemies[0].hp; cb.loseHp(cb.enemies[1], 999, cb.player); expect('誘爆: 味方のHPを8失わせる', hp - cb.enemies[0].hp, 8); }
  { const cb = foe(['mire_slug', 'shade']); for (let i = 0; i < 4; i++) { cb.player.hp = 80; cb.endTurn(); } expect('捕食: 4回目の行動でLEECHを食べて筋力4', [cb.enemies[1].alive, cb.enemies[0].statuses.strength >= 4], [false, true]); }
  { const cb = foe(['shade', 'shade']); expect('捕食: BLOATWAREがいなければ始まらない', cb.enemies[0].statuses.appetite ?? 0, 0); }
  // --- メムノーン ---
  { const cb = foe(['memnon'], ['strike', 'defend']); const e = cb.enemies[0]; const plain = cb.previewBlock(20); cb.play(cb.hand.findIndex(x => x.id === 'strike'), e.uid); expect('腐蝕の血: 攻撃で傷つけると腐蝕1', cb.player.statuses.corrosion, 1); cb.player.statuses.corrosion = 10; expect('腐蝕: 10で得るブロックが半分', [plain, cb.previewBlock(20)], [20, 10]); cb.addStatus(cb.player, 'corrosion', 5); expect('腐蝕: 10より増えない', cb.player.statuses.corrosion, 10); cb.player.statuses.corrosion = 2; cb.endTurn(); expect('腐蝕: ターン終了時に減って消える', cb.player.statuses.corrosion ?? 0, 0); }
  { const cb = foe(['memnon']); const e = cb.enemies[0]; cb.loseHp(e, 29, cb.player); expect('天秤: 失ったHPを数える', e.statuses.mem_scale, 29); cb.endTurn(); expect('天秤: 40に届かなければ筋力2', [e.statuses.strength, e.statuses.weak ?? 0, e.statuses.mem_scale ?? 0], [2, 0, 0]); cb.player.hp = 200; cb.loseHp(e, 40, cb.player); cb.endTurn(); expect('天秤: 届けば次の行動の間だけ弱体', [e.statuses.strength, e.statuses.weak], [2, 1]); cb.player.hp = 200; cb.loseHp(e, 5, cb.player); cb.endTurn(); expect('天秤: 弱体は次の行動のあと消える', e.statuses.weak ?? 0, 0); }
  { const cb = foe(['memnon']); const e = cb.enemies[0]; const seen: string[] = []; for (let i = 0; i < 5; i++) { seen.push(e.intent!); cb.player.hp = 200; cb.endTurn(); } expect('メムノーン: 行動の順番', seen, ['thrust', 'halt', 'np', 'crush', 'thrust']); expect('宝具: 自分のHPを15失う', e.maxHp - e.hp, 15); }
  { const cb = foe(['memnon']); const e = cb.enemies[0]; cb.loseHp(e, 200, cb.player); cb.endTurn(); expect('勇猛: 半分を下回ると1回だけ', e.intent, 'valor'); cb.player.hp = 200; cb.endTurn(); expect('勇猛: そのあと元の順番に戻る', [e.intent, e.statuses.mem_valor ?? 0], ['halt', 0]); e.hp = 5; e.intent = 'np'; cb.player.hp = 200; cb.endTurn(); expect('宝具: 自分の血では倒れない', [e.alive, e.hp], [true, 1]); }
  { const cb = foe(['memnon']); const e = cb.enemies[0]; const seen: number[] = []; for (let i = 0; i < 3; i++) { cb.loseHp(e, 40, cb.player); cb.player.hp = 200; cb.endTurn(); seen.push(e.statuses.weak ?? 0); } cb.player.hp = 200; cb.endTurn(); cb.endTurn(); expect('天秤: 毎ターン40以上でも弱体はたまらず、届かなければ切れる', [seen, e.statuses.weak ?? 0], [[1, 1, 1], 0]); }
  // --- 状態の減り方（原作と同じ数え方） ---
  { // 敵の行動で新しく受けた脆弱Nは、続くN回の敵のターンに効く
    const hits = (n: number) => { const cb = foe(['dummy']); cb.enemies[0].intent = 'hit'; cb.phase = 'enemy'; cb.addStatus(cb.player, 'vulnerable', n, cb.enemies[0]); cb.phase = 'player'; const out: number[] = []; for (let i = 0; i < 3; i++) { cb.enemies[0].intent = 'hit'; const h = cb.player.hp; cb.endTurn(); out.push(h - cb.player.hp); } return out; };
    expect('脆弱: 1なら次の敵の攻撃1回、2なら2ターン', [hits(1), hits(2)], [[15, 10, 10], [15, 15, 10]]);
    const cb = foe(['abyss_warden']); cb.endTurn(); expect('脆弱: 敵の行動で受けた分は、そのターンは減らない', cb.player.statuses.vulnerable, 1);
    const cb2 = foe(['dummy']); cb2.addStatus(cb2.enemies[0], 'vulnerable', 1, cb2.player); cb2.endTurn(); expect('脆弱: 敵に与えた1は、そのターンで切れる', cb2.enemies[0].statuses.vulnerable ?? 0, 0);
  }
  { // 結界1つで「このターン筋力を失う」を丸ごと防ぐ（枷だけ・筋力だけが残らない）
    const cb = foe(['dummy'], ['od_knee_shot']); const e = cb.enemies[0]; e.statuses.artifact = 1; cb.play(0, e.uid); expect('膝を射抜く: 結界1で何も残らない', [e.statuses.strength ?? 0, e.statuses.shackled ?? 0, e.statuses.artifact ?? 0], [0, 0, 0]);
    const cb2 = foe(['dummy'], ['od_siren']); const e2 = cb2.enemies[0]; e2.statuses.artifact = 2; cb2.play(0); expect('セイレーンの歌: 結界2は1つだけ減り、筋力は残らない', [e2.statuses.strength ?? 0, e2.statuses.shackled ?? 0, e2.statuses.od_lock ?? 0, e2.statuses.artifact ?? 0], [0, 0, 1, 1]);
  }
  { const cb = foe(['stack_overflow', 'dummy']); const e = cb.enemies[0]; cb.player.statuses.thorns = 5; e.hp = 5; e.statuses.overflow = 2; e.intent = 'stab'; cb.enemies[1].intent = 'wait'; cb.endTurn(); expect('棘で倒れた敵は、残りの連続攻撃をしない', [e.alive, cb.player.hp], [false, 194]); }
  { const cb = foe(['lantern_wraith']); const e = cb.enemies[0]; e.hp = 1; cb.attack(cb.player, e, 20); expect('再起動: HPちょうど1からでも立ち上がる', [e.alive, e.hp, e.statuses.strength], [true, 51, 3]); }
  { const cb = foe(['bastion']); const e = cb.enemies[0]; e.intent = 'bash'; const before = cb.intentInfo(e)?.damage; cb.loseHp(e, 30, cb.player); expect('BASTION: 形態変化すると、予告していた攻撃が0になる', [before, cb.intentInfo(e)?.damage, e.statuses.defense_mode], [32, 0, 2]); cb.endTurn(); expect('BASTION: 次の行動からは攻撃する', [cb.player.hp, e.statuses.recoil ?? 0, e.intent, cb.intentInfo(e)?.damage], [200, 0, 'roll', 9]); }
  { // 熱暴走はブロックで防げる
    const burn = (block: number, st: Record<string, number> = {}) => { const cb = foe(['dummy'], ['burn', 'burn']); cb.enemies[0].intent = 'wait'; cb.player.block = block; Object.assign(cb.player.statuses, st); cb.endTurn(); return 200 - cb.player.hp; };
    expect('熱暴走: 2枚で4ダメージ、ブロックで減り、脆弱と筋力は効かない', [burn(0), burn(3), burn(4), burn(0, { vulnerable: 2, strength: 3 })], [4, 1, 0, 4]);
  }
  // --- 技の説明 ---
  { const cb = foe(['utixorabbit']); const e = cb.enemies[0], d = cb.content.enemies.get('utixorabbit')!; e.intent = 'np'; e.statuses.uti_doom = 4; expect('兎の宝具: 予告に貫通ダメージも出る', cb.intentInfo(e)?.pierce, 12); expect('兎の宝具: 説明に今の数が出る', describeMove(cb.content, d, 'np', cb, e).includes('今は＋12'), true); expect('図鑑では今の数を出さない', describeMove(cb.content, d, 'np').includes('今は'), false); }
  { const cb = foe(['cron']); const bad: string[] = []; for (const d of cb.content.enemies.values()) for (const k of Object.keys(d.moves)) { const t = describeMove(cb.content, d, k); if (!t || /[{}?]|undefined|NaN/.test(t)) bad.push(`${d.id}.${k}: ${t}`); } expect('すべての敵の技に説明が出る', bad, []); }
}
console.log(fails ? `${fails} 件失敗 / ${passes} 件成功` : `すべて成功（${passes} 件）`);
process.exit(fails ? 1 : 0);
