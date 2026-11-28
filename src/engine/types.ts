export type WarPeriod = 1 | 2 | 3 | 4;
export type ActivityLevel = 'none' | 'sparse' | 'low' | 'moderate' | 'high';
export type ContactType = 'C1' | 'C2' | 'TF';
export type AttackPosture = 'cautious' | 'standard' | 'aggressive';
export type EnduranceRating = 'A' | 'B' | 'C' | 'D';
export type WeatherType = 'tropical_storm' | 'typhoon1' | 'typhoon2';

export type SubStatus =
  | 'ready'
  | 'pierside'
  | 'broom'
  | 'repair1'
  | 'repair2'
  | 'repair3'
  | 'hold'
  | 'transit'
  | 'patrol'
  | 'done'
  | 'sunk'
  | 'withdrawn'
  | 'ctl';

export interface SuperSkipper {
  id: string;
  name: string;
  rating: 1 | 2;
  img: string;
}

export interface Submarine {
  id: string;
  name: string;
  subClass: string;
  imgFront: string; // Patrol side
  imgBack: string;  // Transit side
  entryMonth: number;
  entryYear: number;
  speed: number;
  range: number;
  readiness: number;
  attack: number;
  defense: number;
  tactical: number;
  endurance: EnduranceRating;
  crashDive: number | null;
  status: SubStatus;
  locationId: string; // OpArea ID or Base ID
  homeBaseId: string;
  rtb: 'none' | 'voluntary' | 'involuntary';
  damage: number; // 0, 1, 2
  spotted: boolean;
  skipper?: SuperSkipper;
  shipsSunk: number;
  tonnageSunk: number;
}

export interface OpArea {
  id: string;
  name: string;
  zhName: string;
  region: string;
  x: number; // percentage 0..100 on MainMap.webp
  y: number; // percentage 0..100 on MainMap.webp
  shallow?: boolean;
  narrow?: boolean;
  seaOfJapan?: boolean;
  yellowSea?: boolean;
  tfOnly?: boolean;
  neighbors: string[];
  adjacentBase?: string;
  aac: Record<WarPeriod, ActivityLevel[]>; // 10 entries for d10 0..9
}

export interface BaseInfo {
  id: string;
  name: string;
  zhName: string;
  x: number;
  y: number;
  repairMax: number;
  repairNums: [number, number, number]; // [box3, box2, box1]
  adjacentOpArea: string;
  isDutchHarbor?: boolean;
}

export interface ShipUnit {
  uid: string;
  templateId: string;
  cup: 'A' | 'B' | 'C' | 'D';
  name: string;
  type: string; // M, AO, AP, DD, DE, CL, CA, BB, CV, AIR, EVENT, NOTDC
  tonnage: number; // in thousands of tons
  defense: number;
  asw: number; // 0.5 for zed
  isRisingSunBack: boolean;
  isRisingSunFront: boolean;
  isDiligentEscort?: boolean;
  isCombatEvent?: boolean;
  isAircraft?: boolean;
  isNoTdc?: boolean;
  isHospital?: boolean;
  isNamed?: boolean;
  imgFront: string;
  imgBack: string;
  revealed: boolean;
  damaged: boolean;
  sunk: boolean;
  tdc?: number;
  tdcRevealed?: boolean;
  allocatedAttack: number;
}

export type CombatStep =
  | 'place_sub'
  | 'choose_posture'
  | 'reveal_ships'
  | 'place_tdc'
  | 'allocate_attack'
  | 'results'
  | 'reattack_choice';

export interface CombatEventStep {
  id: number;
  kind: 'hit_roll' | 'damage_roll' | 'counterattack';
  title: string;
  targetName?: string;
  attackerImg?: string;
  attackerLabel?: string;
  defenderImg?: string;
  defenderLabel?: string;
  formula?: string[];
  rawDie: number;
  modifier: number;
  finalValue: number;
  targetNeeded?: string;
  outcome: 'hit' | 'miss' | 'sunk' | 'damaged' | 'dud' | 'safe' | 'spotted' | 'rtb' | 'sub_damaged' | 'sub_sunk';
  detail: string;
}

export interface CombatState {
  subId: string;
  opAreaId: string;
  contactType: ContactType;
  activityLevel: ActivityLevel;
  isLoner: boolean;
  round: number; // 1, 2, 3
  step: CombatStep;
  subColumn: number; // 0..3 (A..D)
  posture: AttackPosture;
  prevPosture?: AttackPosture;
  columns: ShipUnit[][]; // length 4
  revealsRemaining: number;
  tdcsRemaining: number;
  radarUnflipUsed: boolean;
  unmodifiedTdcTarget?: { col: number; idx: number }; // for Cautious posture
  deadlyDivision: boolean;
  perfectSetup: boolean;
  tonnageDoubledCount: number;
  roundShipsSunk: number;
  roundTonnageSunk: number;
  totalCombatShipsSunk: number;
  totalCombatTonnageSunk: number;
  lastRoundLog: string[];
  roundEvents: CombatEventStep[];
  hadAggressivePosture: boolean;
  canReattack: boolean;
  attackHalved: boolean;
  counterattackFirst: boolean;
  noSubAttackThisRound: boolean;
  freeExtraAttack: boolean;
}

export interface LogEntry {
  id: number;
  turnLabel: string;
  category: 'phase' | 'move' | 'combat' | 'event' | 'sink' | 'danger';
  text: string;
}

export interface ScenarioConfig {
  id: string;
  name: string;
  zhName: string;
  description: string;
  startYear: number;
  startMonth: number;
  startWeek: number;
  endYear: number;
  endMonth: number;
  endWeek: number;
  startWarPeriod: WarPeriod;
  startTorpedo: number;
  victoryTonnage: number; // in thousands of tons
  activeBases: string[];
  restrictedOpAreas: string[];
}

export interface GameState {
  scenarioId: string;
  year: number;
  month: number;
  week: number; // 1..4
  turnNumber: number;
  warPeriod: WarPeriod;
  torpedoValue: number; // -2..+2
  torpedoLastTriedThreshold: number;
  shipsSunk: number;
  tonnageSunk: number; // in thousands of tons
  subsLost: number;
  ultraAreas: string[];
  weather: Record<string, WeatherType>;
  activeBases: Record<string, boolean>;
  restrictedOpAreas: string[];
  subs: Submarine[];
  warMixCups: Record<'A' | 'B' | 'C' | 'D', ShipUnit[]>;
  sunkNamedIds: string[];
  assignedSkipperIds: string[];
  warEventsOccurred: string[];
  combat: CombatState | null;
  logs: LogEntry[];
  nextLogId: number;
  gameOver: { won: boolean; reason: string } | null;
}
