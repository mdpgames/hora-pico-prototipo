// Mejoras de la Tienda (DISENO §9.4): 6 × 3 niveles, con techo. Cada nivel cambia un número de la cocina.
// Los números viven en HP.CFG.mejoras; acá se arma la configuración del Día con los niveles comprados.
(function (HP) {
  'use strict';

  HP.CFG.mejoras = {
    // orden de la Tienda; precio de cada nivel en plata
    plancha:    { precios: [120, 300, 600], estacion: 'plancha' },
    freidora:   { precios: [150, 350, 700], estacion: 'freidora' },
    calentador: { precios: [100, 250, 500], estacion: 'calentador' },
    timbre:     { precios: [80, 200, 400] },
    parlante:   { precios: [150, 350, 700] },
    maquina:    { precios: [90, 220, 450], estacion: 'bebidas' },
  };
  HP.MEJORAS = Object.keys(HP.CFG.mejoras);

  const nivel = (niveles, k) => Math.max(0, Math.min(3, (niveles && niveles[k]) || 0));

  // Copia de CFG.estaciones con las Mejoras aplicadas, más los cambios de paciencia.
  HP.efectosMejoras = function (niveles) {
    const C = JSON.parse(JSON.stringify(HP.CFG.estaciones));
    const corre = (cfg, k) => { // achica la cocción y corre las demás marcas lo mismo (las ventanas no cambian)
      const d = cfg.coccion * (1 - k);
      cfg.coccion -= d; cfg.perfectoHasta -= d; cfg.aviso -= d; cfg.quema -= d;
    };
    const p = nivel(niveles, 'plancha');
    if (p >= 1) C.plancha.lugares = 3;
    if (p >= 2) C.plancha.lugares = 4;
    if (p >= 3) corre(C.plancha, 0.8);
    const f = nivel(niveles, 'freidora');
    if (f >= 1) C.freidora.canastas = 2;
    if (f >= 2) corre(C.freidora, 0.85);
    if (f >= 3) C.freidora.perfectoHasta += 0.6;
    C.calentador.lugares += nivel(niveles, 'calentador');
    const m = nivel(niveles, 'maquina');
    if (m) C.bebidas.llenado = [2.0, 1.6, 1.3, 1.0][m];
    const t = nivel(niveles, 'timbre');
    return {
      estaciones: C,
      factorFila: t ? [0.5, 0.4, 0.3, 0.2][t] : HP.CFG.paciencia.factorFila,
      pacienciaExtra: 0.10 * nivel(niveles, 'parlante'),
    };
  };

  HP.nivelMejora = (k) => nivel(HP.guardado.datos.mejoras, k);
  HP.precioMejora = (k) => { const n = HP.nivelMejora(k); return n >= 3 ? null : HP.CFG.mejoras[k].precios[n]; };

  // Compra el nivel siguiente. Devuelve true si se pudo.
  HP.comprarMejora = function (k) {
    const precio = HP.precioMejora(k), G = HP.guardado;
    if (precio == null || G.datos.plata < precio) return false;
    G.datos.plata -= precio;
    G.datos.mejoras = G.datos.mejoras || {};
    G.datos.mejoras[k] = HP.nivelMejora(k) + 1;
    G.anotarGasto && G.anotarGasto(precio);
    G.guardar();
    return true;
  };

  // La Tienda se abre al pasar el Día 5 del Local 1 (decisión de Lutte, 09/12/2026; antes era con el primer Sueldo)
  HP.CFG.tiendaDesde = { local: 1, dia: 5 };
  HP.tiendaAbierta = () => HP.guardado.jugado(HP.CFG.tiendaDesde.local, HP.CFG.tiendaDesde.dia);
  // ¿Te alcanza la plata para alguna Mejora? Entre Días la Tienda aparece solo si sí (Royal Match; decisión de Lutte 09/12/2026).
  HP.alcanzaParaAlgo = () => HP.MEJORAS.some(k => { const p = HP.precioMejora(k); return p != null && HP.guardado.datos.plata >= p; });
})(window.HP);
