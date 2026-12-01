// Cifras del estado del proyecto que no se pueden calcular en el build.
// Las actividades publicadas se cuentan solas (collections.activities);
// las fichas ocultas (estado: oculta) también se cuentan solas y se
// suman a este número en /colaborar/. Acá van sólo las que todavía
// viven en PRs en borrador fuera de main: actualizar al abrir,
// mergear o migrar uno de esos PRs.
module.exports = {
  // Fichas fuera de main (PRs abiertos) que esperan permiso o están en
  // edición. Las fichas ocultas de main se cuentan solas: las que tienen
  // license.pending van a «en espera de permiso» y el resto a «en edición».
  // Al 30/11/2026 todos los PRs en espera pasaron a main como ocultas.
  enEsperaDePermiso: 0,
  enEdicion: 0
};
