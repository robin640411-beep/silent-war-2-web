import { BASES, OP_AREAS } from './mapData';
import { buildInitialSubs, buildWarMixCups, SCENARIOS, SUPER_SKIPPERS } from './roster';
import {
  CONTACT_TABLE,
  d10,
  drawTdcValue,
  ENDURANCE_TABLE,
  ENGAGEMENT_TABLE,
  MONTH_NAMES_ZH,
  resolveAttackResultsTable,
  resolveCounterattackTable,
  resolveTransitEventTable,
  rollSubDamageTable,
  TORPEDO_IMPROVEMENT_THRESHOLDS,
  ULTRA_TABLE,
  WAR_PERIOD_ASW,
  WEATHER_FORMATION_NUM,
  WEATHER_INIT_LOCATIONS,
} from './tables';
import {
  ActivityLevel,
  AttackPosture,
  CombatEventStep,
  CombatState,
  GameState,
  LogEntry,
  ShipUnit,
  Submarine,
  WarPeriod,
} from './types';

function turnLabel(s: GameState): string {
  return `${s.year}/${MONTH_NAMES_ZH[s.month]} W${s.week}`;
}

function addLog(
  s: GameState,
  category: LogEntry['category'],
  text: string
): void {
  s.logs.unshift({
    id: s.nextLogId++,
    turnLabel: turnLabel(s),
    category,
    text,
  });
  if (s.logs.length > 120) s.logs.length = 120;
}

export function hasRadar(s: GameState): boolean {
  return s.year > 1943 || (s.year === 1943 && s.month >= 10);
}

export function getCongregatingRisk(s: GameState, opAreaId: string): number {
  const area = OP_AREAS[opAreaId];
  if (!area) return 0;
  const row = area.aac[s.warPeriod];
  const hasHighOrMod = row.some((v) => v === 'high' || v === 'moderate');
  if (!hasHighOrMod) return 0;
  const count = s.subs.filter(
    (sub) =>
      sub.locationId === opAreaId &&
      (sub.status === 'patrol' || sub.status === 'done' || sub.status === 'transit')
  ).length;
  if (count <= 4) return 0;
  return Math.floor((count - 1) / 4);
}

// Shortest distance (in OpAreas) from any active Base to an OpArea
export function distanceToNearestBase(s: GameState, opAreaId: string): number {
  const activeBaseIds = Object.keys(s.activeBases).filter((id) => s.activeBases[id]);
  if (activeBaseIds.length === 0) return 99;
  const visited = new Set<string>();
  const queue: Array<{ id: string; dist: number }> = [];
  for (const bId of activeBaseIds) {
    const base = BASES[bId];
    if (base) {
      queue.push({ id: base.adjacentOpArea, dist: 1 });
      visited.add(base.adjacentOpArea);
    }
  }
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.id === opAreaId) return cur.dist;
    const area = OP_AREAS[cur.id];
    if (!area) continue;
    for (const n of area.neighbors) {
      if (!visited.has(n)) {
        visited.add(n);
        queue.push({ id: n, dist: cur.dist + 1 });
      }
    }
  }
  return 99;
}

export function findNearestActiveBase(s: GameState, opAreaId: string): string {
  const activeBaseIds = Object.keys(s.activeBases).filter((id) => s.activeBases[id]);
  let bestBase = activeBaseIds[0] ?? 'pearl_harbor';
  let bestDist = 99;
  for (const bId of activeBaseIds) {
    const base = BASES[bId];
    if (!base) continue;
    const dist = shortestPath(opAreaId, base.adjacentOpArea).length;
    if (dist < bestDist) {
      bestDist = dist;
      bestBase = bId;
    }
  }
  return bestBase;
}

export function shortestPath(fromOpId: string, toOpId: string): string[] {
  if (fromOpId === toOpId) return [fromOpId];
  const visited = new Set<string>([fromOpId]);
  const queue: Array<{ id: string; path: string[] }> = [{ id: fromOpId, path: [fromOpId] }];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const area = OP_AREAS[cur.id];
    if (!area) continue;
    for (const n of area.neighbors) {
      if (n === toOpId) return [...cur.path, n];
      if (!visited.has(n)) {
        visited.add(n);
        queue.push({ id: n, path: [...cur.path, n] });
      }
    }
  }
  return [fromOpId];
}

export function getReachableOpAreas(s: GameState, subId: string): string[] {
  const sub = s.subs.find((x) => x.id === subId);
  if (!sub) return [];
  const restricted = new Set(s.restrictedOpAreas);

  // Patrol movement: 1 adjacent OpArea within range
  if (sub.status === 'patrol') {
    const area = OP_AREAS[sub.locationId];
    if (!area) return [];
    return area.neighbors.filter(
      (n) => !restricted.has(n) && distanceToNearestBase(s, n) <= sub.range
    );
  }

  // Ready at base or Transit at sea: up to sub.speed OpAreas within range
  if (sub.status === 'ready' || (sub.status === 'transit' && sub.rtb === 'none')) {
    const startNodes: Array<{ id: string; steps: number }> = [];
    const visited = new Set<string>();
    if (sub.status === 'ready') {
      const base = BASES[sub.locationId];
      if (!base) return [];
      startNodes.push({ id: base.adjacentOpArea, steps: 1 });
      visited.add(base.adjacentOpArea);
    } else {
      startNodes.push({ id: sub.locationId, steps: 0 });
      visited.add(sub.locationId);
    }

    const reachable: string[] = [];
    const queue = [...startNodes];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.steps > 0 && !restricted.has(cur.id) && distanceToNearestBase(s, cur.id) <= sub.range) {
        reachable.push(cur.id);
      }
      if (cur.steps >= sub.speed) continue;
      const area = OP_AREAS[cur.id];
      if (!area) continue;
      for (const n of area.neighbors) {
        if (!visited.has(n)) {
          visited.add(n);
          queue.push({ id: n, steps: cur.steps + 1 });
        }
      }
    }
    return reachable;
  }

  return [];
}

function applySubDamage(s: GameState, sub: Submarine, reason: string): boolean {
  sub.damage += 1;
  if (sub.damage >= 3) {
    sub.status = 'sunk';
    s.subsLost += 1;
    addLog(s, 'danger', `💀 ${sub.name} 因${reason}累計 3 次受損沉沒！`);
    return true;
  }
  if (sub.damage === 2) {
    const roll = d10();
    if (roll > sub.defense) {
      sub.status = 'sunk';
      s.subsLost += 1;
      addLog(s, 'danger', `💀 ${sub.name} 遭受第 2 次損傷 (${reason})，存續檢定 d10=${roll} > 防禦${sub.defense}，沉沒！`);
      return true;
    }
    addLog(s, 'danger', `⚠️ ${sub.name} 遭受第 2 次損傷 (${reason})，存續檢定 d10=${roll} ≤ ${sub.defense} 勉強生還，強制返航！`);
  } else {
    addLog(s, 'danger', `⚠️ ${sub.name} 因${reason}受損！強制返航 (RTB)。`);
  }
  sub.rtb = 'involuntary';
  sub.status = 'done';
  return false;
}

function checkStormDamage(s: GameState, sub: Submarine, opAreaId: string): void {
  if (sub.status === 'sunk') return;
  const w = s.weather[opAreaId];
  if (!w) return;
  const skipBonus = sub.skipper?.rating ?? 0;
  if (w === 'tropical_storm') {
    const r = d10();
    if (r === 0) {
      applySubDamage(s, sub, '熱帶風暴');
    }
  } else {
    // Typhoon
    if (sub.damage > 0) {
      const r = d10() - skipBonus;
      if (r > sub.defense + 1) {
        sub.status = 'sunk';
        s.subsLost += 1;
        addLog(s, 'danger', `🌀💀 受損的 ${sub.name} 在颱風中失事沉沒！`);
      }
    } else {
      const r1 = d10() + skipBonus;
      if (r1 <= 1) {
        sub.damage += 1;
        const r2 = d10() - skipBonus;
        if (r2 > sub.defense) {
          sub.status = 'sunk';
          s.subsLost += 1;
          addLog(s, 'danger', `🌀💀 ${sub.name} 在颱風中嚴重進水沉沒！`);
        } else {
          sub.rtb = 'involuntary';
          addLog(s, 'danger', `🌀⚠️ ${sub.name} 在颱風中受損，強制返航！`);
        }
      }
    }
  }
}

