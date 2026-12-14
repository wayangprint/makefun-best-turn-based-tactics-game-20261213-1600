// Emberfall Tactics — grid battles: move + act, terrain, abilities, enemy AI, 5-battle campaign.
import { CLASSES, FOES, BATTLES, HERO_STARTS, HERO_KEYS, HERO_NAMES } from "./data.js";
import { sfx, toggleSound } from "./audio.js";

const cv = document.getElementById("cv"), ctx = cv.getContext("2d");
const COLS = 10, ROWS = 8, TILE = 92, OX = 10, OY = 10;
const params = new URLSearchParams(location.search);
let seed = Number(params.get("seed") || 11);
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const S = {
  battle: 0, turn: 1, phase: "player", // player | enemy | won | lost | campaign
  units: [], sel: null, abilityMode: false, banner: "", bannerT: 0,
  floats: [], particles: [], log: "Your move, commander.", heroLevels: [1, 1, 1, 1], heroXp: [0, 0, 0, 0],
};
const tileAt = (x, y) => BATTLES[S.battle].map[y][x];
const inGrid = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
const unitAt = (x, y) => S.units.find((u) => u.hp > 0 && u.x === x && u.y === y);
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const heroes = () => S.units.filter((u) => u.side === "hero");
const foes = () => S.units.filter((u) => u.side === "foe" && u.hp > 0);

function makeHero(i) {
  const key = HERO_KEYS[i], c = CLASSES[key], lvl = S.heroLevels[i];
  return { id: "h" + i, side: "hero", key, name: HERO_NAMES[i], icon: c.icon, color: c.color,
    x: HERO_STARTS[i][0], y: HERO_STARTS[i][1], lvl,
    maxHp: c.hp + (lvl - 1) * 5, hp: c.hp + (lvl - 1) * 5,
    atk: c.atk + (lvl - 1) * 2, def: c.def, move: c.move, range: c.range,
    moved: false, acted: false, stunned: false };
}
function makeFoe([key, x, y], i) {
  const f = FOES[key], scale = 1 + S.battle * 0.08;
  return { id: "f" + i, side: "foe", key, name: f.name, icon: f.icon, color: f.color, x, y,
    maxHp: Math.round(f.hp * scale), hp: Math.round(f.hp * scale),
    atk: f.atk, def: f.def, move: f.move, range: f.range, xp: f.xp, stunned: false, boss: key === "emberlord" };
}
function startBattle(n) {
  S.battle = n; S.turn = 1; S.phase = "player"; S.sel = null; S.abilityMode = false;
  S.units = [...HERO_KEYS.map((_, i) => makeHero(i)), ...BATTLES[n].foes.map(makeFoe)];
  document.getElementById("battleTitle").textContent = BATTLES[n].title;
  banner(BATTLES[n].title); S.log = "Your move, commander.";
  refreshSide();
}
function banner(t) { S.banner = t; S.bannerT = 2.2; }

