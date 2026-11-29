export type GameMode = 'full_story' | 'classic';
export type Difficulty = 'relaxed' | 'normal' | 'challenge';
export type LifeStage = 'child' | 'preteen' | 'teen' | 'adult';
export type Season = 'primavera' | 'verano' | 'otono' | 'invierno';
export type ActivityCategory = 'infancia' | 'educacion' | 'trabajo' | 'social' | 'descanso';
export type PeriodOutcome = 'brillante' | 'exito' | 'tropiezo';
export type ActivityGrade = 'Excelente' | 'Muy bueno' | 'Bueno' | 'Normal' | 'Irregular' | 'Fallido';

export type OutfitContext = 'hogar' | 'ciudad' | 'academia' | 'trabajo' | 'aventura' | 'combate';
export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Wellbeing {
  health: number;    // 0-100
  energy: number;    // 0-100
  happiness: number; // 0-100
  stress: number;    // 0-100
}

export interface BaseStats {
  strength: number;
  constitution: number;
  intelligence: number;
  creativity: number;
  charisma: number;
  elegance: number;
  empathy: number;
  discipline: number;
  courage: number;
  morality: number;
  faith: number;
}

export interface Skills {
  reading: number;
  science: number;
  math: number;
  art: number;
  music: number;
  cooking: number;
  housekeeping: number;
  conversation: number;
  athletics: number;
  commerce: number;
  magic: number;
  survival: number;
}

export interface Reputations {
  academic: number;
  artistic: number;
  social: number;
  domestic: number;
  martial: number;
  magical: number;
  adventurer: number;
  professional: number;
}

export type StatKey = keyof BaseStats;
export type SkillKey = keyof Skills;
export type ReputationKey = keyof Reputations;
export type WellbeingKey = keyof Wellbeing;

export interface ActivityDefinition {
  id: string;
  name: string;
  category: ActivityCategory;
  description: string;
  locationName: string;
  backgroundId: string;
  poseKey: string;
  minAge: number;
  maxAge: number;
  cost: number;
  pay: number;
  energyDelta: number;
  stressDelta: number;
  happinessDelta: number;
  healthDelta?: number;
  statDeltas: Partial<BaseStats>;
  skillDeltas: Partial<Skills>;
  reputationDeltas?: Partial<Reputations>;
  requirements?: {
    stats?: Partial<BaseStats>;
    skills?: Partial<Skills>;
  };
  primaryCheckStat?: StatKey;
  primaryCheckSkill?: SkillKey;
  npcId?: string;
  npcAffinityDelta?: number;
}

export interface MonthPlan {
  forTurnIndex: number;
  periods: [string | null, string | null, string | null];
}

export interface PeriodNumericSnapshot {
  gold: number;
  wellbeing: Wellbeing;
  stats: BaseStats;
  skills: Skills;
}

export interface PeriodResult {
  periodIndex: 0 | 1 | 2;
  periodLabel: string;
  activityId: string;
  activityName: string;
  category?: ActivityCategory;
  locationName?: string;
  backgroundId?: string;
  poseKey?: string;
  outcome: PeriodOutcome;
  grade?: ActivityGrade;
  summaryText: string;
  goldDelta: number;
  wellbeingDeltas: Partial<Wellbeing>;
  statDeltas: Partial<BaseStats>;
  skillDeltas: Partial<Skills>;
  reputationDeltas: Partial<Reputations>;
  beforeSnapshot?: PeriodNumericSnapshot;
  afterSnapshot?: PeriodNumericSnapshot;
}

export interface MonthlyLog {
  turnIndex: number;
  year: number;
  month: number;
  age: number;
  season: Season;
  periodResults: PeriodResult[];
  allowanceGold: number;
  netGoldDelta: number;
  specialNotes: string[];
  triggeredEventId: string | null;
}

export type ItemCategory =
  | 'consumible'
  | 'libro'
  | 'regalo'
  | 'vestuario'
  | 'arma'
  | 'escudo'
  | 'equipo'
  | 'accesorio'
  | 'herboristeria'
  | 'tesoro';

export type EquipmentSlotKind = 'weapon' | 'shield' | 'armor';

export interface ItemDefinition {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: 'comun' | 'poco_comun' | 'especial';
  price: number;
  sellPrice?: number;
  iconPath: string;
  description: string;
  allowedStages: LifeStage[];
  shopIds?: string[];
  wellbeingDeltas?: Partial<Wellbeing>;
  statDeltas?: Partial<BaseStats>;
  skillDeltas?: Partial<Skills>;
  giftAffinityBonus?: number;
  outfitId?: string;
  wardrobeLayerId?: string;
  equipSlot?: EquipmentSlotKind;
  attackBonus?: number;
  defenseBonus?: number;
  magicBonus?: number;
}