function performTransitEventCheck(
  s: GameState,
  sub: Submarine,
  pathOpIds: string[],
  isPatrolMove: boolean,
  cautiousTransit: boolean
): void {
  if (sub.status === 'sunk' || pathOpIds.length === 0) return;

  // Find governing OpArea (lowest red box index on AAC for current WP)
  let govOpId: string | null = null;
  let lowestRed = 99;
  for (const oid of pathOpIds) {
    const area = OP_AREAS[oid];
    if (!area) continue;
    const redIdx = area.aac[s.warPeriod].indexOf('high');
    if (redIdx !== -1 && redIdx < lowestRed) {
      lowestRed = redIdx;
      govOpId = oid;
    }
  }
  if (!govOpId || lowestRed === 99) return;

  const w = s.weather[govOpId];
  if (w === 'typhoon1' || w === 'typhoon2') return;
  if (w === 'tropical_storm' && d10() > 3) return;

  const govArea = OP_AREAS[govOpId];
  let drm = 0;
  if (!isPatrolMove) drm -= 1;
  if (cautiousTransit) drm -= 1;
  if (sub.spotted && s.warPeriod <= 2) drm += 1;
  if (govArea.yellowSea) drm += 1;
  if (govArea.seaOfJapan) drm += s.ultraAreas.includes('sea_of_japan') ? 1 : 2;
  const shallowDrm = govArea.shallow && !hasRadar(s) ? 1 : 0;
  drm += shallowDrm;
  drm += getCongregatingRisk(s, govOpId);

  const checkRoll = d10() + drm;
  if (checkRoll < lowestRed) return; // Safe!

  const r1 = d10() + shallowDrm;
  const r2 = d10() + shallowDrm;
  const res = resolveTransitEventTable(s.warPeriod, r1, r2);
  if (res === 'none') return;

  if (res === 'spotted') {
    sub.spotted = true;
    addLog(s, 'event', `👁️ 航渡事件：${sub.name} 在${govArea.zhName}被日軍發現 (Spotted)！`);
  } else if (res === 'rtb') {
    sub.spotted = true;
    sub.rtb = 'involuntary';
    sub.locationId = govOpId;
    sub.status = 'done';
    addLog(s, 'event', `↩️ 航渡事件：${sub.name} 在${govArea.zhName}遭反潛壓制，強制返航！`);
  } else if (res === 'damaged_rtb') {
    sub.spotted = true;
    sub.locationId = govOpId;
    applySubDamage(s, sub, `${govArea.zhName}航渡反潛攻擊`);
  } else if (res === 'lost') {
    sub.status = 'sunk';
    s.subsLost += 1;
    addLog(s, 'danger', `💀 航渡事件：${sub.name} 在${govArea.zhName}失聯沉沒 (原因不明)！`);
  }
}

export function createInitialGame(scenarioId: string): GameState {
  const sc = SCENARIOS.find((x) => x.id === scenarioId) ?? SCENARIOS[0];
  const activeBases: Record<string, boolean> = {};
  for (const bId of Object.keys(BASES)) {
    activeBases[bId] = sc.activeBases.includes(bId);
  }
  const state: GameState = {
    scenarioId: sc.id,
    year: sc.startYear,
    month: sc.startMonth,
    week: sc.startWeek,
    turnNumber: 1,
    warPeriod: sc.startWarPeriod,
    torpedoValue: sc.startTorpedo,
    torpedoLastTriedThreshold: 0,
    shipsSunk: 0,
    tonnageSunk: 0,
    subsLost: 0,
    ultraAreas: [],
    weather: {},
    activeBases,
    restrictedOpAreas: [...sc.restrictedOpAreas],
    subs: buildInitialSubs(sc),
    warMixCups: buildWarMixCups(sc.startWarPeriod, []),
    sunkNamedIds: [],
    assignedSkipperIds: [],
    warEventsOccurred: [],
    combat: null,
    logs: [],
    nextLogId: 1,
    gameOver: null,
  };
  addLog(state, 'phase', `⚓ 戰役開始：${sc.zhName}！目標擊沉 ${sc.victoryTonnage},000 噸。`);
  runStartOfTurnPhases(state);
  return state;
}

// Automated Phases 5–11
export function runStartOfTurnPhases(s: GameState): void {
  // Phase 5: War Event (d10 0..3)
  const weRoll = d10();
  if (weRoll <= 3) {
    const evRoll = d10();
    if (evRoll === 0 && s.activeBases['manila'] && !s.warEventsOccurred.includes('fall_manila') && (s.year > 1941 || s.month >= 12)) {
      s.activeBases['manila'] = false;
      s.activeBases['fremantle'] = true;
      s.activeBases['brisbane'] = true;
      s.warEventsOccurred.push('fall_manila');
      // Evacuate Manila subs to Fremantle
      for (const sub of s.subs) {
        if (sub.locationId === 'manila') {
          sub.locationId = 'fremantle';
          sub.homeBaseId = 'fremantle';
        }
      }
      addLog(s, 'event', `📰 戰爭事件：馬尼拉淪陷！澳洲弗里曼特爾與布里斯本基地正式啟用！`);
    } else if (evRoll === 1 && !s.activeBases['fremantle'] && s.scenarioId !== 'desperate_pearl') {
      s.activeBases['fremantle'] = true;
      addLog(s, 'event', `📰 戰爭事件：弗里曼特爾潛艇基地啟用！`);
    } else if (evRoll === 2 && !s.activeBases['brisbane'] && s.scenarioId !== 'desperate_pearl') {
      s.activeBases['brisbane'] = true;
      addLog(s, 'event', `📰 戰爭事件：布里斯本潛艇基地啟用！`);
    } else if (evRoll <= 5) {
      // Bonus ULTRA intelligence
      const uAreas = ULTRA_TABLE[s.warPeriod][d10()];
      for (const a of uAreas) {
        if (s.ultraAreas.length < 3 && !s.ultraAreas.includes(a)) s.ultraAreas.push(a);
      }
      addLog(s, 'event', `📡 戰爭事件：密碼破譯大捷！本回合獲得額外 ULTRA 情報。`);
    } else {
      addLog(s, 'event', `📰 戰爭事件：太平洋戰局持續演進（無特殊基地變動）。`);
    }
  }

  // Phase 6: Torpedo Improvement
  const thresholds = TORPEDO_IMPROVEMENT_THRESHOLDS[s.torpedoValue];
  if (thresholds) {
    const eligible = [...thresholds].reverse().find((t) => s.shipsSunk >= t.ships);
    if (eligible && eligible.ships > s.torpedoLastTriedThreshold) {
      s.torpedoLastTriedThreshold = eligible.ships;
      const r = d10();
      if (r >= eligible.target) {
        s.torpedoValue += 1;
        addLog(s, 'sink', `🔧 魚雷改良成功！(d10=${r} ≥ ${eligible.target}) Mk-XIV 魚雷修正值提升至 ${s.torpedoValue >= 0 ? '+' : ''}${s.torpedoValue}！`);
      } else {
        addLog(s, 'phase', `🔧 魚雷改良測試未通過 (d10=${r} < ${eligible.target})，將於擊沉更多船隻後重試。`);
      }
    }
  }

  // Phase 7.1: Intelligence (ULTRA)
  if (s.ultraAreas.length < 3) {
    const uRoll = d10();
    const uAreas = ULTRA_TABLE[s.warPeriod][uRoll];
    for (const a of uAreas) {
      if (s.ultraAreas.length < 3 && !s.ultraAreas.includes(a)) {
        s.ultraAreas.push(a);
      }
    }
  }
  if (s.ultraAreas.length > 0) {
    const names = s.ultraAreas.map((id) => OP_AREAS[id]?.zhName ?? id).join('、');
    addLog(s, 'phase', `📡 ULTRA 情報區域：${names}（接觸+1、敵艦數+1）`);
  }

  // Phase 7.2: Weather
  const formNum = WEATHER_FORMATION_NUM[s.month];
  if (formNum !== null && d10() <= formNum) {
    const loc = WEATHER_INIT_LOCATIONS[d10()];
    if (!s.weather[loc]) {
      const isTyphoon = d10() <= formNum;
      s.weather[loc] = isTyphoon ? 'typhoon1' : 'tropical_storm';
      addLog(s, 'event', `${isTyphoon ? '🌀 颱風形成' : '🌧️ 熱帶風暴形成'}：${OP_AREAS[loc]?.zhName ?? loc}`);
      // Clear spotted in typhoon
      if (isTyphoon) {
        s.subs.filter((x) => x.locationId === loc).forEach((x) => (x.spotted = false));
      }
    }
  }

  // Phase 8: Reinforcements (Week 1 of each month)
  if (s.week === 1) {
    for (const sub of s.subs) {
      if (sub.status === 'withdrawn' && sub.entryYear === s.year && sub.entryMonth === s.month) {
        const destBase = s.activeBases[sub.homeBaseId] ? sub.homeBaseId : 'pearl_harbor';
        sub.status = 'broom';
        sub.locationId = destBase;
        addLog(s, 'phase', `🚢 新艦增援：${sub.name} (${sub.subClass}級) 抵達${BASES[destBase].zhName}！`);
      }
    }
  }

  // Phase 9: Readying Submarines for Sea
  let readiedCount = 0;
  for (const sub of s.subs) {
    if (sub.status === 'pierside') {
      sub.status = 'ready';
      readiedCount++;
    } else if (sub.status === 'broom') {
      if (d10() <= sub.readiness) {
        sub.status = 'ready';
        readiedCount++;
      } else {
        sub.status = 'pierside';
      }
    }
  }
  if (readiedCount > 0) {
    addLog(s, 'phase', `⚓ 整備完成：${readiedCount} 艘潛艇進入待命出航 (Ready for Sea) 狀態。`);
  }

  // Phase 10: Repair Phase
  for (const base of Object.values(BASES)) {
    if (!s.activeBases[base.id]) continue;
    const adjW = s.weather[base.adjacentOpArea];
    if (adjW === 'typhoon1' || adjW === 'typhoon2') continue;
    const [r3, r2, r1] = base.repairNums;
    const baseSubs = s.subs.filter((x) => x.locationId === base.id);
    for (const sub of baseSubs) {
      if (sub.status === 'repair1' && d10() <= r1) {
        sub.status = 'broom';
        sub.damage = 0;
        addLog(s, 'phase', `🔧 ${sub.name} 在${base.zhName}修復完畢！`);
      } else if (sub.status === 'repair2' && d10() <= r2) {
        sub.status = 'repair1';
      } else if (sub.status === 'repair3' && d10() <= r3) {
        sub.status = 'repair2';
      }
    }
  }

  // Phase 11: Prep for Operations (Done -> Operating)
  for (const sub of s.subs) {
    if (sub.status === 'done') {
      if (sub.rtb !== 'none') {
        sub.status = 'transit';
      } else {
        sub.status = 'patrol';
      }
    }
  }
}

