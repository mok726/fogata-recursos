# Servicio «Tu experiencia»

Backend mínimo de las acciones anónimas de cada ficha
(`content/_includes/components/tu-experiencia.njk` + `js/experiencia.js`).
Es un Cloudflare Worker con una base D1, en el plan gratis.

El sitio sigue siendo estático: si el servicio no responde, la ficha
funciona igual, lo marcado queda en el navegador y se vuelve a enviar
en la próxima visita a esa ficha.

## Qué guarda

| Dato | Se envía | Se muestra en el sitio |
|---|---|---|
| Yo la hice | sí | contador, desde `site.experiencia.mostrarDesde` (3) |
| Estrellas (1 a 5) | sí | no, por ahora |
| Dificultad real (fácil, media, difícil) | sí | no |
| Funcionó con: edades y cantidad | sí | no |
| Cuánto tardó (minutos) | sí | no |
| Reporte de problema | sí | no |
| Nota privada | **nunca** | solo a quien la escribió |

Sin cuentas, cookies ni IP. Cada navegador tiene un número al azar
(`fogata-anon` en localStorage); el Worker guarda
`sha256(SECRETO | número | ficha | tipo)`, así que el mismo navegador
corrige su respuesta en vez de sumar otra, pero no se pueden unir sus
respuestas entre fichas. El límite diario usa un hash de la IP con una
sal al azar del día, que se borra al día siguiente.

Antiabuso: una respuesta por navegador, ficha y tipo; `LIMITE_DIARIO`
escrituras por conexión y por día (120) y `LIMITE_PROBLEMAS` reportes (6).
Con modo incógnito y otra red se puede votar de nuevo: para un sitio
scout alcanza. Si alguien se pone a inflar números, sumar Turnstile
(abajo).

## Publicarlo (una sola vez)

Hace falta Node 20 o más y la cuenta de Cloudflare donde está la zona
`fogata.com.ar`. Desde esta carpeta:

```sh
npx wrangler login
npx wrangler d1 create fogata-experiencia
# copiar el database_id que muestra a wrangler.toml
npx wrangler d1 execute fogata-experiencia --remote --file=schema.sql
npx wrangler secret put SECRETO        # pegar un texto largo al azar
npx wrangler secret put ADMIN_TOKEN    # otra clave larga, para leer los datos
npx wrangler deploy
```

`wrangler deploy` crea solo el registro DNS de `api.fogata.com.ar`.
Para probar: `curl https://api.fogata.com.ar/v1/ficha/cualquier-ficha`
tiene que devolver `{"hechas":0}`.

Para generar los secretos: `openssl rand -hex 32` (o cualquier
generador de contraseñas).

**Importante:** no cambiar `SECRETO` una vez en uso; si cambia, cada
navegador pasa a contar como nuevo y se duplican las respuestas.

El sitio ya apunta a `https://api.fogata.com.ar` (`content/_data/site.js`,
`experiencia.api`). Para apagar los envíos sin tocar el Worker, dejar
`api: ""`.

## Leer los datos

```sh
FOGATA_ADMIN_TOKEN=... node scripts/experiencia-informe.js            # resumen por ficha + problemas nuevos
FOGATA_ADMIN_TOKEN=... node scripts/experiencia-informe.js --json     # todo en JSON
```

O directo:

```sh
curl -H "Authorization: Bearer $FOGATA_ADMIN_TOKEN" https://api.fogata.com.ar/v1/admin/resumen
curl -H "Authorization: Bearer $FOGATA_ADMIN_TOKEN" "https://api.fogata.com.ar/v1/admin/problemas?estado=nuevo"
# marcar un problema: nuevo | visto | resuelto | descartado
curl -X PATCH -H "Authorization: Bearer $FOGATA_ADMIN_TOKEN" -H "Content-Type: application/json" \
     -d '{"estado":"resuelto"}' https://api.fogata.com.ar/v1/admin/problemas/12
```

También desde el panel de Cloudflare: Workers y Pages → D1 →
`fogata-experiencia` → Consola, con SQL (tablas `respuestas` y
`problemas`).

## Turnstile (opcional)

Si llegan reportes basura: crear un widget Turnstile en el panel de
Cloudflare para `fogata.com.ar`, poner la *site key* en
`site.experiencia.turnstile` y cargar la *secret key* con
`npx wrangler secret put TURNSTILE_SECRET`. Desde ahí los reportes
de problemas piden la verificación (las otras acciones, no).

## API

Público (CORS solo para `ORIGENES`):

- `GET /v1/ficha/<slug>` → `{ "hechas": n }` (caché 60 s)
- `PUT /v1/ficha/<slug>/<tipo>` con `{ token, valor }`; tipos: `hecha`
  (valor 1), `estrellas` (1–5), `dificultad` (`facil`/`media`/`dificil`),
  `funciono` (`{ edad_min, edad_max, cantidad }`), `duracion` (minutos)
- `DELETE /v1/ficha/<slug>/<tipo>` con `{ token }`
- `POST /v1/ficha/<slug>/problema` con `{ categoria, texto, turnstile? }`;
  categorías: `enlace`, `error`, `seguridad`, `otro`

Con `Authorization: Bearer <ADMIN_TOKEN>`: `GET /v1/admin/resumen[?ficha=]`,
`GET /v1/admin/problemas[?estado=]`, `PATCH /v1/admin/problemas/<id>`.
