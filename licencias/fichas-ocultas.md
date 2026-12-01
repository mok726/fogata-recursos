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

## Cuidado

- Oculta no es privada: el repositorio es público y el texto se puede leer
  ahí. Sólo se evita que el sitio la muestre y que los buscadores la
  indexen.
- Otras fichas no deben enlazar a una oculta (el enlace `/activities/...`
  da 404 hasta que se publique).

## Para publicarla

Borrar `estado: oculta` y `motivo_estado`, subir `version` según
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
- Técnica Scout, sección I (primeros auxilios, `tecnicascout-I01`…`I09`):
  agregar la sección:
  `I: { title: "Primeros Auxilios: Qué Hacer", description: "Evaluación inicial, hemorragias, calor y frío, atragantamiento, quemaduras, infarto y ACV, golpes en la cabeza, columna, esguinces y fracturas. Se practican con un instructor con formación reconocida; no reemplazan un curso." }`
- Material «El Llanto de la Pachamama» (`content/material/el-llanto-de-la-pachamama.md`):
  al publicar «No Llores, Pachamama», volver a enlazarla en `educator_note`
  (`<a href=\"../../activities/no-llores-pachamama/\">No Llores, Pachamama</a>`)
  y sacar «(todavía sin publicar)».