// Player Action: Deploy from Base or Move (Transit / Patrol)
export function deployOrMoveSub(
  prevState: GameState,
  subId: string,
  targetOpAreaId: string,
  finalMode: 'transit' | 'patrol',
  cautiousTransit = false
): GameState {
  const s: GameState = structuredClone(prevState);
  const sub = s.subs.find((x) => x.id === subId);
  if (!sub) return s;

  const isPatrolMove = sub.status === 'patrol';
  const startOp = sub.status === 'ready' ? BASES[sub.locationId]?.adjacentOpArea : sub.locationId;
  const path = startOp ? shortestPath(startOp, targetOpAreaId) : [targetOpAreaId];
  const movedThrough = sub.status === 'ready' ? path : path.slice(1);

  sub.locationId = targetOpAreaId;
  addLog(
    s,
    'move',
    `🧭 ${sub.name} ${isPatrolMove ? '巡邏機動' : '航渡部署'}至 ${OP_AREAS[targetOpAreaId].zhName}。`
  );

  performTransitEventCheck(s, sub, movedThrough, isPatrolMove, cautiousTransit);
  if (sub.status !== 'sunk') {
    checkStormDamage(s, sub, targetOpAreaId);
  }

  if (sub.status !== 'sunk') {
    if (sub.rtb !== 'none') {
      sub.status = 'done';
    } else if (isPatrolMove) {
      // After patrol move, sub can immediately Search & Contact this turn
      sub.status = 'patrol';
    } else {
      // After transit move, sub is done for this turn; remember whether it flips to patrol next turn
      sub.status = finalMode === 'patrol' ? 'done' : 'done';
      // Store transit intent via rtb='none' and a simple convention: if finalMode==='transit', keep transit
      if (finalMode === 'transit') {
        sub.status = 'done';
      }
    }
  }
  return s;
}

// Player Action: Bypass Search & Voluntarily RTB
export function bypassAndRtbSub(prevState: GameState, subId: string): GameState {
  const s: GameState = structuredClone(prevState);
  const sub = s.subs.find((x) => x.id === subId);
  if (!sub || sub.status !== 'patrol') return s;
  sub.spotted = false;
  sub.rtb = 'voluntary';
  sub.status = 'done';
  addLog(s, 'move', `↩️ ${sub.name} 跳過搜索，自願返航 (RTB) 並解除被發現狀態。`);
  return s;
}

// Helper: Draw ships from War Mix Cups
function drawFromCup(s: GameState, cup: 'A' | 'B' | 'C' | 'D', count: number, tfOnly = false): ShipUnit[] {
  const pool = s.warMixCups[cup];
  const drawn: ShipUnit[] = [];
  for (let i = 0; i < count; i++) {
    if (pool.length === 0) break;
    let idx = Math.floor(Math.random() * pool.length);
    if (tfOnly) {
      const rsIndices = pool.map((u, k) => (u.isRisingSunBack ? k : -1)).filter((k) => k >= 0);
      if (rsIndices.length === 0) break;
      idx = rsIndices[Math.floor(Math.random() * rsIndices.length)];
    }
    const [unit] = pool.splice(idx, 1);
    if (unit.isNoTdc) {
      // No TDC Solution counts toward draw total, not placed on Combat Display
      pool.push(unit);
      continue;
    }
    unit.revealed = false;
    unit.damaged = false;
    unit.sunk = false;
    unit.tdc = undefined;
    unit.tdcRevealed = false;
    unit.allocatedAttack = 0;
    drawn.push(unit);
  }
  return drawn;
}