export interface InventoryEntry {
  itemId: string;
  quantity: number;
}

export interface OutfitDefinition {
  id: string;
  name: string;
  description: string;
  allowedStages: LifeStage[];
  spriteMap: Partial<Record<string, string>>;
  defaultSprite: string;
}

export type WardrobeLayerSlot = 'head' | 'neck' | 'badge';

export interface AnchorOverride {
  x: number;
  y: number;
  scale?: number;
  rotation?: number;
}

export interface WardrobeLayerItem {
  id: string;
  assetId: string;
  name: string;
  slot: WardrobeLayerSlot;
  iconPath: string;
  description: string;
  allowedStages: LifeStage[];
  compatiblePoses: string[];
  anchorId: string;
  anchorX: number; // percentage 0..100 relative to sprite box
  anchorY: number; // percentage 0..100 relative to sprite box
  scale: number;
  zIndex: number;
  poseAnchors?: Partial<Record<string, AnchorOverride>>;
  stageAdjust?: Partial<Record<LifeStage, { dx: number; dy: number; scaleMult?: number }>>;
  exclusions: string[];
  statBonuses?: Partial<BaseStats>;
  accentColor: string;
  visualKind:
    | 'ribbon_pink'
    | 'ribbon_gold'
    | 'star_clip'
    | 'glasses_study'
    | 'floral_wreath'
    | 'scarf_autumn'
    | 'pendant_dawn'
    | 'academy_brooch'
    | 'champion_medal';
}

export interface WardrobeLayersState {
  ownedLayerIds: string[];
  equipped: Record<WardrobeLayerSlot, string | null>;
}

export interface ContextLoadout {
  outfitId: string;
  layers: Record<WardrobeLayerSlot, string | null>;
  weaponId: string | null;
  shieldId: string | null;
  armorId: string | null;
}

export type NpcRelationshipType =
  | 'tutor_familiar'
  | 'amistad'
  | 'mentor'
  | 'vecino'
  | 'comerciante'
  | 'profesor'
  | 'rival';

export interface NpcDefinition {
  id: string;
  name: string;
  role: string;
  relationshipType: NpcRelationshipType;
  ageDescription: string;
  location: string;
  bio: string;
  favoriteGiftIds: string[];
  accentColor: string;
  initials: string;
  portraitSrc?: string;
  dialogueLines?: string[];
}

export interface NpcState {
  id: string;
  affinity: number; // 0-100
  trust: number;    // 0-100
  memories: string[];
  talkedThisMonth: boolean;
}

export interface EventChoice {
  id: string;
  label: string;
  resultText: string;
  nicolPose?: string;
  goldDelta?: number;
  wellbeingDeltas?: Partial<Wellbeing>;
  statDeltas?: Partial<BaseStats>;
  skillDeltas?: Partial<Skills>;
  reputationDeltas?: Partial<Reputations>;
  npcAffinityDeltas?: Record<string, number>;
  npcTrustDeltas?: Record<string, number>;
  addMemory?: { npcId: string; text: string };
  addFlags?: string[];
  grantItemId?: string;
}

export interface NarrativeEvent {
  id: string;
  title: string;
  speakerName: string;
  speakerId?: string;
  backgroundId: string;
  nicolPose: string;
  body: string;
  priority: number;
  once: boolean;
  conditions: {
    minAge?: number;
    maxAge?: number;
    month?: number;
    season?: Season;
    minTurn?: number;
    maxTurn?: number;
    minStress?: number;
    maxEnergy?: number;
    minStats?: Partial<BaseStats>;
    requiredFlags?: string[];
    forbiddenFlags?: string[];
    onBirthday?: boolean;
    onStageChangeTo?: LifeStage;
  };
  choices: EventChoice[];
}

export interface FinanceEntry {
  id: string;
  turnIndex: number;
  year: number;
  month: number;
  label: string;
  amount: number;
  balanceAfter: number;
}

export interface AudioSettings {
  musicVolume: number;
  ambientVolume: number;
  sfxVolume: number;
  muted: boolean;
  musicEnabled: boolean;
  ambientEnabled: boolean;
}

export interface CalendarState {
  year: number;
  month: number;
  turnIndex: number;
  birthdayMonth: number;
}

export interface ProfileConfig {
  firstName: string;
  lastName: string;
  mode: GameMode;
  difficulty: Difficulty;
  guardianSignId: string;
  backgroundId: string;
  startingAge: number;
}

// --- Phase 2 / v2.0 Systems ---

export type MasteryRankIndex = 0 | 1 | 2 | 3 | 4 | 5;

