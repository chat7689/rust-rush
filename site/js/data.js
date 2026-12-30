// Rust Rush: all game content lives here (gadgets, machines, waves, yards).
export const W = 1000, H = 640, BELT = 21, BASE_R = 20, LINK = 96;

export const DIFFS = {
  calm: { n: 'Calm', lives: 150, hp: 0.85, cost: 0.9, d: '150 lives, softer machines' },
  steady: { n: 'Steady', lives: 100, hp: 1, cost: 1, d: '100 lives, the intended fight' },
  frantic: { n: 'Frantic', lives: 50, hp: 1.25, cost: 1.08, d: '50 lives, tougher and pricier' },
};
export const FINAL = 30, START_CASH = 650;

// Machines. kids = what falls out when the shell breaks.
export const MOBS = {
  pip:      { n: 'Pip', hp: 1, sp: 62, r: 10, c: 5, kids: [], d: 'A wind-up beetle. Harmless alone, never alone.' },
  zip:      { n: 'Zip', hp: 3, sp: 128, r: 11, c: 7, kids: [], d: 'One wheel, no brakes.' },
  roller:   { n: 'Roller', hp: 4, sp: 68, r: 14, c: 6, kids: ['pip', 'pip'], d: 'An oil drum with two Pips riding inside.' },
  hauler:   { n: 'Hauler', hp: 15, sp: 47, r: 18, c: 12, kids: ['roller', 'roller', 'roller'], d: 'Slow truck, full of Rollers.' },
  phaser:   { n: 'Flicker', hp: 10, sp: 74, r: 14, c: 14, kids: ['zip', 'zip'], blink: 1, d: 'Blinks out of sight. Sparks, steam and saws still reach it.' },
  ironback: { n: 'Ironback', hp: 18, sp: 42, r: 19, c: 18, armor: 2, kids: ['roller', 'roller'], d: 'Plated shell takes 2 off every hit unless you cut through it.' },
  mender:   { n: 'Mender', hp: 26, sp: 50, r: 16, c: 26, kids: ['pip'], heal: 3, d: 'Repairs everything near it. Break it first.' },
  foreman:  { n: 'Foreman', hp: 420, sp: 27, r: 31, c: 150, boss: 1, armor: 1, kids: ['ironback', 'ironback', 'phaser', 'phaser'], d: 'A walking boiler that runs the shift.' },
  colossus: { n: 'Colossus', hp: 3200, sp: 19, r: 44, c: 600, boss: 1, armor: 2, kids: ['foreman', 'foreman', 'ironback', 'ironback'], d: 'The whole yard, standing up.' },
};
export const bite = k => 1 + MOBS[k].kids.reduce((a, b) => a + bite(b), 0);

const m = o => s => { for (const k in o) { const v = o[k]; if (typeof v === 'string') s[k] = v[0] === 'x' ? s[k] * +v.slice(1) : (s[k] || 0) + +v; else s[k] = v; } };
const U = (n, $, d, o) => ({ n, $, d, f: m(o) });