function reachable(u) {
  const seen = new Map([[u.x + "," + u.y, 0]]), q = [[u.x, u.y, 0]];
  while (q.length) {
    const [x, y, d] = q.shift();
    if (d >= u.move) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + "," + ny;
      if (!inGrid(nx, ny) || seen.has(k)) continue;
      const t = tileAt(nx, ny);
      if (t === "W" || t === "R") continue;
      const occ = unitAt(nx, ny);
      if (occ && occ.side !== u.side) continue;
      seen.set(k, d + 1); q.push([nx, ny, d + 1]);
    }
  }
  for (const k of [...seen.keys()]) {
    const [x, y] = k.split(",").map(Number);
    if (unitAt(x, y) && unitAt(x, y) !== u) seen.delete(k);
  }
  return seen;
}
function rangeOf(u) { return u.range + (tileAt(u.x, u.y) === "H" && u.range > 1 ? 1 : 0); }
function targetsOf(u) {
  return foes().filter((f) => dist(u, f) <= rangeOf(u));
}
function damage(att, def, mult = 1, ignoreDef = false) {
  const cover = tileAt(def.x, def.y) === "F" ? 3 : 0;
  const crit = rnd() < 0.15;
  const raw = att.atk * mult * (0.9 + rnd() * 0.25) * (crit ? 1.6 : 1);
  const dmg = Math.max(1, Math.round(raw - (ignoreDef ? 0 : def.def) - cover));
  def.hp -= dmg;
  float(def.x, def.y, (crit ? "CRIT " : "") + "-" + dmg, crit ? "#ffd166" : "#ff8fa3");
  burst(def.x, def.y, crit ? "#ffd166" : "#ff5964");
  crit ? sfx.crit() : sfx.hit();
  if (def.hp <= 0) {
    float(def.x, def.y - 0.4, "KO!", "#ffffff"); sfx.death();
    if (def.side === "foe") gainXp(def.xp);
  }
  return dmg;
}
function gainXp(xp) {
  heroes().forEach((h, i) => {
    if (h.hp <= 0) return;
    S.heroXp[i] += Math.round(xp / 2);
    if (S.heroXp[i] >= S.heroLevels[i] * 100) {
      S.heroXp[i] -= S.heroLevels[i] * 100; S.heroLevels[i]++;
      float(h.x, h.y - 0.5, "LEVEL UP!", "#7bf1a8");
    }
  });
}
function float(tx, ty, text, color) {
  S.floats.push({ x: OX + tx * TILE + TILE / 2, y: OY + ty * TILE + 18, text, color, life: 1.25 });
}
function burst(tx, ty, color) {
  for (let i = 0; i < 16; i++) S.particles.push({
    x: OX + tx * TILE + TILE / 2, y: OY + ty * TILE + TILE / 2,
    vx: (rnd() - 0.5) * 260, vy: -rnd() * 220, life: 0.65, color });
}
function checkEnd() {
  if (foes().length === 0) {
    if (S.battle >= BATTLES.length - 1) { S.phase = "campaign"; banner("🏆 THE EMBERLORD FALLS!"); }
    else { S.phase = "won"; banner("VICTORY!"); }
    sfx.victory(); refreshSide(); return true;
  }
  if (heroes().every((h) => h.hp <= 0)) { S.phase = "lost"; banner("DEFEAT…"); sfx.defeat(); refreshSide(); return true; }
  return false;
}
function afterAct(u) {
  u.acted = true; S.abilityMode = false;
  if (checkEnd()) return;
  if (heroes().filter((h) => h.hp > 0).every((h) => h.acted)) endTurn();
  else { S.sel = heroes().find((h) => h.hp > 0 && !h.acted) || null; refreshSide(); }
}
function useAbility(u, tx, ty) {
  if (u.key === "knight") {
    const t = unitAt(tx, ty); if (!t || t.side !== "foe" || dist(u, t) > 1) return false;
    damage(u, t, 1.35); if (t.hp > 0) { t.stunned = true; float(t.x, t.y - 0.4, "STUNNED", "#caf0f8"); }
    S.log = `${u.name} shield-slams ${t.name}!`;
  } else if (u.key === "archer") {
    const t = unitAt(tx, ty); if (!t || t.side !== "foe" || dist(u, t) > rangeOf(u)) return false;
    damage(u, t, 1.15, true); S.log = `${u.name}'s piercing shot finds ${t.name}!`;
  } else if (u.key === "mage") {
    if (Math.abs(u.x - tx) + Math.abs(u.y - ty) > rangeOf(u)) return false;
    sfx.fire(); burst(tx, ty, "#ff9f45"); burst(tx, ty, "#ffd166");
    for (const f of foes()) if (Math.abs(f.x - tx) + Math.abs(f.y - ty) <= 1) damage(u, f, 1.1);
    S.log = `${u.name} hurls a fireball!`;
  } else if (u.key === "cleric") {
    const t = unitAt(tx, ty); if (!t || t.side !== "hero" || dist(u, t) > rangeOf(u)) return false;
    const healed = Math.min(14, t.maxHp - t.hp); t.hp += healed;
    float(t.x, t.y, "+" + healed, "#7bf1a8"); sfx.heal();
    S.log = `${u.name} heals ${t.name} for ${healed}.`;
  }
  afterAct(u); return true;
}
function clickTile(tx, ty) {
  if (S.phase === "won") { startBattle(S.battle + 1); return; }
  if (S.phase === "lost") { startBattle(S.battle); return; }
  if (S.phase !== "player") return;
  const clicked = unitAt(tx, ty);
  if (S.abilityMode && S.sel) { if (useAbility(S.sel, tx, ty)) return; S.abilityMode = false; }
  if (clicked && clicked.side === "hero" && clicked.hp > 0 && !clicked.acted) {
    S.sel = clicked; sfx.select(); refreshSide(); return;
  }
  const u = S.sel;
  if (!u || u.acted) return;
  if (clicked && clicked.side === "foe" && dist(u, clicked) <= rangeOf(u)) {
    damage(u, clicked); S.log = `${u.name} strikes ${clicked.name}!`;
    if (clicked.hp > 0 && dist(u, clicked) <= rangeOf(clicked) && !clicked.stunned) {
      const back = damage(clicked, u, 0.7);
      S.log += ` ${clicked.name} counters for ${back}!`;
    }
    afterAct(u); return;
  }
  if (!u.moved && reachable(u).has(tx + "," + ty) && !clicked) {
    u.x = tx; u.y = ty; u.moved = true; sfx.move();
    S.log = `${u.name} moves${tileAt(tx, ty) === "F" ? " into cover" : tileAt(tx, ty) === "H" ? " onto high ground" : ""}.`;
    refreshSide();
  }
}
function endTurn() {
  if (S.phase !== "player") return;
  S.phase = "enemy"; S.sel = null; banner("Enemy turn"); sfx.turn(); refreshSide();
  setTimeout(enemyTurn, 650);
}
function enemyTurn() {
  const queue = foes();
  let i = 0;
  const step = () => {
    if (checkEnd()) return;
    if (i >= queue.length) {
      S.turn++; S.phase = "player";
      heroes().forEach((h) => { h.moved = false; h.acted = false; });
      S.sel = heroes().find((h) => h.hp > 0) || null;
      banner("Turn " + S.turn); S.log = "Your move, commander."; refreshSide(); return;
    }
    const f = queue[i++];
    if (f.hp <= 0) return step();
    if (f.stunned) { f.stunned = false; float(f.x, f.y, "stunned", "#caf0f8"); return setTimeout(step, 320); }
    const alive = heroes().filter((h) => h.hp > 0);
    if (!alive.length) return checkEnd();
    const target = alive.sort((a, b) => dist(f, a) - dist(f, b))[0];
    if (dist(f, target) > rangeOf(f)) {
      const reach = reachable(f);
      let best = [f.x, f.y], bestScore = 1e9;
      for (const k of reach.keys()) {
        const [x, y] = k.split(",").map(Number);
        const score = Math.abs(x - target.x) + Math.abs(y - target.y) - (tileAt(x, y) === "F" ? 0.6 : 0);
        if (score < bestScore) { bestScore = score; best = [x, y]; }
      }
      f.x = best[0]; f.y = best[1];
    }
    const inRange = alive.filter((h) => dist(f, h) <= rangeOf(f)).sort((a, b) => a.hp - b.hp)[0];
    if (inRange) {
      damage(f, inRange, f.boss ? 1.15 : 1);
      S.log = `${f.name} hits ${inRange.name}!`;
      if (f.boss) for (const h of alive) if (h !== inRange && dist(f, h) <= 1) damage(f, h, 0.5);
    }
    refreshSide();
    setTimeout(step, 460);
  };
  step();
}

