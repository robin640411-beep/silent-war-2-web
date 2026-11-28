import { ScenarioConfig, ShipUnit, Submarine, SuperSkipper, WarPeriod } from './types';

export const SCENARIOS: ScenarioConfig[] = [
  {
    id: 'desperate_pearl',
    name: 'Short Campaign 1: Desperate Pearl',
    zhName: '短戰役 1：絕望珍珠港 (1941/12–1942/06)',
    description: '珍珠港事變後立即展開反擊！指揮珍珠港潛艇艦隊封鎖日本本土與中太平洋航線。目標：擊沉 350,000 噸以上。',
    startYear: 1941,
    startMonth: 12,
    startWeek: 2,
    endYear: 1942,
    endMonth: 6,
    endWeek: 4,
    startWarPeriod: 1,
    startTorpedo: -2,
    victoryTonnage: 350,
    activeBases: ['pearl_harbor'],
    restrictedOpAreas: [
      'bismarck_sea', 'solomons', 'coral_sea', 'south_philippine_sea',
      'north_philippine_sea', 'banda_sea', 'java_sea', 'andaman_sea',
      'bay_of_bengal', 'south_china_sea_2', 'south_china_sea_1',
      'yellow_sea', 'sea_of_japan',
    ],
  },
  {
    id: 'red_sun_rising',
    name: 'Long Campaign 2: Red Sun Rising',
    zhName: '長戰役 2：紅日東升 (1941/12–1942/12)',
    description: '同時指揮珍珠港與馬尼拉潛艇基地（隨戰事轉進澳洲弗里曼特爾與布里斯本），挺過魚雷缺陷的艱困首年！目標：擊沉 800,000 噸。',
    startYear: 1941,
    startMonth: 12,
    startWeek: 2,
    endYear: 1942,
    endMonth: 12,
    endWeek: 4,
    startWarPeriod: 1,
    startTorpedo: -2,
    victoryTonnage: 800,
    activeBases: ['pearl_harbor', 'manila'],
    restrictedOpAreas: ['andaman_sea', 'bay_of_bengal'],
  },
  {
    id: 'full_campaign',
    name: 'Long Campaign 1: Full Pacific Campaign',
    zhName: '完整戰役：太平洋潛艇大戰 (1941/12–1945/08)',
    description: '從珍珠港到東京灣的完整史詩戰役！體驗全部 4 個戰爭階段、魚雷改良、雷達實裝與超級艦長養成。目標：擊沉 4,500,000 噸。',
    startYear: 1941,
    startMonth: 12,
    startWeek: 2,
    endYear: 1945,
    endMonth: 8,
    endWeek: 2,
    startWarPeriod: 1,
    startTorpedo: -2,
    victoryTonnage: 4500,
    activeBases: ['pearl_harbor', 'manila'],
    restrictedOpAreas: ['andaman_sea', 'bay_of_bengal'],
  },
];

export const SUPER_SKIPPERS: SuperSkipper[] = [
  { id: 'fluckey', name: 'E. B. Fluckey', rating: 1, img: 'assets/counters/leaders/LDR-Fluckey_front.png' },
  { id: 'dealy', name: 'S. D. Dealey', rating: 1, img: 'assets/counters/leaders/LDR-Dealy_front.png' },
  { id: 'klakring', name: 'T. B. Klakring', rating: 1, img: 'assets/counters/leaders/LDR-Klakring_front.png' },
  { id: 'grider', name: 'G. W. Grider', rating: 1, img: 'assets/counters/leaders/LDR-Grider_front.png' },
  { id: 'cutter', name: 'S. D. Cutter', rating: 1, img: 'assets/counters/leaders/LDR-Cutter_front.png' },
  { id: 'dornin', name: 'R. E. Dornin', rating: 1, img: 'assets/counters/leaders/LDR-Dornin_front.png' },
  { id: 'coye', name: 'J. S. Coye', rating: 1, img: 'assets/counters/leaders/LDR-Coye_front.png' },
  { id: 'bennington', name: 'J. A. Bennington', rating: 1, img: 'assets/counters/leaders/LDR-Bennington_front.png' },
  { id: 'bruton', name: 'H. C. Bruton', rating: 1, img: 'assets/counters/leaders/LDR-Bruton_front.png' },
  { id: 'gross', name: 'R. L. Gross', rating: 1, img: 'assets/counters/leaders/LDR-Gross_front.png' },
  { id: 'andrews', name: 'C. H. Andrews', rating: 1, img: 'assets/counters/leaders/LDR-Andrews_front.png' },
  { id: 'barr', name: 'E. L. Barr', rating: 1, img: 'assets/counters/leaders/LDR-Barr_front.png' },
];

