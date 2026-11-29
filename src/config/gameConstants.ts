import type {
  ActivityCategory,
  BaseStats,
  Difficulty,
  LifeStage,
  MasteryRankIndex,
  Reputations,
  Season,
  Skills,
  Wellbeing,
} from '../types/game';

export const GAME_IDENTITY = {
  title: 'NICOL LIFE MAKER',
  subtitle: 'Crónicas de una Vida',
  worldName: 'Valverde del Alba',
  tutorName: 'Mateo Navarro',
  saveVersion: 3,
} as const;

export const OUTFIT_CONTEXT_LABELS = {
  hogar: 'Hogar',
  ciudad: 'Casual / Ciudad',
  academia: 'Academia',
  trabajo: 'Trabajo',
  aventura: 'Aventura',
  combate: 'Combate',
} as const;

export const MAX_STAT_VALUE = 999;
export const MAX_WELLBEING_VALUE = 100;

export const MASTERY_RANK_NAMES: Record<MasteryRankIndex, string> = {
  0: 'Inicial',
  1: 'Básico',
  2: 'Intermedio',
  3: 'Avanzado',
  4: 'Experto',
  5: 'Maestro',
};

export const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

export const PERIOD_LABELS: [string, string, string] = [
  'Inicio de mes',
  'Mitad de mes',
  'Final de mes',
];

export const SEASON_LABELS: Record<Season, string> = {
  primavera: 'Primavera',
  verano: 'Verano',
  otono: 'Otoño',
  invierno: 'Invierno',
};

export function getSeasonForMonth(month: number): Season {
  if (month >= 3 && month <= 5) return 'primavera';
  if (month >= 6 && month <= 8) return 'verano';
  if (month >= 9 && month <= 11) return 'otono';
  return 'invierno';
}

export const LIFE_STAGE_LABELS: Record<LifeStage, string> = {
  child: 'Infancia (6–9 años)',
  preteen: 'Preadolescencia (10–13 años)',
  teen: 'Adolescencia (14–17 años)',
  adult: 'Vida Adulta (18+ años)',
};

export const LIFE_STAGE_SHORT: Record<LifeStage, string> = {
  child: 'Infancia',
  preteen: 'Preadolescencia',
  teen: 'Adolescencia',
  adult: 'Adulta',
};

export const DIFFICULTY_CONFIG: Record<
  Difficulty,
  {
    label: string;
    description: string;
    incomeMult: number;
    costMult: number;
    stressMult: number;
    recoveryMult: number;
    startingGold: number;
    monthlyAllowance: number;
  }
> = {
  relaxed: {
    label: 'Relajada',
    description: 'Economía holgada, menor acumulación de estrés y recuperación generosa.',
    incomeMult: 1.25,
    costMult: 0.8,
    stressMult: 0.8,
    recoveryMult: 1.2,
    startingGold: 620,
    monthlyAllowance: 90,
  },
  normal: {
    label: 'Normal',
    description: 'Equilibrio estratégico clásico entre estudio, trabajo, bienestar y ahorro.',
    incomeMult: 1.0,
    costMult: 1.0,
    stressMult: 1.0,
    recoveryMult: 1.0,
    startingGold: 480,
    monthlyAllowance: 65,
  },
  challenge: {
    label: 'Desafío',
    description: 'Presupuesto ajustado, cursos más exigentes y gestión estricta del cansancio.',
    incomeMult: 0.85,
    costMult: 1.15,
    stressMult: 1.2,
    recoveryMult: 0.85,
    startingGold: 360,
    monthlyAllowance: 45,
  },
};

export interface GuardianSignOption {
  id: string;
  name: string;
  element: string;
  description: string;
  statBonuses: Partial<BaseStats>;
  skillBonuses: Partial<Skills>;
}

