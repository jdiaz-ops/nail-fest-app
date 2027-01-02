import { emptyAgendaRow, type AgendaRow, type LandingBlock } from "@/lib/landingBlocks/types";

// «Usar la plantilla de Manicuristas Imparables» (EventForm.tsx's button, gone
// since 2026-10-30 → /api/admin/events/[id]/plantilla-imparables, 2026-10-26): the page of the
// approved boceto, as ordinary blocks the team edits like any other event's —
// the cover's group photo, the hook, the 8 speakers, the panel, the host, the
// program (one day since 2026-10-29), the 3 results, what the ticket includes, who it is for,
// the prices with the guarantee, the doubts, the questions and the sponsors
// (hidden until there are logos). Plus the event's own lines
// (tagline, closing, button and the line under the cover's countdown) and
// its three price stages as ticket types. The panelists aren't confirmed yet: no one made up, each
// card says «Por anunciar» (IMPARABLES_PANELISTS); the speakers' photos are
// their Instagram profile pictures (public/imparables/), to be replaced by
// better ones from the editor.

const PHOTO = (name: string) => `/imparables/${name}.jpg`;
// The host's card (the team's text, 2026-10-26, may still be adjusted).
const HOST = {
  name: "Heidy Aristizábal",
  handle: "@hlacosedora",
  bio: "Empezó haciendo uñas en un puesto alquilado. Hoy es cofundadora de H La Cosedora, Nail Fest, Guerra de Pinceles, MEU (Mujeres Empresarias Unidas) y Manicuristas Imparables. Tiene un récord Guinness y pasó por Shark Tank. Más de 10 años impulsando a la comunidad de uñas.",
  photo: PHOTO("heidy"),
};

// Each speaker's texts in one place (the team's update, 2026-10-26): the line
// on her card (`tag`, all of about the same length, so the cards keep their
// proportions), her talk's title (`talk`), which the program shows under her
// name, and the talk's subtitle (`subtitle`, the program row's «Nota extra»).
// In the order of the cards. The team edits them later in «Contenido».
interface ImparablesSpeaker {
  name: string;
  handle: string;
  tag: string;
  talk: string;
  subtitle: string;
  photoUrl: string;
}

