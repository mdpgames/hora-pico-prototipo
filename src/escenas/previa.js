// Previa: la Jefa cuenta lo nuevo del Día (una línea) y, si hay Meta, muestra sus 3 marcas. JUGAR empieza.
(function (HP) {
  'use strict';
  HP.escenas = HP.escenas || {};

  HP.escenas.previa = {
    entrar(datos) {
      this.datos = datos;
      const d = HP.dom, R = HP.datosDia(datos.local, datos.dia);
      d.limpiar();
      HP.audio.tocar('panel');
      const capa = d.capa();
      const panel = d.panel(capa, 'previa', HP.t('previa.titulo', { numero: R.numero }), () => HP.cambiarEscena('mapa'));
      const fila = d.el('div', 'previa-fila', null, panel);
      d.dibujo(190, 190, ctx => { if (!HP.dibujo.jefaEnMostrador(ctx, 190, 'senala', 'contenta')) HP.dibujo.jefa(ctx, 90, 50, 110, 'feliz'); }, fila, 'jefa');
      const der = d.el('div', 'previa-texto', null, fila);
      if (R.novedad) d.dibujo(220, 130, ctx => HP.dibujo.novedad(ctx, R.novedad, 110, 65, 130), der, 'novedad');

      // Una sola línea: lo nuevo del Día (o, al repetir un Día con Meta, la Meta)
      const visto = HP.guardado.jugado(R.local, R.numero);
      let linea = null;
      if (R.novedad === 'meta') linea = HP.t('previa.meta', { minutos: Math.round((R.reloj + (HP.opcion('sinApuro') ? HP.CFG.sinApuroExtraS : 0)) / 60) });
      else if (R.novedad && !(visto && R.meta)) linea = HP.t('previa.' + R.novedad);
      else if (R.meta) linea = HP.t('previa.repetirMeta');
      if (linea) d.el('p', null, linea, der);
      if (R.meta) {
        // las marcas se calculan igual que en el Día (misma semilla)
        der.appendChild(d.marcasMeta(HP.metaDe(datos.local, datos.dia).marcas));
      }
      if (HP.guardado.derrotas(R.local, R.numero) >= HP.CFG.ayuda.derrotasParaAyudar) d.el('p', 'aviso', HP.t('ayudaDinamica'), der);
      if (HP.guardado.datos.regaloPendiente) d.el('p', 'aviso', HP.t('regreso'), der);

      const bs = d.el('div', 'botones', null, panel);
      d.boton(HP.t('boton.jugar'), () => HP.cambiarEscena('dia', datos), bs).classList.add('grande', 'respira');
    },
    salir() { HP.dom.limpiar(); },
    actualizar(dt) { HP.escenas.mapa.actualizar && HP.escenas.mapa.actualizar(dt); },
    dibujar(ctx) { HP.escenas.mapa.dibujar(ctx); },
  };

  // Meta de un Día sin jugarlo: arma el programa con la misma semilla y aplica la fórmula.
  HP.metaDe = function (local, numero) {
    const dia = HP.escenas.dia;
    const guardar = { simulando: dia.simulando };
    dia.simulando = true;
    const estado = {};
    ['reglas', 'azar', 'factorPaciencia', 'factorClientes', 'duracion', 'programa', 'meta', 'ayudado'].forEach(k => { estado[k] = dia[k]; });
    dia.reglas = HP.datosDia(local, numero);
    dia.azar = HP.util.azar(dia.reglas.semilla);
    const ayudado = HP.guardado.derrotas(local, numero) >= HP.CFG.ayuda.derrotasParaAyudar;
    dia.factorPaciencia = ayudado ? 1 + HP.CFG.ayuda.pacienciaExtra : 1;
    dia.factorClientes = ayudado ? 1 - HP.CFG.ayuda.menosClientes : 1;
    dia.duracion = dia.reglas.reloj || 0;
    dia.programa = dia.armarPrograma();
    dia.calcularMeta();
    const meta = dia.meta;
    Object.assign(dia, estado);
    dia.simulando = guardar.simulando;
    return meta;
  };
})(window.HP);
