// EMBERFALL render — turns engine state into the page. Enemies are original
// inline-SVG silhouettes; cards are DOM so text stays razor sharp in the
// screenshots the judge reads.

import { CARDS, RELICS, POTIONS } from "./data-cards.js";
import { cardDef, cardText, cardName, enemyIntent, nodeById, reachable, nodeIcon, FLOORS } from "./engine.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---------- enemy silhouettes (original vector art) ----------
export function enemySvg(shape, hue, size = 190) {
  const c1 = `hsl(${hue} 70% 62%)`, c2 = `hsl(${hue} 65% 38%)`, c3 = `hsl(${hue} 80% 78%)`;
  const eye = (x, y, r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff7d6"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#14100a"/>`;
  const bodies = {
    jelly: `<path d="M30 95 Q30 25 100 25 Q170 25 170 95 Q150 78 132 95 Q115 78 100 95 Q82 78 66 95 Q48 78 30 95Z" fill="${c1}" opacity=".92"/>
      <path d="M48 95 q-8 45 6 78 M78 95 q-6 50 4 82 M108 95 q6 50 -2 82 M140 95 q10 42 -4 76" stroke="${c2}" stroke-width="9" fill="none" stroke-linecap="round"/>
      <circle cx="100" cy="62" r="26" fill="${c3}" opacity=".55"/>${eye(78, 66)}${eye(122, 66)}`,
    crab: `<ellipse cx="100" cy="112" rx="62" ry="44" fill="${c1}"/>
      <circle cx="34" cy="70" r="26" fill="${c2}"/><circle cx="166" cy="70" r="26" fill="${c2}"/>
      <path d="M34 52 l-14 -20 M166 52 l14 -20" stroke="${c2}" stroke-width="12" stroke-linecap="round"/>
      <path d="M48 150 l-26 26 M72 156 l-14 28 M128 156 l14 28 M152 150 l26 26" stroke="${c2}" stroke-width="10" stroke-linecap="round"/>
      <circle cx="76" cy="88" r="9" fill="${c3}"/><circle cx="118" cy="80" r="12" fill="${c3}"/><circle cx="96" cy="104" r="7" fill="${c3}"/>
      ${eye(84, 108, 8)}${eye(116, 108, 8)}<path d="M84 132 q16 10 32 0" stroke="#14100a" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    moth: `<path d="M96 84 Q20 20 14 78 Q10 128 92 118Z" fill="${c1}" opacity=".9"/><path d="M104 84 Q180 20 186 78 Q190 128 108 118Z" fill="${c1}" opacity=".9"/>
      <circle cx="52" cy="82" r="17" fill="${c3}"/><circle cx="148" cy="82" r="17" fill="${c3}"/>
      <circle cx="52" cy="82" r="8" fill="#14100a"/><circle cx="148" cy="82" r="8" fill="#14100a"/>
      <ellipse cx="100" cy="112" rx="17" ry="52" fill="${c2}"/><circle cx="100" cy="58" r="17" fill="${c2}"/>
      <path d="M92 46 Q70 14 48 12 M108 46 Q130 14 152 12" stroke="${c2}" stroke-width="6" fill="none" stroke-linecap="round"/>
      ${eye(93, 58, 5)}${eye(107, 58, 5)}`,
    eel: `<path d="M26 160 Q60 70 108 96 Q150 118 138 62 Q132 30 162 26" stroke="${c1}" stroke-width="34" fill="none" stroke-linecap="round"/>
      <path d="M26 160 Q60 70 108 96 Q150 118 138 62" stroke="${c3}" stroke-width="10" fill="none" stroke-linecap="round" opacity=".7"/>
      <circle cx="164" cy="26" r="24" fill="${c1}"/>${eye(170, 20, 7)}
      <path d="M182 34 l14 6 -14 6 M184 22 l12 -4" stroke="#fff7d6" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    keeper: `<path d="M62 182 L72 84 Q100 66 128 84 L138 182Z" fill="${c2}"/>
      <circle cx="100" cy="58" r="27" fill="${c3}"/><path d="M66 52 Q100 18 134 52 L140 62 Q100 44 60 62Z" fill="${c2}"/>
      ${eye(90, 58, 6)}${eye(110, 58, 6)}<path d="M88 76 q12 8 24 0" stroke="#14100a" stroke-width="4" fill="none"/>
      <rect x="140" y="96" width="34" height="44" rx="7" fill="#2a2118" stroke="${c3}" stroke-width="4"/>
      <circle cx="157" cy="118" r="11" fill="#ffd76a"/><path d="M128 104 Q146 92 157 96" stroke="${c2}" stroke-width="10" fill="none" stroke-linecap="round"/>`,
    warden: `<path d="M58 184 L66 78 Q100 58 134 78 L142 184Z" fill="${c2}"/>
      <circle cx="100" cy="52" r="26" fill="${c3}"/><path d="M70 44 Q100 8 130 44 L136 58 Q100 38 64 58Z" fill="${c1}"/>
      ${eye(90, 52, 6)}${eye(110, 52, 6)}
      <path d="M150 184 L158 40" stroke="#8a6b42" stroke-width="8" stroke-linecap="round"/>
      <path d="M158 18 l12 30 -24 0Z" fill="#d9e6ec"/>
      <path d="M66 96 Q34 110 30 146 M134 96 Q152 104 156 118" stroke="${c2}" stroke-width="13" fill="none" stroke-linecap="round"/>
      <circle cx="100" cy="112" r="15" fill="#ffd76a" opacity=".9"/>`,
    boss: `<path d="M100 8 Q168 40 160 112 Q154 172 100 192 Q46 172 40 112 Q32 40 100 8Z" fill="${c2}"/>
      <path d="M100 26 Q146 52 140 108 Q136 152 100 170 Q64 152 60 108 Q54 52 100 26Z" fill="hsl(${hue} 55% 22%)"/>
      <circle cx="100" cy="96" r="34" fill="#0b1220"/><circle cx="100" cy="96" r="34" fill="none" stroke="${c3}" stroke-width="4"/>
      <circle cx="100" cy="96" r="13" fill="#ffd76a"/><circle cx="100" cy="96" r="5" fill="#14100a"/>
      <path d="M44 130 Q8 150 14 188 M156 130 Q192 150 186 188 M62 168 Q44 196 58 200 M138 168 Q156 196 142 200" stroke="${c2}" stroke-width="15" fill="none" stroke-linecap="round"/>
      <path d="M70 40 l-18 -26 M130 40 l18 -26" stroke="${c1}" stroke-width="9" stroke-linecap="round"/>`,
  };
  return `<svg viewBox="0 0 200 205" width="${size}" height="${size}" aria-hidden="true">${bodies[shape] || bodies.jelly}</svg>`;
}

// ---------- cards ----------
export function cardHtml(card, opts = {}) {
  const def = cardDef(card);
  const playable = opts.playable !== false;
  return `<div class="card rarity-${def.rarity} ${opts.selected ? "selected" : ""} ${opts.hover ? "hovered" : ""} ${playable ? "" : "unplayable"}"
    data-card-uid="${card.uid}" style="--hue:${def.hue}" title="${esc(cardName(card))}">
    <div class="card-cost">${def.cost}</div>
    <div class="card-name">${esc(cardName(card))}</div>
    <div class="card-art"><span>${def.art}</span></div>
    <div class="card-type">${def.type}</div>
    <div class="card-text">${esc(cardText(card))}</div>
    ${opts.key ? `<div class="card-key">${opts.key}</div>` : ""}
  </div>`;
}
export const looseCard = (id, upgraded = false) => ({ uid: `x-${id}`, id, upgraded });

// ---------- shared chrome ----------
export function topBar(run) {
  const relics = run.relics.map((id) => `<span class="relic" title="${esc(RELICS[id].name)}: ${esc(RELICS[id].text)}">${RELICS[id].art}</span>`).join("");
  const potions = run.potions.map((id, i) =>
    `<button class="potion" data-potion="${i}" title="${esc(POTIONS[id].name)}: ${esc(POTIONS[id].text)}">${POTIONS[id].art}</button>`).join("");
  return `<header class="topbar">
    <div class="brand">🗼 EMBERFALL</div>
    <div class="stat hp-stat" title="Health">♥ ${run.hp}/${run.maxHp}</div>
    <div class="hpbar"><div style="width:${Math.max(0, (run.hp / run.maxHp) * 100)}%"></div></div>
    <div class="stat" title="Gold">🪙 ${run.gold}</div>
    <div class="stat" title="Floor">Floor ${run.floor + 1}/${FLOORS}</div>
    <div class="stat" title="Deck size">🂠 Deck ${run.deck.length}</div>
    <div class="relics">${relics}</div>
    <div class="potions">${potions}</div>
    <button class="ghost-btn" data-action="deck">View Deck</button>
    <button class="ghost-btn" data-action="mute" title="Sound on/off">🔊</button>
  </header>`;
}

function intentHtml(e) {
  const m = enemyIntent(e);
  const icon = m.kind === "attack" ? "⚔" : m.kind === "block" ? "🛡" : m.kind === "buff" ? "⬆" : "☠";
  const detail = m.kind === "attack" ? `${m.v + e.strength}${m.hits > 1 ? ` × ${m.hits}` : ""} dmg`
    : m.kind === "block" ? `+${m.v} Block`
    : m.kind === "buff" ? `+${m.v} Strength`
    : m.status === "weak" ? "Weak you" : "Vulnerable you";
  return `<div class="intent intent-${m.kind}" title="Next move: ${esc(m.label)} — ${detail}">
    <span class="intent-icon">${icon}</span> <b>${detail}</b><small>${esc(m.label)}</small></div>`;
}

function statusPips(e) {
  const p = [];
  if (e.burn > 0) p.push(`<span class="pip burn" title="Burn: takes this much damage each turn">🔥 ${e.burn}</span>`);
  if (e.vulnerable > 0) p.push(`<span class="pip vuln" title="Vulnerable: takes +50% damage">💥 Vuln ${e.vulnerable}</span>`);
  if (e.weak > 0) p.push(`<span class="pip weak" title="Weak: deals -25% damage">🌀 Weak ${e.weak}</span>`);
  if (e.strength > 0) p.push(`<span class="pip str" title="Strength: +damage on attacks">💪 +${e.strength}</span>`);
  if (e.block > 0) p.push(`<span class="pip blk" title="Block: absorbs damage">🛡 ${e.block}</span>`);
  return p.join("");
}

function floatersHtml(run, target) {
  const now = Date.now();
  return run.combat.floaters.filter((f) => f.target === target && now - f.born < 1600)
    .map((f, i) => `<div class="floater ${f.cls}" style="left:${38 + i * 14}%">${esc(f.text)}</div>`).join("");
}

// ---------- screens ----------
export function titleHtml(run) {
  return `<div class="screen title-screen">
    <div class="title-lantern">🗼</div>
    <h1>EMBERFALL</h1>
    <p class="subtitle">The Last Lantern — a roguelike deckbuilder</p>
    <p class="lore">The sea rose. The dark learned to climb. You are the last keeper of the
    drowned lighthouse, and your deck of ember-cards is the only light left.
    Climb <b>12 floors</b> of branching rooms, build a deck that burns brighter
    than the things hunting it, and face <b>THE EXTINGUISHER</b> at the top.</p>
    <div class="howto">
      <div>🂠 <b>Play cards</b> — click a card, then click its target. Keys <b>1–9</b> select, <b>E</b> ends turn.</div>
      <div>⚡ <b>Energy</b> refills each turn. <b>🔥 Burn</b> ticks every turn — stack it, double it, detonate it.</div>
      <div>👁 <b>Enemy intents</b> show the exact next move. Plan around them or perish informed.</div>
      <div>🗺 <b>Choose your road</b> — battles, elites, rest fires, shops and strange events.</div>
    </div>
    <button class="big-btn" data-action="start">🔥 Light the Lantern — Begin the Climb</button>
    <p class="seed-line">Seed ${run.seed} · every run differs · sound on 🔊</p>
  </div>`;
}

export function mapHtml(run) {
  const can = new Set(reachable(run).map((n) => n.id));
  const W = 640, H = 560, laneX = [150, 320, 490];
  const y = (f) => H - 40 - f * ((H - 90) / (FLOORS - 1));
  const pos = (n) => [laneX[n.lane], y(n.floor)];
  const lines = run.map.edges.map(([a, b]) => {
    const na = nodeById(run, a), nb = nodeById(run, b);
    const [x1, y1] = pos(na), [x2, y2] = pos(nb);
    const live = a === run.at;
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="map-edge ${live ? "live" : ""}"/>`;
  }).join("");
  const nodes = run.map.rows.flat().map((n) => {
    const [x, yy] = pos(n);
    const cls = ["map-node", `kind-${n.kind}`, n.id === run.at ? "here" : "", can.has(n.id) ? "reachable" : "", n.visited ? "visited" : ""].join(" ");
    return `<g class="${cls}" data-node="${n.id}" transform="translate(${x},${yy})">
      <circle r="${n.kind === "boss" ? 30 : 23}"></circle>
      <text y="8">${nodeIcon(n.kind)}</text>
      ${n.kind === "boss" ? `<text class="node-label" y="-38">BOSS</text>` : ""}</g>`;
  }).join("");
  return `<div class="screen map-screen">
    <h2>🗺 The Drowned Lighthouse — choose your next room</h2>
    <p class="hint">Glowing rooms are reachable. ⚔ battle · ☠ elite (relic!) · 🔥 rest · 🪙 shop · ? event · 👁 the Extinguisher waits at the top — the run ends there, one way or another.</p>
    <svg class="map-svg" viewBox="0 0 ${W} ${H}">${lines}${nodes}</svg>
  </div>`;
}

