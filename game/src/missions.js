// Aurelia Drift — the Port Meridian contract board: 10 contracts plus random deep-space events.
export const CONTRACTS = [
  { id: 'c1', giver: 'Meridian Port Authority', title: 'Chart the Verge', desc: 'Scan any 3 planets.', reward: 120, xp: 40, check: s => s.stats.scanned >= 3 },
  { id: 'c2', giver: 'Helios Fuel Co-op', title: 'Ice for the Tanks', desc: 'Deliver 6 Ice Crystals (sell at Port Meridian).', reward: 150, xp: 50, check: s => s.stats.sold.ice >= 6 },
  { id: 'c3', giver: 'Cindervale Drill Union', title: 'Iron Tithe', desc: 'Mine 10 Iron anywhere in the Verge.', reward: 170, xp: 55, check: s => s.stats.mined.iron >= 10 },
  { id: 'c4', giver: 'Verdant Research Circle', title: 'Songs of the Canopy', desc: 'Scan Verdant Hollow and Aurelia Prime.', reward: 190, xp: 70, check: s => ['Verdant Hollow', 'Aurelia Prime'].every(n => s.world.planets.find(p => p.name === n)?.scanned) },
  { id: 'c5', giver: 'Obsidian Cartel', title: 'Crystal Run', desc: 'Sell 5 Void Crystals at Port Meridian.', reward: 260, xp: 80, check: s => s.stats.sold.crystal >= 5 },
  { id: 'c6', giver: 'The Quiet Archivist', title: 'Two Relics for the Archive', desc: 'Recover any 2 alien artifacts.', reward: 320, xp: 110, check: s => s.artifacts.length >= 2 },
  { id: 'c7', giver: 'Meridian Port Authority', title: 'Belt Sweeper', desc: 'Mine 4 asteroids in the Thessaly Belt.', reward: 210, xp: 65, check: s => s.stats.asteroids >= 4 },
  { id: 'c8', giver: 'Gloam Listening Post', title: 'Into the Dark Side', desc: 'Scan Gloam and survive its radiation.', reward: 280, xp: 95, check: s => s.world.planets.find(p => p.name === 'Gloam')?.scanned },
  { id: 'c9', giver: 'Helios Fuel Co-op', title: 'Full Circuit', desc: 'Scan all 9 worlds of the Aurelia Verge.', reward: 500, xp: 160, check: s => s.stats.scanned >= 9 },
  { id: 'c10', giver: 'The Quiet Archivist', title: 'The Hollow Crown', desc: 'Recover all 6 artifacts and complete the Archive.', reward: 900, xp: 300, check: s => s.artifacts.length >= 6 },
];
export const EVENTS = [
  { title: 'Distress Beacon', text: 'A drifting lifepod broadcasts on an old Meridian code. Diverting costs fuel; ignoring it costs sleep.', a: 'Rescue (+credits, -fuel)', b: 'Fly on', },
  { title: 'Solar Weather', text: 'A coronal gust front rolls across the Verge. Ride it out or burn hard against it.', a: 'Ride it (random drift)', b: 'Burn against it (-fuel)' },
  { title: 'Derelict Freighter', text: 'A pre-Verge freighter tumbles silently, cargo bay cracked open.', a: 'Board it (risk / reward)', b: 'Log & leave (+xp)' },
  { title: 'Whale of the Void', text: 'A vast, slow creature crosses your bow, singing in gravity waves. Your instruments weep with data.', a: 'Record the song (+xp, +crystal)', b: 'Give it room' },
  { title: 'Pirate Skiff', text: 'A patched skiff demands your cargo \u201cat cannon-point\u201d. Its cannon is visibly a pipe.', a: 'Call the bluff', b: 'Drop 2 cargo & run (-cargo)' },
];
