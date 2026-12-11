// Locales y Días. Espejo exacto de plan/DISENO.md §10.4 (Local 1). Una sola novedad por Día.
// Campos de cada Día:
//   puestos · clientes (Días sin reloj: cuántos hay que atender o pasar) · reloj (s; null = sin reloj)
//   paciencia_s (null = no baja) · menu · itemsPorPedido [mín, máx] · estaciones activas
//   fin: 'atender' (termina al atender N) | 'pasar' (al atender o perder N) | 'reloj'
//   llegada: intervalo entre clientes (s) o tramos [[fracción, s], …] en los Días con reloj
//   primeros: pedidos forzados de los primeros clientes (lo recién presentado aparece entre los 2 primeros [01-R13])
//   novedad: clave de la Previa (datos/textos.js y dibujo de la Previa) · meta: true si tiene Meta y estrellas
//   tipos: { apurado: 0.25, tranqui: 0.2, camionero: 0.1 } fracción de clientes de cada tipo (el resto, Vecino) · primerosTipos: tipos forzados de los primeros
(function (HP) {
  'use strict';

  const base = {
    menu: ['agua'], itemsPorPedido: [1, 1], seQuema: false, perfectoActivo: false, rachaActiva: false,
    meta: false, fiesta: false, primeros: [], variacion: 0.2, tipos: null, primerosTipos: [],
  };
  const dia = (o) => Object.assign({}, base, o);

  HP.NIVELES = [
    null, // los Locales empiezan en 1
    {
      numero: 1,
      dias: [
        null,
        dia({ novedad: null, puestos: 1, clientes: 3, reloj: null, paciencia_s: null, fin: 'atender',
          menu: ['agua'], estaciones: ['bebidas'], llegada: 7 }),
        dia({ novedad: 'plancha', puestos: 1, clientes: 4, reloj: null, paciencia_s: null, fin: 'atender',
          menu: ['agua', 'hamburguesa'], estaciones: ['bebidas', 'plancha'], llegada: 8, primeros: [['hamburguesa']] }),
        dia({ novedad: 'puesto2', puestos: 2, clientes: 5, reloj: null, paciencia_s: null, fin: 'atender',
          menu: ['agua', 'hamburguesa'], estaciones: ['bebidas', 'plancha'], llegada: 5 }),
        dia({ novedad: 'corazones', puestos: 2, clientes: 6, reloj: null, paciencia_s: 60, fin: 'pasar',
          menu: ['agua', 'hamburguesa'], estaciones: ['bebidas', 'plancha'], llegada: 7 }),
        dia({ novedad: 'freidora', puestos: 2, clientes: 6, reloj: null, paciencia_s: 60, fin: 'pasar',
          menu: ['agua', 'hamburguesa', 'papas'], estaciones: ['bebidas', 'plancha', 'freidora'], llegada: 7, primeros: [['papas']] }),
        dia({ novedad: 'dosItems', puestos: 2, clientes: 6, reloj: null, paciencia_s: 60, fin: 'pasar',
          menu: ['agua', 'hamburguesa', 'papas'], itemsPorPedido: [1, 2], estaciones: ['bebidas', 'plancha', 'freidora'],
          llegada: 9, primeros: [['hamburguesa', 'agua']] }),
        dia({ novedad: 'quemado', puestos: 2, clientes: 7, reloj: null, paciencia_s: 55, fin: 'pasar', seQuema: true,
          menu: ['agua', 'hamburguesa', 'papas'], itemsPorPedido: [1, 2], estaciones: ['bebidas', 'plancha', 'freidora', 'tacho'], llegada: 8 }),
        dia({ novedad: 'calentador', puestos: 2, clientes: 7, reloj: null, paciencia_s: 55, fin: 'pasar', seQuema: true,
          menu: ['agua', 'hamburguesa', 'papas'], itemsPorPedido: [1, 2], estaciones: ['bebidas', 'plancha', 'freidora', 'tacho', 'calentador'], llegada: 8 }),
        dia({ novedad: 'meta', puestos: 2, reloj: 120, paciencia_s: 50, fin: 'reloj', seQuema: true, meta: true,
          menu: ['agua', 'hamburguesa', 'papas'], itemsPorPedido: [1, 2], estaciones: ['bebidas', 'plancha', 'freidora', 'tacho', 'calentador'],
          llegada: [[0.25, 11], [0.75, 8], [1.0, 6.5]], primero: 1 }), // ~14 clientes (recalibrado 09/12 con la entrega sola)
        dia({ novedad: 'fiesta', puestos: 2, reloj: 135, paciencia_s: 45, fin: 'reloj', seQuema: true, meta: true, fiesta: true,
          menu: ['agua', 'hamburguesa', 'papas'], itemsPorPedido: [1, 2], estaciones: ['bebidas', 'plancha', 'freidora', 'tacho', 'calentador'],
          llegada: [[0.25, 9], [0.75, 7], [1.0, 5.5]], primero: 1 }), // ~18 clientes (recalibrado 09/12 con la entrega sola)
      ],
    },
  ];

  // ---- Locales 2–6: versión provisoria (11/12/2026, pedido de Lutte: que todos se puedan jugar ya).
  // Plantilla de DISENO §10.3 con lo que el juego ya tiene; las mecánicas propias de cada Local (§10.5) llegan después.
  // Cada Día: dificultad relativa d de la plantilla. Llegadas = base / d en 3 tramos; más Puestos, llegadas más seguidas.
  const PLANTILLA = [null, 0.6, 0.75, 0.9, 1.0, 0.7, 0.8, 0.95, 1.1, 1.15, 1.25];
  const TODAS = ['bebidas', 'plancha', 'freidora', 'tacho', 'calentador'];
  // Por Local: paciencia base, cuánto más difícil que el anterior y las novedades por Día.
  // Las claves de cada Día pisan lo que viene de antes y siguen valiendo los Días siguientes (salvo novedad y tramos).
  const LOCALES = {
    2: { paciencia: 52, extra: 1.08, dias: {
      1: { novedad: 'perfecto', perfectoActivo: true },
      3: { novedad: 'puesto3', puestos: 3 },
      5: { novedad: 'tranqui', tipos: { tranqui: 0.35 } },
      6: { novedad: 'racha', rachaActiva: true, tipos: { tranqui: 0.2 } },
      7: { novedad: 'apurado', tipos: { tranqui: 0.15, apurado: 0.25 }, primerosTipos: ['apurado'] },
    } },
    3: { paciencia: 52, extra: 1.00, dias: {
      1: { novedad: 'tresItems', itemsPorPedido: [1, 3], primeros: [['hamburguesa', 'papas', 'agua']] },
      6: { novedad: 'puesto4', puestos: 4 },
    } },
    4: { paciencia: 52, extra: 0.92, dias: {
      1: { novedad: 'calor', calor: 0.9 },
      6: { novedad: 'apurados', tipos: { tranqui: 0.1, apurado: 0.45 } },
    } },
    5: { paciencia: 52, extra: 1.00, dias: {
      1: { novedad: 'camionero', calor: 1, tipos: { tranqui: 0.1, apurado: 0.3, camionero: 0.25 }, primerosTipos: ['camionero'] },
      6: { novedad: 'tranquis', tipos: { tranqui: 0.4, apurado: 0.2, camionero: 0.15 } },
    } },
    6: { paciencia: 52, extra: 0.88, dias: {
      1: { novedad: 'horaPico', horaPico: true },
    } },
  };
  const BASE_L2 = { puestos: 2, perfectoActivo: false, rachaActiva: false, itemsPorPedido: [1, 2], tipos: null, calor: 1, horaPico: false };

  let arrastre = Object.assign({}, BASE_L2);
  for (let l = 2; l <= 6; l++) {
    const def = LOCALES[l], dias = [null];
    for (let n = 1; n <= 10; n++) {
      const cambio = def.dias[n] || {};
      arrastre = Object.assign({}, arrastre, cambio);
      delete arrastre.novedad; delete arrastre.primeros; delete arrastre.primerosTipos;
      const d = PLANTILLA[n] * def.extra;
      const items = (arrastre.itemsPorPedido[0] + arrastre.itemsPorPedido[1]) / 2; // más cosas por pedido, más espacio entre clientes
      const ritmo = 7.6 * (items / 1.5) / d; // s entre clientes en el medio del Día (la cocina es el límite, no los Puestos)
      let llegada = [[0.25, ritmo * 1.3], [0.75, ritmo], [1.0, ritmo * 0.82]];
      // Hora pico: 30 s de clientes seguidos en el medio del Día (desde el Día que se presenta)
      if (arrastre.horaPico) { const r = n === 10 ? 150 : 120, a = 0.4, b = a + 30 / r; llegada = [[a, ritmo * 1.2], [b, 3.4], [1.0, ritmo * 1.1]]; }
      dias.push(dia(Object.assign({
        novedad: cambio.novedad || (n === 10 ? 'fiestaLocal' : null),
        puestos: arrastre.puestos, reloj: n === 10 ? 150 : 120,
        paciencia_s: Math.round(def.paciencia * arrastre.calor * (n === 5 ? 1.1 : 1)),
        fin: 'reloj', seQuema: true, meta: true, fiesta: n === 10,
        perfectoActivo: arrastre.perfectoActivo, rachaActiva: arrastre.rachaActiva,
        menu: ['agua', 'hamburguesa', 'papas'], itemsPorPedido: arrastre.itemsPorPedido, estaciones: TODAS,
        llegada, primero: 1, tipos: arrastre.tipos,
      }, cambio.primeros ? { primeros: cambio.primeros } : {}, cambio.primerosTipos ? { primerosTipos: cambio.primerosTipos } : {})));
    }
    HP.NIVELES.push({ numero: l, dias });
  }

  HP.DIAS_POR_LOCAL = 10;
  HP.LOCALES = 6;

  // Devuelve el Día listo para jugar, con semilla propia.
  HP.datosDia = function (local, numero) {
    const L = HP.NIVELES[local];
    if (!L || !L.dias || !L.dias[numero]) return null;
    return Object.assign({ local, numero, semilla: local * 1000 + numero * 17 }, L.dias[numero]);
  };
})(window.HP);