// Player Action: Search & Contact (Phase 13 -> enters Phase 14 Combat!)
export function startSearchAndContact(prevState: GameState, subId: string): GameState {
  const s: GameState = structuredClone(prevState);
  const sub = s.subs.find((x) => x.id === subId);
  if (!sub || sub.status !== 'patrol') return s;
  const area = OP_AREAS[sub.locationId];
  if (!area) return s;

  const row = area.aac[s.warPeriod];
  const hasAnyContact = row.some((v) => v !== 'none');
  if (!hasAnyContact) {
    addLog(s, 'combat', `🔍 ${sub.name} 在${area.zhName}搜索：本海域目前無敵軍活動。`);
    performEnduranceCheck(s, sub, -1, false);
    return s;
  }

  let drm = 0;
  if (s.ultraAreas.includes(area.id)) drm += 1;
  if (area.narrow) drm += 1;
  if (sub.spotted && s.warPeriod <= 2) drm -= 1;
  drm -= getCongregatingRisk(s, area.id);
  const w = s.weather[area.id];
  if (w === 'tropical_storm') drm -= 2;
  if (w === 'typhoon1' || w === 'typhoon2') drm -= 3;

  const rawRoll = d10();
  const modRoll = Math.max(0, Math.min(9, rawRoll + drm));
  const activity = row[modRoll];

  if (activity === 'none') {
    // Check Loner (28.11)
    if (row.includes('high')) {
      const r2 = d10();
      if (row[r2] === 'high') {
        const cupMap: Record<WarPeriod, 'A' | 'B' | 'C' | 'D'> = { 1: 'A', 2: 'B', 3: 'C', 4: 'D' };
        const cup = cupMap[s.warPeriod];
        const colIdx = ['A', 'B', 'C', 'D'].indexOf(cup);
        const lonerUnits = drawFromCup(s, cup, 1, false);
        if (lonerUnits.length > 0) {
          const cols: ShipUnit[][] = [[], [], [], []];
          cols[colIdx] = lonerUnits;
          lonerUnits[0].revealed = true;
          const subColRoll = d10() - (sub.skipper?.rating ?? 0);
          const subCol = subColRoll <= sub.tactical ? colIdx : Math.max(0, colIdx - 1);
          addLog(s, 'combat', `🎯 ${sub.name} 在${area.zhName}發現獨行艦 (Loner)：${lonerUnits[0].name}！`);
          s.combat = {
            subId: sub.id,
            opAreaId: area.id,
            contactType: 'C1',
            activityLevel: 'sparse',
            isLoner: true,
            round: 1,
            step: 'choose_posture',
            subColumn: subCol,
            posture: 'standard',
            columns: cols,
            revealsRemaining: 0,
            tdcsRemaining: 1,
            radarUnflipUsed: false,
            deadlyDivision: false,
            perfectSetup: false,
            tonnageDoubledCount: 0,
            roundShipsSunk: 0,
            roundTonnageSunk: 0,
            totalCombatShipsSunk: 0,
            totalCombatTonnageSunk: 0,
            lastRoundLog: [`發現獨行艦：${lonerUnits[0].name}，請選擇攻擊姿態。`],
            roundEvents: [],
            hadAggressivePosture: false,
            canReattack: true,
            attackHalved: false,
            counterattackFirst: false,
            noSubAttackThisRound: false,
            freeExtraAttack: false,
          };
          return s;
        }
      }
    }
    addLog(s, 'combat', `🔍 ${sub.name} 在${area.zhName}搜索 (d10=${rawRoll}${drm >= 0 ? `+${drm}` : drm})：未發現敵艦。`);
    performEnduranceCheck(s, sub, -1, false);
    return s;
  }

  // Contact made! Roll Contact Table
  const cRoll = d10();
  const contactType = area.tfOnly ? 'TF' : CONTACT_TABLE[s.warPeriod][cRoll];
  const baseDraws = [...ENGAGEMENT_TABLE[s.warPeriod][activity][contactType]] as [number, number, number, number];
  const isUltra = s.ultraAreas.includes(area.id);
  const draws = baseDraws.map((n) => (n > 0 && isUltra ? n + 1 : n));

  const cols: ShipUnit[][] = [
    area.tfOnly ? [] : drawFromCup(s, 'A', draws[0], false),
    area.tfOnly ? [] : drawFromCup(s, 'B', draws[1], false),
    area.tfOnly ? [] : drawFromCup(s, 'C', draws[2], false),
    drawFromCup(s, 'D', draws[3], area.tfOnly),
  ];

  const totalShips = cols.reduce((acc, c) => acc + c.length, 0);
  if (totalShips === 0) {
    addLog(s, 'combat', `🔍 ${sub.name} 雖接觸敵軍，但目標均無射控解算 (No TDC)，無法接敵。`);
    performEnduranceCheck(s, sub, -1, false);
    return s;
  }

  const contactLabel = contactType === 'C1' ? '小型船團 (C1)' : contactType === 'C2' ? '大型船團 (C2)' : '艦隊特遣群 (TF)';
  addLog(s, 'combat', `🚨 ${sub.name} 在${area.zhName}接觸 ${contactLabel}！共發現 ${totalShips} 個雷達/潛望鏡目標！`);

  s.combat = {
    subId: sub.id,
    opAreaId: area.id,
    contactType,
    activityLevel: activity,
    isLoner: false,
    round: 1,
    step: 'place_sub',
    subColumn: 0,
    posture: 'standard',
    columns: cols,
    revealsRemaining: sub.tactical,
    tdcsRemaining: sub.tactical,
    radarUnflipUsed: false,
    deadlyDivision: false,
    perfectSetup: false,
    tonnageDoubledCount: 0,
    roundShipsSunk: 0,
    roundTonnageSunk: 0,
    totalCombatShipsSunk: 0,
    totalCombatTonnageSunk: 0,
    lastRoundLog: [`在${area.zhName}發現 ${contactLabel}（共 ${totalShips} 個目標）。請選擇潛艇接敵欄位 (A–D)。`],
    roundEvents: [],
    hadAggressivePosture: false,
    canReattack: true,
    attackHalved: false,
    counterattackFirst: false,
    noSubAttackThisRound: false,
    freeExtraAttack: false,
  };

  return s;
}

export function combatPlaceSub(prevState: GameState, col: number): GameState {
  const s: GameState = structuredClone(prevState);
  if (!s.combat) return s;
  s.combat.subColumn = col;
  s.combat.step = 'choose_posture';
  s.combat.lastRoundLog = [`潛艇已部署至 ${['A', 'B', 'C', 'D'][col]} 欄，請選擇攻擊姿態。`];
  return s;
}

export function combatChoosePosture(prevState: GameState, posture: AttackPosture): GameState {
  const s: GameState = structuredClone(prevState);
  if (!s.combat) return s;
  const sub = s.subs.find((x) => x.id === s.combat!.subId)!;
  s.combat.posture = posture;
  if (posture === 'aggressive') s.combat.hadAggressivePosture = true;

  // Count how many unrevealed ships are in subColumn or adjacent columns
  const eligibleUnrevealed = getEligibleCols(s.combat.subColumn).reduce(
    (sum, c) => sum + s.combat!.columns[c].filter((u) => !u.revealed && !u.sunk).length,
    0
  );
  const reveals = Math.min(sub.tactical, eligibleUnrevealed);
  s.combat.revealsRemaining = reveals;

  if (reveals > 0 && !s.combat.isLoner) {
    s.combat.step = 'reveal_ships';
    s.combat.lastRoundLog = [`已選擇「${postureLabel(posture)}」姿態。請點擊本欄或相鄰欄位的敵艦進行識別（剩餘 ${reveals} 次）。`];
  } else {
    setupTdcStep(s);
  }
  return s;
}

function postureLabel(p: AttackPosture): string {
  return p === 'cautious' ? '謹慎 Cautious' : p === 'aggressive' ? '激進 Aggressive' : '標準 Standard';
}

export function getEligibleCols(subCol: number): number[] {
  return [subCol - 1, subCol, subCol + 1].filter((c) => c >= 0 && c <= 3);
}

function setupTdcStep(s: GameState): void {
  const c = s.combat!;
  const sub = s.subs.find((x) => x.id === c.subId)!;
  const eligibleTargets = getEligibleCols(c.subColumn).reduce(
    (sum, col) =>
      sum +
      c.columns[col].filter((u) => !u.sunk && !u.isAircraft && !u.isCombatEvent && u.tdc === undefined).length,
    0
  );
  c.tdcsRemaining = Math.min(sub.tactical, eligibleTargets);
  if (c.tdcsRemaining > 0) {
    c.step = 'place_tdc';
    c.lastRoundLog.push(`請為最多 ${c.tdcsRemaining} 艘目標艦配置 TDC 射控解算標記。`);
  } else {
    c.step = 'allocate_attack';
  }
}

