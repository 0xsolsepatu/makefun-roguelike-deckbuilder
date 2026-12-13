// EMBERFALL main — input, screen flow, and the staged screenshot scenes.
// ?shot=combat|map|reward|boss&seed=N renders a real mid-run moment of the
// actual game (same engine, same render) for the entry screenshots.

import {
  newRun, startCombat, playCard, endTurn, usePotion, needsTarget, nodeById,
  reachable, gainRelic, makeShop, EVENTS, newCard, cardDef,
} from "./engine.js";
import {
  topBar, titleHtml, mapHtml, combatHtml, rewardHtml, restHtml, shopHtml,
  eventHtml, endHtml, deckModalHtml,
} from "./render.js";
import { sfx, toggleMute, isMuted } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
let run = newRun(seed);
let modal = null;
const app = document.getElementById("app");

function render() {
  const screens = {
    title: titleHtml, map: mapHtml, combat: combatHtml, reward: rewardHtml,
    rest: restHtml, shop: shopHtml, event: eventHtml,
    win: (r) => endHtml(r, true), lose: (r) => endHtml(r, false),
  };
  app.innerHTML = topBar(run) + screens[run.screen](run) + (modal || "");
  const muteBtn = app.querySelector('[data-action="mute"]');
  if (muteBtn) muteBtn.textContent = isMuted() ? "🔇" : "🔊";
}

function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast"; el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1900);
}

function afterAction() {
  if (run.screen === "win") sfx.win();
  if (run.screen === "lose") sfx.lose();
  render();
}

function enterNode(node) {
  run.at = node.id;
  run.floor = node.floor;
  node.visited = true;
  if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
    startCombat(run, node.kind);
    sfx.fire();
  } else if (node.kind === "rest") run.screen = "rest";
  else if (node.kind === "shop") { run.shop = makeShop(run); run.screen = "shop"; }
  else if (node.kind === "event") { run.event = run.rng.pick(EVENTS); run.screen = "event"; }
  else run.screen = "map";
  render();
}

function tryPlay(card, target) {
  const before = run.screen;
  const res = playCard(run, card, target);
  if (!res.ok) { toast(res.why); return; }
  const t = cardDef(card).type;
  if (t === "Attack") sfx.attack(); else if (t === "Power") sfx.heal(); else sfx.card();
  if (run.screen !== before && run.screen === "reward") sfx.gold();
  afterAction();
}

