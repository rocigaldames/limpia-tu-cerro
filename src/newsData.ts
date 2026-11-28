export type TriviaQuestion = {
  question: string
  options: string[]
  correct: number
}

export type NewsArticle = {
  id: string
  category: string
  readTime: string
  shortTitle: string
  title: string
  summary: string
  content: string[]
  url: string
  coverType: 'water' | 'recycle' | 'wetland'
  questions: TriviaQuestion[]
}

export const newsArticles: NewsArticle[] = [
  {
    id: 'penuelas',
    category: 'Recuperación hídrica',
    readTime: '3 min',
    shortTitle: 'Lago Peñuelas',
    title: 'Lluvias reviven al Lago Peñuelas: agua cubre más de un tercio de la reserva',
    summary:
      'Las precipitaciones recargaron el embalse en Valparaíso, impulsando el regreso de aves y la reforestación nativa.',
    content: [
      'Tras las intensas lluvias de invierno, la Reserva Nacional Lago Peñuelas recuperó gran parte de su espejo de agua, alcanzando una superficie de 540 hectáreas (más de un tercio de su capacidad total).',
      'Este repunte hídrico superior al 30% impulsa el regreso de aves acuáticas y permite a Conaf avanzar en la erradicación de monocultivos de eucaliptos para reforestar con flora nativa del bosque esclerófilo.',
    ],
    url: 'https://www.elmostrador.cl/noticias/2026/07/22/lluvias-reviven-al-lago-penuelas-agua-ya-cubre-la-tercera-parte-de-la-reserva-nacional/',
    coverType: 'water',
    questions: [
      {
        question: '¿Qué superficie alcanzó el espejo de agua del Lago Peñuelas tras las lluvias?',
        options: [
          '120 hectáreas en el sector norte',
          '540 hectáreas, más de un tercio del total',
          'El 100% de su capacidad histórica',
          'Menos del 5% de la reserva',
        ],
        correct: 1,
      },
      {
        question: '¿Qué acción forestal impulsa esta recuperación de humedad según Conaf?',
        options: [
          'Plantar más pinos y eucaliptos',
          'Construir caminos pavimentados internos',
          'Erradicar eucaliptos y reforestar con bosque esclerófilo nativo',
          'Drenar el agua hacia zonas industriales',
        ],
        correct: 2,
      },
      {
        question: '¿Qué efecto directo tiene el aumento del agua sobre la fauna de la reserva?',
        options: [
          'Impulsa el regreso de aves acuáticas al embalse',
          'Aleja a las especies nativas del sector',
          'Reduce la vegetación de las riberas',
          'No produce cambios en el ecosistema',
        ],
        correct: 0,
      },
    ],
  },
  {
    id: 'residuos-valpo',
    category: 'Economía circular',
    readTime: '4 min',
    shortTitle: 'Reciclaje en Valparaíso',
    title: 'Seis propuestas para transformar la gestión de residuos en Valparaíso',
    summary:
      'Nuevas medidas buscan valorizar residuos orgánicos y ampliar puntos de reciclaje textil y electrónico bajo la Ley REP.',
    content: [
      'Ante el cierre proyectado de los rellenos sanitarios tradicionales hacia el año 2028, se presentaron seis medidas para transformar la gestión comunal de residuos en la Región de Valparaíso.',
      'Entre las acciones clave destacan valorizar los residuos orgánicos de ferias y podas municipales, además de habilitar puntos de recepción de textiles y aparatos electrónicos (RAEE) en línea con la Ley REP.',
    ],
    url: 'https://fch.cl/noticias/futuros-resilientes-entrega-seis-propuestas-para-mejorar-la-gestion-de-residuos-en-valparaiso/',
    coverType: 'recycle',
    questions: [
      {
        question: '¿Qué desafío motivó las seis propuestas de gestión de residuos en Valparaíso?',
        options: [
          'El cierre proyectado de rellenos sanitarios hacia 2028',
          'La falta de camiones de transporte marítimo',
          'El exceso de plantas de compostaje comunales',
          'La prohibición total de envases de vidrio',
        ],
        correct: 0,
      },
      {
        question: '¿De dónde provienen los residuos orgánicos que se propone valorizar?',
        options: [
          'De talleres mecánicos y construcción',
          'Únicamente de puertos y astilleros',
          'De ferias libres y podas municipales',
          'De residuos hospitalarios',
        ],
        correct: 2,
      },
      {
        question: '¿Qué nuevos puntos de recepción se busca habilitar en línea con la Ley REP?',
        options: [
          'De escombros y neumáticos mineros',
          'De textiles y aparatos eléctricos y electrónicos (RAEE)',
          'Solo de botellas de vidrio transparente',
          'De madera tratada y pinturas',
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 'humedales',
    category: 'Biodiversidad costera',
    readTime: '3 min',
    shortTitle: 'Humedales urbanos',
    title: 'Humedales: los “riñones del planeta” que protegen la costa de Valparaíso',
    summary:
      'Estos ecosistemas filtran contaminantes, amortiguan inundaciones y refugian aves migratorias en el litoral.',
    content: [
      'Los humedales costeros y urbanos son conocidos como los “riñones del planeta” porque filtran contaminantes, regulan el ciclo del agua y amortiguan inundaciones y marejadas.',
      'En la Región de Valparaíso albergan peces, anfibios y aves migratorias, pero enfrentan amenazas por la sequía, la contaminación y la expansión inmobiliaria, por lo que están resguardados bajo la Ley de Humedales Urbanos (N° 21.202).',
    ],
    url: 'https://www.mhnv.gob.cl/noticias/humedales-conocimiento-y-vida-patrimonio-natural-desde-la-inteligencia-ambiental',
    coverType: 'wetland',
    questions: [
      {
        question: '¿Por qué se conoce a los humedales como los “riñones del planeta”?',
        options: [
          'Porque tienen forma ovalada vista desde el aire',
          'Porque filtran contaminantes y regulan el ciclo del agua',
          'Porque almacenan agua salada para consumo humano',
          'Porque impiden la llegada de aves migratorias',
        ],
        correct: 1,
      },
      {
        question: '¿Qué ley protege actualmente a los humedales urbanos en Chile?',
        options: [
          'La Ley N° 21.202',
          'La Ley de Pesca Industrial',
          'El Código de Minería',
          'La Ley de Tránsito Costero',
        ],
        correct: 0,
      },
      {
        question: '¿Cuál es una amenaza directa para los humedales de Valparaíso según el artículo?',
        options: [
          'El exceso de nieve en la costa',
          'La presencia de aves migratorias',
          'La sequía, contaminación y expansión inmobiliaria',
          'La reforestación con flora nativa',
        ],
        correct: 2,
      },
    ],
  },
]

export const defaultTriviaQuestions: TriviaQuestion[] = [
  {
    question: '¿Qué aves son típicas de la costa de Valparaíso?',
    options: [
      'Cóndor, ñandú y flamenco',
      'Gaviota, pelícano, yeco y pingüino de Humboldt',
      'Carpintero negro, tiuque y loro tricahue',
      'Cisne, garza y águila real',
    ],
    correct: 1,
  },
  {
    question: '¿Por qué se le dice “Plan” al centro de Valparaíso?',
    options: [
      'Porque sus calles forman un plano perfecto',
      'Por el antiguo Plan de Navegación del puerto',
      'Por el plan de reconstrucción posterior al terremoto de 1960',
      'Porque fue diseñado por urbanistas franceses',
    ],
    correct: 2,
  },
  {
    question: '¿Con qué fuente de agua se abastece Valparaíso?',
    options: ['Río Aconcagua', 'Río Maipo', 'Lago Peñuelas únicamente', 'Río Mapocho'],
    correct: 0,
  },
  {
    question: '¿Cuál es el ascensor funcional más antiguo?',
    options: [
      'Ascensor Artillería, inaugurado en 1920',
      'Ascensor Polanco, inaugurado en 1850',
      'Ascensor Barón, inaugurado en 1940',
      'Ascensor Concepción, inaugurado en 1883',
    ],
    correct: 3,
  },
  {
    question: 'Tengo cuatro patas, vivo en el bosque y soy el más pequeño de los ciervos en extinción. ¿Quién soy?',
    options: ['Pudú', 'Huemul', 'Zorro culpeo', 'Guanaco'],
    correct: 0,
  },
]