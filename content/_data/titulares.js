// Titulares a los que les pedimos permiso para publicar fichas.
// Cada ficha oculta que espera un permiso lleva en el front matter
//   titular_pendiente: [id, ...]
// con uno o más ids de esta lista. Con eso se arma una página por
// titular en /revision/titular/<id>-<clave>/ con sus fichas, para
// pasarle un solo enlace (ver licencias/fichas-ocultas.md).
//
//   nombre: cómo se lo nombra en la página.
//   idioma: "en" agrega un párrafo en inglés arriba de la lista.
//   clave:  pisa la clave del enlace si alguna vez circuló de más.
//   insignias: ids de colecciones (badges.js) que son un programa o campaña
//     propia del titular; la página pide permiso para usar el logo real de
//     cada programa o campaña (nunca el de la organización).
//   logosProvisorios: true si esas colecciones usan hoy un logo propio del
//     sitio (inventado, sin parecido al de la campaña): la página no lo
//     muestra ni pide permiso por él, solo por el logo real de la campaña.
module.exports = [
  { id: "fao", nombre: "Organización de las Naciones Unidas para la Alimentación y la Agricultura (FAO)", idioma: "en",
    insignias: ["agricultura", "bosques", "genero", "nutricion", "agua", "sacc", "cambioclimatico", "gobernanza", "restauracion", "saludmental", "oceano", "rrd", "biodiversidad", "energia", "desperdicio", "hambre", "suelos", "polinizadores", "ciudadesverdes", "plastics"] },
  { id: "saac", nombre: "Scouts de Argentina", insignias: ["mundomejor", "gosolar"] },
  { id: "omms", nombre: "Organización Mundial del Movimiento Scout (OMMS)", idioma: "en",
    insignias: ["cfn", "dialogopaz", "interreligioso", "mensajerospaz", "impactinnovators", "mindbuilders", "eqaccion"] },
  { id: "region-interamericana", nombre: "Organización Mundial del Movimiento Scout – Región Interamericana", insignias: ["reme"], logosProvisorios: true },
  { id: "agsch", nombre: "Asociación de Guías y Scouts de Chile (AGSCh)", insignias: ["agsch"], logosProvisorios: true },
  { id: "rrhh-coyoacan", nombre: "Comisión de Recursos Humanos de Coyoacán (fichas REME)" },
  { id: "wagggs", nombre: "Asociación Mundial de las Guías Scouts (AMGS / WAGGGS)", idioma: "en", logosProvisorios: true,
    insignias: ["todasporelplaneta", "diadelpensamiento", "generoyliderazgo", "preparadosparalavida", "surfsmart", "girlpowerednutrition", "libredeseryo", "aineedsher"] },
  { id: "economistas-sin-fronteras", nombre: "Economistas sin Fronteras (EsF)" },
  { id: "kaiciid", nombre: "KAICIID (Centro Internacional para el Diálogo)", idioma: "en", insignias: ["dialogopaz", "interreligioso"] },
  { id: "editorial-ccs", nombre: "Editorial CCS" },
  { id: "junta-andalucia", nombre: "Junta de Andalucía (Consejería de Educación)" },
  { id: "pastoral-la-salle", nombre: "Pastoral de La Salle" },
  { id: "pedro-pablo-sacristan", nombre: "Pedro Pablo Sacristán" },
  { id: "editorial-cepe", nombre: "Editorial CEPE" },
  { id: "edualter", nombre: "Edualter" },
  { id: "apdh", nombre: "Asociación Pro Derechos Humanos de España (APDH)" },
  { id: "petra", nombre: "Asociación educativa PETRA" },
  { id: "editorial-popular", nombre: "Editorial Popular / Colectivo Amani" },
  { id: "valores-com-mx", nombre: "valores.com.mx" },
  { id: "ceneam", nombre: "Ministerio para la Transición Ecológica de España (CENEAM)" },
  { id: "setem", nombre: "Setem" },
  { id: "setem-catalunya", nombre: "Setem Catalunya" },
  { id: "los-libros-de-la-catarata", nombre: "Los Libros de la Catarata" },
  { id: "hegoa", nombre: "Hegoa" },
  { id: "pedro-saez", nombre: "Pedro Sáez" },
  { id: "ediciones-morata", nombre: "Ediciones Morata" },
  { id: "christian-aid", nombre: "Christian Aid", idioma: "en" },
  { id: "new-society", nombre: "New Society Publishers", idioma: "en" },
  { id: "danone-upc", nombre: "Danone / UPC" },
  { id: "gerza", nombre: "Gerza" },
  { id: "msc", nombre: "Movimiento Scout Católico (MSC)" },
  { id: "escuela-animacion-madrid", nombre: "Escuela de Animación y Educación Juvenil (Comunidad de Madrid)" },
  { id: "dds", nombre: "Guías y Scouts de Dinamarca (Spejderne / The Guides and Scouts of Denmark)", idioma: "en", insignias: ["construirmundomejor"], logosProvisorios: true },
  { id: "scouts-sudafrica", nombre: "Scouts South Africa", idioma: "en" },
  { id: "revision-islam", nombre: "Revisión de contenido sobre el islam", nota: "Fichas que mencionan el islam y esperan la revisión de alguien que lo conozca, para no cometer errores que puedan malinterpretarse." },
  { id: "hesperian", nombre: "Hesperian Health Guides («Donde no hay doctor»)", idioma: "en" },
  { id: "revision-primeros-auxilios", nombre: "Revisión de primeros auxilios", nota: "Fichas de primeros auxilios que esperan la revisión de alguien con formación en el tema antes de publicarse." }
];