export function combatRevealShip(prevState: GameState, col: number, idx: number): GameState {
  const s: GameState = structuredClone(prevState);
  const c = s.combat;
  if (!c || c.step !== 'reveal_ships') return s;
  if (!getEligibleCols(c.subColumn).includes(col)) return s;
  const unit = c.columns[col][idx];
  if (!unit || unit.revealed || unit.sunk) return s;

  const sub = s.subs.find((x) => x.id === c.subId)!;
  unit.revealed = true;
  c.revealsRemaining -= 1;

  // Weather vs Aircraft
  const w = s.weather[c.opAreaId];
  if (unit.isAircraft) {
    if (w === 'typhoon1' || w === 'typhoon2' || (w === 'tropical_storm' && d10() <= 7)) {
      unit.sunk = true; // removed from display
      c.lastRoundLog.push(`🌧️ 識別到日軍反潛機 ${unit.name}，但因惡劣天候被迫返航！`);
    } else {
      c.lastRoundLog.push(`✈️ 識別到日軍反潛機 ${unit.name} (ASW ${unit.asw})！`);
    }
  } else if (unit.isCombatEvent) {
    resolveCombatEvent(s, sub, c);
  } else if (unit.isDiligentEscort) {
    c.lastRoundLog.push(`🚨 發現警戒驅逐艦 ${unit.name}！`);
    resolveDiligentEscort(s, sub, c, col, unit);
  } else {
    c.lastRoundLog.push(`🔭 識別目標：${unit.name}（${unit.tonnage}t / 防禦 ${unit.defense} / ASW ${unit.asw}）`);
  }

  if (sub.status === 'sunk' || sub.rtb === 'involuntary') {
    finishCombatCleanUp(s);
    return s;
  }

  // Check if any more unrevealed ships remain
  const remainingUnrevealed = getEligibleCols(c.subColumn).reduce(
    (sum, k) => sum + c.columns[k].filter((u) => !u.revealed && !u.sunk).length,
    0
  );
  if (c.revealsRemaining <= 0 || remainingUnrevealed === 0) {
    setupTdcStep(s);
  }
  return s;
}

function resolveDiligentEscort(
  s: GameState,
  sub: Submarine,
  c: CombatState,
  col: number,
  unit: ShipUnit
): void {
  const area = OP_AREAS[c.opAreaId];
  let crashSuccess = false;
  if (sub.crashDive !== null && !area.shallow) {
    const cdRoll = d10() - (sub.skipper?.rating ?? 0);
    if (cdRoll <= sub.crashDive) {
      crashSuccess = true;
      c.lastRoundLog.push(`⬇️ 緊急下潛 (Crash Dive) 成功！(d10=${cdRoll} ≤ ${sub.crashDive})`);
    } else {
      c.lastRoundLog.push(`⚠️ 緊急下潛失敗！(d10=${cdRoll} > ${sub.crashDive})`);
    }
  }
  let drm = 0;
  if (c.posture === 'aggressive') drm += col === c.subColumn ? 2 : 1;
  const r = d10() + drm;
  let res = resolveCounterattackTable(0, r, 'diligent');
  if (crashSuccess && res !== 'none') res = 'spotted';

  if (res === 'none') {
    c.lastRoundLog.push(`✅ 躲過警戒驅逐艦的先制反潛攻擊！`);
  } else if (res === 'spotted') {
    sub.spotted = true;
    c.lastRoundLog.push(`👁️ 警戒驅逐艦發現我方潛艇 (Spotted)！`);
  } else if (res === 'rtb') {
    sub.spotted = true;
    sub.rtb = 'involuntary';
    c.lastRoundLog.push(`↩️ 遭警戒驅逐艦壓制，強制返航！`);
  } else if (res === 'damaged_rtb') {
    sub.spotted = true;
    applySubDamage(s, sub, '警戒驅逐艦先制攻擊');
  } else if (res === 'sunk') {
    sub.status = 'sunk';
    s.subsLost += 1;
    addLog(s, 'danger', `💀 ${sub.name} 遭警戒驅逐艦擊沉！`);
  }
}

function resolveCombatEvent(s: GameState, sub: Submarine, c: CombatState): void {
  const ev = d10();
  if (ev === 0) {
    c.lastRoundLog.push(`⚡ 戰鬥事件 [0]：目標誤入魚雷航線！自動獲得一次免費命中機會。`);
  } else if (ev === 4) {
    const r = d10();
    if (r % 2 === 1) {
      applySubDamage(s, sub, '機械故障');
      c.lastRoundLog.push(`⚡ 戰鬥事件 [4]：嚴重機械故障！潛艇受損並強制返航。`);
    } else {
      c.lastRoundLog.push(`⚡ 戰鬥事件 [4]：輕微機械故障，輪機長緊急搶修成功！`);
    }
  } else if (ev === 5) {
    if (d10() <= 4) {
      c.perfectSetup = true;
      c.lastRoundLog.push(`⚡ 戰鬥事件 [5]：完美伏擊 (Perfect Setup)！本輪所有 TDC 均轉為負值！`);
    } else {
      c.deadlyDivision = true;
      c.lastRoundLog.push(`⚡ 戰鬥事件 [5]：致命護航隊 (Deadly Division)！所有警戒驅逐艦均維持生效。`);
    }
  } else if (ev === 6) {
    c.tonnageDoubledCount += 1;
    c.lastRoundLog.push(`⚡ 戰鬥事件 [6]：巨型目標！戰鬥結束時最大擊沉商船噸位加倍！`);
  } else if (ev === 7) {
    c.counterattackFirst = true;
    c.lastRoundLog.push(`⚡ 戰鬥事件 [7]：敵艦先制反潛！本輪日軍將先發動反擊。`);
  } else if (ev === 9) {
    c.freeExtraAttack = true;
    c.lastRoundLog.push(`⚡ 戰鬥事件 [9]：完美擺脫護航！本輪無反潛反擊！`);
  } else {
    c.lastRoundLog.push(`⚡ 戰鬥事件 [${ev}]：戰場突發狀況，戰鬥繼續進行。`);
  }
}

export function combatPlaceTdc(prevState: GameState, col: number, idx: number): GameState {
  const s: GameState = structuredClone(prevState);
  const c = s.combat;
  if (!c || c.step !== 'place_tdc') return s;
  if (!getEligibleCols(c.subColumn).includes(col)) return s;
  const unit = c.columns[col][idx];
  if (!unit || unit.sunk || unit.isAircraft || unit.isCombatEvent || unit.tdc !== undefined) return s;

  let tdcVal = drawTdcValue();
  // Re-attack bonus: -1 to every TDC except -3 (Rule 14.4)
  if (c.round >= 2 && tdcVal > -3) tdcVal -= 1;
  // Perfect Setup event
  if (c.perfectSetup && tdcVal > 0) tdcVal = -tdcVal;

  unit.tdc = tdcVal;
  unit.tdcRevealed = false;
  c.tdcsRemaining -= 1;

  const remainingEligible = getEligibleCols(c.subColumn).reduce(
    (sum, k) =>
      sum +
      c.columns[k].filter((u) => !u.sunk && !u.isAircraft && !u.isCombatEvent && u.tdc === undefined).length,
    0
  );

  if (c.tdcsRemaining <= 0 || remainingEligible === 0) {
    // Reveal all TDCs!
    for (let k = 0; k < 4; k++) {
      for (const u of c.columns[k]) {
        if (u.tdc !== undefined) u.tdcRevealed = true;
      }
    }
    c.step = 'allocate_attack';
    c.lastRoundLog.push(`🎯 所有 TDC 射控解算已揭曉！請分配攻擊點數給目標艦，然後發射魚雷！`);
  }
  return s;
}

export function combatSetAllocation(
  prevState: GameState,
  col: number,
  idx: number,
  delta: number
): GameState {
  const s: GameState = structuredClone(prevState);
  const c = s.combat;
  if (!c || c.step !== 'allocate_attack') return s;
  const sub = s.subs.find((x) => x.id === c.subId)!;
  const maxAttack = c.attackHalved ? Math.floor(sub.attack / 2) : sub.attack;
  const unit = c.columns[col][idx];
  if (!unit || unit.tdc === undefined || unit.sunk) return s;

  const currentTotal = c.columns.flat().reduce((sum, u) => sum + u.allocatedAttack, 0);
  const nextVal = unit.allocatedAttack + delta;
  if (nextVal < 0) return s;
  if (delta > 0 && currentTotal + delta > maxAttack) return s;

  unit.allocatedAttack = nextVal;
  return s;
}

export function calcRevealedAsw(s: GameState, c: CombatState): number {
  const w = s.weather[c.opAreaId];
  const isTyphoon = w === 'typhoon1' || w === 'typhoon2';
  let total = 0;
  for (let col = 0; col < 4; col++) {
    const inRange = getEligibleCols(c.subColumn).includes(col);
    for (const u of c.columns[col]) {
      if (u.sunk || !u.revealed || u.damaged) continue;
      if (u.isAircraft) {
        total += u.asw;
      } else if (inRange && u.asw > 0) {
        total += isTyphoon ? Math.max(0, u.asw - 1) : u.asw;
      }
    }
  }
  return Math.ceil(total);
}

