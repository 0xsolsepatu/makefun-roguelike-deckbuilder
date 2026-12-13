// EMBERFALL engine — pure game state and rules. No DOM here: render.js
// draws whatever this file decides, main.js feeds it clicks and keys.
// A seeded RNG makes every run reproducible from its seed.

import { CARDS, STARTER_DECK, RELICS, POTIONS } from "./data-cards.js";
import { ENEMIES, ENCOUNTERS } from "./data-enemies.js";

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle(arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    chance: (p) => next() < p,
  };
}

let uid = 1;
export const newCard = (id, upgraded = false) => ({ uid: uid++, id, upgraded });
export const cardDef = (c) => CARDS[c.id];
export const cardFx = (c) => (c.upgraded ? CARDS[c.id].upFx : CARDS[c.id].fx);
export const cardText = (c) => (c.upgraded ? CARDS[c.id].upText : CARDS[c.id].text);
export const cardName = (c) => CARDS[c.id].name + (c.upgraded ? "+" : "");
export const needsTarget = (c) => cardFx(c).some((f) => ["dmg", "burn", "vulnerable", "weak", "dmgPerBurn", "beam"].includes(f.k));

// ---------- run / map ----------
export const FLOORS = 12;
const NODE_KINDS = { battle: "⚔", elite: "☠", rest: "🔥", shop: "🪙", event: "?", boss: "👁", start: "🗼" };
export const nodeIcon = (kind) => NODE_KINDS[kind] || "•";

export function generateMap(rng) {
  // 12 floors, 3 lanes. Floor 0 is the shore, floor 11 the boss lantern room.
  const rows = [];
  for (let f = 0; f < FLOORS; f++) {
    const row = [];
    const lanes = f === 0 || f === FLOORS - 1 ? [1] : [0, 1, 2];
    for (const lane of lanes) {
      let kind = "battle";
      if (f === 0) kind = "start";
      else if (f === FLOORS - 1) kind = "boss";
      else if (f === FLOORS - 2) kind = "rest";
      else {
        const r = rng.next();
        if (f >= 3 && r < 0.14) kind = "elite";
        else if (r < 0.30) kind = "rest";
        else if (r < 0.44) kind = "shop";
        else if (r < 0.58) kind = "event";
      }
      row.push({ floor: f, lane, kind, id: `n${f}-${lane}`, visited: false });
    }
    rows.push(row);
  }
  // Guarantee at least one shop and one elite on the road up.
  if (!rows.flat().some((n) => n.kind === "shop")) rows[5][1].kind = "shop";
  if (!rows.flat().some((n) => n.kind === "elite")) rows[7][0].kind = "elite";
  const edges = [];
  for (let f = 0; f < FLOORS - 1; f++)
    for (const a of rows[f])
      for (const b of rows[f + 1])
        if (Math.abs(a.lane - b.lane) <= 1) edges.push([a.id, b.id]);
  return { rows, edges };
}

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    hp: 80, maxHp: 80, gold: 99,
    deck: STARTER_DECK.map((id) => newCard(id)),
    relics: [], potions: ["fire_potion"],
    map: generateMap(rng),
    at: "n0-1", floor: 0,
    screen: "title", // title | map | combat | reward | rest | shop | event | win | lose
    combat: null, reward: null, shop: null, event: null, log: [],
    stats: { kills: 0, cardsPlayed: 0, damageDealt: 0, turns: 0 },
  };
}

export const nodeById = (run, id) => run.map.rows.flat().find((n) => n.id === id);
export function reachable(run) {
  return run.map.edges.filter(([a]) => a === run.at).map(([, b]) => nodeById(run, b));
}
export const hasRelic = (run, id) => run.relics.includes(id);

// ---------- combat ----------
function spawnEnemy(run, id) {
  const def = ENEMIES[id];
  const hp = run.rng.int(def.hp[0], def.hp[1]);
  return {
    id, def, hp, maxHp: hp, block: 0, moveIdx: run.rng.int(0, def.moves.length - 1),
    burn: 0, vulnerable: 0, weak: 0, strength: 0, flash: 0,
  };
}
export const enemyIntent = (e) => e.def.moves[e.moveIdx % e.def.moves.length];