export const IMPARABLES_SPEAKERS: ImparablesSpeaker[] = [
  {
    name: "Cristina Sierra",
    handle: "@cris_sierra17",
    tag: "Fundadora de Cristina Sierra Nail Experts: 10 sedes y más de un millón de seguidores. Una historia de resiliencia y superación.",
    talk: "Lo que no te rompe te hace imparable",
    subtitle: "La historia detrás de 10 sedes: resiliencia para levantarse de lo más duro.",
    photoUrl: PHOTO("cris"),
  },
  {
    name: "Jimena Montalban",
    handle: "@jimenanails",
    tag: "La manicurista que se convirtió en empresaria. Fundadora de JimenaNails, 10 años construyendo su marca y a sí misma.",
    talk: "Lo que nadie te cuenta de crecer",
    subtitle: "Las decisiones y los riesgos que la llevaron de la mesa de manicure a una marca internacional.",
    photoUrl: PHOTO("jimena"),
  },
  {
    name: "Paula Chacón",
    handle: "@soypauc_tuprofe",
    tag: "Empezó en una mesa de manicure. Hoy es CEO de El Imperio de las Uñas: 7 spas en Bogotá, academia propia y un negocio que factura miles de millones al año.",
    talk: "Créete el cuento: cobra lo que vales y deja de hacerlo todo sola",
    subtitle: "Los miedos que tuvo que vencer y retos que superar: cobrar sin culpa, delegar y armar un equipo.",
    photoUrl: PHOTO("pau"),
  },
  {
    name: "Alejandro Salinas",
    handle: "@salinas.beautybusiness",
    tag: "Asesor de negocios de belleza con la certificación IA for Business de IE University Madrid. Más de 300 cursos presenciales en 11 países y más de 500 capacitaciones en línea. Te enseña a usar la inteligencia artificial en tu negocio de uñas.",
    // His talk as the team approved it (2027-01-02): IA, in the slot Oskar had.
    talk: "Inteligencia artificial para tu negocio de uñas: responde, vende y organízate en la mitad del tiempo",
    subtitle: "Herramientas y prompts listos para usar desde mañana.",
    photoUrl: PHOTO("salinas"),
  },
  {
    name: "Juan Tenorio",
    handle: "@don.juantenorio",
    tag: "No habla de teoría: habla de lo que hizo. Primero construyó su propia cadena de 5 barberías en Bogotá. Luego le enseñó su método a 500+ salones y barberías que hoy son rentables.",
    talk: "Clientas que vuelven: cómo hacer que te elijan, regresen y te recomienden",
    subtitle: "Servicio y experiencia para que cada clienta gaste más en cada visita.",
    photoUrl: PHOTO("juan"),
  },
  {
    name: "Naomi Hernandez",
    handle: "@naomihdezk",
    tag: "Manicurista, educadora y empresaria digital. Enseña a crecer tu negocio de uñas con marketing y a crear nuevas fuentes de ingreso, y la siguen más de 12 mil manicuristas.",
    // Her talk as the team approved it (2027-01-02, first for The Luna Nails; Naomi took her place and kept the idea), in the
    // slot Karen had. No photo yet: her card shows her initials.
    talk: "Sin pena: conviértete en la influencer de tu propio negocio",
    subtitle: "Habla de tu negocio, muéstralo y recomiéndalo: cómo pasar de la pena a la visibilidad.",
    photoUrl: "",
  },
  {
    name: "Fabi Pinillo Martínez",
    handle: "@fabiversatill",
    tag: "Sabe lo frustrante que es hacer uñas bien y aun así no avanzar. Lleva más de 6 años sacando manicuristas de ahí: más de 400 certificadas que hoy viven de su talento. Su regla es simple: la técnica ya no es suficiente, hay que saber llenar la agenda.",
    talk: "De seguidora a clienta: el sistema para llenar tu agenda",
    subtitle: "Del primer mensaje a la cita confirmada: qué publicar y cómo responder.",
    photoUrl: PHOTO("fabi"),
  },
  {
    name: "Diana",
    handle: "@finanzas_cond",
    tag: "Creadora de contenido de finanzas para manicuristas, con más de 32 mil seguidoras. Enseña a calcular precios y a organizar el dinero del negocio con plantillas y una calculadora de precios.",
    // Her talk as the team approved it (2027-01-02), in the slot Alejandro had. No photo yet: her card shows her initial.
    talk: "Glow up financiero para manicuristas: organiza tu dinero desde hoy",
    subtitle: "Cuánto cobrar, cuánto gastas y cuánto te queda: un método sencillo para ordenar tu dinero desde hoy.",
    photoUrl: "",
  },
];

// The panel's four guests (the team's update, 2026-10-26): Maria Carolina
// (Maris) is the one who started over from scratch; the other three aren't
// confirmed yet, so no one is made up — each of their cards shows a
// silhouette, «Por anunciar» and the story she brings (`story`, the card's
// line). Once one is confirmed, her name, Instagram, photo and line go here
// (or in the event's «Contenido») and her card shows them instead.
interface ImparablesPanelist {
  name: string;
  handle: string;
  photoUrl: string;
  story: string;
}

export const IMPARABLES_PANELISTS: ImparablesPanelist[] = [
  { name: "", handle: "", photoUrl: "", story: "La que dejó de cobrar barato" },
  { name: "", handle: "", photoUrl: "", story: "La que pasó de su casa a su propio local" },
  { name: "", handle: "", photoUrl: "", story: "La que salió de deudas y ordenó su plata" },
  {
    name: "Maria Carolina Sebastia Sandoval",
    handle: "@maris_nails_oficial",
    photoUrl: PHOTO("maris"),
    story: "De migrar de Venezuela a Chile y volver a empezar desde cero, a formar a las futuras educadoras del país.",
  },
];
const PANEL_TONES = ["pink", "teal", "peach", "pink"] as const;

const session = (chip: string, fields: Partial<AgendaRow>): AgendaRow => ({ ...emptyAgendaRow("session"), chip, ...fields });
const day = (chip: string, topic: string, text: string, takeaway: string): AgendaRow => ({ ...emptyAgendaRow("day"), chip, topic, text, takeaway });
const pause = (chip: string) => session(chip, { topic: "Pausa activa" });
const speaker = (chip: string, name: string, label = "") => {
  const s = IMPARABLES_SPEAKERS.find((sp) => sp.name === name);
  return session(chip, { instructor: name, topic: s?.talk ?? "", text: s?.subtitle ?? "", photoUrl: s?.photoUrl ?? "", label });
};