export function calcTargetHitThreshold(
  s: GameState,
  c: CombatState,
  col: number,
  unit: ShipUnit
): number {
  const sub = s.subs.find((x) => x.id === c.subId)!;
  const w = s.weather[c.opAreaId];
  const weatherPen = w === 'typhoon1' || w === 'typhoon2' ? 2 : w === 'tropical_storm' ? 1 : 0;
  const attackerVal = unit.allocatedAttack + (sub.skipper?.rating ?? 0) + s.torpedoValue - weatherPen;

  const targetDef = unit.revealed ? unit.defense : 1;
  const asw = calcRevealedAsw(s, c);
  let tdc = unit.tdc ?? 0;
  if (c.posture === 'aggressive') tdc -= 1;
  if (c.posture === 'cautious') tdc += 1;
  const adjPen = col !== c.subColumn ? 1 : 0;
  const dmgBonus = unit.damaged ? -1 : 0;

  const targetVal = targetDef + asw + tdc + adjPen + dmgBonus;
  return attackerVal - targetVal;
}

export function combatExecuteAttack(prevState: GameState): GameState {
  const s: GameState = structuredClone(prevState);
  const c = s.combat;
  if (!c || c.step !== 'allocate_attack') return s;
  const sub = s.subs.find((x) => x.id === c.subId)!;
  const w = s.weather[c.opAreaId];
  const isTyphoon = w === 'typhoon1' || w === 'typhoon2';

  c.lastRoundLog = [];
  c.roundEvents = [];
  c.roundShipsSunk = 0;
  c.roundTonnageSunk = 0;
  let evId = 1;

  let anyAttackMade = false;

  // Resolve each allocated attack
  for (let col = 0; col < 4; col++) {
    for (const unit of c.columns[col]) {
      if (unit.allocatedAttack <= 0 || unit.sunk) continue;
      anyAttackMade = true;
      if (!unit.revealed) unit.revealed = true;
      if (unit.isAircraft || unit.isCombatEvent) continue;

      const threshold = calcTargetHitThreshold(s, c, col, unit);
      const weatherPen = w === 'typhoon1' || w === 'typhoon2' ? 2 : w === 'tropical_storm' ? 1 : 0;
      const skipBonus = sub.skipper?.rating ?? 0;
      const atkTotal = unit.allocatedAttack + skipBonus + s.torpedoValue - weatherPen;
      const targetDef = unit.revealed ? unit.defense : 1;
      const aswNow = calcRevealedAsw(s, c);
      let tdcMod = unit.tdc ?? 0;
      if (c.posture === 'aggressive') tdcMod -= 1;
      if (c.posture === 'cautious') tdcMod += 1;
      const adjPen = col !== c.subColumn ? 1 : 0;
      const dmgPen = unit.damaged ? -1 : 0;
      const defTotal = targetDef + aswNow + tdcMod + adjPen + dmgPen;
      const hitFormula = [
        `我方攻擊：分配 ${unit.allocatedAttack} + 魚雷(${s.torpedoValue >= 0 ? `+${s.torpedoValue}` : s.torpedoValue})${skipBonus ? ` + 艦長(+${skipBonus})` : ''}${weatherPen ? ` − 天候(${weatherPen})` : ''} = ${atkTotal}`,
        `敵方防禦：船防 ${targetDef} + ASW(${aswNow}) + TDC(${tdcMod >= 0 ? `+${tdcMod}` : tdcMod})${adjPen ? ' + 跨欄(+1)' : ''}${dmgPen ? ' − 受創(1)' : ''} = ${defTotal}`,
        `命中門檻：${atkTotal} − ${defTotal} = ${threshold}${threshold < 0 ? ' (<0 無法命中)' : `（擲骰 ≤ ${threshold} 即命中）`}`,
      ];

      if (threshold < 0) {
        c.lastRoundLog.push(`❌ 攻擊 ${unit.name}：修正值 ${threshold} (<0)，無法命中！`);
        c.roundEvents.push({
          id: evId++,
          kind: 'hit_roll',
          title: `🚀 魚雷發射 → ${unit.name}`,
          targetName: unit.name,
          attackerImg: sub.imgFront,
          attackerLabel: sub.name,
          defenderImg: unit.imgFront,
          defenderLabel: unit.name,
          formula: hitFormula,
          rawDie: 9,
          modifier: 0,
          finalValue: 9,
          targetNeeded: `≤ ${threshold} (無法命中)`,
          outcome: 'miss',
          detail: `攻擊修正值 ${threshold} 低於 0，魚雷無法命中目標。`,
        });
        continue;
      }

      let drm = 0;
      if (c.posture === 'aggressive') drm -= 1;
      const rawHitDie = d10();
      const hitRoll = rawHitDie + drm;
      if (hitRoll <= threshold) {
        c.roundEvents.push({
          id: evId++,
          kind: 'hit_roll',
          title: `🚀 命中檢定 → ${unit.name}`,
          targetName: unit.name,
          attackerImg: sub.imgFront,
          attackerLabel: sub.name,
          defenderImg: unit.imgFront,
          defenderLabel: unit.name,
          formula: hitFormula,
          rawDie: rawHitDie,
          modifier: drm,
          finalValue: hitRoll,
          targetNeeded: `≤ ${threshold}`,
          outcome: 'hit',
          detail: `魚雷命中！擲出 d10=${rawHitDie}${drm !== 0 ? ` (${drm})` : ''} = ${hitRoll} ≤ ${threshold}`,
        });

        // Hit! Roll on Attack Results Table
        const rawDmgDie = d10();
        const dmgRoll = rawDmgDie + s.torpedoValue;
        const dmgFormula = [
          `損傷檢定：d10(${rawDmgDie}) + 魚雷(${s.torpedoValue >= 0 ? `+${s.torpedoValue}` : s.torpedoValue}) = ${dmgRoll}（目標 ${unit.tonnage}t）`,
        ];
        let res = resolveAttackResultsTable(unit.tonnage, dmgRoll);
        if (res === 'damaged' && (unit.damaged || isTyphoon)) {
          res = 'sunk';
        }
        if (res === 'sunk') {
          unit.sunk = true;
          c.roundShipsSunk += 1;
          c.roundTonnageSunk += unit.tonnage;
          c.totalCombatShipsSunk += 1;
          c.totalCombatTonnageSunk += unit.tonnage;
          s.shipsSunk += 1;
          s.tonnageSunk += unit.tonnage;
          sub.shipsSunk += 1;
          sub.tonnageSunk += unit.tonnage;
          if (unit.isNamed && !s.sunkNamedIds.includes(unit.templateId)) {
            s.sunkNamedIds.push(unit.templateId);
          }
          c.lastRoundLog.push(`💥 擊沉 ${unit.name} (${unit.tonnage},000t)！(命中 d10=${rawHitDie}→${hitRoll}≤${threshold}，損傷 d10=${rawDmgDie}→${dmgRoll})`);
          addLog(s, 'sink', `💥 ${sub.name} 擊沉 ${unit.name} (${unit.tonnage},000 噸)！`);
          c.roundEvents.push({
            id: evId++,
            kind: 'damage_roll',
            title: `💥 損傷檢定 → ${unit.name} (${unit.tonnage}t)`,
            targetName: unit.name,
            attackerImg: sub.imgFront,
            attackerLabel: sub.name,
            defenderImg: unit.imgFront,
            defenderLabel: unit.name,
            formula: dmgFormula,
            rawDie: rawDmgDie,
            modifier: s.torpedoValue,
            finalValue: dmgRoll,
            outcome: 'sunk',
            detail: `目標劇烈爆炸沉沒！擊沉 ${unit.tonnage},000 噸！`,
          });
        } else if (res === 'damaged') {
          unit.damaged = true;
          c.lastRoundLog.push(`🔥 重創 ${unit.name}！(命中 d10=${rawHitDie}→${hitRoll}≤${threshold}，損傷 d10=${rawDmgDie}→${dmgRoll})`);
          c.roundEvents.push({
            id: evId++,
            kind: 'damage_roll',
            title: `🔥 損傷檢定 → ${unit.name} (${unit.tonnage}t)`,
            targetName: unit.name,
            attackerImg: sub.imgFront,
            attackerLabel: sub.name,
            defenderImg: unit.imgFront,
            defenderLabel: unit.name,
            formula: dmgFormula,
            rawDie: rawDmgDie,
            modifier: s.torpedoValue,
            finalValue: dmgRoll,
            outcome: 'damaged',
            detail: `魚雷引爆！目標重創起火（防禦 -1、反潛歸零）。`,
          });
        } else {
          c.lastRoundLog.push(`💨 魚雷命中 ${unit.name} 但未爆 (啞彈)！(損傷 d10=${rawDmgDie}→${dmgRoll})`);
          c.roundEvents.push({
            id: evId++,
            kind: 'damage_roll',
            title: `💨 損傷檢定 → ${unit.name} (${unit.tonnage}t)`,
            targetName: unit.name,
            attackerImg: sub.imgFront,
            attackerLabel: sub.name,
            defenderImg: unit.imgFront,
            defenderLabel: unit.name,
            formula: dmgFormula,
            rawDie: rawDmgDie,
            modifier: s.torpedoValue,
            finalValue: dmgRoll,
            outcome: 'dud',
            detail: `魚雷命中船體但引信失效（啞彈），未造成損傷！`,
          });
        }
      } else {
        c.lastRoundLog.push(`🌊 攻擊 ${unit.name} 未命中 (d10=${rawHitDie}→${hitRoll} > ${threshold})。`);
        c.roundEvents.push({
          id: evId++,
          kind: 'hit_roll',
          title: `🌊 命中檢定 → ${unit.name}`,
          targetName: unit.name,
          attackerImg: sub.imgFront,
          attackerLabel: sub.name,
          defenderImg: unit.imgFront,
          defenderLabel: unit.name,
          formula: hitFormula,
          rawDie: rawHitDie,
          modifier: drm,
          finalValue: hitRoll,
          targetNeeded: `≤ ${threshold}`,
          outcome: 'miss',
          detail: `魚雷擦身而過！擲出 d10=${rawHitDie}${drm !== 0 ? ` (${drm})` : ''} = ${hitRoll} > ${threshold}`,
        });
      }
      unit.allocatedAttack = 0;
    }
  }

  // Counterattack Round (14.2)
  const revealedAsw = calcRevealedAsw(s, c);
  if ((anyAttackMade || c.round >= 2) && revealedAsw > 0 && !c.freeExtraAttack) {
    const area = OP_AREAS[c.opAreaId];
    const redBoxes = area.aac[s.warPeriod].filter((v) => v === 'high').length;
    const jpVal = revealedAsw + redBoxes + WAR_PERIOD_ASW[s.warPeriod];
    const subVal = sub.defense + (sub.skipper?.rating ?? 0) - (area.shallow ? 1 : 0);
    const diff = jpVal - subVal;

    let caDrm = sub.damage + (c.round >= 2 ? 1 : 0) + (sub.spotted ? 1 : 0);
    if (c.posture === 'cautious') caDrm -= 1;
    if (c.posture === 'aggressive') caDrm += 1;

    const rawCaDie = d10();
    const caRoll = rawCaDie + caDrm;
    const caRes = resolveCounterattackTable(diff, caRoll);
    const caOutcomeMap: Record<string, CombatEventStep['outcome']> = {
      none: 'safe',
      spotted: 'spotted',
      rtb: 'rtb',
      damaged_rtb: 'sub_damaged',
      sunk: 'sub_sunk',
    };
    let caDetail = '';
    if (caRes === 'none') {
      caDetail = `日軍投下深水炸彈，我艦成功規避！`;
      c.lastRoundLog.push(`🛡️ 日軍反潛反擊 (差值 ${diff}，d10=${rawCaDie}→${caRoll})：無效，潛艇安全躲避！`);
    } else if (caRes === 'spotted') {
      sub.spotted = true;
      caDetail = `敵艦聲納鎖定我方位置，潛艇進入「被發現 (Spotted)」狀態！`;
      c.lastRoundLog.push(`👁️ 日軍反潛反擊 (差值 ${diff}，d10=${rawCaDie}→${caRoll})：潛艇被發現 (Spotted)！`);
    } else if (caRes === 'rtb') {
      sub.spotted = true;
      sub.rtb = 'involuntary';
      caDetail = `深水炸彈密集壓制，潛艇被迫脫離戰場並強制返航！`;
      c.lastRoundLog.push(`↩️ 日軍反潛反擊 (差值 ${diff}，d10=${rawCaDie}→${caRoll})：深水炸彈壓制，強制返航！`);
    } else if (caRes === 'damaged_rtb') {
      sub.spotted = true;
      applySubDamage(s, sub, '深水炸彈反潛攻擊');
      caDetail = `深水炸彈近距離爆炸！潛艇船體受損並強制返航！`;
      c.lastRoundLog.push(`⚠️ 日軍反潛反擊 (差值 ${diff}，d10=${rawCaDie}→${caRoll})：潛艇受損並強制返航！`);
    } else if (caRes === 'sunk') {
      sub.status = 'sunk';
      s.subsLost += 1;
      caDetail = `深水炸彈直接命中耐壓殼！${sub.name} 沉沒！`;
      c.lastRoundLog.push(`💀 日軍反潛反擊 (差值 ${diff}，d10=${rawCaDie}→${caRoll})：潛艇遭擊沉！`);
      addLog(s, 'danger', `💀 ${sub.name} 在反潛反擊中遭擊沉！`);
    }
    const escortUnit = c.columns.flat().find((u) => !u.sunk && u.revealed && u.asw > 0);
    const caFormula = [
      `日軍反潛：已揭露 ASW(${revealedAsw}) + 海域紅格(${redBoxes}) + 戰爭階段(${WAR_PERIOD_ASW[s.warPeriod]}) = ${jpVal}`,
      `潛艇防禦：船防 ${sub.defense}${sub.skipper ? ` + 艦長(+${sub.skipper.rating})` : ''}${area.shallow ? ' − 淺水(1)' : ''} = ${subVal} → 反擊差值 = ${diff}`,
    ];
    c.roundEvents.push({
      id: evId++,
      kind: 'counterattack',
      title: `💣 日軍反潛反擊 (差值 ${diff})`,
      attackerImg: escortUnit?.imgFront ?? 'assets/counters/ships/dd_RisingSun_front.png',
      attackerLabel: escortUnit?.name ?? '日軍反潛護航',
      defenderImg: sub.imgFront,
      defenderLabel: sub.name,
      formula: caFormula,
      rawDie: rawCaDie,
      modifier: caDrm,
      finalValue: caRoll,
      outcome: caOutcomeMap[caRes] ?? 'safe',
      detail: caDetail,
    });
  } else {
    c.lastRoundLog.push(`🛡️ 無有效敵軍反潛力量，本輪無反擊。`);
  }

  // Check if sub can re-attack
  const aliveTargets = c.columns.flat().filter((u) => !u.sunk && !u.isAircraft && !u.isCombatEvent).length;
  const canDoRound3 = c.round === 2 && sub.skipper && d10() <= sub.skipper.rating;
  c.canReattack =
    sub.status !== 'sunk' &&
    sub.rtb === 'none' &&
    aliveTargets > 0 &&
    (c.round === 1 || Boolean(canDoRound3));

  c.step = 'reattack_choice';
  return s;
}

