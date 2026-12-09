// Guardado en localStorage, clave horapico.v1. Si el navegador no deja guardar, el juego sigue igual.
(function (HP) {
  'use strict';

  const CLAVE = 'horapico.v1';

  const vacio = () => ({
    version: 1,
    plata: 0,                 // plata acumulada (se gasta en la Tienda, F5)
    dias: {},                 // '1-9': { estrellas, mejorPlata, jugado }
    premiosCobrados: {},      // '1-9': estrellas ya premiadas
    derrotas: {},             // '1-9': derrotas seguidas (ayuda dinámica)
    sueldos: {},              // '1': true
    primeraVez: true,
    ultimaPartida: 0,         // ms
    regaloPendiente: false,   // primera Propina doble al volver
    mejoras: {},              // F5: 'plancha': nivel 0–3
    decoracion: {},           // F5: 'planta-1': true
    opciones: {},             // F5: ver HP.opciones
    economia: [],             // F5: [{ dia: '1-3', ganada, gastada }] para el gráfico del debug
  });

  const G = { datos: vacio() };
  HP.guardado = G;

  G.cargar = function () {
    try {
      const txt = localStorage.getItem(CLAVE);
      if (txt) G.datos = Object.assign(vacio(), JSON.parse(txt));
    } catch (e) { G.datos = vacio(); }
    // Regalo de regreso: 8 h o más desde la última partida
    const d = G.datos;
    if (d.ultimaPartida && Date.now() - d.ultimaPartida >= HP.CFG.regresoHoras * 3600 * 1000) d.regaloPendiente = true;
    return d;
  };

  G.guardar = function () {
    try { localStorage.setItem(CLAVE, JSON.stringify(G.datos)); } catch (e) { /* sin guardado: sigue */ }
  };

  // Lo gastado en la Tienda se suma al último Día jugado (gráfico de economía)
  G.anotarGasto = function (cuanto) {
    const e = G.datos.economia;
    if (e.length) e[e.length - 1].gastada += cuanto;
  };

  G.borrar = function () {
    try { localStorage.removeItem(CLAVE); } catch (e) { /* nada */ }
    G.datos = vacio();
  };

  const id = (local, dia) => local + '-' + dia;
  G.dia = (local, dia) => G.datos.dias[id(local, dia)] || null;
  G.estrellas = (local, dia) => (G.dia(local, dia) || {}).estrellas || 0;
  G.jugado = (local, dia) => !!(G.dia(local, dia) || {}).jugado;
  G.derrotas = (local, dia) => G.datos.derrotas[id(local, dia)] || 0;

  // ¿Se puede jugar ese Día? El 1 del Local 1 siempre; los demás, si el anterior se jugó.
  G.abierto = function (local, dia) {
    if (!G.localAbierto(local)) return false;
    if (dia === 1) return true;
    return G.jugado(local, dia - 1);
  };

  // Estrellas posibles y ganadas en Días con Meta hasta el Local dado (inclusive).
  G.cuentaEstrellas = function (hastaLocal) {
    let posibles = 0, ganadas = 0;
    for (let l = 1; l <= hastaLocal; l++) {
      const L = HP.NIVELES[l];
      if (!L || !L.dias) continue;
      for (let d = 1; d <= HP.DIAS_POR_LOCAL; d++) {
        if (L.dias[d] && L.dias[d].meta) { posibles += 3; ganadas += G.estrellas(l, d); }
      }
    }
    return { posibles, ganadas };
  };
  G.estrellasParaAbrir = function (local) {
    const c = G.cuentaEstrellas(local - 1);
    return Math.ceil(c.posibles * HP.CFG.estrellasParaAbrir);
  };
  G.localAbierto = function (local) {
    if (local === 1) return true;
    if (!G.jugado(local - 1, HP.DIAS_POR_LOCAL)) return false;
    return G.cuentaEstrellas(local - 1).ganadas >= G.estrellasParaAbrir(local);
  };

  // Registra el final de un Día. Devuelve lo que hay que mostrar en el Resultado.
  G.registrarDia = function (local, dia, plata, estrellas, paso, tieneMeta) {
    const d = G.datos, k = id(local, dia);
    const antes = d.dias[k] || { estrellas: 0, mejorPlata: 0, jugado: false };
    const localAbiertoAntes = G.localAbierto(local + 1);
    d.plata += plata;
    const out = { premio: 0, sueldo: 0, localNuevo: null, primeraVez: !antes.jugado };
    if (paso) {
      d.derrotas[k] = 0;
      d.dias[k] = { estrellas: Math.max(antes.estrellas, estrellas), mejorPlata: Math.max(antes.mejorPlata, plata), jugado: true };
      // Premio de Meta: solo la primera vez que se gana cada estrella de un Día
      if (tieneMeta) {
        const ya = d.premiosCobrados[k] || 0;
        for (let e = ya + 1; e <= estrellas; e++) out.premio += HP.CFG.meta.premioEstrella[e - 1] * local;
        d.premiosCobrados[k] = Math.max(ya, estrellas);
      }
      // Sueldo al terminar el Local (una vez)
      if (dia === HP.DIAS_POR_LOCAL && !d.sueldos[local]) {
        d.sueldos[local] = true;
        out.sueldo = HP.CFG.sueldoPorLocal * local;
      }
      d.plata += out.premio + out.sueldo;
      d.economia.push({ dia: k, ganada: plata + out.premio + out.sueldo, gastada: 0 });
      if (d.economia.length > 60) d.economia.shift();
      if (!localAbiertoAntes && G.localAbierto(local + 1) && local < HP.LOCALES) out.localNuevo = local + 1;
    } else {
      d.derrotas[k] = (d.derrotas[k] || 0) + 1;
      d.dias[k] = antes;
    }
    d.primeraVez = false;
    d.ultimaPartida = Date.now();
    G.guardar();
    return out;
  };

  // Siguiente Día a jugar (para SEGUIR y para la Portada).
  G.siguiente = function (local, dia) {
    if (dia < HP.DIAS_POR_LOCAL) return { local, dia: dia + 1 };
    if (local < HP.LOCALES && HP.NIVELES[local + 1].dias && G.localAbierto(local + 1)) return { local: local + 1, dia: 1 };
    return null;
  };
})(window.HP);
