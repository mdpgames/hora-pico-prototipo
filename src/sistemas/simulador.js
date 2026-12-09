// Jugador simulado (TECNICA §4): juega un Día solo, sin dibujar, para calibrar las Metas.
// Perfiles: tiempo de reacción, distracciones y toques equivocados. Usa HP.ayuda.sugerencia (Modo A).
(function (HP) {
  'use strict';

  const PERFILES = {
    // calibrados a ojo (F3); se ajustan con los datos del playtest
    bueno: { reaccion: 0.8, distraccion: 0.05, pausa: [1, 2], error: 0.05 },
    medio: { reaccion: 1.5, distraccion: 0.12, pausa: [2, 4], error: 0.12 },
    flojo: { reaccion: 2.5, distraccion: 0.20, pausa: [3, 6], error: 0.22 },
  };
  HP.PERFILES = PERFILES;

  // Juega un Día y devuelve el resumen. No guarda nada ni cambia de escena.
  HP.simular = function (perfil, local, numero) {
    const P = PERFILES[perfil] || PERFILES.medio;
    const dia = HP.escenas.dia;
    const anterior = { escena: HP.escenaActual, nombre: HP.nombreEscena, silencio: HP.audio.silencio, modo: HP.DBG.modoDestino, inf: HP.DBG.pacienciaInfinita, tiempo: HP.DBG.tiempo };
    HP.audio.silencio = true;
    HP.DBG.modoDestino = 'A'; HP.DBG.pacienciaInfinita = false; HP.DBG.tiempo = 1;
    dia.simulando = true;
    dia.entrar(local ? { local, dia: numero } : { prueba: true });
    const dt = 1 / 30;
    let espera = P.reaccion, pasos = 0;
    while (!dia.terminado && pasos < 30 * 600) {
      HP.tweens.actualizar(dt * 1000);
      dia.actualizar(dt);
      pasos++;
      espera -= dt;
      if (espera > 0) continue;
      const s = HP.ayuda.sugerencia(dia);
      if (!s) { espera = 0.1; continue; }
      if (Math.random() < P.error) {
        // toque equivocado: toca una canilla o una Bandeja incompleta
        dia.alPresionar({ x: s.punto.x + 300, y: s.punto.y });
      } else dia.alPresionar(s.punto);
      espera = P.reaccion * (0.7 + Math.random() * 0.6);
      if (Math.random() < P.distraccion) espera += P.pausa[0] + Math.random() * (P.pausa[1] - P.pausa[0]);
    }
    const r = dia.resultadoDatos || {};
    dia.simulando = false;
    dia.activo = false;
    HP.audio.silencio = anterior.silencio;
    HP.DBG.modoDestino = anterior.modo; HP.DBG.pacienciaInfinita = anterior.inf; HP.DBG.tiempo = anterior.tiempo;
    // vuelve a la escena que estaba (si era el Día, lo reinicia)
    if (anterior.nombre && anterior.nombre !== 'dia') { HP.escenaActual = anterior.escena; }
    else if (anterior.nombre === 'dia') HP.cambiarEscena('dia', dia.datosEntrada && !dia.datosEntrada.prueba ? dia.datosEntrada : { local: 1, dia: 1 });
    return { plata: r.plata, estrellas: r.estrellas, servidos: r.servidos, perdidos: r.perdidos, marcas: r.meta && r.meta.marcas,
      // plata sobre ingreso esperado: con esto se calibran las marcas (0,70 / 0,85 / 0,95)
      relacion: r.meta ? r.plata / r.meta.esperado : null };
  };

  // Promedio de varias corridas: prueba.simular('medio', 1, 9, 20)
  HP.simularVarias = function (perfil, local, numero, veces) {
    const out = [];
    for (let i = 0; i < (veces || 10); i++) out.push(HP.simular(perfil, local, numero));
    const prom = k => +(out.reduce((s, r) => s + (r[k] || 0), 0) / out.length).toFixed(2);
    const dist = [0, 1, 2, 3].map(e => out.filter(r => r.estrellas === e).length);
    const rel = out.map(r => r.relacion).sort((a, b) => a - b);
    return { perfil, dia: local + '-' + numero, relacion: prom('relacion'), relacionMin: rel[0] && +rel[0].toFixed(2), relacionMax: rel[0] && +rel[rel.length - 1].toFixed(2), plata: prom('plata'), estrellas: prom('estrellas'), servidos: prom('servidos'), perdidos: prom('perdidos'), estrellasDistribucion: dist, marcas: out[0].marcas };
  };
})(window.HP);