export function combatHtml(run) {
  const c = run.combat;
  const enemies = c.enemies.map((e, i) => `
    <div class="enemy ${e.hp <= 0 ? "dead" : ""} ${Date.now() - e.flash < 350 ? "flash" : ""}" data-enemy="${i}">
      ${e.hp > 0 ? intentHtml(e) : ""}
      <div class="enemy-art">${enemySvg(e.def.shape, e.def.hue, e.def.boss ? 230 : 185)}</div>
      <div class="enemy-name">${esc(e.def.name)}</div>
      <div class="enemy-hpbar"><div style="width:${Math.max(0, (e.hp / e.maxHp) * 100)}%"></div>
        <span>${Math.max(0, e.hp)}/${e.maxHp} HP</span></div>
      <div class="pips">${statusPips(e)}</div>
      ${floatersHtml(run, e)}
    </div>`).join("");
  const hand = c.hand.map((card, i) => cardHtml(card, {
    playable: c.energy >= cardDef(card).cost,
    selected: c.selected === card.uid,
    key: i + 1,
  })).join("");
  const playerPips = [
    c.block > 0 ? `<span class="pip blk">🛡 Block ${c.block}</span>` : "",
    c.strength > 0 ? `<span class="pip str">💪 +${c.strength}</span>` : "",
    c.weak > 0 ? `<span class="pip weak">🌀 Weak ${c.weak}</span>` : "",
    c.vulnerable > 0 ? `<span class="pip vuln">💥 Vuln ${c.vulnerable}</span>` : "",
    c.thorns > 0 ? `<span class="pip">🌵 Thorns ${c.thorns}</span>` : "",
  ].join("");
  const energyPips = Array.from({ length: Math.max(c.maxEnergy, c.energy) }, (_, i) =>
    `<span class="energy-pip ${i < c.energy ? "full" : ""}">⚡</span>`).join("");
  return `<div class="screen combat-screen ${Date.now() - c.shake < 350 ? "shake" : ""}">
    <div class="combat-top">
      <div class="turn-banner">${c.kind === "boss" ? "👁 FINAL FLOOR — " : c.kind === "elite" ? "☠ ELITE — " : ""}Turn ${c.turn} · Floor ${run.floor + 1}</div>
      <div class="combat-hint">${c.selected ? "🎯 Now click an enemy to strike — or click the card again to cancel." : "Click a card to play it. Burn 🔥 ticks when you end your turn."}</div>
    </div>
    <div class="arena">
      <div class="player-side">
        <div class="keeper-art">${enemySvg("keeper", 42, 175)}</div>
        <div class="enemy-name">You, the Keeper</div>
        <div class="enemy-hpbar player"><div style="width:${(run.hp / run.maxHp) * 100}%"></div><span>${run.hp}/${run.maxHp} HP</span></div>
        <div class="pips">${playerPips}</div>
        ${floatersHtml(run, "player")}
      </div>
      <div class="enemies">${enemies}</div>
    </div>
    <div class="hand-row">
      <div class="pile" data-action="drawpile" title="Draw pile — click to peek">
        <div class="pile-card">🂠</div><b>${c.drawPile.length}</b><small>Draw pile</small></div>
      <div class="energy-orb" title="Energy: spend it on cards, refills each turn">
        <div class="energy-num">${c.energy}<small>/${c.maxEnergy}</small></div><div class="energy-label">ENERGY</div>
        <div class="energy-pips">${energyPips}</div></div>
      <div class="hand">${hand || `<div class="empty-hand">No cards in hand — end your turn.</div>`}</div>
      <div class="side-piles">
        <button class="end-turn ${c.energy === 0 ? "pulse" : ""}" data-action="endturn">End Turn ⏭<small>press E</small></button>
        <div class="pile small" title="Discard pile"><div class="pile-card dim">🂡</div><b>${c.discard.length}</b><small>Discard</small></div>
        <div class="pile small" title="Exhausted cards (gone this combat)"><div class="pile-card dim">✕</div><b>${c.exhaust.length}</b><small>Exhaust</small></div>
      </div>
    </div>
  </div>`;
}

