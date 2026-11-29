import type { EndingDefinition } from '../types/game';

export const ENDINGS: EndingDefinition[] = [
  {
    id: 'end_directora_academia',
    title: 'Directora de la Academia de Valverde',
    category: 'Academia',
    subtitle: 'Sabiduría, docencia y liderazgo intelectual',
    epilogueText:
      'Tras años de estudio constante y múltiples certificados de maestría, Nicol asume la cátedra principal junto a la profesora Elena Valdés, inspirando a nuevas generaciones con curiosidad y empatía.',
    backgroundId: 'biblioteca',
    poseKey: 'leyendo',
    priority: 100,
    minAge: 18,
    requirements: {
      stats: { intelligence: 150, discipline: 110 },
      reputations: { academic: 60 },
      minCertificates: 3,
    },
  },
  {
    id: 'end_cientifica_valle',
    title: 'Investigadora y Astrónoma del Alba',
    category: 'Academia',
    subtitle: 'Descubrimientos científicos y botánicos',
    epilogueText:
      'Desde su observatorio y laboratorio en Valverde del Alba, Nicol publica tratados de botánica y astronomía que recorren bibliotecas de toda la comarca.',
    backgroundId: 'laboratorio',
    poseKey: 'anotando',
    priority: 92,
    minAge: 18,
    requirements: {
      stats: { intelligence: 130 },
      skills: { science: 90, math: 70 },
    },
  },
  {
    id: 'end_maestra_bellas_artes',
    title: 'Maestra Pintora del Cerezo',
    category: 'Arte',
    subtitle: 'Obras expuestas en las grandes galas',
    epilogueText:
      'Las acuarelas luminosas de Nicol conquistan los festivales y galerías. Su taller se convierte en punto de encuentro para artistas jóvenes que admiran su sensibilidad.',
    backgroundId: 'taller_arte',
    poseKey: 'dibujando',
    priority: 95,
    minAge: 18,
    requirements: {
      stats: { creativity: 140, elegance: 90 },
      skills: { art: 95 },
      reputations: { artistic: 55 },
    },
  },
  {
    id: 'end_concertista_estrella',
    title: 'Concertista de la Estrella Blanca',
    category: 'Arte',
    subtitle: 'Música que emociona a toda la ciudad',
    epilogueText:
      'Recordada por sus inolvidables actuaciones en la Gala de Invierno, Nicol dirige el conservatorio local y compone melodías originales que acompañan cada estación del año.',
    backgroundId: 'invierno',
    poseKey: 'saludo',
    priority: 94,
    minAge: 18,
    requirements: {
      stats: { elegance: 120, charisma: 110 },
      skills: { music: 95 },
    },
  },
  {
    id: 'end_archimaga_serena',
    title: 'Custodia de la Torre Elemental',
    category: 'Magia',
    subtitle: 'Armonía arcana y protección del valle',
    epilogueText:
      'Con profundo equilibrio espiritual e intelecto, Nicol domina la magia elemental y protege los bosques y lagos de Valverde con barreras serenas.',
    backgroundId: 'bosque_luciernagas',
    poseKey: 'pensativa',
    priority: 96,
    minAge: 18,
    requirements: {
      stats: { faith: 130, intelligence: 120 },
      skills: { magic: 90 },
      reputations: { magical: 50 },
    },
  },
  {
    id: 'end_gran_exploradora',
    title: 'Cartógrafa y Heroína de las Cuatro Regiones',
    category: 'Aventura',
    subtitle: 'Valor, mapas y leyendas del norte',
    epilogueText:
      'Nicol traza mapas definitivos desde el Bosque de las Luciérnagas hasta los Glaciares del Norte. Sus crónicas de viaje llenan la librería de Don Tomás.',
    backgroundId: 'bosque_luciernagas',
    poseKey: 'saludo',
    priority: 95,
    minAge: 18,
    requirements: {
      stats: { courage: 130, constitution: 110 },
      skills: { survival: 75 },
      minDefeatedEnemies: 3,
    },
  },
  {
    id: 'end_campeona_valverde',
    title: 'Campeona de los Festivales Estacionales',
    category: 'Aventura',
    subtitle: 'Excelencia admirada en las cuatro estaciones',
    epilogueText:
      'Su nombre brilla en los registros de Primavera, Verano, Otoño e Invierno. Sus antiguos rivales la consideran el mayor ejemplo de constancia y juego limpio.',
    backgroundId: 'festival_verano',
    poseKey: 'saludo',
    priority: 93,
    minAge: 18,
    requirements: {
      minFestivalWins: 2,
      stats: { charisma: 95, courage: 95 },
    },
  },
  {
    id: 'end_empresaria_comercial',
    title: 'Directora del Gremio Comercial de Valverde',
    category: 'Comercio',
    subtitle: 'Prosperidad, ahorro y visión emprendedora',
    epilogueText:
      'Gracias a su notable sentido administrativo aprendido junto a Don Tomás, Nicol moderniza los comercios del valle y financia becas para estudiantes locales.',
    backgroundId: 'calle_comercial',
    poseKey: 'compras',
    priority: 90,
    minAge: 18,
    requirements: {
      stats: { charisma: 115, intelligence: 100 },
      skills: { commerce: 80 },
    },
  },
  {
    id: 'end_chef_cerezo',
    title: 'Anfitriona y Maestra Gastronómica del Cerezo',
    category: 'Hogar y Comunidad',
    subtitle: 'Calidez culinaria y hospitalidad',
    epilogueText:
      'Junto a Doña Carmen, Nicol transforma la Posada del Cerezo en el rincón más querido de la ciudad, famoso por sus recetas estacionales y tardes de merienda.',
    backgroundId: 'cafeteria',
    poseKey: 'cafe',
    priority: 88,
    minAge: 18,
    requirements: {
      stats: { empathy: 115 },
      skills: { cooking: 85 },
      reputations: { domestic: 45 },
    },
  },
  {
    id: 'end_escritora_cronista',
    title: 'Escritora y Cronista de Valverde del Alba',
    category: 'Arte',
    subtitle: 'Historias que preservan la memoria del valle',
    epilogueText:
      'Con la guía temprana del taller de encuadernación de Mateo, Nicol publica novelas y crónicas ilustradas que retratan la vida cotidiana de su ciudad natal.',
    backgroundId: 'sala',
    poseKey: 'escritorio',
    priority: 87,
    minAge: 18,
    requirements: {
      stats: { intelligence: 100, creativity: 100 },
      skills: { reading: 85 },
    },
  },
  {
    id: 'end_diplomatica_social',
    title: 'Embajadora Cultural de Valverde',
    category: 'Vida Adulta',
    subtitle: 'Diálogo, elegancia y puentes entre ciudades',
    epilogueText:
      'Su carisma, trato sereno y ética impecable llevan a Nicol a representar a Valverde del Alba en encuentros culturales y acuerdos de cooperación.',
    backgroundId: 'plaza',
    poseKey: 'neutral',
    priority: 89,
    minAge: 18,
    requirements: {
      stats: { charisma: 125, elegance: 115, morality: 100 },
      reputations: { social: 55 },
    },
  },
  {
    id: 'end_hogar_familiar',
    title: 'Hogar Cálido y Taller Compartido',
    category: 'Hogar y Comunidad',
    subtitle: 'Gratitud familiar junto a Mateo y los amigos de siempre',
    epilogueText:
      'Fiel a sus raíces y al cariño familiar con su tutor Mateo y su amiga Clara, Nicol amplía el taller de encuadernación en un espacio cultural lleno de libros, té y vida tranquila.',
    backgroundId: 'jardin',
    poseKey: 'jardineria',
    priority: 75,
    minAge: 18,
    requirements: {
      minNpcAffinity: { npcId: 'mateo', value: 75 },
    },
  },
  {
    id: 'end_profesional_independiente',
    title: 'Profesional Independiente en Valverde del Alba',
    category: 'Vida Adulta',
    subtitle: 'Un horizonte abierto lleno de nuevas metas',
    epilogueText:
      'Al alcanzar la mayoría de edad con equilibrio y determinación, Nicol abre su propia etapa adulta en Valverde del Alba, lista para seguir escribiendo su crónica a su ritmo.',
    backgroundId: 'dormitorio',
    poseKey: 'neutral',
    priority: 10,
    minAge: 18,
    requirements: {},
  },
];