export const GUARDIAN_SIGNS: GuardianSignOption[] = [
  {
    id: 'lucero_alba',
    name: 'Lucero del Alba',
    element: 'Claridad',
    description: 'Favorece la curiosidad intelectual, la lectura temprana y la disciplina serena.',
    statBonuses: { intelligence: 12, discipline: 8 },
    skillBonuses: { reading: 10 },
  },
  {
    id: 'brisa_cerezo',
    name: 'Brisa del Cerezo',
    element: 'Armonía',
    description: 'Impulsa la sensibilidad artística, la empatía y la soltura en el trato social.',
    statBonuses: { creativity: 12, empathy: 10, charisma: 6 },
    skillBonuses: { art: 10 },
  },
  {
    id: 'roble_antiguo',
    name: 'Roble Antiguo',
    element: 'Templanza',
    description: 'Refuerza la vitalidad física, el coraje cotidiano y la constancia ante retos.',
    statBonuses: { constitution: 12, strength: 8, courage: 10 },
    skillBonuses: { athletics: 10 },
  },
  {
    id: 'farol_estelar',
    name: 'Farol Estelar',
    element: 'Misterio',
    description: 'Despierta la afinidad espiritual, la elegancia y la intuición por lo desconocido.',
    statBonuses: { faith: 12, elegance: 8, morality: 8 },
    skillBonuses: { magic: 10 },
  },
];

export interface StartingBackgroundOption {
  id: string;
  name: string;
  summary: string;
  goldBonus: number;
  statBonuses: Partial<BaseStats>;
  skillBonuses: Partial<Skills>;
}

export const STARTING_BACKGROUNDS: StartingBackgroundOption[] = [
  {
    id: 'taller_libros',
    name: 'Crecida entre libros y encuadernación',
    summary: 'El pequeño taller de Mateo siempre olió a papel limpio, tinta y cuentos ilustrados.',
    goldBonus: 20,
    statBonuses: { intelligence: 8, creativity: 6 },
    skillBonuses: { reading: 12, art: 6 },
  },
  {
    id: 'huerto_familiar',
    name: 'Tardes en el jardín y la cocina',
    summary: 'Aprender a cuidar plantas y preparar meriendas forjó hábitos prácticos y alegría.',
    goldBonus: 40,
    statBonuses: { constitution: 8, empathy: 8 },
    skillBonuses: { cooking: 10, housekeeping: 10 },
  },
  {
    id: 'plaza_valverde',
    name: 'Amiga de la plaza y los vecinos',
    summary: 'Conoce cada rincón del barrio y disfruta escuchando historias de viajeros y artesanos.',
    goldBonus: 60,
    statBonuses: { charisma: 10, courage: 6 },
    skillBonuses: { conversation: 10, commerce: 8 },
  },
];

export const CATEGORY_LABELS: Record<ActivityCategory, string> = {
  infancia: 'Infancia y Juego',
  educacion: 'Academia y Estudio',
  trabajo: 'Trabajos y Encargos',
  social: 'Social y Ciudad',
  descanso: 'Descanso y Salud',
};

export const WELLBEING_LABELS: Record<keyof Wellbeing, { label: string; helper: string }> = {
  health: { label: 'Salud', helper: 'Resistencia general; si baja de 30 requiere descanso.' },
  energy: { label: 'Energía', helper: 'Vitalidad disponible para rendir en cada período.' },
  happiness: { label: 'Felicidad', helper: 'Bienestar emocional y motivación diaria.' },
  stress: { label: 'Estrés', helper: 'Tensión acumulada; por encima de 75 aumenta el riesgo de tropiezos.' },
};

export const STAT_LABELS: Record<keyof BaseStats, string> = {
  strength: 'Fuerza',
  constitution: 'Resistencia',
  intelligence: 'Inteligencia',
  creativity: 'Creatividad',
  charisma: 'Carisma',
  elegance: 'Elegancia',
  empathy: 'Empatía',
  discipline: 'Disciplina',
  courage: 'Valentía',
  morality: 'Moralidad',
  faith: 'Afinidad Espiritual',
};

export const SKILL_LABELS: Record<keyof Skills, string> = {
  reading: 'Lectura y Literatura',
  science: 'Ciencias',
  math: 'Matemática',
  art: 'Arte y Dibujo',
  music: 'Música',
  cooking: 'Cocina',
  housekeeping: 'Orden y Hogar',
  conversation: 'Conversación',
  athletics: 'Atletismo',
  commerce: 'Comercio',
  magic: 'Magia Elemental',
  survival: 'Exploración',
};