// ---------- side panel ----------
const info = document.getElementById("info"), roster = document.getElementById("roster");
function refreshSide() {
  const u = S.sel;
  if (S.phase === "won") info.innerHTML = "<b>Victory!</b> Click the board for the next battle. Heroes keep their levels.";
  else if (S.phase === "campaign") info.innerHTML = "<b>🏆 Campaign complete!</b> The Emberlord is defeated and the realm breathes again.";
  else if (S.phase === "lost") info.innerHTML = "<b>Defeat.</b> Click the board to retry this battle.";
  else if (u) {
    const c = CLASSES[u.key];
    info.innerHTML = `<b style="color:${u.color}">${u.icon} ${u.name}</b> · ${c.name} Lv${u.lvl}<br>
      HP ${Math.max(0, u.hp)}/${u.maxHp} · ATK ${u.atk} · DEF ${u.def}<br>
      Move ${u.move} · Range ${rangeOf(u)}${tileAt(u.x, u.y) === "F" ? " · 🌲 cover" : tileAt(u.x, u.y) === "H" ? " · ⛰ high ground" : ""}<br>
      <i>${c.ability}: ${c.abilityDesc}</i><br>${S.log}`;
  } else info.textContent = S.log;
  roster.innerHTML = heroes().map((h) =>
    `<div class="unitrow ${S.sel === h ? "sel" : ""} ${h.acted || h.hp <= 0 ? "done" : ""}" data-id="${h.id}">
       <span>${h.icon} ${h.name}</span><span>${h.hp <= 0 ? "KO" : h.hp + "/" + h.maxHp + " HP"}</span></div>`).join("")
    + `<div class="unitrow"><span>⚔ Foes left</span><span>${foes().length}</span></div>
       <div class="unitrow"><span>🔄 Turn</span><span>${S.turn}</span></div>`;
  roster.querySelectorAll("[data-id]").forEach((el) => el.onclick = () => {
    const h = heroes().find((x) => x.id === el.dataset.id);
    if (h && h.hp > 0 && !h.acted && S.phase === "player") { S.sel = h; sfx.select(); refreshSide(); }
  });
  document.getElementById("btnAbility").disabled = !(u && !u.acted && S.phase === "player");
  document.getElementById("btnAbility").textContent = u ? `✨ ${CLASSES[u.key].ability}` : "✨ Ability";
  document.getElementById("btnWait").disabled = !(u && !u.acted && S.phase === "player");
  document.getElementById("endTurn").disabled = S.phase !== "player";
}
document.getElementById("btnAbility").onclick = () => {
  if (!S.sel) return;
  S.abilityMode = true;
  S.log = S.sel.key === "cleric" ? "Click an ally to heal." : S.sel.key === "mage" ? "Click a tile to blast." : "Click a foe in range.";
  refreshSide();
};
document.getElementById("btnWait").onclick = () => { if (S.sel) { S.log = S.sel.name + " waits."; afterAct(S.sel); } };
document.getElementById("endTurn").onclick = endTurn;
document.getElementById("btnSound").onclick = (e) => { e.target.textContent = toggleSound() ? "🔊 Sound" : "🔇 Muted"; };
cv.addEventListener("click", (e) => {
  const r = cv.getBoundingClientRect();
  const tx = Math.floor(((e.clientX - r.left) * (cv.width / r.width) - OX) / TILE);
  const ty = Math.floor(((e.clientY - r.top) * (cv.height / r.height) - OY) / TILE);
  if (inGrid(tx, ty)) clickTile(tx, ty);
});

