import { ActivityLevel, ContactType, EnduranceRating, WarPeriod } from './types';

export const d10 = (): number => Math.floor(Math.random() * 10);

export const WAR_PERIOD_ASW: Record<WarPeriod, number> = {
  1: 0,
  2: 1,
  3: 3,
  4: 2,
};

// Search & Contact Table (13.1 B) — directly from MainMap.webp
export const CONTACT_TABLE: Record<WarPeriod, ContactType[]> = {
  1: ['C1', 'C1', 'C1', 'C1', 'C2', 'C2', 'C2', 'TF', 'TF', 'TF'],
  2: ['C1', 'C1', 'C1', 'C1', 'C2', 'C2', 'C2', 'C2', 'TF', 'TF'],
  3: ['C1', 'C1', 'C1', 'C1', 'C1', 'C2', 'C2', 'C2', 'TF', 'TF'],
  4: ['C1', 'C1', 'C1', 'C1', 'C1', 'C1', 'C2', 'C2', 'C2', 'TF'],
};

// Engagement Tables (13.2) — [CupA, CupB, CupC, CupD] directly from MainMap.webp
export const ENGAGEMENT_TABLE: Record<
  WarPeriod,
  Record<Exclude<ActivityLevel, 'none'>, Record<ContactType, [number, number, number, number]>>
> = {
  1: {
    sparse:   { C1: [2, 1, 1, 0], C2: [3, 2, 1, 1], TF: [1, 1, 2, 3] },
    low:      { C1: [3, 2, 1, 0], C2: [4, 3, 2, 1], TF: [1, 2, 2, 3] },
    moderate: { C1: [4, 3, 2, 1], C2: [4, 3, 2, 2], TF: [2, 2, 3, 4] },
    high:     { C1: [4, 3, 3, 2], C2: [5, 4, 3, 2], TF: [2, 3, 3, 4] },
  },
  2: {
    sparse:   { C1: [2, 1, 0, 0], C2: [2, 3, 1, 1], TF: [1, 2, 3, 3] },
    low:      { C1: [3, 2, 0, 0], C2: [3, 3, 2, 0], TF: [1, 2, 3, 3] },
    moderate: { C1: [3, 2, 1, 0], C2: [3, 3, 2, 1], TF: [2, 3, 4, 4] },
    high:     { C1: [3, 3, 2, 1], C2: [3, 3, 3, 2], TF: [2, 3, 4, 5] },
  },
  3: {
    sparse:   { C1: [2, 1, 0, 0], C2: [1, 2, 1, 1], TF: [1, 1, 2, 3] },
    low:      { C1: [2, 2, 1, 0], C2: [2, 2, 1, 1], TF: [1, 2, 2, 3] },
    moderate: { C1: [3, 2, 1, 0], C2: [2, 3, 2, 1], TF: [2, 2, 3, 4] },
    high:     { C1: [3, 2, 2, 0], C2: [3, 3, 2, 1], TF: [1, 2, 2, 4] },
  },
  4: {
    sparse:   { C1: [1, 1, 0, 0], C2: [1, 2, 1, 0], TF: [0, 1, 2, 2] },
    low:      { C1: [2, 1, 0, 0], C2: [2, 2, 2, 0], TF: [1, 2, 2, 3] },
    moderate: { C1: [2, 1, 0, 0], C2: [2, 2, 2, 1], TF: [1, 2, 3, 3] },
    high:     { C1: [2, 2, 1, 0], C2: [2, 3, 2, 1], TF: [2, 1, 3, 0] },
  },
};

// Endurance Table (14.7) — directly from MainMap.webp
export const ENDURANCE_TABLE: Record<number, Record<EnduranceRating, number>> = {
  [-2]: { A: 4, B: 3, C: 2, D: 2 },
  [-1]: { A: 5, B: 4, C: 3, D: 2 },
  [0]:  { A: 6, B: 5, C: 4, D: 3 },
  [1]:  { A: 7, B: 6, C: 5, D: 4 },
  [2]:  { A: 7, B: 7, C: 6, D: 5 },
};

// Submarine Damage Table (18.11) — directly from MainMap.webp
export function rollSubDamageTable(roll: number): 'broom' | 'repair1' | 'repair2' | 'repair3' {
  if (roll <= 2) return 'broom';
  if (roll <= 5) return 'repair1';
  if (roll <= 7) return 'repair2';
  return 'repair3';
}

// Transit Event Table (19.1) — directly from MainMap.webp
export type TransitEventResult = 'none' | 'spotted' | 'rtb' | 'damaged_rtb' | 'lost';

