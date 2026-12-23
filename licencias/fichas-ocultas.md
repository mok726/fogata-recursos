# Fichas ocultas

Una ficha puede estar en `main` sin verse en el sitio. Sirve para las que
esperan el permiso del titular o la revisión final, en lugar de dejarlas
en un PR en borrador.

## Cómo se oculta

En el front matter:

```yaml
estado: oculta
```

Opcional, el motivo del estado (se muestra en el aviso de la ficha y en
/pendientes/). Sirve también para fichas publicadas: en ese caso la nota
sólo aparece en /pendientes/, no en la ficha.

```yaml
motivo_estado: "Pendiente de aprobación de FAO"
```

Si no hay motivo y la ficha tiene `license.pending`, el aviso dice que
espera el permiso del titular.

Sin `estado` (o con `estado: publicada`) la ficha se publica normalmente.

## Qué pasa con una ficha oculta

- No aparece en listados, insignias, edades, ODS, habilidades ni ningún
  otro índice; tampoco en destacadas, actividad del día, relacionadas,
  feeds, sitemap, contadores ni línea de tiempo.
- No entra al buscador del sitio (Pagefind) y lleva
  `noindex, nofollow, noarchive` para los buscadores de internet.
- No tiene el botón «Guardar en mi mochila».
- Se publica en `/revision/<slug>-<clave>/` (y su versión imprimible en
  `.../print/`). La clave sale del nombre del archivo, así que el enlace
  no cambia entre builds. La dirección `/activities/<slug>/` no existe.
- Muestra arriba un aviso rojo «No publicada · Ficha en revisión» y una
  cinta fija «No publicada»; el título de la pestaña empieza con
  «[NO PUBLICADA]». Debajo va el motivo (`motivo_estado`).
- Se suma al número de «en espera de permiso» de /colaborar/.

## Dónde están los enlaces

En /pendientes/, sección «Fichas ocultas»: título, enlace de revisión y
enlace al archivo. Ese enlace es el que se le pasa al titular para que
revise la ficha antes de dar el OK.

Si un enlace circuló de más, se cambia con `clave_revision: <texto>` en
el front matter.

## Páginas por titular

Cada ficha oculta que espera el OK de alguien lleva, además, el id del
titular (o revisor) en el front matter:

```yaml
titular_pendiente:
  - omms
  - kaiciid
```

Los ids y nombres están en `content/_data/titulares.js` (con `idioma: en`
la página suma un párrafo en inglés). Con eso se arma una página por
titular en `/revision/titular/<id>-<clave>/` con todas sus fichas y sus
enlaces de revisión: es el enlace que se le pasa en el mail. La clave
sale del id; si el enlace circuló de más, se cambia con `clave` en
`titulares.js`. Las páginas llevan `noindex, nofollow`, no están en el
sitemap, el buscador ni los menús, y sólo se enlazan desde /pendientes/
(sección «Páginas de revisión por titular»). Un titular sin fichas (ocultas u opcionales) no
tiene página. Un id que no está en `titulares.js` da un aviso en el build.

**Orden dentro de la página (2026-12-23).** Las fichas no van en una lista
única: se agrupan solas por programa o campaña, que son las colecciones
(la primera de `activity_badges`), en orden alfabético, y dentro de cada
una por sección (la letra de `activity_code`, ej. `agua-B36` → B). Cada
grupo es colapsable (`<details>`: todos arrancan cerrados), hay
un índice con conteos arriba, «Abrir todo / Cerrar todo», y un enlace a la
página pública de la colección (`/colecciones/<id>/`, visible aunque las
fichas sigan ocultas). Si todas son de una sola colección, las secciones
pasan a ser el primer nivel. No hay nada que configurar: una colección o
sección nueva aparece sola. La lógica está en `lib/grupos-titular.js`. Las
direcciones `/revision/titular/<id>-<clave>/` no cambian (ya se mandaron
por mail).

Al publicar una ficha, borrar también `titular_pendiente`.

## Material auxiliar y adaptaciones (no se ocultan)

Criterio de Mariano (2026-12-02): **no** se oculta una ficha porque
use material de terceros que sólo se enlaza o se cita (un cuento, una
película, una canción), ni porque la actividad sea una adaptación que
otro autor hizo a partir de una obra ajena (por ejemplo, ASDE sobre
material de Pastoral de La Salle).

- La licencia es la de la actividad (la del autor de la adaptación, por
  ejemplo ASDE), no la del tercero. Los autores originales se citan en
  `source` («Basada en …») y en `attributions`, pero no son dueños de la
  licencia.
- Si hay material auxiliar, `license.note` lo aclara: pertenece a sus
  autores, no se reproduce por no tener su permiso y sólo se enlaza.
- Sin `estado`, `motivo_estado` ni `license.pending`.
- El titular igual va en el front matter, como permiso opcional (no
  limitante; serviría para reproducir el material directamente):

```yaml
permiso_opcional:
  - pedro-pablo-sacristan
```

  Esas fichas aparecen en la página del titular, en una sección aparte
  («Fichas publicadas que sólo mencionan su material»: aclara que no lo usan, sólo lo referencian o enlazan), y /pendientes/ las cuenta
  como «publicadas (permiso opcional)».

## Contador en las insignias

Cada página de insignia muestra cuántas de sus fichas están ocultas
esperando permiso (`estado: oculta` + `license.pending`), sólo el número
y sin enlazarlas.

## Cuidado

- Oculta no es privada: el repositorio es público y el texto se puede leer
  ahí. Sólo se evita que el sitio la muestre y que los buscadores la
  indexen.
- Otras fichas no deben enlazar a una oculta (el enlace `/activities/...`
  da 404 hasta que se publique).