// Every gadget: two tune-ups, then one of two rebuilds, then that rebuild's masterwork.
export const TOWERS = {
  bolt: { n: 'Bolt Slinger', $: 170, col: '#f2b632', d: 'Quick single bolts. Cheap and dependable.',
    base: { range: 128, rate: 1.5, dmg: 1, pierce: 1, shots: 1, speed: 560 },
    core: [U('Oiled spring', 130, 'Fires 40% faster', { rate: 'x1.4' }), U('Hardened bolts', 220, '+1 damage', { dmg: '+1' })],
    a: [U('Twin barrels', 700, 'Two bolts at once, faster', { shots: 2, rate: 'x1.35' }), U('Bolt storm', 2900, 'Three bolts, doubled speed, +1 damage', { shots: 3, rate: 'x2', dmg: '+1' })],
    b: [U('Drill tips', 750, '+3 damage, cuts plating, passes through 3', { dmg: '+3', ap: true, pierce: '+2' }), U('Keystone driver', 3300, '+14 damage, passes through 7', { dmg: '+14', pierce: '+4' })] },
  arc: { n: 'Arc Coil', $: 330, col: '#5fd0e8', d: 'Lightning jumps between machines. Hits Flickers.', sees: 1,
    base: { range: 108, rate: 0.95, dmg: 1, chain: 3 },
    core: [U('Taller coil', 180, 'More range', { range: '+22' }), U('Thicker copper', 300, 'Jumps to 2 more, +1 damage', { chain: '+2', dmg: '+1' })],
    a: [U('Storm cage', 950, 'Jumps to 9, +1 damage', { chain: '+4', dmg: '+1' }), U('Thunderhead', 4200, 'Jumps to 18, +4 damage, faster', { chain: '+9', dmg: '+4', rate: 'x1.3' })],
    b: [U('Static cling', 850, 'Sparks freeze machines for a moment', { stun: 0.45 }), U('Blackout', 3800, 'Longer freeze, +8 damage', { stun: 0.9, dmg: '+8', rate: 'x1.2' })] },
  boiler: { n: 'Steam Boiler', $: 290, col: '#e8694a', d: 'Bursts of steam all around. Ignores plating.', sees: 1,
    base: { range: 76, rate: 0.85, dmg: 1, ap: true },
    core: [U('Hotter fire', 170, 'Bursts 35% faster', { rate: 'x1.35' }), U('Wide vents', 260, 'More range', { range: '+17' })],
    a: [U('Pressure blast', 900, '+2 damage', { dmg: '+2' }), U('Geyser', 3900, '+6 damage, more range', { dmg: '+6', range: '+22' })],
    b: [U('Scald', 800, 'Steam keeps burning for 3 seconds', { burn: 3 }), U('Furnace fog', 3600, 'Burns far hotter', { burn: 14, range: '+12' })] },
  magnet: { n: 'Magnet Crane', $: 260, col: '#d14f86', d: 'Drags on everything in range. Does no damage.', sees: 1,
    base: { range: 98, slow: 0.32 },
    core: [U('Stronger pull', 200, 'Slows by 42%', { slow: 0.42 }), U('Long boom', 260, 'More range', { range: '+26' })],
    a: [U('Reversal pulse', 1100, 'Yanks machines back every 5 seconds', { pull: 70, rate: 0.2 }), U('Polar storm', 3600, 'Bigger yanks, every 3 seconds', { pull: 115, rate: 0.33 })],
    b: [U('Rend field', 1000, 'Strips plating, +1 to every hit', { strip: true, vuln: 1 }), U('Crusher field', 3900, '+4 to every hit, slows by 50%', { vuln: 4, slow: 0.5 })] },
  saw: { n: 'Saw Slinger', $: 390, col: '#7bc96f', d: 'Drops saws that ride up the belt against traffic.', sees: 1,
    base: { range: 112, rate: 0.42, dmg: 1, hits: 7, shots: 1 },
    core: [U('Bigger blades', 220, 'Each saw cuts 5 more', { hits: '+5' }), U('Quick loader', 320, '35% faster', { rate: 'x1.35' })],
    a: [U('Buzz pack', 900, 'Two saws each time', { shots: 2, hits: '+4' }), U('Sawmill', 3900, 'Three saws, faster, +2 damage', { shots: 3, rate: 'x1.4', dmg: '+2' })],
    b: [U('Diamond teeth', 950, '+3 damage, cuts plating', { dmg: '+3', ap: true }), U('Yardsplitter', 4200, '+11 damage, cuts 30', { dmg: '+11', hits: '+18' })] },
  mortar: { n: 'Scrap Mortar', $: 440, col: '#a98bdc', d: 'Lobs junk a long way. Great into crowds.',
    base: { range: 215, rate: 0.55, dmg: 3, splash: 48, shots: 1 },
    core: [U('Wider spread', 280, 'Bigger blast', { splash: '+13' }), U('Fast fuse', 380, '35% faster', { rate: 'x1.35' })],
    a: [U('Cluster load', 1200, 'Three shells each time', { shots: 3 }), U('Scrapstorm', 5000, 'Six shells, +2 damage', { shots: 6, dmg: '+2' })],
    b: [U('Bathtub round', 1250, '+7 damage', { dmg: '+7' }), U('Demolisher', 5600, '+34 damage, huge blast, double to bosses', { dmg: '+34', splash: '+22', bossx: 2 })] },
  lance: { n: 'Rail Lance', $: 720, col: '#ff8f3f', d: 'One beam across the whole yard. Hits all in line.',
    base: { range: 9999, rate: 0.33, dmg: 8, width: 9, ap: true },
    core: [U('Tighter coils', 420, '+6 damage', { dmg: '+6' }), U('Cooling fins', 520, '35% faster', { rate: 'x1.35' })],
    a: [U('Rapid capacitor', 1700, 'Fires twice as fast', { rate: 'x2' }), U('Machine rail', 6200, 'Twice as fast again, +9 damage', { rate: 'x2', dmg: '+9' })],
    b: [U('Overcharged core', 1800, '+38 damage', { dmg: '+38' }), U('Worldsplitter', 7200, '+170 damage, wide beam', { dmg: '+170', width: '+12' })] },
  dynamo: { n: 'Dynamo', $: 700, col: '#48b99a', d: 'Pays out after every wave. Links count double.',
    base: { range: 96, pay: 70 },
    core: [U('Smoother bearings', 380, '+$40 a wave', { pay: '+40' }), U('Double windings', 560, '+$60 a wave', { pay: '+60' })],
    a: [U('Copper reserve', 1500, '+$180 a wave', { pay: '+180' }), U('Gold windings', 5200, '+$700 a wave', { pay: '+700' })],
    b: [U('Power hub', 1300, 'Gadgets in range fire 20% faster', { hub: 0.2, range: '+20' }), U('Grid heart', 4600, '45% faster and +1 damage', { hub: 0.45, hubd: 1 })] },
};
export const TKEYS = Object.keys(TOWERS), MKEYS = Object.keys(MOBS);