// The cover's group photo: the speakers and Heidy, cut out of their photos (2026-10-26).
export const IMPARABLES_GROUP_PHOTO = "/imparables/grupo.webp";
const withHost = (chip: string, topic: string, text: string) => session(chip, { topic, text, photoUrl: HOST.photo });

// The refund policy in short lines (the answer keeps its line breaks on the page).
export const IMPARABLES_REFUND = [
  "Sí, en estos casos:",
  "• Garantía de 30 minutos: si en la primera media hora sientes que no es para ti, te devolvemos el 100%.",
  "• Si te arrepientes dentro de los 5 días hábiles siguientes a tu compra, también te devolvemos el 100%, siempre que el congreso no haya empezado.",
  "• Si Nail Fest cambia la fecha o cancela el congreso, tú eliges: te devolvemos todo o usas tu boleta en la nueva fecha.",
  "Fuera de estos casos no hacemos devoluciones, pero puedes pasarle tu boleta a otra persona escribiéndonos hasta el 9 de julio, y si no puedes verlo en vivo tienes la repetición por 30 días.",
  "Para pedirlo, escríbenos por WhatsApp con el correo de tu compra; el dinero vuelve por el mismo medio de pago en máximo 30 días.",
].join("\n");

export const IMPARABLES_BLOCKS: LandingBlock[] = [
  // La foto grupal de la portada: la imagen antes del primer título; su
  // leyenda dice quiénes están, para quien no la ve.
  { type: "image", url: IMPARABLES_GROUP_PHOTO, caption: "Jimena Montalban, Paula Chacón, Cristina Sierra, Alejandro Salinas, Fabi Pinillo Martínez, Juan Tenorio, Oskar Garzón, Maria Carolina Sebastia Sandoval y Heidy Aristizábal" },

  // El gancho
  {
    type: "heading",
    eyebrow: "Por qué ahora",
    title: "La técnica ya no es suficiente.",
    intro: "Haces uñas hermosas. Pero cobrar lo que vales, llenar tu agenda y hacer crecer tu negocio no te lo enseñó nadie.",
    // Hidden at the team's request (2026-10-26): kept in the editor, off the page.
    hidden: true,
  },
  { type: "card", eyebrow: "Ellas empezaron donde tú estás hoy:", title: "en una mesa de manicure.", html: "", icon: "none", tone: "pink", imageUrl: "", hidden: true },

  // Lo que tienen en común: justo debajo de la portada, en sus colores, y
  // «Nadie nace imparable. Se hace.» como su cierre (2026-10-29)
  { type: "heading", eyebrow: "", title: "¿Qué tienen en común todos los conferencistas de Manicuristas Imparables?", intro: "" },
  {
    type: "text",
    html: "<p>Ninguno empezó arriba. Mesa alquilada, precios bajos, tres clientas, mil dudas. Lo único que tenían era una decisión: <strong>dejar de pensar en pequeño</strong>.</p><p>Hoy tienen marcas, sedes y academias. Y vienen a contarte cómo lo hicieron y a darte las estrategias y herramientas para que tú también lo logres.</p>",
  },

  // Speakers, el panel y la maestra de ceremonias: sin título, las tarjetas
  // directo bajo «¿Qué tienen en común…?» (2026-10-29)
  { type: "heading", eyebrow: "", title: "", intro: "" },
  { type: "people", items: IMPARABLES_SPEAKERS.map(({ name, handle, tag, photoUrl }) => ({ name, handle, tag, photoUrl, tone: "pink" as const })) },
  {
    type: "card",
    eyebrow: "Panel · 9:20 a. m.",
    title: "El día que decidí cambiar",
    html: "<p>Cuatro manicuristas cuentan la decisión que transformó su negocio y su vida.</p><p><em>Su antes, el momento del quiebre, su después y el consejo que te darían hoy.</em></p>",
    icon: "none",
    tone: "pink",
    imageUrl: "",
  },
  {
    type: "people",
    items: IMPARABLES_PANELISTS.map((p, i) => ({ name: p.name, handle: p.handle, tag: p.story, photoUrl: p.photoUrl, tone: PANEL_TONES[i % PANEL_TONES.length]! })),
  },
  {
    type: "card",
    eyebrow: "Maestra de ceremonias",
    title: HOST.name,
    html: `<p>${HOST.handle}</p><p>${HOST.bio}</p>`,
    icon: "none",
    tone: "pink",
    imageUrl: HOST.photo,
  },

  // La agenda, un solo día (2026-10-29): en la mañana, las historias (desde
  // las 8:00 a. m.); en la tarde, el plan en cinco pasos (desde la 1:45 p. m.),
  // cada charla con su paso. Solo la hora en que empieza cada una; sin línea
  // bajo «Agenda» ni subtítulo bajo cada parte.
  { type: "heading", eyebrow: "Agenda", title: "", intro: "" },
  {
    type: "agenda",
    rows: [
      // Each part says only when it starts: no title nor subtitle (the team, 2026-10-29).
      day("Mañana", "", "8:00 a. m. a 1:45 p. m.", ""),
      withHost("8:00 a. m.", "Bienvenida", "Con Heidy Aristizábal, maestra de ceremonias"),
      speaker("8:15 a. m.", "Jimena Montalban"),
      // Its line names Maris its own way, the cards count the rest. No star talk (the team, 2026-10-29).
      session("9:20 a. m.", {
        topic: "Panel «El día que decidí cambiar»",
        instructor: "Maris",
        handles: "@maris_nails_oficial",
        photoUrl: PHOTO("maris"),
        text: "desde Chile",
      }),
      pause("10:20 a. m."),
      speaker("10:35 a. m.", "Paula Chacón"),
      speaker("11:40 a. m.", "Cristina Sierra"),
      session("12:40 p. m.", { topic: "1 hora de almuerzo", text: "De 12:40 a 1:45 p. m." }),
      day("Tarde", "", "1:45 p. m. a 7:00 p. m.", ""),
      // No tag on the talks (the team, 2026-10-29).
      speaker("1:45 p. m.", "Diana"),
      speaker("2:50 p. m.", "Naomi Hernandez"),
      pause("3:50 p. m."),
      speaker("4:05 p. m.", "Fabi Pinillo Martínez"),
      speaker("5:10 p. m.", "Juan Tenorio"),
      speaker("6:15 p. m.", "Alejandro Salinas"),
      withHost("6:45 p. m.", "Cierre y sorteo", "Con Heidy Aristizábal"),
    ],
  },

  // Los 3 resultados, en tarjetas que se deslizan: después de la agenda
  { type: "heading", eyebrow: "Resultados", title: "Lo que vas a resolver en un solo día", intro: "", hidden: true },
  {
    type: "slides",
    style: "results",
    hidden: true,
    items: [
      {
        tag: "Más clientas",
        title: "Llena tu agenda sin depender del voz a voz",
        text: "Contenido que atrae, una marca con tu sello y clientas que vuelven y te recomiendan.",
        noteLabel: "Sales sabiendo",
        note: "qué publicar primero.",
        who: "Naomi Hernandez, Fabi Pinillo Martínez y Juan Tenorio",
        icon: "none",
      },
      {
        tag: "Más ganancia",
        title: "Cobra lo que vales, sin culpa",
        text: "Cuánto cobrar, cuánto ahorrar y cómo hablar de plata con tus clientas.",
        noteLabel: "Sales sabiendo",
        note: "cuánto debe dejarte cada servicio.",
        who: "Paula Chacón y Diana",
        icon: "none",
      },
      {
        tag: "Tu negocio",
        title: "De la mesa a dueña de tu marca",
        text: "Pasar de atender sola a tener salón, equipo o academia, y empezar de cero si te toca.",
        noteLabel: "Sales sabiendo",
        note: "cuál es tu primer paso.",
        who: "Jimena Montalban, Cristina Sierra y el panel",
        icon: "none",
      },
    ],
  },

  // Qué incluye
  { type: "heading", eyebrow: "Qué incluye", title: "Todo lo que trae tu boleta", intro: "" },
  {
    type: "points",
    tone: "pink",
    items: [
      { title: "Un día completo en vivo", text: "9 conferencistas y un panel, de 8 a. m. a 7 p. m., desde tu celular." },
      { title: "Vuelve a verlo cuando lo necesites", text: "Las charlas quedan disponibles 30 días." },
      { title: "Tu diploma Imparable 2027", text: "Con tu nombre, para tu salón." },
    ],
  },

  // ¿Es para ti?
  // Hidden at the team's request (2026-10-26): kept in the editor, off the page.
  { type: "heading", eyebrow: "Para quién es", title: "¿Es para ti?", intro: "", hidden: true },
  {
    type: "card",
    eyebrow: "Es para ti si…",
    title: "",
    html:
      "<ul><li>Eres manicurista y quieres dejar de depender solo del voz a voz para conseguir clientas.</li><li>Ya tienes clientas, pero sientes que no cobras lo que vales.</li><li>Sueñas con tener tu propio salón, tu marca o tu academia.</li><li>Estás estudiando y quieres empezar con bases de negocio, no solo de técnica.</li></ul>",
    icon: "none",
    tone: "teal",
    imageUrl: "",
    hidden: true,
  },
  {
    type: "card",
    eyebrow: "No es para ti si…",
    title: "",
    html:
      "<ul><li>Buscas aprender una técnica nueva de uñas: este congreso es de negocio, no de técnica.</li><li>Buscas una fórmula mágica sin poner en práctica nada de lo que aprendas.</li></ul>",
    icon: "none",
    tone: "pink",
    imageUrl: "",
    hidden: true,
  },

  // Tu boleta: las etapas de precio salen de las entradas del evento
  { type: "heading", eyebrow: "Tu boleta", title: "Entre más temprano, menos pagas", intro: "", hidden: true },
  { type: "prices", note: "", hidden: true },
  {
    type: "card",
    eyebrow: "Garantía de 30 minutos",
    title: "Si no es para ti, te devolvemos tu dinero",
    html: "<p>Si en la primera media hora sientes que no es para ti, te devolvemos el 100%.</p>",
    icon: "shield",
    tone: "teal",
    imageUrl: "",
    hidden: true,
  },

  // Las dudas, en su propia voz: una respuesta y una prueba real
  { type: "heading", eyebrow: "", title: "¿Todavía lo estás pensando?", intro: "", hidden: true },
  {
    type: "slides",
    style: "doubts",
    hidden: true,
    items: [
      {
        tag: "",
        title: "No tengo tiempo.",
        text: "Es un solo día, de 8:00 a. m. a 7:00 p. m., desde tu celular.",
        noteLabel: "",
        note: "La repetición por 30 días viene con tu boleta.",
        who: "",
        icon: "clock",
      },
      {
        tag: "",
        title: "Apenas estoy empezando.",
        text: "Es de negocio, no de técnica: te sirve desde tu primera clienta.",
        noteLabel: "",
        note: "",
        who: "Paula Chacón",
        icon: "none",
      },
      {
        tag: "",
        title: "Mi caso es distinto.",
        text: "Hay caminos de todo tipo: independiente, salón, cadena, academia, y empezar de cero en otro país.",
        noteLabel: "",
        note: "",
        who: "Maria Carolina Sebastia Sandoval",
        icon: "none",
      },
    ],
  },
  // Hidden (the team, 2026-10-28), kept as it was.
  {
    type: "slides",
    style: "doubts",
    items: [
      {
        tag: "",
        title: "Ya hice cursos y no me sirvieron.",
        text: "Aquí no hay teoría: te cuentan cómo lo hicieron manicuristas que empezaron donde tú estás.",
        noteLabel: "",
        note: "Garantía de 30 minutos: si en la primera media hora sientes que no es para ti, te devolvemos el 100%.",
        who: "",
        icon: "shield",
      },
    ],
    hidden: true,
  },

  // Preguntas frecuentes
  { type: "heading", eyebrow: "Preguntas frecuentes", title: "Lo que te estás preguntando", intro: "" },
  {
    type: "faq",
    title: "",
    items: [
      {
        question: "¿Cómo me conecto?",
        answer:
          "Con tu enlace personal, que te llega por correo y por WhatsApp; antes de empezar te mandamos recordatorios. Lo ves desde el celular o desde el computador.",
      },
      {
        question: "¿Y si no puedo verlo en vivo?",
        answer: "Las grabaciones de todas las charlas quedan disponibles durante 30 días en nailfest.lat, con tu cuenta, para que las veas cuando puedas.",
      },
      {
        question: "¿Cuál es el horario?",
        answer:
          "Domingo 11 de julio de 2027, de 8:00 a. m. a 6:30 p. m., hora Colombia, con una hora de almuerzo y pausas activas. Si estás en otro país, ajusta la hora a tu zona.",
      },
      {
        question: "¿Sirve si estoy fuera de Colombia?",
        answer:
          "Sí. Es 100% en vivo y en línea, así que lo ves desde cualquier país. Las horas de la agenda están en hora Colombia. Si necesitas ayuda para pagar desde afuera, escríbenos por WhatsApp.",
      },
      {
        question: "¿Cómo pago?",
        answer: "En línea, con Wompi: tarjeta de crédito o débito, PSE o Nequi. Apenas se confirma el pago te llega la confirmación a tu correo.",
      },
      // {{etapas}}: each price stage as its ticket type says (2026-10-29).
      { question: "¿Por qué sube el precio?", answer: "Porque premiamos a las que deciden primero. {{etapas}} El precio nunca baja." },
      { question: "¿Puedo pedir reembolso?", answer: IMPARABLES_REFUND },
    ],
  },
  // Hidden (the team, 2026-10-28), kept as they were.
  {
    type: "faq",
    title: "",
    items: [
      {
        question: "¿Necesito experiencia?",
        answer:
          "No. Es para manicuristas que ya trabajan y quieren crecer, y también para las que están empezando o estudiando. No es un curso de técnica: es de negocio, con precios, clientas, redes y dinero.",
      },
      { question: "¿La boleta incluye IVA?", answer: "Sí. El precio que ves ya incluye el IVA del 19%; no hay cobros adicionales." },
    ],
    hidden: true,
  },

  // Patrocinadores: ocultos hasta que haya logos
  { type: "heading", eyebrow: "Con el apoyo de", title: "Nuestros patrocinadores", intro: "", hidden: true },
  { type: "gallery", layout: "grid", items: [], showFirst: 0, zoom: false, moreLabel: "", hidden: true },
];