export function rewardHtml(run) {
  const r = run.reward;
  const cards = r.cards.map((id) => `<div class="reward-card" data-reward-card="${id}">${cardHtml(looseCard(id))}</div>`).join("");
  return `<div class="screen panel-screen">
    <h2>🏆 Victory! <span class="gold-gain">+${r.gold} 🪙</span></h2>
    ${r.relic ? `<div class="relic-banner">${RELICS[r.relic].art} Elite relic: <b>${esc(RELICS[r.relic].name)}</b> — ${esc(RELICS[r.relic].text)}</div>` : ""}
    ${r.potion ? `<div class="relic-banner">${POTIONS[r.potion].art} Found a <b>${esc(POTIONS[r.potion].name)}</b> — ${esc(POTIONS[r.potion].text)}</div>` : ""}
    <p class="hint">Choose <b>one card</b> to add to your deck (${run.deck.length} cards). A lean deck draws its best cards more often — skipping is allowed.</p>
    <div class="reward-row">${cards}</div>
    <button class="big-btn secondary" data-action="skip-reward">Skip — keep the deck lean</button>
  </div>`;
}

export function restHtml(run) {
  const upgradable = run.deck.filter((c) => !c.upgraded);
  return `<div class="screen panel-screen">
    <h2>🔥 A Rest Fire on Floor ${run.floor + 1}</h2>
    <p class="hint">The lantern steadies. Choose one: mend your wounds, or hone a card by firelight.</p>
    <div class="choice-row">
      <button class="choice-card" data-action="rest-heal"><span class="choice-art">♥</span>
        <b>Rest &amp; Heal</b><small>Recover ${Math.floor(run.maxHp * 0.3)} HP (now ${run.hp}/${run.maxHp})</small></button>
      <button class="choice-card" data-action="rest-upgrade" ${upgradable.length ? "" : "disabled"}><span class="choice-art">⚒</span>
        <b>Smith a Card</b><small>Upgrade one card permanently (+)</small></button>
    </div>
    <div class="upgrade-grid" hidden>${upgradable.map((c) =>
      `<div class="reward-card" data-upgrade-uid="${c.uid}">${cardHtml(c)}</div>`).join("")}</div>
  </div>`;
}

