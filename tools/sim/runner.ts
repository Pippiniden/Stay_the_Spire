/* Plays one whole run with a policy and reports what happened. No printing here: the CLI aggregates. */
import { newRun, reachable, enterNode, startCombat, finishCombat, takeGold, takeRelic, takeCard, leaveNode, restHeal, upgradeCard, takePotion, takeRelicChoice, actCount } from '../../src/engine/run.ts';
import type { Content } from '../../src/engine/content.ts';
import { Rng } from '../../src/engine/rng.ts';
import { eventOptions, chooseEventOption, resolveChoice, choiceCandidates, buyCard, startRemoval, shopPrice } from '../../src/engine/run-effects.ts';
import type { RunState } from '../../src/engine/types.ts';
import type { BotCtx, Policy } from './policy/types.ts';

/** a fight still going after this many turns is cut off (the bot is stuck) */
export const TURN_CAP = 80;

export interface RunResult {
  seed: number;
  won: boolean;
  /** floors reached in total (earlier acts included) */
  floor: number;
  /** acts cleared (0 = none) */
  actsCleared: number;
  /** encounter that killed the run */
  deathEnc?: string;
  battles: number;
  turns: number;
  /** encounters of fights cut off at TURN_CAP (the fight then counts as won: finishCombat moves on) */
  capped: string[];
  events: number;
  shops: number;
  /** gold spent in shops */
  spent: number;
  removed: number;
}

export interface RunOptions {
  /** run seed; the bot's own randomness comes from botSeed */
  seed: number;
  botSeed: number;
}

/** answer every pending deck pick through the policy */
function answerChoices(c: Content, run: RunState, policy: Policy, ctx: BotCtx) {
  for (let g = 0; g < 10 && run.choice; g++) {
    const ch = run.choice;
    const res = resolveChoice(c, run, policy.deckChoice(run, ch, choiceCandidates(c, run, ch), ctx));
    if (res.status === 'invalid') { if (ch.canCancel) resolveChoice(c, run, []); else break; }
  }
}

export function playRun(c: Content, charId: string, policy: Policy, o: RunOptions): RunResult {
  const run = newRun(c, charId, o.seed);
  const ctx: BotCtx = { c, rng: new Rng(o.botSeed) };
  const r: RunResult = { seed: o.seed, won: false, floor: 0, actsCleared: 0, battles: 0, turns: 0, capped: [], events: 0, shops: 0, spent: 0, removed: 0 };
  while (run.phase !== 'won' && run.phase !== 'lost') {
    // the run can also be in an event without entering a node: the start event (Neow) and each act's start event
    if (run.phase === 'map') {
      const next = reachable(run);
      if (!next.length) throw new Error('行き止まりのマップ');
      enterNode(c, run, policy.path(run, next, ctx));
    }
    if (run.phase === 'event') {
      if (run.at) r.events++;
      for (let g = 0; g < 10 && run.phase === 'event'; g++) {
        const opts = eventOptions(c, run).filter(x => x.enabled);
        if (!opts.length) { leaveNode(run, c); break; }
        chooseEventOption(c, run, policy.eventOption(run, opts, ctx));
        answerChoices(c, run, policy, ctx);
      }
    }
    if (run.phase === 'shop') {
      r.shops++;
      const g0 = run.gold;
      const plan = policy.shop(run, ctx);
      if (plan.remove && startRemoval(c, run).ok) { answerChoices(c, run, policy, ctx); r.removed++; }
      for (const i of plan.buy) { const it = run.shop!.cards[i]; if (it && run.gold >= shopPrice(c, run, it.price)) buyCard(c, run, i); }
      r.spent += g0 - run.gold;
      leaveNode(run, c);
    }
    if (run.phase === 'battle') {
      const cb = startCombat(c, run);
      cb.headless = true;
      cb.start(); r.battles++;
      const info = { hard: c.encounters.get(run.encounter!)?.pool !== 'normal' };
      let n = 0; while (!cb.over && n++ < TURN_CAP) policy.combatTurn(cb, ctx, info);
      if (!cb.over) r.capped.push(run.encounter!);
      r.turns += cb.turn;
      finishCombat(c, run, cb);
      if ((run.phase as RunState['phase']) === 'lost') r.deathEnc = run.encounter; // finishCombat changed the phase
    }
    if (run.phase === 'reward' || run.phase === 'treasure') {
      takeGold(run); takeRelic(c, run); takePotion(run);
      if (run.pending?.relicChoices?.length) takeRelicChoice(c, run, policy.relicChoice(run, run.pending.relicChoices, ctx));
      answerChoices(c, run, policy, ctx);
      if (run.pending?.nextAct) r.actsCleared = Math.max(r.actsCleared, (run.act ?? 0) + 1);
      const p = run.pending!;
      if (p.cards.length) { const uid = policy.cardReward(run, p.cards, ctx); if (uid !== null) takeCard(run, uid); }
      leaveNode(run, c);
    } else if (run.phase === 'rest') {
      const choice = policy.rest(run, ctx);
      if (choice.kind === 'upgrade') upgradeCard(c, run, choice.uid); else restHeal(c, run);
      leaveNode(run, c);
    }
  }
  r.won = run.phase === 'won';
  if (r.won) r.actsCleared = actCount(c);
  r.floor = (run.floorBase ?? 0) + run.stats.floors;
  return r;
}