export function startCombat(run, kind) {
  const tier = run.floor <= 3 ? "early" : run.floor <= 7 ? "mid" : "late";
  const pack = kind === "boss" ? ENCOUNTERS.boss[0]
    : kind === "elite" ? run.rng.pick(ENCOUNTERS.elite)
    : run.rng.pick(ENCOUNTERS[tier]);
  const c = {
    kind, enemies: pack.map((id) => spawnEnemy(run, id)),
    drawPile: run.rng.shuffle(run.deck), hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, block: 0, turn: 0,
    strength: 0, weak: 0, vulnerable: 0, thorns: 0,
    powers: { burnBonus: 0, turnBlock: 0, regen: 0, turnEnergy: 0, turnDraw: 0, burnNoDecay: false },
    firstAttackDone: false, selected: null, floaters: [], shake: 0,
  };
  run.combat = c;
  run.screen = "combat";
  if (hasRelic(run, "brass_key")) c.block += 6;
  beginPlayerTurn(run, true);
  return c;
}

export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) return;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}

function floater(run, target, text, cls) {
  run.combat.floaters.push({ target, text, cls, id: uid++, born: Date.now() });
}

export function beginPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn++;
  run.stats.turns++;
  if (!first) c.block = 0;
  c.energy = c.maxEnergy + c.powers.turnEnergy + (first && hasRelic(run, "whale_oil") ? 1 : 0);
  if (c.powers.turnBlock) c.block += c.powers.turnBlock;
  if (c.powers.regen) run.hp = Math.min(run.maxHp, run.hp + c.powers.regen);
  drawCards(run, 5 + c.powers.turnDraw + (first && hasRelic(run, "storm_glass") ? 1 : 0));
}

