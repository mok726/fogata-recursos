// Cifras del estado del proyecto que no se pueden calcular en el build.
// Las actividades publicadas se cuentan solas (collections.activities);
// las fichas ocultas (estado: oculta) también se cuentan solas y se
// suman a este número en /colaborar/. Acá van sólo las que todavía
// viven en PRs en borrador fuera de main: actualizar al abrir,
// mergear o migrar uno de esos PRs.
module.exports = {
  // Al 30/11/2026 todos los PRs en espera (#83 #84 #86 #87 #88 #101
  // #135 #137 #197 #209 #210) pasaron a main como fichas ocultas.
  enEsperaDePermiso: 0
};
