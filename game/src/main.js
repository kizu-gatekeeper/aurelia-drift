// Aurelia Drift — game logic: flight, scanning, mining, trading, upgrades, contracts, events, ranks.
import { VIEW, SHIP, RANKS, UPGRADES, RESOURCE_NAMES, RESOURCE_PRICES } from './config.js';
import { createWorld, ARTIFACTS, makeRng } from './world.js';
import { CONTRACTS, EVENTS } from './missions.js';
import { drawWorld } from './render.js';
import { saveGame, loadGame, clearSave } from './save.js';
import { stageShot } from './shots.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const rng = makeRng(seed * 977 + 13);

export function freshState() {
  return { view: VIEW, world: createWorld(seed), ship: { x: 1300, y: 1010, vx: 0, vy: 0, angle: -Math.PI / 2 },
    thrust: 0, credits: 140, fuel: 100, maxFuel: 100, oxygen: 100, hull: 100, xp: 0, day: 1, time: 0,
    cargo: { iron: 0, ice: 0, crystal: 0, biomass: 0, relic: 0 }, cargoCap: 24,
    upgrades: { engine: 0, tank: 0, scanner: 0, drill: 0, shield: 0, lungs: 0 },
    artifacts: [], doneContracts: [], active: null, near: null, docked: false, over: false, won: false,
    stats: { scanned: 0, mined: { iron: 0, ice: 0, crystal: 0, biomass: 0, relic: 0 }, sold: { iron: 0, ice: 0, crystal: 0, biomass: 0, relic: 0 }, asteroids: 0, events: 0 },
    log: [], best: 0, eventTimer: 55, message: '' };
}
export const state = freshState();
function log(text) { state.log.unshift('Day ' + state.day + ' — ' + text); state.log = state.log.slice(0, 14); renderPanel(); }
function cargoTotal() { return Object.values(state.cargo).reduce((a, b) => a + b, 0); }
function rank() { let r = RANKS[0]; for (const k of RANKS) if (state.xp >= k.xp) r = k; return r; }
function gainXp(n) { const before = rank().name; state.xp += n; if (rank().name !== before) log('⭐ Promoted to ' + rank().name + '! The Verge takes notice.'); }