app.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-action],[data-card-uid],[data-enemy],[data-node],[data-reward-card],[data-upgrade-uid],[data-remove-uid],[data-buy-card],[data-event-choice],[data-potion]");
  if (!el) return;
  const c = run.combat;

  if (el.dataset.potion !== undefined && run.screen === "combat") {
    const idx = Number(el.dataset.potion);
    const target = c.enemies.find((e) => e.hp > 0);
    const res = usePotion(run, idx, target);
    if (res.ok) { sfx.heal(); afterAction(); } else toast(res.why || "Cannot use that now");
    return;
  }
  if (el.dataset.node) {
    const node = nodeById(run, el.dataset.node);
    if (reachable(run).some((n) => n.id === node.id)) { sfx.click(); enterNode(node); }
    else if (node.id !== run.at) toast("That room is not reachable from here — follow the glowing road.");
    return;
  }
  if (el.dataset.rewardCard) {
    run.deck.push(newCard(el.dataset.rewardCard));
    if (run.reward.relic) gainRelic(run, run.reward.relic);
    if (run.reward.potion && run.potions.length < 3) run.potions.push(run.reward.potion);
    run.reward = null; run.screen = "map"; sfx.card(); render();
    toast("Card added to your deck 🂠");
    return;
  }
  if (el.dataset.upgradeUid) {
    const card = run.deck.find((x) => x.uid === Number(el.dataset.upgradeUid));
    if (card) card.upgraded = true;
    run.screen = "map"; sfx.heal(); render(); toast("Card upgraded ⚒");
    return;
  }
  if (el.dataset.removeUid) {
    run.deck = run.deck.filter((x) => x.uid !== Number(el.dataset.removeUid));
    run.gold -= run.shop.removePrice; run.shop.removed = true;
    sfx.gold(); render(); toast("Forgotten. The deck breathes easier.");
    return;
  }
  if (el.dataset.buyCard !== undefined) {
    const item = run.shop.cards[Number(el.dataset.buyCard)];
    if (item && !item.sold && run.gold >= item.price) {
      run.gold -= item.price; item.sold = true;
      run.deck.push(newCard(item.id)); sfx.gold(); render();
    }
    return;
  }
  if (el.dataset.eventChoice !== undefined) {
    const choice = run.event.choices[Number(el.dataset.eventChoice)];
    const result = choice.apply(run);
    if (run.hp <= 0) { run.screen = "lose"; afterAction(); return; }
    render();
    const box = app.querySelector(".event-result");
    const leave = app.querySelector('[data-action="leave"]');
    const col = app.querySelector(".choice-col");
    if (col) col.hidden = true;
    if (box) { box.hidden = false; box.textContent = result; }
    if (leave) leave.hidden = false;
    sfx.click();
    return;
  }
  if (el.dataset.enemy !== undefined && run.screen === "combat") {
    const enemy = c.enemies[Number(el.dataset.enemy)];
    if (c.selected) {
      const card = c.hand.find((x) => x.uid === c.selected);
      if (card) tryPlay(card, enemy);
    } else toast(`${enemy.def.name}: ${enemy.hp}/${enemy.maxHp} HP — select a card first, then click the enemy.`);
    return;
  }
  if (el.dataset.cardUid && run.screen === "combat") {
    const card = c.hand.find((x) => String(x.uid) === el.dataset.cardUid);
    if (!card) return;
    if (c.energy < cardDef(card).cost) { toast("Not enough Energy ⚡ — end your turn to refill."); return; }
    if (needsTarget(card)) {
      const alive = c.enemies.filter((e) => e.hp > 0);
      if (alive.length === 1) tryPlay(card, alive[0]);
      else { c.selected = c.selected === card.uid ? null : card.uid; sfx.click(); render(); }
    } else tryPlay(card, null);
    return;
  }

  switch (el.dataset.action) {
    case "start": run.screen = "map"; sfx.fire(); render(); break;
    case "again": run = newRun(Math.floor(Math.random() * 1e9)); modal = null; render(); break;
    case "endturn": if (run.screen === "combat") { sfx.turn(); endTurn(run); afterAction(); } break;
    case "skip-reward":
      if (run.reward.relic) gainRelic(run, run.reward.relic);
      if (run.reward.potion && run.potions.length < 3) run.potions.push(run.reward.potion);
      run.reward = null; run.screen = "map"; render(); break;
    case "rest-heal":
      run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
      run.screen = "map"; sfx.heal(); render(); toast("You rest. The flame steadies. ♥"); break;
    case "rest-upgrade": case "shop-remove": {
      const grid = app.querySelector(".upgrade-grid");
      if (grid) grid.hidden = !grid.hidden;
      break; }
    case "buy-relic": {
      const s = run.shop.relic;
      if (s && !s.sold && run.gold >= s.price) { run.gold -= s.price; s.sold = true; gainRelic(run, s.id); sfx.gold(); render(); }
      break; }
    case "buy-potion": {
      const s = run.shop.potion;
      if (s && !s.sold && run.gold >= s.price && run.potions.length < 3) {
        run.gold -= s.price; s.sold = true; run.potions.push(s.id); sfx.gold(); render();
      } else if (run.potions.length >= 3) toast("Potion belt is full (3).");
      break; }
    case "leave": run.screen = "map"; sfx.click(); render(); break;
    case "deck": modal = deckModalHtml(run, "Your Deck", [...run.deck].sort((a, b) => cardDef(a).cost - cardDef(b).cost)); render(); break;
    case "drawpile":
      if (run.combat) { modal = deckModalHtml(run, "Draw Pile (shuffled)", run.combat.drawPile); render(); }
      break;
    case "close-modal": modal = null; render(); break;
    case "mute": toggleMute(); render(); break;
  }
});

