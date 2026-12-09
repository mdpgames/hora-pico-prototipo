// Locales y Días. Espejo exacto de plan/DISENO.md §10.4 (Local 1). Una sola novedad por Día.
// Campos de cada Día:
//   puestos · clientes (Días sin reloj: cuántos hay que atender o pasar) · reloj (s; null = sin reloj)
//   paciencia_s (null = no baja) · menu · itemsPorPedido [mín, máx] · estaciones activas
//   fin: 'atender' (termina al atender N) | 'pasar' (al atender o perder N) | 'reloj'
//   llegada: intervalo entre clientes (s) o tramos [[fracción, s], …] en los Días con reloj
//   primeros: pedidos forzados de los primeros clientes (lo recién presentado aparece entre los 2 primeros [01-R13])
//   novedad: clave de la Previa (datos/textos.js y dibujo de la Previa) · meta: true si tiene Meta y estrellas
(function (HP) {
  'use strict';

  const base = {
    menu: ['agua'], itemsPorPedido: [1, 1], seQuema: false, perfectoActivo: false, rachaActiva: false,
    meta: false, fiesta: false, primeros: [], variacion: 0.2,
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
    // Locales 2–6: esbozo en DISENO §10.5; se detallan antes de programarlos (F6).
    { numero: 2, dias: null }, { numero: 3, dias: null }, { numero: 4, dias: null }, { numero: 5, dias: null }, { numero: 6, dias: null },
  ];

  HP.DIAS_POR_LOCAL = 10;
  HP.LOCALES = 6;

  // Devuelve el Día listo para jugar, con semilla propia.
  HP.datosDia = function (local, numero) {
    const L = HP.NIVELES[local];
    if (!L || !L.dias || !L.dias[numero]) return null;
    return Object.assign({ local, numero, semilla: local * 1000 + numero * 17 }, L.dias[numero]);
  };
})(window.HP);
