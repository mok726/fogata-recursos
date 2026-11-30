# Fichas ocultas

Una ficha puede estar en `main` sin verse en el sitio. Sirve para las que
esperan el permiso del titular o la revisión final, en lugar de dejarlas
en un PR en borrador.

## Cómo se oculta

En el front matter:

```yaml
estado: oculta
```

Sin el campo (o con `estado: publicada`) la ficha se publica normalmente.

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
  «[NO PUBLICADA]». Si tiene `license.pending`, el aviso dice que espera
  el permiso del titular.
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

Borrar `estado: oculta` (o cambiarlo a `publicada`), subir `version` según
la regla de siempre y mergear. Pasa a `/activities/<slug>/` y aparece en
todo el sitio.