export function combatReattack(prevState: GameState, newCol: number): GameState {
  const s: GameState = structuredClone(prevState);
  const c = s.combat;
  if (!c || !c.canReattack) return s;
  c.round += 1;
  c.subColumn = newCol;
  c.prevPosture = c.posture;
  c.perfectSetup = false;
  c.freeExtraAttack = false;
  // Clear old TDCs
  for (const col of c.columns) {
    for (const u of col) {
      u.tdc = undefined;
      u.tdcRevealed = false;
      u.allocatedAttack = 0;
    }
  }
  c.step = 'choose_posture';
  c.roundEvents = [];
  c.lastRoundLog = [`🔄 開始第 ${c.round} 輪再次攻擊 (Re-Attack，所有 TDC 自動獲得 -1 優勢)！請選擇攻擊姿態。`];
  return s;
}

export function combatWithdraw(prevState: GameState): GameState {
  const s: GameState = structuredClone(prevState);
  if (!s.combat) return s;
  finishCombatCleanUp(s);
  return s;
}

function finishCombatCleanUp(s: GameState): void {
  const c = s.combat!;
  const sub = s.subs.find((x) => x.id === c.subId)!;

  // Super Skipper Check (14.5): 3+ ships & 16t+ in one combat
  if (sub.status !== 'sunk' && c.totalCombatShipsSunk >= 3 && c.totalCombatTonnageSunk >= 16) {
    if (!sub.skipper) {
      const avail = SUPER_SKIPPERS.filter((sk) => !s.assignedSkipperIds.includes(sk.id));
      if (avail.length > 0) {
        const chosen = { ...avail[Math.floor(Math.random() * avail.length)], rating: 1 as const };
        sub.skipper = chosen;
        s.assignedSkipperIds.push(chosen.id);
        addLog(s, 'sink', `⭐ 誕生超級艦長！${sub.name} 獲得 ${chosen.name} (+1)！`);
      }
    } else if (sub.skipper.rating === 1) {
      sub.skipper.rating = 2;
      addLog(s, 'sink', `⭐⭐ ${sub.name} 的超級艦長 ${sub.skipper.name} 晉升至 +2！`);
    }
  }

  // Return surviving ships to War Mix Cups
  for (const col of c.columns) {
    for (const u of col) {
      if (u.sunk && u.isNamed) continue; // permanently removed
      u.revealed = false;
      u.damaged = false;
      u.sunk = false;
      u.tdc = undefined;
      u.tdcRevealed = false;
      u.allocatedAttack = 0;
      s.warMixCups[u.cup].push(u);
    }
  }

  // Endurance Check (14.7)
  if (sub.status !== 'sunk') {
    if (sub.rtb === 'none') {
      performEnduranceCheck(s, sub, c.isLoner ? -1 : 0, c.hadAggressivePosture);
    } else {
      sub.status = 'done';
      checkStormDamage(s, sub, c.opAreaId);
    }
  }

  s.combat = null;
}