## Para publicarla

Borrar `estado: oculta`, `motivo_estado` y `titular_pendiente`, subir `version` según
la regla de siempre y mergear. Pasa a `/activities/<slug>/` y aparece en
todo el sitio.

## Cambios pendientes para cuando se publiquen

Al pasar los PRs en espera a fichas ocultas (30/11/2026) quedaron afuera
cambios de `content/_data/badges.js` que describen las fichas como
publicadas. Aplicarlos al publicar:

- OMMS (Diálogo para la Paz, Diálogo Interreligioso, Mensajeros de la Paz,
  Impact Innovators, Mind Builders, EQ in Action): sacar del `summary` de
  la insignia el párrafo «**Sobre las actividades:** … se mantienen ocultas
  hasta recibir el permiso …». En Diálogo Interreligioso, cambiar «cuando
  se publiquen, van a aparecer acá como complementarias» por «por eso
  aparecen acá como complementarias».
- Técnica Scout, sección G: agregar a la descripción «Además, elementos de
  campamento de la patrulla, en fichas propias: banco, silla, mesa comedor
  con bancos, fogón altar, escurridor, despensa, lavamanos de pie, estante
  para mochilas, tendedero, mástil y puesto de residuos.»
- Técnica Scout, sección I (primeros auxilios, `tecnicascout-I01`…`I22`; I10–I14 = RCP, DEA, RCP y atragantamiento en bebés, 23/12/2026; I15–I22 = basadas en «Donde no hay doctor» de Hesperian, esperan además el permiso de Hesperian, 23/12/2026):
  agregar la sección:
  `I: { title: "Primeros Auxilios: Qué Hacer", description: "Evaluación inicial, hemorragias, calor y frío, atragantamiento, quemaduras, infarto y ACV, golpes en la cabeza, columna, esguinces y fracturas, RCP solo con las manos, RCP en chicos y bebés, atragantamiento en bebés, uso del DEA, un mapa de los DEA del barrio, revisión de la cabeza a los pies, heridas, picaduras y mordeduras, alergia grave, shock y convulsiones, lesiones de los ojos, intoxicaciones y descargas eléctricas. Se practican con un instructor con formación reconocida; no reemplazan un curso." }`
- Material «El Llanto de la Pachamama» (`content/material/el-llanto-de-la-pachamama.md`):
  al publicar «No Llores, Pachamama», volver a enlazarla en `educator_note`
  (`<a href=\"../../activities/no-llores-pachamama/\">No Llores, Pachamama</a>`)
  y sacar «(todavía sin publicar)».

- FAO y Scouts de Argentina (01/12/2026): se ocultaron las 765 fichas de
  ediciones FAO sin licencia CC (Agua, Biodiversidad, Bosques, SACC, Cambio
  climático, Nutrición, Océano, Suelos, Hambre), y las 10 de Mundo Mejor
  (las 13 de Go Solar se volvieron a publicar ese mismo día: alcanza con
  el permiso de Solafrica). Al publicarlas, volver a enlazar «Solo Lluvia por el
  Desagüe Pluvial» y «Midiendo el Clima» en la serie «Estación meteorológica
  de patrulla» (pluviómetro, barómetro, termómetro, arco iris, tornado,
  anemómetro, veleta) y «Auditoría personal del agua» en la ecoauditoría.
- Técnica Scout, sección K (pionerismo de Ropes and Poles, `tecnicascout-K16`…`K23`,
  05/12/2026): al publicar esas fichas, agregar a la descripción de la sección K
  «Además, balsas (de cartón y de dos tambores), un portal con reja levadiza,
  un caballete con precintos, una pista de obstáculos para la Manada, un cubo de
  tensegridad, el amarre trébol y un mástil colgante.»

## Publicación semanal y cola

Los lunes a las 9:37 se publican hasta 10 fichas ocultas listas (con
permiso e imagen), alternando colecciones. La lógica está en
`lib/cola-publicacion.js` y la usan las dos cosas: la sección
«Próximas a publicarse» de /pendientes/ (por tanda, con fecha) y
`node scripts/cola-publicacion.js` (`--todas` para ver todas las
tandas, `--aplicar` para publicar la próxima).

Entra a la cola sólo la ficha oculta sin `license.pending`, sin
`titular_pendiente`, SIN `motivo_estado` (cualquier motivo la deja
afuera) y con `image`. Para frenar una ficha de la cola: `frenar: true` o
`frenar: "motivo"` en el front matter. Sigue oculta y aparece en
«Frenadas a mano» hasta que se borre el campo.

## Nombre original y logos en las páginas por titular (2026-12-23)

- Cada ficha muestra «Nombre original» (campo opcional `titulo_original` en la ficha; si falta, se toma del «Texto original completo»: línea `**Title:**`/`**Título:**` o código y nombre de FAO) y «Fuente» con los títulos entre «» resaltados.
- Los titulares con colecciones que son un programa o campaña propia con logo propio llevan `insignias` en `titulares.js`: la página pide permiso para usar el logo real de cada programa o campaña (nunca el de la organización). Con `logosProvisorios: true` (la colección usa un logo propio inventado) no muestra ese logo ni pide permiso por él: pide permiso para usar el logo real de cada campaña. Hoy: WAGGGS, Región Interamericana y Dinamarca.
- Nombre en inglés de cada colección en las páginas por titular: `content/_data/nombresColeccionEn.js` (id → nombre); si falta, solo español.
- Página oficial y logo real (cargado en vivo desde su sitio, sin copiarlo) de cada programa/campaña: `content/_data/paginasProgramas.js`; si falta la página, se usa `oficial.url`.