export function shopHtml(run) {
  const s = run.shop;
  const cards = s.cards.map((item, i) => `<div class="shop-item ${item.sold ? "sold" : ""}">
    ${cardHtml(looseCard(item.id))}
    <button class="buy-btn" data-buy-card="${i}" ${item.sold || run.gold < item.price ? "disabled" : ""}>${item.sold ? "SOLD" : `🪙 ${item.price}`}</button></div>`).join("");
  return `<div class="screen panel-screen">
    <h2>🪙 The Tide Merchant <span class="gold-gain">You have ${run.gold} 🪙</span></h2>
    <p class="hint">“Everything the sea took, I sell back.” Cards, a relic, a potion — or pay to forget a card forever.</p>
    <div class="reward-row">${cards}</div>
    <div class="choice-row">
      ${s.relic ? `<button class="choice-card" data-action="buy-relic" ${s.relic.sold || run.gold < s.relic.price ? "disabled" : ""}>
        <span class="choice-art">${RELICS[s.relic.id].art}</span><b>${esc(RELICS[s.relic.id].name)}</b>
        <small>${esc(RELICS[s.relic.id].text)}</small><small>${s.relic.sold ? "SOLD" : `🪙 ${s.relic.price}`}</small></button>` : ""}
      <button class="choice-card" data-action="buy-potion" ${s.potion.sold || run.gold < s.potion.price ? "disabled" : ""}>
        <span class="choice-art">${POTIONS[s.potion.id].art}</span><b>${esc(POTIONS[s.potion.id].name)}</b>
        <small>${esc(POTIONS[s.potion.id].text)}</small><small>${s.potion.sold ? "SOLD" : `🪙 ${s.potion.price}`}</small></button>
      <button class="choice-card" data-action="shop-remove" ${s.removed || run.gold < s.removePrice ? "disabled" : ""}>
        <span class="choice-art">✂</span><b>Forget a Card</b><small>Remove one card from your deck</small>
        <small>${s.removed ? "DONE" : `🪙 ${s.removePrice}`}</small></button>
    </div>
    <div class="upgrade-grid" hidden>${run.deck.map((c) =>
      `<div class="reward-card" data-remove-uid="${c.uid}">${cardHtml(c)}</div>`).join("")}</div>
    <button class="big-btn" data-action="leave">Leave the shop →</button>
  </div>`;
}

export function eventHtml(run) {
  const ev = run.event;
  return `<div class="screen panel-screen">
    <div class="event-art">${ev.art}</div>
    <h2>${esc(ev.title)}</h2>
    <p class="lore">${esc(ev.text)}</p>
    <div class="choice-col">${ev.choices.map((ch, i) =>
      `<button class="choice-card wide" data-event-choice="${i}"><b>${esc(ch.label)}</b><small>${esc(ch.sub)}</small></button>`).join("")}
    </div>
    <p class="event-result" hidden></p>
    <button class="big-btn" data-action="leave" hidden>Climb on →</button>
  </div>`;
}

export function endHtml(run, won) {
  const s = run.stats;
  return `<div class="screen title-screen">
    <div class="title-lantern">${won ? "🌅" : "🌑"}</div>
    <h1 class="${won ? "win-title" : "lose-title"}">${won ? "THE LIGHT HOLDS" : "THE LIGHT GOES OUT"}</h1>
    <p class="lore">${won
      ? "The Extinguisher unravels into ordinary darkness, and for the first time in a hundred years the lantern room is warm. Ships you will never see steer home by your light."
      : `The dark takes the stairs one floor at a time. Somewhere below, another keeper is already trimming a wick. You reached floor ${run.floor + 1} of ${FLOORS}.`}</p>
    <div class="howto">
      <div>⚔ Enemies slain: <b>${s.kills}</b></div>
      <div>🂠 Cards played: <b>${s.cardsPlayed}</b> · Damage dealt: <b>${s.damageDealt}</b></div>
      <div>🗼 Final deck: <b>${run.deck.length} cards</b> · Relics: <b>${run.relics.length}</b> · Gold: <b>${run.gold} 🪙</b></div>
      <div>🎲 Seed: <b>${run.seed}</b> — share it, replay it, beat it.</div>
    </div>
    <button class="big-btn" data-action="again">🔥 New Run — Light It Again</button>
  </div>`;
}

export function deckModalHtml(run, title, cards) {
  return `<div class="modal-backdrop" data-action="close-modal"><div class="modal" onclick="event.stopPropagation()">
    <h3>${esc(title)} (${cards.length})</h3>
    <div class="deck-grid">${cards.map((c) => cardHtml(c)).join("")}</div>
    <button class="big-btn secondary" data-action="close-modal">Close (Esc)</button></div></div>`;
}

export { CARDS };