export function resolveTransitEventTable(
  wp: WarPeriod,
  roll1: number,
  roll2: number
): TransitEventResult {
  // Determine row 0..4 from roll1 and WP
  let row = 0;
  if (wp === 1) {
    if (roll1 <= 2) row = 0;
    else if (roll1 <= 7) row = 1;
    else if (roll1 === 8) row = 2;
    else row = 3;
  } else if (wp === 2 || wp === 3) {
    if (roll1 <= 4) row = 0;
    else if (roll1 <= 6) row = 1;
    else if (roll1 === 7) row = 2;
    else if (roll1 === 8) row = 3;
    else row = 4;
  } else {
    if (roll1 <= 4) row = 0;
    else if (roll1 <= 7) row = 1;
    else row = 2;
  }

  const r2 = Math.max(0, Math.min(9, roll2));
  const table: TransitEventResult[][] = [
    ['none', 'none', 'none', 'none', 'none', 'none', 'spotted', 'spotted', 'rtb', 'damaged_rtb'],
    ['none', 'none', 'none', 'none', 'spotted', 'spotted', 'spotted', 'rtb', 'damaged_rtb', 'damaged_rtb'],
    ['none', 'none', 'spotted', 'spotted', 'spotted', 'rtb', 'rtb', 'damaged_rtb', 'damaged_rtb', 'lost'],
    ['none', 'spotted', 'spotted', 'rtb', 'rtb', 'damaged_rtb', 'damaged_rtb', 'damaged_rtb', 'lost', 'lost'],
    ['spotted', 'spotted', 'rtb', 'rtb', 'damaged_rtb', 'damaged_rtb', 'damaged_rtb', 'lost', 'lost', 'lost'],
  ];
  return table[row][r2];
}

// Attack Results Table (14.16 D) — Silent War 2.0
export function resolveAttackResultsTable(
  tonnage: number,
  modifiedRoll: number
): 'miss' | 'damaged' | 'sunk' {
  // Higher modified roll is better (adding torpedo value)
  if (tonnage <= 4) {
    if (modifiedRoll <= 0) return 'miss';
    if (modifiedRoll <= 2) return 'damaged';
    return 'sunk';
  }
  if (tonnage <= 9) {
    if (modifiedRoll <= 1) return 'miss';
    if (modifiedRoll <= 4) return 'damaged';
    return 'sunk';
  }
  if (tonnage <= 17) {
    if (modifiedRoll <= 2) return 'miss';
    if (modifiedRoll <= 6) return 'damaged';
    return 'sunk';
  }
  if (tonnage <= 25) {
    if (modifiedRoll <= 3) return 'miss';
    if (modifiedRoll <= 7) return 'damaged';
    return 'sunk';
  }
  if (tonnage <= 35) {
    if (modifiedRoll <= 4) return 'miss';
    if (modifiedRoll <= 8) return 'damaged';
    return 'sunk';
  }
  // 36+ (Yamato/Musashi/Shinano)
  if (modifiedRoll <= 5) return 'miss';
  if (modifiedRoll <= 9) return 'damaged';
  return 'sunk';
}

// Counterattack Table (14.2 C) — Silent War 2.0
export type CounterattackResult = 'none' | 'spotted' | 'rtb' | 'damaged_rtb' | 'sunk';

export function resolveCounterattackTable(
  diff: number,
  modifiedRoll: number,
  special?: 'diligent' | 'aircraft'
): CounterattackResult {
  const r = Math.max(0, Math.min(11, modifiedRoll));
  if (special === 'diligent') {
    if (r <= 2) return 'none';
    if (r <= 4) return 'spotted';
    if (r <= 6) return 'rtb';
    if (r <= 8) return 'damaged_rtb';
    return 'sunk';
  }
  if (special === 'aircraft') {
    if (r <= 3) return 'none';
    if (r <= 6) return 'spotted';
    if (r <= 8) return 'damaged_rtb';
    return 'sunk';
  }
  if (diff <= 0) {
    if (r <= 6) return 'none';
    if (r <= 8) return 'spotted';
    return 'rtb';
  }
  if (diff <= 2) {
    if (r <= 4) return 'none';
    if (r <= 6) return 'spotted';
    if (r <= 8) return 'rtb';
    return 'damaged_rtb';
  }
  if (diff <= 4) {
    if (r <= 3) return 'none';
    if (r <= 5) return 'spotted';
    if (r <= 7) return 'rtb';
    if (r <= 9) return 'damaged_rtb';
    return 'sunk';
  }
  if (diff <= 6) {
    if (r <= 2) return 'none';
    if (r <= 4) return 'spotted';
    if (r <= 6) return 'rtb';
    if (r <= 8) return 'damaged_rtb';
    return 'sunk';
  }
  // 7+
  if (r <= 1) return 'none';
  if (r <= 3) return 'spotted';
  if (r <= 5) return 'rtb';
  if (r <= 7) return 'damaged_rtb';
  return 'sunk';
}