interface SubTemplate {
  key: string;
  name: string;
  subClass: string;
  entryMonth: number;
  entryYear: number;
  speed: number;
  range: number;
  readiness: number;
  attack: number;
  defense: number;
  tactical: number;
  endurance: 'A' | 'B' | 'C' | 'D';
  crashDive: number | null;
  base: string;
  startLoc?: string; // if starting at sea
  startStatus?: Submarine['status'];
}

const SUB_TEMPLATES: SubTemplate[] = [
  // Pearl Harbor Dec 1941
  { key: 'Tambor', name: 'USS Tambor', subClass: 'Tambor', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 6, attack: 6, defense: 3, tactical: 4, endurance: 'B', crashDive: 5, base: 'pearl_harbor', startLoc: 'hawaiian_islands', startStatus: 'patrol' },
  { key: 'Tautog', name: 'USS Tautog', subClass: 'Tambor', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 6, attack: 6, defense: 3, tactical: 4, endurance: 'B', crashDive: 5, base: 'pearl_harbor', startStatus: 'ready' },
  { key: 'Thresher', name: 'USS Thresher', subClass: 'Tambor', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 6, attack: 6, defense: 3, tactical: 4, endurance: 'B', crashDive: 5, base: 'pearl_harbor', startStatus: 'ready' },
  { key: 'Triton', name: 'USS Triton', subClass: 'Tambor', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 6, attack: 6, defense: 3, tactical: 4, endurance: 'B', crashDive: 5, base: 'pearl_harbor', startLoc: 'marshall_islands', startStatus: 'patrol' },
  { key: 'Trout', name: 'USS Trout', subClass: 'Tambor', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 6, attack: 6, defense: 3, tactical: 4, endurance: 'B', crashDive: 5, base: 'pearl_harbor', startStatus: 'ready' },
  { key: 'Tuna', name: 'USS Tuna', subClass: 'Tambor', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 6, attack: 6, defense: 3, tactical: 4, endurance: 'B', crashDive: 5, base: 'pearl_harbor', startStatus: 'ready' },
  { key: 'Gudgeon', name: 'USS Gudgeon', subClass: 'Tambor', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 6, attack: 6, defense: 3, tactical: 4, endurance: 'B', crashDive: 5, base: 'pearl_harbor', startStatus: 'ready' },
  { key: 'Plunger', name: 'USS Plunger', subClass: 'Porpoise', entryMonth: 12, entryYear: 1941, speed: 2, range: 3, readiness: 5, attack: 4, defense: 2, tactical: 3, endurance: 'C', crashDive: 4, base: 'pearl_harbor', startStatus: 'ready' },
  { key: 'Pollack', name: 'USS Pollack', subClass: 'Porpoise', entryMonth: 12, entryYear: 1941, speed: 2, range: 3, readiness: 5, attack: 4, defense: 2, tactical: 3, endurance: 'C', crashDive: 4, base: 'pearl_harbor', startStatus: 'ready' },
  { key: 'Pompano', name: 'USS Pompano', subClass: 'Porpoise', entryMonth: 12, entryYear: 1941, speed: 2, range: 3, readiness: 5, attack: 4, defense: 2, tactical: 3, endurance: 'C', crashDive: 4, base: 'pearl_harbor', startStatus: 'ready' },
  { key: 'Dolphin', name: 'USS Dolphin', subClass: 'Dolphin', entryMonth: 12, entryYear: 1941, speed: 2, range: 3, readiness: 4, attack: 4, defense: 2, tactical: 3, endurance: 'C', crashDive: 3, base: 'pearl_harbor', startStatus: 'ready' },
  { key: 'Narwhal', name: 'USS Narwhal', subClass: 'Narwhal', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 4, attack: 5, defense: 2, tactical: 3, endurance: 'B', crashDive: null, base: 'pearl_harbor', startStatus: 'ready' },
  { key: 'Nautilus', name: 'USS Nautilus', subClass: 'Narwhal', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 4, attack: 5, defense: 2, tactical: 3, endurance: 'B', crashDive: null, base: 'pearl_harbor', startStatus: 'repair3' },

  // Manila Dec 1941 (only in Red Sun Rising & Full Campaign)
  { key: 'Seawolf', name: 'USS Seawolf', subClass: 'Sargo', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 5, attack: 5, defense: 3, tactical: 3, endurance: 'B', crashDive: 4, base: 'manila', startStatus: 'ready' },
  { key: 'Swordfish', name: 'USS Swordfish', subClass: 'Sargo', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 5, attack: 5, defense: 3, tactical: 3, endurance: 'B', crashDive: 4, base: 'manila', startLoc: 'south_china_sea_1', startStatus: 'patrol' },
  { key: 'Salmon', name: 'USS Salmon', subClass: 'Salmon', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 5, attack: 5, defense: 3, tactical: 3, endurance: 'B', crashDive: 4, base: 'manila', startStatus: 'ready' },
  { key: 'Sargo', name: 'USS Sargo', subClass: 'Sargo', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 5, attack: 5, defense: 3, tactical: 3, endurance: 'B', crashDive: 4, base: 'manila', startStatus: 'ready' },
  { key: 'Sculpin', name: 'USS Sculpin', subClass: 'Sargo', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 5, attack: 5, defense: 3, tactical: 3, endurance: 'B', crashDive: 4, base: 'manila', startStatus: 'ready' },
  { key: 'Spearfish', name: 'USS Spearfish', subClass: 'Sargo', entryMonth: 12, entryYear: 1941, speed: 2, range: 4, readiness: 5, attack: 5, defense: 3, tactical: 3, endurance: 'B', crashDive: 4, base: 'manila', startStatus: 'ready' },
  { key: 'S38', name: 'USS S-38', subClass: 'S-Boat', entryMonth: 12, entryYear: 1941, speed: 1, range: 2, readiness: 4, attack: 3, defense: 2, tactical: 2, endurance: 'D', crashDive: 3, base: 'manila', startStatus: 'ready' },
  { key: 'S39', name: 'USS S-39', subClass: 'S-Boat', entryMonth: 12, entryYear: 1941, speed: 1, range: 2, readiness: 4, attack: 3, defense: 2, tactical: 2, endurance: 'D', crashDive: 3, base: 'manila', startStatus: 'ready' },

  // 1942 Reinforcements
  { key: 'Gato', name: 'USS Gato', subClass: 'Gato', entryMonth: 2, entryYear: 1942, speed: 2, range: 5, readiness: 7, attack: 7, defense: 4, tactical: 4, endurance: 'A', crashDive: 6, base: 'pearl_harbor' },
  { key: 'Greenling', name: 'USS Greenling', subClass: 'Gato', entryMonth: 3, entryYear: 1942, speed: 2, range: 5, readiness: 7, attack: 7, defense: 4, tactical: 4, endurance: 'A', crashDive: 6, base: 'pearl_harbor' },
  { key: 'Silversides', name: 'USS Silversides', subClass: 'Gato', entryMonth: 4, entryYear: 1942, speed: 2, range: 5, readiness: 7, attack: 7, defense: 4, tactical: 4, endurance: 'A', crashDive: 6, base: 'pearl_harbor' },
  { key: 'Trigger', name: 'USS Trigger', subClass: 'Gato', entryMonth: 5, entryYear: 1942, speed: 2, range: 5, readiness: 7, attack: 7, defense: 4, tactical: 4, endurance: 'A', crashDive: 6, base: 'pearl_harbor' },
  { key: 'Wahoo', name: 'USS Wahoo', subClass: 'Gato', entryMonth: 7, entryYear: 1942, speed: 2, range: 5, readiness: 7, attack: 7, defense: 4, tactical: 4, endurance: 'A', crashDive: 6, base: 'pearl_harbor' },
  { key: 'Barb', name: 'USS Barb', subClass: 'Gato', entryMonth: 9, entryYear: 1942, speed: 2, range: 5, readiness: 7, attack: 7, defense: 4, tactical: 4, endurance: 'A', crashDive: 6, base: 'pearl_harbor' },

  // 1943–1944 Reinforcements
  { key: 'Harder', name: 'USS Harder', subClass: 'Gato', entryMonth: 2, entryYear: 1943, speed: 2, range: 5, readiness: 7, attack: 7, defense: 4, tactical: 4, endurance: 'A', crashDive: 6, base: 'pearl_harbor' },
  { key: 'Flasher', name: 'USS Flasher', subClass: 'Gato', entryMonth: 9, entryYear: 1943, speed: 2, range: 5, readiness: 7, attack: 7, defense: 4, tactical: 4, endurance: 'A', crashDive: 6, base: 'pearl_harbor' },
  { key: 'Tang', name: 'USS Tang', subClass: 'Balao', entryMonth: 1, entryYear: 1944, speed: 2, range: 5, readiness: 7, attack: 7, defense: 5, tactical: 5, endurance: 'A', crashDive: 7, base: 'pearl_harbor' },
  { key: 'Archerfish', name: 'USS Archerfish', subClass: 'Balao', entryMonth: 4, entryYear: 1944, speed: 2, range: 5, readiness: 7, attack: 7, defense: 5, tactical: 5, endurance: 'A', crashDive: 7, base: 'pearl_harbor' },
];

