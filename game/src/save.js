// Aurelia Drift — persistent saves in localStorage: ship, cargo, contracts, artifacts and stats.
import { SAVE_KEY } from './config.js';
export function saveGame(state) {
  try {
    const data = { credits: state.credits, fuel: state.fuel, oxygen: state.oxygen, hull: state.hull, xp: state.xp, day: state.day,
      cargo: state.cargo, upgrades: state.upgrades, artifacts: state.artifacts, done: state.doneContracts, stats: state.stats,
      scanned: state.world.planets.map(p => p.scanned), mined: state.world.planets.map(p => p.mined),
      found: state.world.planets.map(p => p.artifactFound), log: state.log.slice(0, 14), best: state.best };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch { /* storage unavailable: play on unsaved */ }
}
export function loadGame() { try { const raw = localStorage.getItem(SAVE_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; } }
export function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } }
