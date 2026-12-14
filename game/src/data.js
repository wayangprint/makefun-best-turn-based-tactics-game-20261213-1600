// Emberfall Tactics — heroes, enemies, terrain and the five-battle campaign.
export const CLASSES = {
  knight: { name: "Knight", icon: "⚔️", hp: 34, atk: 11, def: 4, move: 3, range: 1, color: "#4cc9f0",
            ability: "Shield Slam", abilityDesc: "Heavy blow that stuns the target for a turn." },
  archer: { name: "Archer", icon: "🏹", hp: 22, atk: 10, def: 1, move: 4, range: 3, color: "#80ed99",
            ability: "Piercing Shot", abilityDesc: "Shot that ignores defence. +1 range from a hill." },
  mage:   { name: "Mage",   icon: "🔮", hp: 20, atk: 13, def: 0, move: 3, range: 2, color: "#c77dff",
            ability: "Fireball", abilityDesc: "Blast a tile and every foe beside it." },
  cleric: { name: "Cleric", icon: "💚", hp: 24, atk: 7,  def: 2, move: 4, range: 2, color: "#ffd166",
            ability: "Radiant Heal", abilityDesc: "Restore 14 HP to an ally in range." },
};
export const FOES = {
  goblin:  { name: "Goblin",  icon: "👺", hp: 16, atk: 7,  def: 0, move: 4, range: 1, color: "#90be6d", xp: 30 },
  orc:     { name: "Orc Brute", icon: "👹", hp: 30, atk: 11, def: 2, move: 3, range: 1, color: "#588157", xp: 55 },
  cultist: { name: "Cultist", icon: "🧙", hp: 18, atk: 12, def: 0, move: 3, range: 2, color: "#9d4edd", xp: 60 },
  wraith:  { name: "Wraith",  icon: "👻", hp: 22, atk: 13, def: 1, move: 5, range: 1, color: "#caf0f8", xp: 80 },
  emberlord: { name: "EMBERLORD", icon: "👑", hp: 78, atk: 16, def: 4, move: 3, range: 2, color: "#ff5964", xp: 300 },
};
// terrain: . plain  F forest(cover)  H hill(+range)  W water(blocked)  R rock(blocked)
export const BATTLES = [
  { title: "Battle 1 — Ashen Ford", map: [
      "..........", ".FF....FF.", ".F..WW..F.", "....WW....",
      "..H....H..", "....FF....", ".F......F.", ".........."],
    foes: [["goblin", 8, 1], ["goblin", 8, 6], ["goblin", 6, 3], ["orc", 9, 4]] },
  { title: "Battle 2 — Thornwood Ambush", map: [
      ".FF....FF.", ".FFF..FFF.", "..F.WW.F..", "....WW....",
      ".H..FF..H.", "..FFFFFF..", ".F......F.", "....HH...."],
    foes: [["goblin", 8, 0], ["goblin", 8, 7], ["cultist", 9, 3], ["orc", 7, 4], ["goblin", 6, 6]] },
  { title: "Battle 3 — Sunken Causeway", map: [
      "..WW..WW..", "..WW..WW..", ".F.WW.WW.F", "...WWWW...",
      ".H......H.", "...FFFF...", ".F......F.", ".........."],
    foes: [["orc", 8, 2], ["orc", 8, 5], ["cultist", 9, 4], ["wraith", 6, 0], ["goblin", 7, 7]] },
  { title: "Battle 4 — Ember Gate", map: [
      "....RR....", ".FF.RR.FF.", ".F......F.", "..H.WW.H..",
      "....WW....", ".FF....FF.", "..F....F..", "....HH...."],
    foes: [["wraith", 8, 1], ["wraith", 8, 6], ["cultist", 9, 2], ["cultist", 9, 5], ["orc", 7, 4], ["orc", 6, 3]] },
  { title: "Battle 5 — Throne of Cinders", map: [
      ".F..RR..F.", ".F..RR..F.", "....FF....", ".H..WW..H.",
      "....WW....", ".FF....FF.", "..F....F..", "....HH...."],
    foes: [["emberlord", 9, 4], ["cultist", 8, 1], ["cultist", 8, 6], ["wraith", 7, 3], ["orc", 7, 5], ["goblin", 6, 0]] },
];
export const HERO_STARTS = [[1, 1], [1, 3], [1, 5], [0, 4]];
export const HERO_KEYS = ["knight", "archer", "mage", "cleric"];
export const HERO_NAMES = ["Ser Brann", "Lyra", "Odric", "Sister Maeve"];