function performEnduranceCheck(
  s: GameState,
  sub: Submarine,
  baseDrm: number,
  hadAggressive: boolean
): void {
  const threshold = ENDURANCE_TABLE[s.torpedoValue]?.[sub.endurance] ?? 4;
  let drm = baseDrm;
  if (sub.damage > 0) drm += 1;
  if (hadAggressive) drm += 1;
  const roll = d10() + drm;
  if (roll > threshold) {
    sub.rtb = 'involuntary';
    addLog(s, 'move', `⛽ ${sub.name} 續航力檢定 (d10=${roll} > ${threshold})：魚雷/油料耗盡，必須返航 (RTB)。`);
  }
  sub.status = 'done';
  checkStormDamage(s, sub, sub.locationId);
}

// End Turn: Auto-move RTB subs, Phase 16 (Victory, Spotted, ULTRA, Weather, Date), Phase 17 (War Progress), then Next Turn Phases 5-11!
export function endTurnAndAdvance(prevState: GameState): GameState {
  const s: GameState = structuredClone(prevState);
  if (s.combat || s.gameOver) return s;

  // Auto-move all RTB submarines toward nearest active Base
  for (const sub of s.subs) {
    if (sub.rtb !== 'none' && (sub.status === 'transit' || sub.status === 'done' || sub.status === 'patrol')) {
      const destBaseId = findNearestActiveBase(s, sub.locationId);
      const destBase = BASES[destBaseId];
      if (!destBase) continue;
      if (sub.locationId === destBase.adjacentOpArea) {
        // Arrive at Base!
        arriveAtBase(s, sub, destBaseId);
      } else {
        const path = shortestPath(sub.locationId, destBase.adjacentOpArea);
        const steps = Math.min(sub.speed, path.length - 1);
        const nextOp = path[steps];
        const movedThrough = path.slice(1, steps + 1);
        sub.locationId = nextOp;
        performTransitEventCheck(s, sub, movedThrough, false, false);
        if ((sub.status as string) !== 'sunk') {
          checkStormDamage(s, sub, nextOp);
          if ((sub.status as string) !== 'sunk' && nextOp === destBase.adjacentOpArea && steps < sub.speed) {
            arriveAtBase(s, sub, destBaseId);
          } else if ((sub.status as string) !== 'sunk') {
            sub.status = 'done';
          }
        }
      }
    }
  }

  // Phase 16.2: Spotted removal
  for (const sub of s.subs) {
    if (sub.spotted && sub.status !== 'sunk') {
      const r = d10() - (sub.skipper?.rating ?? 0);
      if (r <= 6) sub.spotted = false;
    }
  }

  // Phase 16.2: Clear ULTRA & advance Weather
  s.ultraAreas = [];
  const formNum = WEATHER_FORMATION_NUM[s.month];
  for (const [opId, w] of Object.entries(s.weather)) {
    if (w === 'typhoon2') {
      delete s.weather[opId];
    } else if (formNum !== null && d10() <= formNum) {
      s.weather[opId] = 'typhoon2';
    } else {
      delete s.weather[opId];
    }
  }

  // Phase 16.3: Advance Date
  s.turnNumber += 1;
  s.week += 1;
  if (s.week > 4) {
    s.week = 1;
    s.month += 1;
    if (s.month > 12) {
      s.month = 1;
      s.year += 1;
    }

    // Phase 17: War Progress Check at month transition
    const nextWp = checkWarPeriodAdvance(s);
    if (nextWp > s.warPeriod) {
      s.warPeriod = nextWp;
      s.warMixCups = buildWarMixCups(s.warPeriod, s.sunkNamedIds);
      addLog(s, 'event', `🌏 戰爭階段推進至第 ${s.warPeriod} 階段 (WP${s.warPeriod})！War Mix 敵艦池已重新洗牌。`);
    }
  }

  // Check Victory / End of Scenario
  const sc = SCENARIOS.find((x) => x.id === s.scenarioId) ?? SCENARIOS[0];
  const curDate = s.year * 10000 + s.month * 100 + s.week;
  const endDate = sc.endYear * 10000 + sc.endMonth * 100 + sc.endWeek;
  if (s.tonnageSunk >= sc.victoryTonnage) {
    s.gameOver = {
      won: true,
      reason: `達成戰役目標！共擊沉 ${s.shipsSunk} 艘敵艦、總噸位 ${s.tonnageSunk.toLocaleString()},000 噸！`,
    };
    return s;
  }
  if (curDate > endDate) {
    s.gameOver = {
      won: s.tonnageSunk >= sc.victoryTonnage,
      reason: `戰役時間結束。最終戰果：擊沉 ${s.shipsSunk} 艘、總噸位 ${s.tonnageSunk.toLocaleString()},000 噸（目標 ${sc.victoryTonnage.toLocaleString()},000 噸）。`,
    };
    return s;
  }

  // Automatically run Phases 5–11 for the new turn
  runStartOfTurnPhases(s);
  return s;
}

function arriveAtBase(s: GameState, sub: Submarine, baseId: string): void {
  const base = BASES[baseId];
  sub.locationId = baseId;
  sub.spotted = false;
  sub.rtb = 'none';
  if (sub.damage === 0) {
    sub.status = 'broom';
    addLog(s, 'move', `🏠 ${sub.name} 平安返抵${base.zhName}，進入整備 (Broom Box)。`);
  } else {
    const r = d10();
    const box = rollSubDamageTable(r);
    sub.status = box;
    if (box === 'broom') sub.damage = 0;
    addLog(s, 'move', `🔧 受損的 ${sub.name} 返抵${base.zhName}，損傷檢定 (d10=${r}) → ${box.toUpperCase()}。`);
  }
}

function checkWarPeriodAdvance(s: GameState): WarPeriod {
  if (s.warPeriod === 1 && (s.year > 1942 || (s.year === 1942 && s.month >= 6))) return 2;
  if (s.warPeriod === 2 && (s.year > 1943 || (s.year === 1943 && s.month >= 9))) return 3;
  if (s.warPeriod === 3 && (s.year > 1944 || (s.year === 1944 && s.month >= 10))) return 4;
  return s.warPeriod;
}