export interface AcademyRankRequirement {
  rankIndex: MasteryRankIndex;
  rankName: string;
  minXp: number;
  minPrimaryStat: number;
  minPrimarySkill: number;
  examCost: number;
  classCost: number;
  rewardGold: number;
  unlockNote: string;
}

export interface AcademyDiscipline {
  id: string;
  name: string;
  shortName: string;
  teacherId: string;
  teacherName: string;
  backgroundId: string;
  minAge: number;
  description: string;
  primaryStat: StatKey;
  secondaryStat: StatKey;
  primarySkill: SkillKey;
  reputationKey: ReputationKey;
  energyCost: number;
  stressGain: number;
  ranks: AcademyRankRequirement[];
}

export interface AcademyProgress {
  disciplineId: string;
  rankIndex: MasteryRankIndex;
  xp: number;
  classesTaken: number;
  examAttempts: number;
  lastStudiedTurn: number;
}

export interface AcademyCertificate {
  id: string;
  disciplineId: string;
  disciplineName: string;
  rankIndex: MasteryRankIndex;
  rankName: string;
  awardedYear: number;
  awardedMonth: number;
  teacherName: string;
}

export interface ShopDefinition {
  id: string;
  name: string;
  district: string;
  merchantId: string;
  merchantName: string;
  backgroundId: string;
  description: string;
  greeting: string;
  allowsSell: boolean;
  itemIds: string[];
  serviceAction?: {
    label: string;
    cost: number;
    description: string;
    wellbeingDeltas: Partial<Wellbeing>;
  };
}

export interface FestivalDefinition {
  id: string;
  season: Season;
  name: string;
  subtitle: string;
  backgroundId: string;
  hostNpcId: string;
  hostName: string;
  rivalId: string;
  competitionName: string;
  description: string;
  entryFee: number;
  primaryStat: StatKey;
  primarySkill: SkillKey;
  secondaryStat: StatKey;
  reputationKey: ReputationKey;
  firstPrizeGold: number;
  secondPrizeGold: number;
  participationGold: number;
  rewardLayerId?: string;
}

export interface FestivalParticipation {
  id: string; // e.g. primavera_year_1
  festivalId: string;
  festivalName: string;
  season: Season;
  year: number;
  placement: 1 | 2 | 3;
  nicolScore: number;
  rivalScore: number;
  rivalName: string;
  prizeGold: number;
  summary: string;
}

export interface RivalDefinition {
  id: string;
  name: string;
  title: string;
  specialty: string;
  accentColor: string;
  initials: string;
  basePower: number;
  quoteIntro: string;
  quoteWin: string;
  quoteLose: string;
}

export interface RivalState {
  id: string;
  encounters: number;
  nicolWins: number;
  rivalWins: number;
  lastYearMet: number;
  rememberedNote: string;
}

// --- v2.1 Top-Down Exploration, Visible Pursuing Enemies & Anime Turn-Based Combat ---

export type TileKind = 'path' | 'forest' | 'chest' | 'herb' | 'camp' | 'enemy' | 'boss' | 'exit';

export type TopDownTerrain =
  | 'grass'
  | 'dirt'
  | 'stone'
  | 'sand'
  | 'snow'
  | 'water'
  | 'bridge'
  | 'tree'
  | 'rock'
  | 'cliff'
  | 'ruins'
  | 'camp'
  | 'chest'
  | 'herb'
  | 'exit';

export type EnemyAiState =
  | 'patrullando'
  | 'vigilando'
  | 'sospecha'
  | 'persiguiendo'
  | 'buscando'
  | 'derrotado';

export interface GridCoord {
  r: number;
  c: number;
}

export interface EnemySpawnSpec {
  spawnId: string;
  enemyId: string;
  start: GridCoord;
  patrolRoute: GridCoord[];
  detectionRadius: number;
  isBoss?: boolean;
}

export interface WorldEnemyState {
  spawnId: string;
  enemyId: string;
  r: number;
  c: number;
  facing: Direction;
  aiState: EnemyAiState;
  patrolIndex: number;
  detectionRadius: number;
  lastKnownPlayer: GridCoord | null;
  searchTurnsLeft: number;
  cooldownTurns: number;
  isBoss: boolean;
}

export interface RegionExplorationProgress {
  regionId: string;
  playerPos: GridCoord;
  playerFacing: Direction;
  companionPos: GridCoord;
  companionFacing: Direction;
  discoveredTiles: string[];
  openedChests: string[];
  collectedHerbs: string[];
  enemies: WorldEnemyState[];
  stepsTaken: number;
}