document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") { modal = null; if (run.combat) run.combat.selected = null; render(); return; }
  if (run.screen === "title" && (ev.key === "Enter" || ev.key === " ")) { run.screen = "map"; render(); return; }
  if (run.screen !== "combat") return;
  if (ev.key.toLowerCase() === "e") { sfx.turn(); endTurn(run); afterAction(); return; }
  const n = Number(ev.key);
  if (n >= 1 && n <= run.combat.hand.length) {
    const card = run.combat.hand[n - 1];
    if (run.combat.energy < cardDef(card).cost) { toast("Not enough Energy ⚡"); return; }
    if (needsTarget(card)) {
      const alive = run.combat.enemies.filter((e) => e.hp > 0);
      if (alive.length === 1) tryPlay(card, alive[0]);
      else { run.combat.selected = card.uid; render(); toast("🎯 Click an enemy to strike."); }
    } else tryPlay(card, null);
  }
});

// ---------- staged screenshot scenes (real engine state) ----------
function stage(shot) {
  run.relics = ["brass_key", "ember_crown", "prism"];
  run.potions = ["fire_potion", "energy_potion"];
  run.gold = 186;
  run.deck = [
    "ember_strike", "ember_strike", "lantern_guard", "lantern_guard", "kindle", "kindle",
    "oil_splash", "flare_arc", "backdraft", "bellows", "cinder_wall", "glass_lens",
    "ember_rain", "stoke", "inferno_pact", "wick_trim",
  ].map((id, i) => newCard(id, i === 8 || i === 13));
  if (shot === "map") {
    run.floor = 4; run.at = "n4-1"; run.hp = 54;
    for (const n of run.map.rows.flat()) if (n.floor <= 4) n.visited = true;
    run.screen = "map";
  } else if (shot === "reward") {
    run.floor = 6; run.hp = 47;
    run.reward = { gold: 48, cards: ["inferno_pact", "ash_phoenix", "eternal_flame", "mirror_shield"], relic: "whale_oil", potion: "heal_potion" };
    run.screen = "reward";
  } else if (shot === "boss") {
    run.floor = 11; run.hp = 58;
    startCombat(run, "boss");
    const c = run.combat;
    c.enemies[0].hp = 121; c.enemies[0].burn = 9; c.enemies[0].vulnerable = 2; c.enemies[0].moveIdx = 4;
    c.hand = ["inferno_pact", "backdraft", "ember_rain", "cinder_wall", "oil_splash"].map((id, i) => newCard(id, i === 1));
    c.energy = 3; c.block = 11; c.strength = 2; c.turn = 6;
    c.selected = c.hand[1].uid;
    c.floaters = [
      { target: c.enemies[0], text: "🔥 -9", cls: "burn", id: 9001, born: Date.now() },
      { target: "player", text: "+11 🛡", cls: "blk", id: 9002, born: Date.now() },
    ];
  } else { // combat — the cover shot
    run.floor = 5; run.hp = 61;
    startCombat(run, "battle");
    const c = run.combat;
    // Keep the readable two-enemy scene regardless of the rolled pack.
    c.enemies = c.enemies.slice(0, 2);
    while (c.enemies.length < 2) c.enemies.push({ ...c.enemies[0] });
    c.enemies[0].hp = Math.floor(c.enemies[0].maxHp * 0.62);
    c.enemies[0].burn = 5; c.enemies[0].vulnerable = 1;
    c.enemies[1].hp = Math.floor(c.enemies[1].maxHp * 0.85);
    c.enemies[1].burn = 2;
    c.hand = ["kindle", "backdraft", "cinder_wall", "glass_lens", "ember_strike"].map((id, i) => newCard(id, i === 1));
    c.energy = 3; c.block = 8; c.turn = 3;
    c.selected = c.hand[1].uid;
    c.floaters = [
      { target: c.enemies[0], text: "-14", cls: "dmg", id: 9003, born: Date.now() },
      { target: c.enemies[0], text: "🔥 Burn 5", cls: "burn", id: 9004, born: Date.now() },
      { target: "player", text: "+8 🛡", cls: "blk", id: 9005, born: Date.now() },
    ];
  }
}

const shot = params.get("shot");
if (shot) stage(shot);
render();