export const THEMES = {
  clay:   { n: 'Clay',   g: ['#e39a6d', '#c97a58'], blot: '#b86a4e', belt: '#43304a', rim: '#8a6a86', prop: ['#7d4b52', '#f0c08a', '#5d7f86'] },
  moss:   { n: 'Moss',   g: ['#8fb673', '#6a9a68'], blot: '#578a5d', belt: '#33404a', rim: '#72838a', prop: ['#4c6a55', '#d8dc9a', '#b9705a'] },
  frost:  { n: 'Frost',  g: ['#bfe0e6', '#93c2d4'], blot: '#7fb1c8', belt: '#3f3d63', rim: '#8380b0', prop: ['#5a7f9c', '#f4fbff', '#d87a72'] },
  dusk:   { n: 'Dusk',   g: ['#a77fb8', '#7d5f9e'], blot: '#6c5090', belt: '#2b2444', rim: '#6d61a0', prop: ['#4f3d74', '#f3b6b0', '#5fb7ae'] },
};

export const YARDS = [
  { id: 'breaker', name: "Breaker's Yard", theme: 'clay', level: 'Gentle', note: 'A long, looping belt with room everywhere.',
    paths: [[[-30, 120], [180, 115], [300, 200], [255, 350], [125, 430], [185, 555], [390, 555], [470, 400], [480, 215], [600, 105], [770, 150], [760, 300], [640, 385], [690, 530], [910, 520]]],
    props: [['gear', 95, 270], ['tyre', 375, 330], ['crate', 610, 240], ['pipe', 870, 330], ['tyre', 60, 590], ['gear', 560, 590], ['crate', 890, 80]] },
  { id: 'crane', name: 'Crane Row', theme: 'moss', level: 'Tricky', note: 'A shorter run with tight elbows.',
    paths: [[[-30, 330], [140, 325], [215, 140], [420, 115], [505, 300], [420, 480], [560, 575], [720, 455], [680, 250], [790, 115], [915, 215]]],
    props: [['pipe', 330, 270], ['crate', 90, 130], ['tyre', 230, 520], ['gear', 590, 180], ['crate', 860, 420], ['tyre', 900, 570], ['gear', 590, 430]] },
  { id: 'chutes', name: 'Twin Chutes', theme: 'frost', level: 'Hard', note: 'Two belts at once, one way out.',
    paths: [[[-30, 100], [240, 90], [410, 175], [390, 300], [540, 325], [640, 195], [800, 190], [830, 320], [915, 370]], [[-30, 560], [220, 565], [300, 440], [470, 445], [560, 555], [720, 525], [765, 410], [915, 370]]],
    props: [['gear', 160, 320], ['crate', 540, 90], ['tyre', 660, 400], ['pipe', 890, 90], ['crate', 390, 580], ['gear', 900, 570]] },
  { id: 'switch', name: 'Night Shift', theme: 'dusk', level: 'Hard', note: 'The belt crosses itself. So can your fire.',
    paths: [[[-30, 480], [180, 490], [330, 380], [400, 200], [560, 95], [740, 160], [745, 330], [560, 400], [330, 260], [170, 160], [90, 290], [230, 590], [480, 570], [680, 520], [910, 480]]],
    props: [['tyre', 90, 80], ['gear', 570, 250], ['crate', 880, 240], ['pipe', 410, 480], ['tyre', 860, 90], ['crate', 820, 590]] },
];