function damageEnemy(run, e, raw, isAttack = true) {
  const c = run.combat;
  let dmg = raw + (isAttack ? c.strength : 0);
  if (isAttack && c.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (e.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  const dealt = dmg - blocked;
  e.hp -= dealt;
  e.flash = Date.now();
  run.stats.damageDealt += dealt;
  floater(run, e, dealt > 0 ? `-${dealt}` : "BLOCKED", dealt > 0 ? "dmg" : "blk");
  if (e.hp <= 0) run.stats.kills++;
  return dealt;
}

function damagePlayer(run, raw, source) {
  const c = run.combat;
  let dmg = raw + (source ? source.strength : 0);
  if (source && source.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (c.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  if (dealt > 0) c.shake = Date.now();
  floater(run, "player", dealt > 0 ? `-${dealt} HP` : "BLOCKED", dealt > 0 ? "hurt" : "blk");
  if (source && c.thorns > 0 && dealt >= 0) damageEnemy(run, source, c.thorns, false);
  return dealt;
}

export function playCard(run, card, target) {
  const c = run.combat;
  const def = cardDef(card);
  if (c.energy < def.cost) return { ok: false, why: "Not enough Energy" };
  if (needsTarget(card) && (!target || target.hp <= 0)) return { ok: false, why: "Choose a target" };
  c.energy -= def.cost;
  c.hand = c.hand.filter((x) => x.uid !== card.uid);
  run.stats.cardsPlayed++;
  let exhaust = def.type === "Power";
  const isFirstAttack = def.type === "Attack" && !c.firstAttackDone;
  if (def.type === "Attack") c.firstAttackDone = true;
  for (const f of cardFx(card)) {
    switch (f.k) {
      case "dmg": damageEnemy(run, target, f.v); break;
      case "beam": { const before = target.hp; damageEnemy(run, target, f.v);
        if (before > 0 && target.hp <= 0) { c.energy += 2; drawCards(run, 2); floater(run, "player", "BEAM KILL +2⚡", "good"); } break; }
      case "dmgAll": for (const e of [...c.enemies]) if (e.hp > 0) damageEnemy(run, e, f.v); break;
      case "dmgPerBurn": damageEnemy(run, target, f.base + f.v * target.burn, false); break;
      case "block": c.block += f.v; floater(run, "player", `+${f.v} 🛡`, "blk"); break;
      case "blockPerBurn": { const total = c.enemies.reduce((s, e) => s + Math.max(0, e.burn), 0);
        c.block += f.v * total; floater(run, "player", `+${f.v * total} 🛡`, "blk"); break; }
      case "draw": drawCards(run, f.v); break;
      case "energy": c.energy += f.v; floater(run, "player", `+${f.v} ⚡`, "good"); break;
      case "burn": target.burn += f.v; floater(run, target, `🔥 Burn ${target.burn}`, "burn"); break;
      case "burnAll": for (const e of c.enemies) if (e.hp > 0) { e.burn += f.v; floater(run, e, `🔥 ${e.burn}`, "burn"); } break;
      case "doubleBurn": for (const e of c.enemies) if (e.hp > 0 && e.burn > 0) { e.burn *= f.v; floater(run, e, `🔥🔥 ${e.burn}`, "burn"); } break;
      case "vulnerable": target.vulnerable += f.v; floater(run, target, "Vulnerable", "debuff"); break;
      case "weak": target.weak += f.v; floater(run, target, "Weak", "debuff"); break;
      case "weakAll": for (const e of c.enemies) if (e.hp > 0) e.weak += f.v; break;
      case "vulnAll": for (const e of c.enemies) if (e.hp > 0) e.vulnerable += f.v; break;
      case "strength": c.strength += f.v; floater(run, "player", `+${f.v} Strength`, "good"); break;
      case "heal": run.hp = Math.min(run.maxHp, run.hp + f.v); floater(run, "player", `+${f.v} HP`, "good"); break;
      case "thorns": c.thorns += f.v; break;
      case "burnBonus": c.powers.burnBonus += f.v; break;
      case "turnBlock": c.powers.turnBlock += f.v; break;
      case "regen": c.powers.regen += f.v; break;
      case "turnEnergy": c.powers.turnEnergy += f.v; break;
      case "turnDraw": c.powers.turnDraw += f.v; break;
      case "burnNoDecay": c.powers.burnNoDecay = true; break;
      case "exhaustSelf": exhaust = true; break;
    }
  }
  if (isFirstAttack && hasRelic(run, "ember_crown") && target && target.hp > 0) target.burn += 3;
  (exhaust ? c.exhaust : c.discard).push(card);
  c.selected = null;
  checkCombatEnd(run);
  return { ok: true };
}

export function usePotion(run, index, target) {
  const c = run.combat;
  const id = run.potions[index];
  if (!id || !c) return { ok: false };
  const p = POTIONS[id];
  for (const f of p.fx) {
    if (f.k === "dmg") { if (!target || target.hp <= 0) return { ok: false, why: "Choose a target" }; damageEnemy(run, target, f.v, false); }
    if (f.k === "block") c.block += f.v;
    if (f.k === "energy") c.energy += f.v;
    if (f.k === "heal") run.hp = Math.min(run.maxHp, run.hp + f.v);
  }
  run.potions.splice(index, 1);
  checkCombatEnd(run);
  return { ok: true };
}

export function endTurn(run) {
  const c = run.combat;
  c.discard.push(...c.hand);
  c.hand = [];
  c.selected = null;
  // Burn ticks at the start of the enemy phase: readable, plannable.
  for (const e of c.enemies) {
    if (e.hp > 0 && e.burn > 0) {
      const tick = e.burn + c.powers.burnBonus;
      e.hp -= tick;
      e.flash = Date.now();
      floater(run, e, `🔥 -${tick}`, "burn");
      if (!c.powers.burnNoDecay) e.burn = Math.max(0, e.burn - 1);
      if (e.hp <= 0) run.stats.kills++;
    }
  }
  if (checkCombatEnd(run)) return;
  for (const e of c.enemies) {
    if (e.hp <= 0 || run.hp <= 0) continue;
    const move = enemyIntent(e);
    e.block = 0;
    if (move.kind === "attack") for (let h = 0; h < (move.hits || 1); h++) damagePlayer(run, move.v, e);
    else if (move.kind === "block") { e.block += move.v; floater(run, e, `+${move.v} 🛡`, "blk"); }
    else if (move.kind === "buff") { e.strength += move.v; floater(run, e, `+${move.v} Strength`, "debuff"); }
    else if (move.kind === "debuff") {
      if (move.status === "weak") c.weak += move.v; else c.vulnerable += move.v;
      floater(run, "player", move.status === "weak" ? "Weak!" : "Vulnerable!", "debuff");
    }
    e.moveIdx++;
    if (e.vulnerable > 0) e.vulnerable--;
    if (e.weak > 0) e.weak--;
  }
  if (c.weak > 0) c.weak--;
  if (c.vulnerable > 0) c.vulnerable--;
  if (run.hp <= 0) { run.screen = "lose"; return; }
  if (checkCombatEnd(run)) return;
  beginPlayerTurn(run);
}

export function checkCombatEnd(run) {
  const c = run.combat;
  if (!c) return false;
  if (run.hp <= 0) { run.screen = "lose"; return true; }
  if (c.enemies.every((e) => e.hp <= 0)) {
    const goldBase = c.enemies.reduce((s, e) => s + run.rng.int(e.def.gold[0], e.def.gold[1]), 0);
    const gold = Math.round(goldBase * (hasRelic(run, "tide_coin") ? 1.25 : 1));
    run.gold += gold;
    if (hasRelic(run, "iron_lung")) run.hp = Math.min(run.maxHp, run.hp + 6);
    if (c.kind === "boss") { run.screen = "win"; return true; }
    run.reward = {
      gold,
      cards: rollCardReward(run, c.kind),
      relic: c.kind === "elite" ? rollRelic(run) : null,
      potion: run.rng.chance(0.35) && run.potions.length < 3 ? run.rng.pick(Object.keys(POTIONS)) : null,
    };
    run.screen = "reward";
    return true;
  }
  return false;
}

// ---------- rewards / shop / rest / event ----------
export function rollCardReward(run, kind) {
  const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== "starter");
  const n = hasRelic(run, "prism") ? 4 : 3;
  const out = [];
  while (out.length < n) {
    const r = run.rng.next();
    const rarity = kind === "elite" && r < 0.35 ? "rare" : r < 0.12 ? "rare" : r < 0.45 ? "uncommon" : "common";
    const id = run.rng.pick(pool.filter((x) => CARDS[x].rarity === rarity));
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
export function rollRelic(run) {
  const left = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  return left.length ? run.rng.pick(left) : null;
}
export function gainRelic(run, id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === "keeper_boots") { run.maxHp += 8; run.hp = Math.min(run.maxHp, run.hp + 8); }
}
export function makeShop(run) {
  const cards = rollCardReward(run, "shop").concat(rollCardReward(run, "shop")).slice(0, 5);
  return {
    cards: cards.map((id) => ({ id, price: { common: 45, uncommon: 75, rare: 150 }[CARDS[id].rarity] + run.rng.int(-8, 12), sold: false })),
    relic: (() => { const id = rollRelic(run); return id ? { id, price: 160, sold: false } : null; })(),
    potion: { id: run.rng.pick(Object.keys(POTIONS)), price: 50, sold: false },
    removePrice: 75, removed: false,
  };
}
export const EVENTS = [
  { title: "The Sunken Chapel", art: "⛪",
    text: "A bell tolls under the water. Something glitters in the flooded nave — and something else is breathing down there.",
    choices: [
      { label: "Dive for the glint", sub: "Gain a random relic, lose 8 HP", apply: (run) => { gainRelic(run, rollRelic(run)); run.hp -= 8; return "Cold hands give up a treasure. The bell stops."; } },
      { label: "Ring the bell from shore", sub: "Heal 10 HP", apply: (run) => { run.hp = Math.min(run.maxHp, run.hp + 10); return "The tolling steadies your heart."; } },
      { label: "Walk on", sub: "Nothing happens", apply: () => "The dark keeps its secrets." },
    ] },
  { title: "A Keeper Who Stayed", art: "🧓",
    text: "An old keeper tends a lantern that burned out decades ago. 'Trade you,' she says. 'A memory for a memory.'",
    choices: [
      { label: "Trade a memory", sub: "Remove a random card, gain 60 gold", apply: (run) => { if (run.deck.length > 5) run.deck.splice(run.rng.int(0, run.deck.length - 1), 1); run.gold += 60; return "You forget something small. Your purse is heavier."; } },
      { label: "Share your oil", sub: "Lose 30 gold, upgrade a random card", apply: (run) => { run.gold = Math.max(0, run.gold - 30); const c = run.rng.pick(run.deck.filter((x) => !x.upgraded)); if (c) c.upgraded = true; return "Her lantern flares. So does one of your cards."; } },
      { label: "Bow and pass", sub: "Heal 6 HP", apply: (run) => { run.hp = Math.min(run.maxHp, run.hp + 6); return "She nods, as keepers do."; } },
    ] },
  { title: "The Oil Merchant's Ghost", art: "👻",
    text: "'Finest whale oil this side of drowning!' The ghost merchant grins with too many teeth.",
    choices: [
      { label: "Buy a round", sub: "Lose 40 gold, gain 2 potions", apply: (run) => { run.gold = Math.max(0, run.gold - 40); run.potions.push("energy_potion", "heal_potion"); run.potions = run.potions.slice(0, 3); return "The potions are real. Probably."; } },
      { label: "Haggle hard", sub: "50%: gain 80 gold. Else lose 6 HP", apply: (run) => run.rng.chance(0.5) ? (run.gold += 80, "The ghost respects audacity.") : (run.hp -= 6, "The ghost does not.") },
      { label: "No deal", sub: "Nothing happens", apply: () => "He shrugs into the fog." },
    ] },
];