export function buildInitialSubs(scenario: ScenarioConfig): Submarine[] {
  const subs: Submarine[] = [];
  for (const t of SUB_TEMPLATES) {
    // Skip Manila subs in Desperate Pearl
    if (scenario.id === 'desperate_pearl' && t.base === 'manila') continue;
    // Only include subs entering before or at scenario end
    const entryVal = t.entryYear * 100 + t.entryMonth;
    const startVal = scenario.startYear * 100 + scenario.startMonth;
    const endVal = scenario.endYear * 100 + scenario.endMonth;
    if (entryVal > endVal) continue;

    const isAtStart = entryVal <= startVal;
    const status: Submarine['status'] = isAtStart
      ? (t.startStatus ?? 'ready')
      : 'withdrawn'; // waiting for reinforcement date
    const locationId = isAtStart
      ? (t.startLoc ?? t.base)
      : 'reinforcement';

    subs.push({
      id: `sub_${t.key.toLowerCase()}`,
      name: t.name,
      subClass: t.subClass,
      imgFront: `assets/counters/subs/Sub-${t.key}_front.png`,
      imgBack: `assets/counters/subs/Sub-${t.key}_back.png`,
      entryMonth: t.entryMonth,
      entryYear: t.entryYear,
      speed: t.speed,
      range: t.range,
      readiness: t.readiness,
      attack: t.attack,
      defense: t.defense,
      tactical: t.tactical,
      endurance: t.endurance,
      crashDive: t.crashDive,
      status,
      locationId,
      homeBaseId: t.base,
      rtb: 'none',
      damage: status === 'repair3' ? 1 : 0,
      spotted: false,
      shipsSunk: 0,
      tonnageSunk: 0,
    });
  }
  return subs;
}