// Waves: groups of [machine, count, gap seconds, start delay].
const S = {
  1: [['pip', 12, .8]], 2: [['pip', 20, .55]], 3: [['pip', 12, .5], ['roller', 5, 1, 4]], 4: [['roller', 13, .8]],
  5: [['zip', 9, .7], ['pip', 16, .4, 3]], 6: [['roller', 20, .6]], 7: [['zip', 14, .5], ['roller', 12, .7, 4]],
  8: [['hauler', 4, 2.4], ['pip', 20, .4, 3]], 9: [['phaser', 5, 1.4], ['roller', 14, .6, 3]], 10: [['hauler', 8, 1.8], ['zip', 16, .4, 6]],
  11: [['ironback', 5, 2], ['roller', 14, .5, 5]], 12: [['phaser', 14, .9]], 13: [['hauler', 10, 1.4], ['mender', 2, 6, 3]],
  14: [['ironback', 11, 1.3], ['zip', 14, .4, 6]], 15: [['foreman', 1, 1], ['roller', 24, .5, 4]], 16: [['zip', 48, .22]],
  17: [['hauler', 18, 1], ['mender', 3, 5, 3]], 18: [['ironback', 14, 1], ['phaser', 14, .7, 5]], 19: [['roller', 70, .2], ['mender', 4, 3, 2]],
  20: [['foreman', 2, 7], ['ironback', 12, 1.1, 5]], 21: [['phaser', 34, .4]], 22: [['hauler', 32, .6], ['mender', 5, 3, 3]],
  23: [['ironback', 32, .6]], 24: [['zip', 60, .15], ['foreman', 2, 6, 5]], 25: [['foreman', 4, 5], ['mender', 8, 2, 3]],
  26: [['phaser', 46, .3], ['ironback', 20, .8, 5]], 27: [['hauler', 60, .35]], 28: [['foreman', 6, 3.5], ['phaser', 30, .4, 5]],
  29: [['ironback', 60, .32], ['mender', 12, 1.6, 2]], 30: [['colossus', 1, 1], ['foreman', 3, 6, 8]],
};
export function wave(n) {
  if (S[n]) return S[n].map(g => [g[0], g[1], g[2], g[3] || 0]);
  const e = n - FINAL, out = [['foreman', 4 + e, Math.max(.9, 3 - e * .08), 0], [['ironback', 'phaser', 'hauler'][e % 3], 40 + e * 5, .25, 3]];
  if (e % 2 === 0) out.push(['mender', 8 + e, 1.2, 2]);
  if (e % 5 === 0) out.push(['colossus', e / 5 + 1, 8, 6]);
  return out;
}
export const hpMul = n => 1 + Math.max(0, n - 14) * .035 + (n > FINAL ? Math.pow(1.13, n - FINAL) - 1 : 0);