function nearest() {
  let best = null, bd = 1e9;
  for (const p of state.world.planets) { const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y) - p.r; if (d < bd) { bd = d; best = p; } }
  let rock = null, rd = 1e9;
  for (const a of state.world.asteroids) { const d = Math.hypot(a.x - state.ship.x, a.y - state.ship.y); if (d < rd) { rd = d; rock = a; } }
  state.near = bd < 95 + state.upgrades.scanner * 25 ? best : null;
  state.nearRock = rd < 60 ? rock : null;
  state.docked = !!(state.near && state.near.station && bd < 40);
}
function scan() {
  const p = state.near; if (!p || p.scanned) return;
  p.scanned = true; state.stats.scanned++; gainXp(25);
  log('🔭 Scanned ' + p.name + ' (' + p.type + '): rich in ' + RESOURCE_NAMES[p.resource] + '. Hazard: ' + p.hazard + '.');
  if (!p.artifactFound) { const art = ARTIFACTS.find(a => a.planet === p.name); if (art && rng() < 0.85) { p.artifactFound = true; state.artifacts.push(art.id); state.cargo.relic++; gainXp(45); log('🏺 ARTIFACT RECOVERED: ' + art.name + ' on ' + p.name + '! (' + state.artifacts.length + '/6)'); } }
  checkContracts(); saveGame(state);
}
function mine() {
  const drill = 1 + state.upgrades.drill;
  if (state.nearRock) { if (cargoTotal() >= state.cargoCap) return log('Cargo hold full — sell at Port Meridian.'); const n = Math.min(drill, state.cargoCap - cargoTotal()); state.cargo.iron += n; state.stats.mined.iron += n; state.stats.asteroids++; state.fuel -= 1; log('⛏️ Mined an asteroid: +' + n + ' Iron.'); checkContracts(); saveGame(state); return; }
  const p = state.near; if (!p || !p.scanned) return;
  if (cargoTotal() >= state.cargoCap) return log('Cargo hold full — sell at Port Meridian.');
  const n = Math.min(drill + (state.upgrades.scanner >= 2 ? 1 : 0), state.cargoCap - cargoTotal());
  state.cargo[p.resource] += n; state.stats.mined[p.resource] += n; p.mined += n; state.fuel -= 1.2;
  if (p.hazard !== 'None — docked safety' && rng() < 0.16) { const dmg = Math.max(2, Math.round((6 + rng() * 8) * (1 - state.upgrades.shield * 0.25))); state.hull -= dmg; log('⚠️ ' + p.hazard + ' on ' + p.name + ': hull -' + dmg + '%.'); }
  else log('⛏️ Mined ' + p.name + ': +' + n + ' ' + RESOURCE_NAMES[p.resource] + '.');
  checkContracts(); saveGame(state);
}
function sellAll() {
  if (!state.docked) return; let earned = 0;
  for (const k of Object.keys(state.cargo)) { earned += state.cargo[k] * RESOURCE_PRICES[k]; state.stats.sold[k] += state.cargo[k]; state.cargo[k] = 0; }
  if (earned > 0) { state.credits += earned; log('💰 Sold cargo at Port Meridian for ' + earned + ' credits.'); }
  state.fuel = state.maxFuel; state.oxygen = 100; if (state.hull < 100 && state.credits >= 20) { state.credits -= 20; state.hull = 100; log('🔧 Hull repaired, tanks refilled at Port Meridian.'); } else log('⛽ Refuelled and re-oxygenated at Port Meridian.');
  checkContracts(); saveGame(state);
}
function buyUpgrade(id) {
  const u = UPGRADES.find(x => x.id === id); const lvl = state.upgrades[id]; if (!u || lvl >= u.max) return;
  const cost = u.base * (lvl + 1); if (state.credits < cost) return log('Not enough credits for ' + u.name + ' (' + cost + ' cr).');
  state.credits -= cost; state.upgrades[id]++;
  if (id === 'tank') { state.maxFuel += 30; state.fuel += 30; }
  log('🔼 Upgraded ' + u.name + ' to level ' + state.upgrades[id] + '.'); saveGame(state); renderPanel();
}
function checkContracts() {
  for (const c of CONTRACTS) { if (!state.doneContracts.includes(c.id) && c.check(state)) { state.doneContracts.push(c.id); state.credits += c.reward; gainXp(c.xp); log('📜 CONTRACT COMPLETE: "' + c.title + '" — +' + c.reward + ' cr (' + state.doneContracts.length + '/10)'); } }
  if (state.artifacts.length >= 6 && !state.won) { state.won = true; state.best = Math.max(state.best, state.credits); log('👑 THE ARCHIVE IS COMPLETE. You are the Aurelia Legend of the Verge!'); showEnd(true); }
}
function fireEvent() {
  const ev = EVENTS[Math.floor(rng() * EVENTS.length)]; state.active = ev; state.stats.events++;
  $('eventTitle').textContent = '⚠ ' + ev.title; $('eventText').textContent = ev.text;
  $('eventA').textContent = ev.a; $('eventB').textContent = ev.b; $('eventCard').style.display = 'flex';
}
function resolveEvent(choiceA) {
  const ev = state.active; state.active = null; $('eventCard').style.display = 'none'; if (!ev) return;
  const t = ev.title;
  if (t === 'Distress Beacon') { if (choiceA) { state.fuel -= 8; state.credits += 90; gainXp(20); log('🛟 Rescued the lifepod crew: +90 cr salvage reward, -8 fuel.'); } else log('You log the beacon and fly on. It stays with you.'); }
  if (t === 'Solar Weather') { if (choiceA) { state.ship.x += (rng() - 0.5) * 500; state.ship.y += (rng() - 0.5) * 400; state.hull -= Math.max(0, 6 - state.upgrades.shield * 2); log('🌞 Rode the coronal gust: thrown off course, hull scorched.'); } else { state.fuel -= 10; log('🌞 Burned against the gust: -10 fuel, course held.'); } }
  if (t === 'Derelict Freighter') { if (choiceA) { if (rng() < 0.6) { state.cargo.crystal += 2; log('🚀 Boarded the freighter: +2 Void Crystal from its vault.'); } else { state.hull -= 10; log('🚀 The freighter\u2019s deck collapsed: hull -10%. Nothing worth taking.'); } } else { gainXp(15); log('Logged the derelict for the Archive: +15 xp.'); } }
  if (t === 'Whale of the Void') { if (choiceA) { gainXp(30); state.cargo.crystal += 1; log('🐋 Recorded the void-whale\u2019s song: +30 xp, +1 Void Crystal shed like a scale.'); } else log('You dim your lights and give the great whale room.'); }
  if (t === 'Pirate Skiff') { if (choiceA) { if (rng() < 0.7) { state.credits += 45; log('🏴‍☠️ Called the bluff — the "pirates" pay YOU 45 cr to forget the pipe.'); } else { state.hull -= 8; log('🏴‍☠️ The pipe was, in fact, loaded. Hull -8%.'); } } else { const lost = Math.min(2, cargoTotal()); for (const k of Object.keys(state.cargo)) { const take = Math.min(lost, state.cargo[k]); state.cargo[k] -= take; } log('Dropped cargo and ran. The skiff keeps its dignity.'); } }
  clampShip(); saveGame(state); renderPanel();
}
function clampShip() { state.ship.x = Math.max(30, Math.min(2570, state.ship.x)); state.ship.y = Math.max(30, Math.min(1770, state.ship.y)); if (state.hull <= 0 || state.oxygen <= 0 || state.fuel <= 0) { if (!state.over) { state.over = true; showEnd(false); } } }
function showEnd(wonGame) { $('endTitle').textContent = wonGame ? '👑 Archive Complete — Aurelia Legend!' : '🚨 The Drift Claims Another Ship'; $('endText').textContent = (wonGame ? 'All 6 artifacts recovered, ' : 'Your expedition ends on day ' + state.day + ' with ') + state.doneContracts.length + '/10 contracts, ' + state.artifacts.length + '/6 artifacts, rank ' + rank().name + ', ' + state.credits + ' credits.'; $('endCard').style.display = 'flex'; saveGame(state); }

