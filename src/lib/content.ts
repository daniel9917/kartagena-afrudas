export const BRAND = {
  name: "Kartagena Afrudas",
  whatsappNumber: "3003230109",
  whatsappInternational: "573003230109",
  instagram: {
    label: "@Kartagenaafrudas",
    href: "https://www.instagram.com/kartagenaafrudas/",
  },
  tiktok: {
    // Etiqueta legacy solicitada; el enlace apunta al perfil confirmado.
    label: "Kartagena_afrudas",
    href: "https://www.tiktok.com/@kartagena_afrudas?lang=en",
  },
} as const;

export const NAV_LINKS = [
  { label: "Inicio", href: "/" },
  { label: "Línea Creación", href: "/linea-creacion" },
  { label: "Línea Cuidado", href: "/linea-cuidado" },
  { label: "Memoria y Raíz", href: "/memoria-y-raiz" },
  { label: "Nosotrxs", href: "/nosotrxs" },
  { label: "Contacto", href: "/contacto" },
] as const;

export const HERO = {
  // title: "Espacio vivo, afrocentrado y diverso.",
  // subtitle:
    // "Kartagena Afrudas es un estilo de vida afrocentrado; somos un espacio vivo que reivindica y reconoce la diversidad de las experiencias y vivencias negras. Reconocemos lx cuerpx negrx como territorio que merece cuidado y respeto.",
  title: "Cuidado que empieza en la raíz.",
  subtitle:
    "Resguardamos memoria y ancestralidad. Llevamos el lenguaje de las trenzas al tejido, al bordado y a la moda.",
  primaryCta: { label: "Explorar Línea Creación", href: "/linea-creacion" },
  secondaryCta: { label: "Descubrir Línea Cuidado", href: "/linea-cuidado" },
} as const;

export type LineKey = "creacion" | "cuidado";

export const LINES: Record<
  LineKey,
  {
    title: string;
    tagline: string;
    description: string;
    categories: readonly string[];
    cta: string;
    href: string;
    pattern: string;
  }
> = {
  creacion: {
    title: "Línea Creación",
    tagline: "Comparte, Crea, Aprende.",
    description:
      "Piezas hechas a mano que transforman la memoria trenzada en diseño cotidiano y textil.",
    categories: [
      "Bolsos y Mochilas",
      "Ropa Tejida",
      "Accesorios",
      "Turbantes",
      "Piezas decorativas",
      "Crochet y Macramé",
    ],
    cta: "Ver Línea Creación",
    href: "/linea-creacion",
    pattern: "/assets/patterns/pattern-creacion.svg",
  },
  cuidado: {
    title: "Línea Cuidado",
    tagline: "Cuidado capilar, bienestar y conexión con tus raíces.",
    description:
      "Rituales, técnicas y saberes dedicados a nutrir el cabello, honrar la identidad y cultivar el autocuidado.",
    categories: [
      "Cuidado capilar",
      "Trenzas y peinados",
      "Hidrataciones",
      "Productos naturales",
      "Autocuidados",
      "Asesorías y talleres",
    ],
    cta: "Ver Línea Cuidado",
    href: "/linea-cuidado",
    pattern: "/assets/patterns/pattern-cuidado.svg",
  },
} as const;

export const MANIFESTO = {
  heading: "Resguardamos Memoria y Ancestralidad",
  body: "En Kartagena Afrudas entendemos cada trenza, cada puntada y cada ritual como un archivo vivo. Llevamos el lenguaje de las trenzas al tejido, al bordado y a la moda, uniendo oficio artesanal y cuidado capilar para celebrar la raíz, el territorio y la autonomía de quienes crean y habitan su propio cuerpo.",
  quote: "cada trenza, cada puntada y cada ritual como un archivo vivo.",
  mision: "Kartagena Afrudas busca crear espacios, experiencias y productos que reconozcan, celebren y fortalezcan las vivencias afrocentradas a través del cuidado, el arte, el tejido, el trenzado, los saberes, la memoria y la creación colectiva. Un espacio vivo donde puedas sentirte segurx, reconocidx y conectadx contigo mismx y con tus raíces.",
  misionHeading: "Misión",
  misionEyebrow: "Propósito"
} as const;

export type Person = {
  name: string;
  role: string;
  aboutMe: string;
  portrait: string | null;
};