/** The event's own lines, set by the template only where the event has none of its own. */
export const IMPARABLES_FIELDS = {
  subtitle: "<p>Mentalidad · Dinero · Marketing</p><p>Empezaron desde abajo, con tus mismos miedos. Hoy tienen el negocio que sueñas.</p><p><strong>Aprende cómo lo hicieron y replica sus estrategias para ganar.</strong></p>",
  closingText: "Nadie nace imparable. Se hace.",
  registerButtonLabel: "Reservar mi cupo",
  // «Texto debajo del botón»: on this cover, under the button with a shield —
  // what makes buying risk-free.
  ctaNote: "Garantía de 30 minutos: si en la primera media hora sientes que no es para ti, te devolvemos el 100%.",
};

/** The price stages, as ticket types (only for an event with none yet), in
 * order (the team, 2026-10-29). Each closes on its date (Bogotá's) or at its
 * cap of paid purchases, whichever comes first, and the next one opens right
 * then; the last, the full price, has no cap (lib/imparables/stages.ts). The
 * first is on sale from the moment the event is published: no waiting list. */
export const IMPARABLES_STAGES: { slug: string; name: string; price: number; cap: number | null; closesAt: string; note: string | null }[] = [
  { slug: "creyente", name: "Etapa Creyente", price: 90_000, cap: 200, closesAt: "2027-04-18T23:59:00-05:00", note: "cierre de Nail Fest Cali" },
  { slug: "decidida", name: "Etapa Decidida", price: 120_000, cap: 300, closesAt: "2027-05-30T23:59:00-05:00", note: null },
  { slug: "full", name: "Precio full", price: 150_000, cap: null, closesAt: "2027-07-11T08:00:00-05:00", note: null },
];
/** How many tickets of each stage can go out at all — not its cap: a number that won't be the limit, to lower once
 * Zoom's capacity is known. */
export const IMPARABLES_STAGE_QUANTITY = 3000;
