-- Base D1 del servicio «Tu experiencia» (ver README.md).
-- Nada de esto identifica a nadie: no se guardan IP, cookies,
-- cuentas ni horas exactas.

-- Una fila por navegador, ficha y tipo de dato. `clave` es un hash de
-- (secreto del servidor + número al azar del navegador + ficha + tipo):
-- sirve para que el mismo navegador corrija su respuesta en vez de
-- sumar otra, pero no permite unir las respuestas de un navegador
-- entre fichas distintas ni saber quién es.
CREATE TABLE IF NOT EXISTS respuestas (
  clave       TEXT PRIMARY KEY,
  ficha       TEXT NOT NULL,
  tipo        TEXT NOT NULL,   -- hecha | estrellas | dificultad | funciono | duracion
  valor       TEXT NOT NULL,   -- JSON
  creada      TEXT NOT NULL,   -- solo el día (AAAA-MM-DD)
  actualizada TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS respuestas_ficha ON respuestas (ficha, tipo);

-- Problemas reportados (enlace roto, error, seguridad, otro).
CREATE TABLE IF NOT EXISTS problemas (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  ficha     TEXT NOT NULL,
  categoria TEXT NOT NULL,
  texto     TEXT NOT NULL,
  creado    TEXT NOT NULL,     -- solo el día
  estado    TEXT NOT NULL DEFAULT 'nuevo'   -- nuevo | visto | resuelto | descartado
);
CREATE INDEX IF NOT EXISTS problemas_estado ON problemas (estado);

-- Límite de escrituras por día. `ip_hash` es un hash de la IP con una
-- sal al azar del día; la sal se borra al día siguiente, así que ni
-- con la base completa se puede volver a la IP.
CREATE TABLE IF NOT EXISTS limites (
  ip_hash TEXT NOT NULL,
  dia     TEXT NOT NULL,
  cuenta  INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ip_hash, dia)
);

CREATE TABLE IF NOT EXISTS sales (
  dia TEXT PRIMARY KEY,
  sal TEXT NOT NULL
);