export const NOSOTRXS: {
  title: string;
  eyebrow: string;
  intro: string;
  poemaEyebrow: string;
  poemaHeading: string;
  poemaIntro: string;
  poemaCaption: string;
  personasEyebrow: string;
  personasHeading: string;
  personasIntro: string;
  equipo: readonly Person[];
  poemLines: readonly string[];
} = {
  title: "Nosotrxs",
  eyebrow: "Kartagena Afrudas",
  intro:
    "Somos manos, memoria, cuidado, tejido... Somos risas, creatividad, esfuerzo, preguntas... Somos aprendizajes, enseñanzas, historias, compartires...",
  poemaEyebrow: "**********************************",
  poemaHeading: "Miradas que se reconocen.",
  poemaIntro: "_-**_-**_-**_-**<< - * - >> **-_**-_**-_**-__-**_-**_-**_-**<< - * - >> **-_**-_**-_**-__-**_-**_-**_-**<< - * - >> **-_**-_**-_**-__-**_-**_-**_-**<< - * - >> **-_**-_**-_**-__-**_-**_-**_-**<< - * - >> **-_**-_**-_**-__-**_-**_-**_-**<< - * - >> **-_**-_**-_**-__-**_-**_-**_-**<< - * - >> **-_**-_**-_**-_",
  poemaCaption: "Kartagena Afrudas",
  personasEyebrow: "Quienes conforman",
  personasHeading: "Manos que sostienen la raíz.",
  personasIntro:
    "Conoce a lxs personas que trenzamos, tejemos, cuidamos y compartimos saberes.",
  equipo: [
    {
      name: "Andre - Lula",
      role: "Trenzado y cuidado capilar",
      aboutMe:
        "Acompaña cada sesión con escucha, paciencia y saberes heredados. Su trabajo une el cuidado del cabello con la memoria de cada trenza.",
      portrait: null,
    },
    {
      name: "Juanx",
      role: "Tejido y bordado",
      aboutMe:
        "Convierte hilo, lana y tela en piezas que guardan historias. Cada puntada es una forma de recordar y de crear comunidad.",
      portrait: null,
    },
    {
      name: "Rafaela",
      role: "Diseño y piezas textiles",
      aboutMe:
        "Diseña objetos cotidianos con formas, colores y texturas que dialogan con la raíz. Busca que lo hecho a mano tenga un lugar en la vida diaria.",
      portrait: null,
    },
    {
      name: "Yesenia",
      role: "Acompañamiento y talleres",
      aboutMe:
        "Comparte conocimientos con cercanía y crea espacios donde cada persona pueda aprender, preguntar y crear con confianza.",
      portrait: null,
    },
  ],
  poemLines: [
    "Mira lo que somos.",
    "Mira lo que sabemos.",
    "Mira lo que creamos.",
    "Mira nuestra belleza.",
    "Mira nuestras historias.",
    "Mira nuestras manos.",
    "Mira nuestros cabellos.",
    "Mira nuestra memoria.",
  ],
} as const;

export const STEPS = [
  {
    title: "Elige tu pieza o servicio",
    body: "Explora Línea Creación o Línea Cuidado y encuentra lo que resuena contigo.",
  },
  {
    title: "Escríbenos o agenda",
    body: "Coordina detalles, medidas, disponibilidad o citas directamente por WhatsApp.",
  },
  {
    title: "Recibe o vive la experiencia",
    body: "Disfruta creaciones hechas con dedicación o sesiones pensadas para tu bienestar.",
  },
] as const;

export const FOOTER = {
  brandLine:
    "Kartagena Afrudas — Cuidado que empieza en la raíz. Resguardamos memoria y ancestralidad.",
  note: "Envíos, reservas y consultas personalizadas por canal directo.",
} as const;

export const WA_MESSAGES = {
  general: "Hola Kartagena Afrudas, quisiera más información.",
  product: (name: string) => `Hola Kartagena Afrudas, me interesa: ${name}. ¿Podrían contarme más detalles?`,
  service: (name: string) => `Hola Kartagena Afrudas, me gustaría agendar: ${name}.`,
  contact: (name: string, interest: string, message: string) =>
    `Hola Kartagena Afrudas. Mi nombre es ${name}. Me interesa ${interest}. ${message}`,
} as const;