// TDC marker pool distribution (Silent War 2.0)
export const TDC_VALUES = [
  -3, -3,
  -2, -2, -2, -2,
  -1, -1, -1, -1, -1, -1,
   0,  0,  0,  0,  0,  0,  0,  0,
   1,  1,  1,  1,  1,  1,
   2,  2,  2,  2,
   3,  3,
];

export function drawTdcValue(): number {
  return TDC_VALUES[Math.floor(Math.random() * TDC_VALUES.length)];
}

export function getTdcImage(val: number): string {
  // Map -3..+3 to TDC_front*.png
  const clamped = Math.max(-3, Math.min(3, val));
  const map: Record<number, string> = {
    [-3]: 'assets/counters/tdc/TDC_front.png',
    [-2]: 'assets/counters/tdc/TDC_front_2.png',
    [-1]: 'assets/counters/tdc/TDC_front_3.png',
    [0]:  'assets/counters/tdc/TDC_front_4.png',
    [1]:  'assets/counters/tdc/TDC_front_5.png',
    [2]:  'assets/counters/tdc/TDC_front_6.png',
    [3]:  'assets/counters/tdc/TDC_front_7.png',
  };
  return map[clamped];
}

// Torpedo Improvement Table (6.0)
export const TORPEDO_IMPROVEMENT_THRESHOLDS: Record<number, { ships: number; target: number }[]> = {
  [-2]: [
    { ships: 40, target: 9 },
    { ships: 55, target: 8 },
    { ships: 70, target: 7 },
    { ships: 85, target: 6 },
    { ships: 100, target: 4 },
    { ships: 120, target: 0 },
  ],
  [-1]: [
    { ships: 150, target: 9 },
    { ships: 180, target: 8 },
    { ships: 210, target: 7 },
    { ships: 250, target: 5 },
    { ships: 300, target: 0 },
  ],
  [0]: [
    { ships: 360, target: 8 },
    { ships: 420, target: 6 },
    { ships: 500, target: 0 },
  ],
  [1]: [
    { ships: 700, target: 8 },
    { ships: 850, target: 6 },
    { ships: 1000, target: 0 },
  ],
};

// Weather Formation Number by Month (1..12)
export const WEATHER_FORMATION_NUM: Record<number, number | null> = {
  1: null,
  2: null,
  3: null,
  4: 0,
  5: 1,
  6: 2,
  7: 3,
  8: 4,
  9: 4,
  10: 3,
  11: 2,
  12: 0,
};

export const WEATHER_INIT_LOCATIONS = [
  'carolines',
  'marianas',
  'north_philippine_sea',
  'south_philippine_sea',
  'south_china_sea_1',
  'east_china_sea',
  'bonins',
  'marshall_islands',
  'empire_pacific',
  'bismarck_sea',
];

// ULTRA Table (7.1)
export const ULTRA_TABLE: Record<WarPeriod, string[][]> = {
  1: [
    ['south_china_sea_1'],
    ['east_china_sea'],
    ['north_philippine_sea'],
    ['java_sea'],
    ['empire_pacific'],
    ['marshall_islands'],
    ['bismarck_sea'],
    ['south_china_sea_2'],
    ['marianas'],
    ['empire_pacific', 'south_china_sea_1'],
  ],
  2: [
    ['solomons'],
    ['bismarck_sea'],
    ['empire_pacific'],
    ['east_china_sea'],
    ['carolines'],
    ['marianas'],
    ['south_china_sea_1'],
    ['north_philippine_sea'],
    ['bonins'],
    ['solomons', 'empire_pacific'],
  ],
  3: [
    ['empire_pacific', 'east_china_sea'],
    ['south_china_sea_1', 'north_philippine_sea'],
    ['empire_pacific', 'bismarck_sea'],
    ['marianas', 'carolines'],
    ['kurile_islands', 'bonins'],
    ['south_china_sea_2', 'java_sea'],
    ['east_china_sea', 'yellow_sea'],
    ['south_philippine_sea', 'banda_sea'],
    ['empire_pacific', 'marianas'],
    ['south_china_sea_1', 'east_china_sea'],
  ],
  4: [
    ['east_china_sea', 'south_china_sea_1'],
    ['empire_pacific', 'sea_of_japan'],
    ['yellow_sea', 'east_china_sea'],
    ['south_china_sea_1', 'south_china_sea_2'],
    ['empire_pacific', 'bonins'],
    ['sea_of_japan', 'kurile_islands'],
    ['east_china_sea', 'empire_pacific'],
    ['south_china_sea_2', 'java_sea'],
    ['sea_of_japan', 'yellow_sea'],
    ['empire_pacific', 'east_china_sea'],
  ],
};

export const MONTH_NAMES_ZH = [
  '', '1月', '2月', '3月', '4月', '5月', '6月',
  '7月', '8月', '9月', '10月', '11月', '12月',
];
