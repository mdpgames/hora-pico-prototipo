// Resultado: estrellas una por una (se saltean con un toque), plata, clientes, mejor Racha,
// algo nuevo y "Mañana:". Botones SEGUIR / REPETIR / MAPA (TIENDA llega en F5).
(function (HP) {
  'use strict';
  HP.escenas = HP.escenas || {};
  const D = () => HP.dibujo;

  HP.escenas.resultado = {
    entrar(datos) {
      this.datos = datos;
      const d = HP.dom, r = datos;
      d.limpiar();
      this.timers = [];
      const capa = d.capa();
      const panel = d.el('div', 'panel resultado', null, capa);
      const fila = d.el('div', 'previa-fila', null, panel);
      d.dibujo(170, 170, ctx => { if (!HP.dibujo.jefaEnMostrador(ctx, 170, r.estrellas === 3 ? 'festeja' : 'saluda', !r.paso ? 'seria' : r.estrellas === 3 ? 'feliz' : 'contenta')) HP.dibujo.jefa(ctx, 85, 52, 104, r.paso ? 'feliz' : 'neutro'); }, fila, 'jefa');
      const der = d.el('div', 'previa-texto', null, fila);

      // Título y línea según cómo salió (celebra con voz; si no llegó, seco y literal)
      let titulo, linea = null;
      if (!r.meta) titulo = r.prueba ? HP.t('resultado.sinMetaTitulo', { numero: 0 }) : HP.t('resultado.listo', { numero: r.numero });
      else if (!r.paso) { titulo = HP.t('resultado.sinMetaTitulo', { numero: r.numero }); linea = HP.t('resultado.sinMeta', { cantidad: r.falta }); }
      else titulo = HP.t('resultado.estrellas' + r.estrellas);
      d.el('h1', null, titulo, der);
      if (linea) d.el('p', null, linea, der);

      // Estrellas una por una con sonido creciente
      if (r.meta) {
        this.estrellasEl = [];
        const fe = d.el('div', 'estrellas', null, der);
        for (let i = 0; i < 3; i++) {
          const c = d.dibujo(64, 64, (ctx) => {
            ctx.fillStyle = '#EFE3CF'; D().estrella(ctx, 32, 33, 28); ctx.fill();
            ctx.lineWidth = 3; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
          }, fe, 'estrella-res');
          this.estrellasEl.push(c);
        }
        for (let i = 0; i < r.estrellas; i++) this.timers.push(setTimeout(() => this.mostrarEstrella(i), 500 + i * 450));
        capa.addEventListener('pointerdown', () => this.saltear());
      }

      // Datos: plata, clientes contentos y los que se fueron, mejor Racha (ícono + número)
      const datosFila = d.el('div', 'fila-datos', null, der);
      d.dato(datosFila, ctx => D().moneda(ctx, 22, 22, 18), r.plata);
      d.dato(datosFila, ctx => HP.dibujo.caraIcono(ctx, 22, 22, 17, 'feliz'), r.servidos);
      d.dato(datosFila, ctx => HP.dibujo.caraIcono(ctx, 22, 22, 17, 'enojado'), r.perdidos);
      if (r.rachaActiva) d.dato(datosFila, ctx => D().llama(ctx, 22, 22, 18, 1), r.rachaMax);

      // Algo nuevo para ver
      if (r.premio) d.el('p', 'aviso', HP.t('resultado.premio', { cantidad: r.premio }), der);
      if (r.sueldo) d.el('p', 'aviso', HP.t('resultado.sueldo', { cantidad: r.sueldo }), der);
      if (r.localNuevo) d.el('p', 'aviso', HP.t('resultado.localAbierto', { numero: r.localNuevo }), der);
      // la Tienda se abre la primera vez que se pasa el Día 5 del Local 1
      if (r.paso && r.primeraVez && r.local === HP.CFG.tiendaDesde.local && r.numero === HP.CFG.tiendaDesde.dia) d.el('p', 'aviso', HP.t('tienda.abierta'), der);

      // Mañana: dibujo de la próxima novedad
      const sig = r.paso && !r.prueba ? HP.guardado.siguiente(r.local, r.numero) : null;
      const R2 = sig ? HP.datosDia(sig.local, sig.dia) : null;
      if (R2 && R2.novedad) {
        const m = d.el('div', 'manana', null, der);
        d.el('span', null, HP.t('resultado.manana'), m);
        d.dibujo(120, 70, ctx => HP.dibujo.novedad(ctx, R2.novedad, 60, 35, 70), m);
      }

      const bs = d.el('div', 'botones', null, panel);
      if (r.prueba) {
        d.boton(HP.t('boton.repetir'), () => HP.cambiarEscena('dia', { prueba: true }), bs);
      } else if (r.paso) {
        if (sig) d.boton(HP.t('boton.seguir'), () => HP.jugarDia(sig.local, sig.dia), bs);
        d.boton(HP.t('boton.repetir'), () => HP.jugarDia(r.local, r.numero), bs, !!sig);
        if (HP.tiendaAbierta()) d.boton(HP.t('boton.tienda'), () => HP.cambiarEscena('tienda', { siguiente: sig }), bs, !!sig);
        d.boton(HP.t('boton.mapa'), () => HP.cambiarEscena('mapa'), bs, true);
      } else {
        d.boton(HP.t('boton.repetir'), () => HP.jugarDia(r.local, r.numero), bs);
        if (HP.tiendaAbierta()) d.boton(HP.t('boton.tienda'), () => HP.cambiarEscena('tienda'), bs, true);
        d.boton(HP.t('boton.mapa'), () => HP.cambiarEscena('mapa'), bs, true);
      }
      HP.audio.tocar(r.paso ? 'completa' : 'panel');
    },

    mostrarEstrella(i) {
      const c = this.estrellasEl && this.estrellasEl[i];
      if (!c || c.dataset.llena) return;
      c.dataset.llena = '1';
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 64, 64);
      ctx.fillStyle = '#FFC93C'; D().estrella(ctx, 32, 33, 28); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
      if (!HP.menosMov()) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
      HP.audio.tocar('estrella', { tono: Math.pow(2, [0, 4, 7][i] / 12) });
    },

    saltear() {
      this.timers.forEach(clearTimeout);
      for (let i = 0; i < (this.datos.estrellas || 0); i++) this.mostrarEstrella(i);
    },

    salir() { (this.timers || []).forEach(clearTimeout); HP.dom.limpiar(); },
    actualizar() {},
    dibujar(ctx) {
      const dia = HP.escenas.dia;
      if (dia && dia.puestos) dia.dibujar(ctx);
    },
  };
})(window.HP);