export interface AdventureRegion {
  id: string;
  name: string;
  subtitle: string;
  minAge: number;
  recommendedPower: number;
  backgroundId: string;
  mapX: number; // % on map
  mapY: number; // % on map
  description: string;
  biomePalette: {
    groundA: string;
    groundB: string;
    path: string;
    water: string;
    foliage: string;
    rock: string;
    accent: string;
  };
  enemyIds: string[];
  bossId: string;
  grid: TileKind[][]; // legacy 5x6 preserved for backward compatibility
  topDownMap: TopDownTerrain[][]; // 10 rows x 14 cols walkable top-down map
  spawnPoint: GridCoord;
  enemySpawns: EnemySpawnSpec[];
  rewardGold: number;
  rewardItemId: string;
}

export interface EnemyDefinition {
  id: string;
  name: string;
  title: string;
  isBoss: boolean;
  regionId: string;
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;
  goldReward: number;
  dropItemId?: string;
  expNote: string;
  accentColor: string;
  battleSpriteSrc: string;
  silhouette: 'slime' | 'wisp' | 'wolf' | 'golem' | 'spirit';
  specialMoveName?: string;
}

export interface BattleLogEntry {
  turn: number;
  actor: 'nicol' | 'ally' | 'enemy' | 'system';
  text: string;
}

export interface BattleAllyState {
  id: string;
  name: string;
  portraitSrc: string;
  hp: number;
  maxHp: number;
  attack: number;
  speed: number;
}

export interface BattleState {
  regionId: string;
  spawnId?: string;
  enemy: EnemyDefinition;
  enemyHp: number;
  enemyMaxHp: number;
  nicolHp: number;
  nicolMaxHp: number;
  nicolMp: number;
  nicolMaxMp: number;
  ally: BattleAllyState | null;
  defending: boolean;
  turn: number;
  lastActionAnim?: 'none' | 'nicol_attack' | 'nicol_skill' | 'nicol_magic' | 'nicol_defend' | 'nicol_heal' | 'enemy_hit';
  lastDamageToEnemy?: number;
  lastDamageToNicol?: number;
  lastHealToNicol?: number;
  status: 'active' | 'victory' | 'defeat' | 'escaped';
  logs: BattleLogEntry[];
}

export interface EndingDefinition {
  id: string;
  title: string;
  category: 'Academia' | 'Arte' | 'Magia' | 'Aventura' | 'Comercio' | 'Hogar y Comunidad' | 'Vida Adulta';
  subtitle: string;
  epilogueText: string;
  backgroundId: string;
  poseKey: string;
  priority: number;
  minAge: number;
  requirements: {
    stats?: Partial<BaseStats>;
    skills?: Partial<Skills>;
    reputations?: Partial<Reputations>;
    minCertificates?: number;
    minFestivalWins?: number;
    minDefeatedEnemies?: number;
    minNpcAffinity?: { npcId: string; value: number };
  };
}

export interface FutureExtensionsState {
  discoveredRegions: string[];
  defeatedEnemyIds: string[];
  tournamentWins: string[];
  unlockedEndingIds: string[];
  adultContinuationActive: boolean;
  secretCodesRedeemed: string[];
}

export interface GameSave {
  saveVersion: number;
  id: string;
  slotName: string;
  createdAt: string;
  updatedAt: string;
  seed: number;
  rngState: number;
  profile: ProfileConfig;
  age: number;
  lifeStage: LifeStage;
  calendar: CalendarState;
  wellbeing: Wellbeing;
  stats: BaseStats;
  skills: Skills;
  reputations: Reputations;
  gold: number;
  inventory: InventoryEntry[];
  ownedOutfits: string[];
  equippedOutfitId: string;
  wardrobeLayers: WardrobeLayersState;
  equippedWeaponId: string | null;
  equippedShieldId: string | null;
  equippedArmorId: string | null;
  activeOutfitContext: OutfitContext;
  outfitLoadouts: Record<OutfitContext, ContextLoadout>;
  activeCompanionId: string | null;
  mapExplorationState: Record<string, RegionExplorationProgress>;
  academies: Record<string, AcademyProgress>;
  certificates: AcademyCertificate[];
  festivalHistory: FestivalParticipation[];
  rivalStates: Record<string, RivalState>;
  visitedShops: string[];
  completedExpeditions: string[];
  activityCounts: Record<string, number>;
  npcs: Record<string, NpcState>;
  flags: string[];
  seenEventIds: string[];
  pendingEventId: string | null;
  activeBackgroundId: string;
  activePoseKey: string;
  monthlyHistory: MonthlyLog[];
  financeHistory: FinanceEntry[];
  tutorialCompleted: boolean;
  audioSettings: AudioSettings;
  futureExtensions: FutureExtensionsState;
}

export interface SaveSlotSummary {
  slotKey: string;
  slotLabel: string;
  updatedAt: string;
  fullName: string;
  age: number;
  lifeStage: LifeStage;
  year: number;
  month: number;
  gold: number;
  mode: GameMode;
  difficulty: Difficulty;
}