export const REPUTATION_LABELS: Record<keyof Reputations, string> = {
  academic: 'Académica',
  artistic: 'Artística',
  social: 'Social',
  domestic: 'Doméstica',
  martial: 'Marcial',
  magical: 'Mágica',
  adventurer: 'Aventurera',
  professional: 'Profesional',
};

export const BACKGROUND_SCENES: Record<
  string,
  { id: string; name: string; file: string; area: string; musicTheme: string }
> = {
  dormitorio: { id: 'dormitorio', name: 'Dormitorio de Nicol', file: '/assets/backgrounds/bg_dormitorio.png', area: 'Hogar', musicTheme: 'hogar' },
  sala: { id: 'sala', name: 'Sala del Hogar', file: '/assets/backgrounds/bg_sala.png', area: 'Hogar', musicTheme: 'hogar' },
  cocina: { id: 'cocina', name: 'Cocina Familiar', file: '/assets/backgrounds/bg_cocina.png', area: 'Hogar', musicTheme: 'hogar' },
  jardin: { id: 'jardin', name: 'Jardín de Hortensias', file: '/assets/backgrounds/bg_jardin.png', area: 'Hogar', musicTheme: 'parque' },
  aula: { id: 'aula', name: 'Aula de la Academia', file: '/assets/backgrounds/bg_aula.png', area: 'Academia', musicTheme: 'academia' },
  biblioteca: { id: 'biblioteca', name: 'Biblioteca del Saber', file: '/assets/backgrounds/bg_biblioteca.png', area: 'Academia', musicTheme: 'academia' },
  laboratorio: { id: 'laboratorio', name: 'Laboratorio de Ciencias', file: '/assets/backgrounds/bg_laboratorio.png', area: 'Academia', musicTheme: 'academia' },
  taller_arte: { id: 'taller_arte', name: 'Taller de Bellas Artes', file: '/assets/backgrounds/bg_taller_arte.png', area: 'Academia', musicTheme: 'academia' },
  gimnasio: { id: 'gimnasio', name: 'Gimnasio y Dojo de Valverde', file: '/assets/backgrounds/bg_gimnasio.png', area: 'Academia', musicTheme: 'torneo' },
  cafeteria: { id: 'cafeteria', name: 'Posada y Cafetería del Cerezo', file: '/assets/backgrounds/bg_cafeteria.png', area: 'Ciudad', musicTheme: 'tienda' },
  plaza: { id: 'plaza', name: 'Plaza de la Fuente', file: '/assets/backgrounds/bg_plaza.png', area: 'Ciudad', musicTheme: 'ciudad' },
  parque: { id: 'parque', name: 'Parque del Cerezo', file: '/assets/backgrounds/bg_parque.png', area: 'Ciudad', musicTheme: 'parque' },
  calle_comercial: { id: 'calle_comercial', name: 'Calle Comercial', file: '/assets/backgrounds/bg_calle_comercial.png', area: 'Ciudad', musicTheme: 'tienda' },
  calle_noche: { id: 'calle_noche', name: 'Avenida de los Faroles', file: '/assets/backgrounds/bg_calle_noche.png', area: 'Ciudad', musicTheme: 'ciudad' },
  festival: { id: 'festival', name: 'Explanada del Festival', file: '/assets/backgrounds/bg_festival.png', area: 'Eventos', musicTheme: 'festival' },
  primavera: { id: 'primavera', name: 'Arco Floral de Primavera', file: '/assets/backgrounds/bg_primavera.png', area: 'Eventos', musicTheme: 'festival' },
  festival_verano: { id: 'festival_verano', name: 'Noche de Farolillos', file: '/assets/backgrounds/bg_festival_verano.png', area: 'Eventos', musicTheme: 'festival' },
  playa: { id: 'playa', name: 'Costa del Lago de los Susurros', file: '/assets/backgrounds/bg_playa.png', area: 'Exploración', musicTheme: 'exploracion' },
  invierno: { id: 'invierno', name: 'Paseo Nevado de Invierno', file: '/assets/backgrounds/bg_invierno.png', area: 'Eventos', musicTheme: 'festival' },
  bosque_luciernagas: { id: 'bosque_luciernagas', name: 'Bosque de las Luciérnagas', file: '/assets/backgrounds/bg_bosque_luciernagas.jpg', area: 'Exploración', musicTheme: 'exploracion' },
};