// Build War Mix Cups A, B, C, D for the given War Period (per Reshuffle_WarMix_b70770.lua)
let shipUidCounter = 1;
function makeShip(
  cup: 'A' | 'B' | 'C' | 'D',
  templateId: string,
  name: string,
  type: string,
  tonnage: number,
  defense: number,
  asw: number,
  isRisingSunBack: boolean,
  imgFront: string,
  imgBack: string,
  extra?: Partial<ShipUnit>
): ShipUnit {
  return {
    uid: `ship_${shipUidCounter++}`,
    templateId,
    cup,
    name,
    type,
    tonnage,
    defense,
    asw,
    isRisingSunBack,
    isRisingSunFront: isRisingSunBack,
    imgFront,
    imgBack,
    revealed: false,
    damaged: false,
    sunk: false,
    allocatedAttack: 0,
    ...extra,
  };
}

export function buildWarMixCups(
  wp: WarPeriod,
  sunkNamedIds: string[]
): Record<'A' | 'B' | 'C' | 'D', ShipUnit[]> {
  const cups: Record<'A' | 'B' | 'C' | 'D', ShipUnit[]> = { A: [], B: [], C: [], D: [] };
  const isSunk = (id: string) => sunkNamedIds.includes(id);

  // 1. Combat Events (1 per cup)
  for (const c of ['A', 'B', 'C', 'D'] as const) {
    cups[c].push(
      makeShip(c, `event_${c}`, '戰鬥事件 Combat Event', 'EVENT', 0, 0, 0, false,
        'assets/counters/ships/SunBall_front.png', 'assets/counters/ships/SunBall_back.png',
        { isCombatEvent: true })
    );
  }

  // 2. Aircraft (1 per cup)
  const airDefs: Array<{ cup: 'A' | 'B' | 'C' | 'D'; name: string; asw: number; img: string }> = [
    { cup: 'A', name: 'H6K 九七式大艇', asw: 1, img: 'assets/counters/ships/air_RisingSun_front.png' },
    { cup: 'B', name: 'H8K 二式大艇', asw: 1, img: 'assets/counters/ships/air_RisingSun_front_2.png' },
    { cup: 'C', name: 'E13A 零式水偵', asw: 2, img: 'assets/counters/ships/air_RisingSun_front_3.png' },
    { cup: 'D', name: 'E8N 九五式水偵', asw: 2, img: 'assets/counters/ships/air_RisingSun_front_4.png' },
  ];
  for (const a of airDefs) {
    cups[a.cup].push(
      makeShip(a.cup, `air_${a.cup}`, a.name, 'AIR', 0, 0, a.asw, true,
        a.img, 'assets/counters/ships/air_RisingSun_back.png', { isAircraft: true })
    );
  }

  // 3. No TDC Solution chits
  const noTdcCounts: Record<WarPeriod, [number, number, number, number]> = {
    1: [2, 2, 3, 3],
    2: [2, 2, 2, 3],
    3: [1, 2, 2, 3],
    4: [1, 1, 2, 2],
  };
  (['A', 'B', 'C', 'D'] as const).forEach((c, ci) => {
    for (let i = 0; i < noTdcCounts[wp][ci]; i++) {
      cups[c].push(
        makeShip(c, `notdc_${c}_${i}`, '無射控解算 No TDC', 'NOTDC', 0, 0, 0, false,
          'assets/counters/ships/notdc_TDC_front.png', 'assets/counters/tdc/TDC_back.webp',
          { isNoTdc: true })
      );
    }
  });

  // 4. Carriers
  const cvDefs = [
    { id: 'akagi', name: 'CV 赤城 Akagi', t: 36, def: 4, asw: 0, wps: [1, 2], cup: 'D' as const, img: 'assets/counters/ships/cv_RisingSun_front.png', named: true },
    { id: 'shokaku', name: 'CV 翔鶴 Shokaku', t: 26, def: 4, asw: 0, wps: [1, 2, 3, 4], cup: 'D' as const, img: 'assets/counters/ships/cv_RisingSun_front_2.png', named: true },
    { id: 'hiryu', name: 'CV 飛龍 Hiryu', t: 17, def: 4, asw: 0, wps: [1, 2], cup: 'D' as const, img: 'assets/counters/ships/cv_RisingSun_front_3.png', named: true },
    { id: 'taiho', name: 'CV 大鳳 Taiho', t: 29, def: 5, asw: 0, wps: [3, 4], cup: 'D' as const, img: 'assets/counters/ships/cv_RisingSun_front_4.png', named: true },
    { id: 'shinano', name: 'CV 信濃 Shinano', t: 59, def: 5, asw: 0, wps: [4], cup: 'D' as const, img: 'assets/counters/ships/cv_RisingSun_front.png', named: true },
    { id: 'cv15_1', name: 'CVL 15t 輕航母', t: 15, def: 3, asw: 0, wps: [1, 2, 3, 4], cup: 'D' as const, img: 'assets/counters/ships/cv_RisingSon_front.png', named: false },
    { id: 'cv10_1', name: 'CVE 10t 護航航母', t: 10, def: 3, asw: 0, wps: [1, 2, 3, 4], cup: (wp === 1 ? 'D' : 'B') as 'B' | 'D', img: 'assets/counters/ships/cv_RisingSon_front_2.png', named: false },
  ];
  for (const cv of cvDefs) {
    if (cv.wps.includes(wp) && (!cv.named || !isSunk(cv.id))) {
      cups[cv.cup].push(
        makeShip(cv.cup, cv.id, cv.name, 'CV', cv.t, cv.def, cv.asw, true,
          cv.img, 'assets/counters/ships/cv_RisingSon_back.png', { isNamed: cv.named })
      );
    }
  }

  // 5. Battleships
  const bbDefs = [
    { id: 'yamato', name: 'BB 大和 Yamato', t: 64, def: 6, asw: 0, wps: [2, 3, 4], cup: 'D' as const, img: 'assets/counters/ships/bb_RisingSun_front.png', named: true },
    { id: 'musashi', name: 'BB 武藏 Musashi', t: 64, def: 6, asw: 0, wps: [2, 3], cup: 'D' as const, img: 'assets/counters/ships/bb_RisingSun_front_2.png', named: true },
    { id: 'bb40', name: 'BB 40t 長門級', t: 40, def: 5, asw: 0, wps: [1, 2, 3, 4], cup: 'D' as const, img: 'assets/counters/ships/bb_RisingSun_front_3.png', named: false },
    { id: 'bb32_1', name: 'BB 32t 金剛級', t: 32, def: 4, asw: 0, wps: [1, 2, 3, 4], cup: 'D' as const, img: 'assets/counters/ships/bb_RisingSun_front_4.png', named: false },
    { id: 'bb32_2', name: 'BB 32t 金剛級', t: 32, def: 4, asw: 0, wps: [2, 3, 4], cup: 'C' as const, img: 'assets/counters/ships/bb_RisingSon_front.png', named: false },
  ];
  for (const bb of bbDefs) {
    if (bb.wps.includes(wp) && (!bb.named || !isSunk(bb.id))) {
      cups[bb.cup].push(
        makeShip(bb.cup, bb.id, bb.name, 'BB', bb.t, bb.def, bb.asw, true,
          bb.img, 'assets/counters/ships/bb_RisingSun_back.png', { isNamed: bb.named })
      );
    }
  }

  // 6. Cruisers
  const addCruisers = (c: 'A' | 'B' | 'C' | 'D', count: number, type: 'CA' | 'CL', tonnage: number, def: number, asw: number, img: string) => {
    for (let i = 0; i < count; i++) {
      cups[c].push(
        makeShip(c, `${type}_${c}_${i}`, `${type} ${tonnage}t 巡洋艦`, type, tonnage, def, asw, true,
          img, 'assets/counters/ships/ca_RisingSun_back.png')
      );
    }
  };
  addCruisers('D', wp <= 2 ? 3 : 2, 'CA', 13, 4, 1, 'assets/counters/ships/ca_RisingSun_front.png');
  addCruisers('C', wp <= 3 ? 2 : 1, 'CA', 13, 4, 1, 'assets/counters/ships/ca_RisingSun_front_2.png');
  addCruisers('D', wp <= 2 ? 3 : 1, 'CL', 5, 4, 1, 'assets/counters/ships/ca_RisingSun_front_3.png');
  addCruisers('C', 2, 'CL', 5, 4, 1, 'assets/counters/ships/ca_RisingSun_front_4.png');
  if (wp >= 3) {
    addCruisers('B', 2, 'CL', 5, 4, 1, 'assets/counters/ships/ca_RisingSun_front_5.png');
    addCruisers('A', 1, 'CL', 5, 4, 1, 'assets/counters/ships/ca_RisingSun_front_5.png');
  }

  // 7. Destroyers & Diligent Escorts
  const ddCounts: Record<WarPeriod, [number, number, number, number]> = {
    1: [3, 5, 7, 9],
    2: [4, 7, 7, 6],
    3: [6, 8, 7, 3],
    4: [4, 5, 6, 2],
  };
  (['A', 'B', 'C', 'D'] as const).forEach((c, ci) => {
    for (let i = 0; i < ddCounts[wp][ci]; i++) {
      const isDe = wp >= 3 && i === 0;
      cups[c].push(
        makeShip(c, `dd_${c}_${i}`, isDe ? 'DE 1t 海防艦' : 'DD 2t 驅逐艦', isDe ? 'DE' : 'DD', isDe ? 1 : 2, 6, isDe ? 2 : 1, true,
          'assets/counters/ships/dd_RisingSun_front.png', 'assets/counters/ships/dd_RisingSun_back.png')
      );
    }
  });
  // Diligent Escorts
  const diligentCups: ('A' | 'B' | 'C' | 'D')[] = wp === 1 ? ['D', 'D'] : wp === 2 ? ['C', 'C', 'D', 'D'] : ['B', 'B', 'C', 'C', 'D', 'D'];
  diligentCups.forEach((c, i) => {
    cups[c].push(
      makeShip(c, `diligent_${c}_${i}`, 'DD 警戒驅逐艦 (Diligent)', 'DD', 2, 7, 2, true,
        'assets/counters/ships/dd_RisingSon_front.png', 'assets/counters/ships/dd_RisingSun_back.png',
        { isDiligentEscort: true })
    );
  });

  // 8. Large Merchants (6t+)
  const m6Counts: Record<WarPeriod, [number, number, number, number]> = {
    1: [2, 3, 3, 4],
    2: [1, 3, 4, 3],
    3: [1, 2, 2, 2],
    4: [0, 1, 2, 2],
  };
  const m6Specs = [
    { name: 'AO 10t 油輪', type: 'AO', t: 10, def: 2, asw: 0, img: 'assets/counters/ships/m6_RisingSun_front.png' },
    { name: 'AP 9t 運輸船', type: 'AP', t: 9, def: 2, asw: 0, img: 'assets/counters/ships/m6_RisingSun_front_2.png' },
    { name: 'M 8t 大型商船', type: 'M', t: 8, def: 2, asw: 0, img: 'assets/counters/ships/m6_RisingSun_front_3.png' },
    { name: 'M 7t 貨輪', type: 'M', t: 7, def: 1, asw: 0, img: 'assets/counters/ships/m6_RisingSun_front_4.png' },
    { name: 'M 6t 貨輪', type: 'M', t: 6, def: 1, asw: 0, img: 'assets/counters/ships/m6_RisingSun_front_5.png' },
  ];
  (['A', 'B', 'C', 'D'] as const).forEach((c, ci) => {
    for (let i = 0; i < m6Counts[wp][ci]; i++) {
      const sp = m6Specs[(ci + i) % m6Specs.length];
      cups[c].push(
        makeShip(c, `m6_${c}_${i}`, sp.name, sp.type, sp.t, sp.def, sp.asw, false,
          sp.img, 'assets/counters/ships/m5_SunBall_back.png')
      );
    }
  });

  // 9. Small Merchants (5t or less)
  const m5Counts: Record<WarPeriod, [number, number, number, number]> = {
    1: [17, 7, 6, 6],
    2: [17, 10, 7, 2],
    3: [6, 8, 9, 3],
    4: [5, 7, 8, 2],
  };
  const m5Specs = [
    { name: 'M 5t 商船', type: 'M', t: 5, def: 1, asw: 0, img: 'assets/counters/ships/m5_SunBall_front.png' },
    { name: 'M 4t 商船', type: 'M', t: 4, def: 1, asw: 0, img: 'assets/counters/ships/m5_SunBall_front_10.png' },
    { name: 'M 3t 商船', type: 'M', t: 3, def: 1, asw: 0, img: 'assets/counters/ships/m5_SunBall_front_11.png' },
    { name: 'M 2t 沿岸船', type: 'M', t: 2, def: 1, asw: 0, img: 'assets/counters/ships/m5_SunBall_front_12.png' },
  ];
  (['A', 'B', 'C', 'D'] as const).forEach((c, ci) => {
    for (let i = 0; i < m5Counts[wp][ci]; i++) {
      const sp = m5Specs[(ci + i) % m5Specs.length];
      cups[c].push(
        makeShip(c, `m5_${c}_${i}`, sp.name, sp.type, sp.t, sp.def, sp.asw, false,
          sp.img, 'assets/counters/ships/m5_SunBall_back.png')
      );
    }
  });

  return cups;
}
