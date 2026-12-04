// Aurelia Drift — configuration: the Aurelia Verge star system, ship tuning and economy.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1800 };
export const SAVE_KEY = 'aurelia-drift-save-v1';
export const SHIP = { radius: 13, accel: 260, maxSpeed: 235, turnRate: 3.6, fuelPerSec: 1.15, oxygenPerSec: 0.22 };
export const RANKS = [
  { name: 'Cadet', xp: 0 }, { name: 'Surveyor', xp: 60 }, { name: 'Pathfinder', xp: 160 },
  { name: 'Void Ranger', xp: 320 }, { name: 'System Cartographer', xp: 560 }, { name: 'Aurelia Legend', xp: 900 },
];
export const UPGRADES = [
  { id: 'engine', name: 'Ion Engine Mk', desc: '+18% thrust & top speed per level', base: 90, max: 4 },
  { id: 'tank', name: 'Extended Fuel Tank', desc: '+30 max fuel per level', base: 80, max: 4 },
  { id: 'scanner', name: 'Deep Scanner Array', desc: 'Scan from farther away, richer yields', base: 85, max: 4 },
  { id: 'drill', name: 'Plasma Drill', desc: '+1 mineral per mining run per level', base: 95, max: 4 },
  { id: 'shield', name: 'Aegis Shielding', desc: '-25% event & hazard damage per level', base: 100, max: 4 },
  { id: 'lungs', name: 'O2 Recycler', desc: '-20% oxygen use per level', base: 75, max: 4 },
];
export const RESOURCE_NAMES = { iron: 'Iron', ice: 'Ice Crystals', crystal: 'Void Crystal', biomass: 'Biomass', relic: 'Relic Shards' };
export const RESOURCE_PRICES = { iron: 6, ice: 9, crystal: 22, biomass: 14, relic: 40 };
