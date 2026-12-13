// EMBERFALL — the drowned things that climb toward your light.
// Each enemy has a readable intent cycle: the player always sees the exact
// next move (damage number, block, buff, or debuff) before it lands.
// shape: which original SVG silhouette render.js draws for this creature.

export const ENEMIES = {
  gloom_jelly: { name: "Gloom Jelly", hp: [28, 34], shape: "jelly", hue: 265, gold: [10, 18],
    moves: [
      { kind: "attack", v: 7, label: "Sting" },
      { kind: "debuff", status: "weak", v: 1, label: "Numbing Mist" },
      { kind: "attack", v: 10, label: "Pulse Slam" },
    ] },
  barnacle_crab: { name: "Barnacle Crab", hp: [36, 44], shape: "crab", hue: 18, gold: [12, 20],
    moves: [
      { kind: "block", v: 9, label: "Shell Up" },
      { kind: "attack", v: 8, label: "Claw Snap" },
      { kind: "attack", v: 6, hits: 2, label: "Double Pinch" },
    ] },
  lamp_moth: { name: "Lamp Moth", hp: [24, 30], shape: "moth", hue: 45, gold: [10, 16],
    moves: [
      { kind: "attack", v: 6, label: "Wing Buffet" },
      { kind: "buff", status: "strength", v: 2, label: "Drink the Light" },
      { kind: "attack", v: 9, label: "Dive" },
    ] },
  rust_eel: { name: "Rust Eel", hp: [32, 40], shape: "eel", hue: 150, gold: [12, 22],
    moves: [
      { kind: "attack", v: 5, hits: 2, label: "Coil Strike" },
      { kind: "attack", v: 11, label: "Lunge" },
      { kind: "debuff", status: "vulnerable", v: 1, label: "Exposing Shock" },
    ] },
  drowned_keeper: { name: "Drowned Keeper", hp: [44, 52], shape: "keeper", hue: 205, gold: [16, 26],
    moves: [
      { kind: "attack", v: 9, label: "Lantern Swing" },
      { kind: "block", v: 12, label: "Raise the Shutter" },
      { kind: "attack", v: 14, label: "Grief Blow" },
    ] },
  fog_serpent: { name: "Fog Serpent", hp: [40, 48], shape: "eel", hue: 190, gold: [16, 24],
    moves: [
      { kind: "debuff", status: "weak", v: 1, label: "Choking Fog" },
      { kind: "attack", v: 12, label: "Constrict" },
      { kind: "buff", status: "strength", v: 2, label: "Thicken" },
    ] },
  // ---- elites ----
  tide_warden: { name: "Tide Warden", hp: [78, 88], shape: "warden", hue: 175, gold: [38, 52], elite: true,
    moves: [
      { kind: "attack", v: 13, label: "Harpoon" },
      { kind: "block", v: 16, label: "Tide Wall" },
      { kind: "attack", v: 8, hits: 3, label: "Net of Hooks" },
      { kind: "buff", status: "strength", v: 2, label: "Rising Tide" },
    ] },
  moth_matriarch: { name: "Moth Matriarch", hp: [70, 80], shape: "moth", hue: 320, gold: [38, 52], elite: true,
    moves: [
      { kind: "attack", v: 11, label: "Wing Shear" },
      { kind: "debuff", status: "weak", v: 2, label: "Dust Cloud" },
      { kind: "attack", v: 18, label: "Eclipse Dive" },
    ] },
  // ---- boss ----
  the_extinguisher: { name: "THE EXTINGUISHER", hp: [165, 165], shape: "boss", hue: 230, gold: [120, 120], boss: true,
    moves: [
      { kind: "attack", v: 15, label: "Snuffing Hand" },
      { kind: "debuff", status: "weak", v: 1, label: "Cold Breath" },
      { kind: "attack", v: 9, hits: 2, label: "Drowning Grasp" },
      { kind: "block", v: 20, label: "Veil of Deep Water" },
      { kind: "attack", v: 22, label: "TOTAL DARK" },
      { kind: "buff", status: "strength", v: 3, label: "The Dark Grows" },
    ] },
};

export const ENCOUNTERS = {
  early: [["gloom_jelly"], ["barnacle_crab"], ["lamp_moth", "gloom_jelly"], ["rust_eel"]],
  mid: [["drowned_keeper"], ["fog_serpent"], ["barnacle_crab", "lamp_moth"], ["rust_eel", "gloom_jelly"], ["drowned_keeper", "lamp_moth"]],
  late: [["fog_serpent", "rust_eel"], ["drowned_keeper", "gloom_jelly"], ["barnacle_crab", "fog_serpent"], ["drowned_keeper", "rust_eel"]],
  elite: [["tide_warden"], ["moth_matriarch"]],
  boss: [["the_extinguisher"]],
};
