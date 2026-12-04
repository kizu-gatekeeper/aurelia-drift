// Aurelia Drift — world generation: 9 named planets, a station, an asteroid belt and anomalies.
// Deterministic from a seed so screenshot scenes and saves always match.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export const PLANET_DEFS = [
  { name: 'Aurelia Prime', type: 'Ocean world', color: '#3fa7ff', r: 46, x: 420, y: 380, resource: 'biomass', hazard: 'Storms', blurb: 'Warm seas, floating kelp cities and the Verge\u2019s oldest beacon.' },
  { name: 'Cindervale', type: 'Volcanic', color: '#ff7a3c', r: 38, x: 980, y: 240, resource: 'iron', hazard: 'Lava vents', blurb: 'Ash plains over rivers of molten iron. The drill crews love it here.' },
  { name: 'Thessaly-9', type: 'Ice giant moon', color: '#bfe9ff', r: 42, x: 1620, y: 330, resource: 'ice', hazard: 'Blizzards', blurb: 'A frozen harbour moon; its ice fuels half the Verge.' },
  { name: 'Verdant Hollow', type: 'Jungle', color: '#57d977', r: 44, x: 2180, y: 520, resource: 'biomass', hazard: 'Spore clouds', blurb: 'Canopy the size of a continent, singing in the radio band.' },
  { name: 'Obsidian Reach', type: 'Crystal desert', color: '#c792ff', r: 40, x: 620, y: 1080, resource: 'crystal', hazard: 'Shard storms', blurb: 'Void crystals grow like grass where an ancient impact seeded them.' },
  { name: 'Port Meridian', type: 'Station world', color: '#ffd34d', r: 34, x: 1300, y: 880, resource: 'ice', hazard: 'None — docked safety', blurb: 'The Verge\u2019s trade hub: fuel, repairs, upgrades and the contract board.', station: true },
  { name: 'Gloam', type: 'Tidally locked', color: '#8d9bb5', r: 36, x: 1980, y: 1180, resource: 'relic', hazard: 'Radiation', blurb: 'One face in endless night. Something old is buried in the dark side.' },
  { name: 'Saffron Drift', type: 'Desert', color: '#ffb35c', r: 39, x: 1050, y: 1480, resource: 'iron', hazard: 'Dust devils', blurb: 'Glass dunes and the wrecks of three survey fleets.' },
  { name: 'The Hollow Star', type: 'Anomaly', color: '#ff5c8a', r: 30, x: 2320, y: 1520, resource: 'relic', hazard: 'Gravity shear', blurb: 'A star that folded in on itself. The final artifact waits inside.', anomaly: true },
];
export const ARTIFACTS = [
  { id: 'astrolabe', name: 'Starforged Astrolabe', planet: 'Aurelia Prime' },
  { id: 'emberheart', name: 'Emberheart Core', planet: 'Cindervale' },
  { id: 'frostchoir', name: 'Frostchoir Bell', planet: 'Thessaly-9' },
  { id: 'seedvault', name: 'Seedvault of Verdance', planet: 'Verdant Hollow' },
  { id: 'prism', name: 'Prism of the First Light', planet: 'Obsidian Reach' },
  { id: 'hollowcrown', name: 'Crown of the Hollow Star', planet: 'The Hollow Star' },
];
export function createWorld(seed) {
  const rng = makeRng(seed);
  const stars = Array.from({ length: 340 }, () => ({ x: rng() * 2600, y: rng() * 1800, r: rng() * 1.8 + 0.4, tw: rng() * 6.28 }));
  const asteroids = Array.from({ length: 46 }, (_, i) => ({ x: 1450 + rng() * 620, y: 620 + rng() * 260, r: 6 + rng() * 13, spin: rng() * 6.28, id: i }));
  const planets = PLANET_DEFS.map((d, i) => ({ ...d, id: i, scanned: false, mined: 0, artifactFound: false }));
  return { stars, asteroids, planets, seed };
}