const keys = {};
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; if (e.key.toLowerCase() === 'e') scan(); if (e.key.toLowerCase() === 'm') mine(); if (e.key.toLowerCase() === 'f') sellAll(); if (['arrowup','arrowdown',' '].includes(e.key.toLowerCase())) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
function step(dt) {
  if (state.over || state.active) return;
  const eng = 1 + state.upgrades.engine * 0.18;
  let turn = 0; if (keys['a'] || keys['arrowleft']) turn -= 1; if (keys['d'] || keys['arrowright']) turn += 1;
  state.ship.angle += turn * SHIP.turnRate * dt;
  state.thrust = (keys['w'] || keys['arrowup']) ? 1 : 0;
  if (state.thrust && state.fuel > 0) { state.ship.vx += Math.cos(state.ship.angle) * SHIP.accel * eng * dt; state.ship.vy += Math.sin(state.ship.angle) * SHIP.accel * eng * dt; state.fuel -= SHIP.fuelPerSec * dt; }
  const sp = Math.hypot(state.ship.vx, state.ship.vy), max = SHIP.maxSpeed * eng;
  if (sp > max) { state.ship.vx *= max / sp; state.ship.vy *= max / sp; }
  state.ship.vx *= 0.995; state.ship.vy *= 0.995;
  state.ship.x += state.ship.vx * dt; state.ship.y += state.ship.vy * dt;
  state.oxygen -= SHIP.oxygenPerSec * (1 - state.upgrades.lungs * 0.2) * dt * (state.docked ? -6 : 1);
  state.oxygen = Math.min(100, state.oxygen); state.time += dt; state.day = 1 + Math.floor(state.time / 90);
  state.eventTimer -= dt; if (state.eventTimer <= 0) { state.eventTimer = 50 + rng() * 40; fireEvent(); }
  nearest(); clampShip();
}
function renderPanel() {
  $('credits').textContent = state.credits; $('fuel').textContent = Math.max(0, Math.round(state.fuel)) + '/' + state.maxFuel;
  $('oxygen').textContent = Math.max(0, Math.round(state.oxygen)) + '%'; $('hull').textContent = Math.max(0, Math.round(state.hull)) + '%';
  $('rank').textContent = rank().name; $('day').textContent = state.day;
  $('cargo').textContent = Object.entries(state.cargo).filter(([, v]) => v > 0).map(([k, v]) => RESOURCE_NAMES[k] + ' ×' + v).join(' · ') || 'empty';
  $('cargoCap').textContent = cargoTotal() + '/' + state.cargoCap;
  $('artifacts').textContent = state.artifacts.length + '/6 — ' + (state.artifacts.map(id => ARTIFACTS.find(a => a.id === id).name).join(', ') || 'none yet');
  $('contracts').innerHTML = CONTRACTS.map(c => '<div class="contract' + (state.doneContracts.includes(c.id) ? ' done' : '') + '"><b>' + (state.doneContracts.includes(c.id) ? '✓ ' : '') + c.title + '</b> <span>+' + c.reward + ' cr</span><br><small>' + c.giver + ' — ' + c.desc + '</small></div>').join('');
  $('shop').innerHTML = state.docked ? UPGRADES.map(u => '<button data-up="' + u.id + '">' + u.name + ' ' + (state.upgrades[u.id] + 1) + ' — ' + (u.base * (state.upgrades[u.id] + 1)) + ' cr<br><small>' + u.desc + ' (lv ' + state.upgrades[u.id] + '/' + u.max + ')</small></button>').join('') : '<small>Dock at Port Meridian (gold ring) to trade & upgrade.</small>';
  document.querySelectorAll('[data-up]').forEach(b => b.onclick = () => buyUpgrade(b.dataset.up));
  $('log').innerHTML = state.log.map(l => '<div>' + l + '</div>').join('') || '<div>Expedition log is empty. Fly, scan, mine.</div>';
  $('hint').textContent = state.docked ? 'DOCKED at Port Meridian — press F to sell, refuel & repair. Shop is open (right panel).' : state.near ? 'Near ' + state.near.name + ' — E: scan' + (state.near.scanned ? ' · M: mine ' + RESOURCE_NAMES[state.near.resource] : '') : state.nearRock ? 'Asteroid in range — M: mine Iron' : 'W/↑ thrust · A/D turn · E scan · M mine · F trade at Port Meridian';
  $('mapList').innerHTML = state.world.planets.map(p => '<div>' + (p.scanned ? '✓ ' : '• ') + '<b>' + p.name + '</b> <small>' + p.type + '</small></div>').join('');
}
function restore() { const s = loadGame(); if (!s || params.get('shot')) return; Object.assign(state, { credits: s.credits, fuel: s.fuel, oxygen: s.oxygen, hull: s.hull, xp: s.xp, day: s.day, cargo: s.cargo, upgrades: s.upgrades, artifacts: s.artifacts, doneContracts: s.done, stats: s.stats, log: s.log || [], best: s.best || 0 }); state.maxFuel = 100 + state.upgrades.tank * 30; state.world.planets.forEach((p, i) => { p.scanned = !!s.scanned[i]; p.mined = s.mined[i]; p.artifactFound = !!s.found[i]; }); }
function init() {
  restore();
  const shot = params.get('shot'); if (shot) stageShot(shot, state, log);
  if (!shot && state.log.length === 0) log('🚀 The Kestrel-9 leaves Port Meridian. 9 worlds, 6 artifacts, 10 contracts await in the Aurelia Verge.');
  $('eventA').onclick = () => resolveEvent(true); $('eventB').onclick = () => resolveEvent(false);
  $('scanBtn').onclick = scan; $('mineBtn').onclick = mine; $('tradeBtn').onclick = sellAll;
  $('newBtn').onclick = () => { clearSave(); location.search = ''; };
  const ctx = $('game').getContext('2d'); let last = performance.now();
  function frame(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!shot) step(dt); drawWorld(ctx, state, now); if (!shot) renderPanel(); requestAnimationFrame(frame); }
  renderPanel(); requestAnimationFrame(frame);
}
init();