// ---------- drawing ----------
const TERRAIN_STYLE = {
  ".": ["#3d5a45", "#35503e"], F: ["#2d6a4f", "#265c43"], H: ["#8a7a5b", "#7a6a4f"],
  W: ["#1d6f9f", "#185d86"], R: ["#5a5a6e", "#4c4c5e"],
};
function draw(t) {
  ctx.fillStyle = "#1b1230"; ctx.fillRect(0, 0, cv.width, cv.height);
  const reach = S.sel && S.phase === "player" && !S.sel.moved ? reachable(S.sel) : new Map();
  const targets = S.sel && S.phase === "player" && !S.sel.acted ? targetsOf(S.sel) : [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const px = OX + x * TILE, py = OY + y * TILE, terr = tileAt(x, y);
    ctx.fillStyle = TERRAIN_STYLE[terr][(x + y) % 2];
    ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
    if (terr === "F") {
      ctx.fillStyle = "#1b4332";
      for (const [dx, dy] of [[26, 34], [58, 26], [42, 58]]) {
        ctx.beginPath(); ctx.moveTo(px + dx, py + dy - 24); ctx.lineTo(px + dx - 15, py + dy + 12);
        ctx.lineTo(px + dx + 15, py + dy + 12); ctx.closePath(); ctx.fill();
      }
    } else if (terr === "H") {
      ctx.fillStyle = "#a68a64";
      ctx.beginPath(); ctx.moveTo(px + 16, py + 70); ctx.lineTo(px + 46, py + 24); ctx.lineTo(px + 76, py + 70); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#f4f1de";
      ctx.beginPath(); ctx.moveTo(px + 38, py + 38); ctx.lineTo(px + 46, py + 24); ctx.lineTo(px + 54, py + 38); ctx.closePath(); ctx.fill();
    } else if (terr === "W") {
      ctx.strokeStyle = "#a9d6e5aa"; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const wy = py + 24 + i * 22, off = Math.sin(t / 500 + x + i) * 6;
        ctx.beginPath(); ctx.moveTo(px + 12 + off, wy); ctx.quadraticCurveTo(px + 46 + off, wy - 7, px + 80 + off, wy); ctx.stroke();
      }
    } else if (terr === "R") {
      ctx.fillStyle = "#6e6e82";
      ctx.beginPath(); ctx.moveTo(px + 18, py + 74); ctx.lineTo(px + 30, py + 30); ctx.lineTo(px + 58, py + 18);
      ctx.lineTo(px + 76, py + 74); ctx.closePath(); ctx.fill();
    }
    if (reach.has(x + "," + y) && !(x === S.sel.x && y === S.sel.y)) {
      ctx.fillStyle = "#4cc9f055"; ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
      ctx.strokeStyle = "#4cc9f0"; ctx.lineWidth = 2; ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
  }
  for (const f of targets) {
    ctx.strokeStyle = "#ff5964"; ctx.lineWidth = 4;
    ctx.strokeRect(OX + f.x * TILE + 4, OY + f.y * TILE + 4, TILE - 8, TILE - 8);
  }
  for (const u of S.units) {
    if (u.hp <= 0) continue;
    const px = OX + u.x * TILE + TILE / 2, py = OY + u.y * TILE + TILE / 2 + Math.sin(t / 420 + u.x * 2 + u.y) * 2.5;
    ctx.fillStyle = "#00000055"; ctx.beginPath(); ctx.ellipse(px, py + 30, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
    const r = u.boss ? 36 : 29;
    const g = ctx.createRadialGradient(px - 8, py - 12, 6, px, py, r + 8);
    g.addColorStop(0, u.color); g.addColorStop(1, u.side === "hero" ? "#2b2d5c" : "#4a1420");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = S.sel === u ? "#ffd166" : u.side === "hero" ? "#a9d6e5" : "#ff8fa3";
    ctx.lineWidth = S.sel === u ? 5 : 2.5; ctx.stroke();
    ctx.font = `${u.boss ? 40 : 32}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(u.icon, px, py + 2);
    if (u.side === "hero" && u.acted) { ctx.fillStyle = "#00000066"; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); }
    if (u.stunned) { ctx.font = "20px serif"; ctx.fillText("💫", px + 24, py - 28); }
    // HP bar + name
    const bw = 62;
    ctx.fillStyle = "#000000aa"; ctx.fillRect(px - bw / 2, py + r + 4, bw, 9);
    ctx.fillStyle = u.hp / u.maxHp > 0.35 ? "#7bf1a8" : "#ff5964";
    ctx.fillRect(px - bw / 2 + 1, py + r + 5, (bw - 2) * Math.max(0, u.hp / u.maxHp), 7);
    ctx.font = "700 12.5px Trebuchet MS"; ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "#000"; ctx.shadowBlur = 4;
    ctx.fillText(u.boss ? u.name : u.name.split(" ").pop(), px, py - r - 9);
    ctx.shadowBlur = 0;
  }
  for (const p of S.particles) {
    ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center";
  for (const f of S.floats) {
    ctx.globalAlpha = Math.min(1, f.life); ctx.font = "900 21px Trebuchet MS";
    ctx.strokeStyle = "#000000cc"; ctx.lineWidth = 4; ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  if (S.bannerT > 0 && S.banner) {
    ctx.fillStyle = "#120a24cc"; ctx.fillRect(0, cv.height / 2 - 52, cv.width, 104);
    ctx.fillStyle = "#ffb26b"; ctx.font = "900 42px Trebuchet MS";
    ctx.fillText(S.banner, cv.width / 2, cv.height / 2 + 14);
  }
  if (S.phase === "campaign") {
    ctx.fillStyle = "#120a24d9"; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.font = "72px serif"; ctx.fillText("🏆", cv.width / 2, 220);
    ctx.fillStyle = "#ffd166"; ctx.font = "900 44px Trebuchet MS";
    ctx.fillText("THE EMBERLORD FALLS!", cv.width / 2, 320);
    ctx.fillStyle = "#f3ecff"; ctx.font = "700 22px Trebuchet MS";
    ctx.fillText("All five battles won. The realm of Emberfall is free.", cv.width / 2, 368);
  }
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  S.bannerT = Math.max(0, S.bannerT - dt);
  for (const f of S.floats) { f.y -= 42 * dt; f.life -= dt; }
  S.floats = S.floats.filter((f) => f.life > 0);
  for (const p of S.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 480 * dt; p.life -= dt; }
  S.particles = S.particles.filter((p) => p.life > 0);
  draw(now);
  requestAnimationFrame(frame);
}

// staged scenes for screenshots (?shot=…)
startBattle(0);
const shot = params.get("shot");
if (shot === "play") {
  S.heroLevels = [2, 2, 2, 1];
  startBattle(1);
  const [knight, archer, mage] = heroes();
  knight.x = 4; knight.y = 4; archer.x = 3; archer.y = 6; mage.x = 2; mage.y = 4;
  foes()[0].hp = 9; foes()[2].hp = 12;
  S.sel = archer; S.turn = 3; S.bannerT = 0;
  S.log = "Lyra on high ground — cultist in range!";
  float(foes()[2].x, foes()[2].y, "CRIT -14", "#ffd166");
  refreshSide();
}
if (shot === "boss") {
  S.heroLevels = [3, 3, 3, 3];
  startBattle(4);
  const [knight, archer, mage, cleric] = heroes();
  knight.x = 6; knight.y = 4; archer.x = 4; archer.y = 6; mage.x = 4; mage.y = 2; cleric.x = 5; cleric.y = 5;
  knight.hp = 26; foes()[0].hp = 54;
  S.sel = mage; S.turn = 6; S.bannerT = 0;
  S.log = "Odric readies a fireball against the Emberlord!";
  refreshSide();
}
if (shot === "victory") { S.phase = "campaign"; S.bannerT = 0; refreshSide(); }
if (shot === "start") { S.sel = heroes()[0]; S.bannerT = 0; refreshSide(); }
requestAnimationFrame(frame);
