// Tienda (DISENO §9.4): las 6 Mejoras con sus 3 niveles. La Decoración llega con su arte.
(function (HP) {
  'use strict';
  HP.escenas = HP.escenas || {};
  const D = () => HP.dibujo;

  // Ícono de cada Mejora: el sprite de su estación o un dibujo por código.
  function icono(ctx, k, w, h) {
    const spr = { plancha: 'plancha-encendida', freidora: 'freidora-encendida', calentador: 'calentador-encendido', maquina: 'bebidas' }[k];
    if (spr && D().imagenEn(ctx, spr, { x: 4, y: 4, w: w - 8, h: h - 8 })) return;
    const C = HP.COLOR, cx = w / 2, cy = h / 2;
    ctx.lineWidth = 4; ctx.strokeStyle = C.contorno;
    if (k === 'timbre') { // campanita de mostrador
      ctx.beginPath(); ctx.arc(cx, cy + 10, 30, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = '#FFC93C'; ctx.fill(); ctx.stroke();
      D().rr(ctx, cx - 40, cy + 10, 80, 12, 6); ctx.fillStyle = '#C68E5A'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy - 24, 6, 0, Math.PI * 2); ctx.fillStyle = '#FFC93C'; ctx.fill(); ctx.stroke();
    } else if (k === 'parlante') { // parlante con ondas, todo dentro del dibujo
      const px = cx - 16;
      D().rr(ctx, px - 24, cy - 34, 48, 68, 10); ctx.fillStyle = '#5C6670'; ctx.fill(); ctx.stroke();
      [[-14, 9], [14, 13]].forEach(([dy, r]) => { ctx.beginPath(); ctx.arc(px, cy + dy, r, 0, Math.PI * 2); ctx.fillStyle = '#9AA3A8'; ctx.fill(); ctx.stroke(); });
      ctx.lineCap = 'round';
      [14, 24, 34].forEach(r => { ctx.beginPath(); ctx.arc(px + 24, cy, r, -0.6, 0.6); ctx.stroke(); });
    } else {
      D().estacionGenerica && D().estacionGenerica(ctx, k, w, h);
    }
  }

  // 3 puntitos de nivel (informativo: sin forma de botón)
  function niveles(ctx, n, w, h) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(w / 2 + (i - 1) * 26, h / 2, 9, 0, Math.PI * 2);
      ctx.fillStyle = i < n ? HP.MARCA.color : '#FFFFFF'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
    }
  }

  HP.escenas.tienda = {
    entrar(datos) {
      this.datos = datos || {};
      this.armar();
      HP.audio.tocar('panel');
    },

    armar() {
      const d = HP.dom, G = HP.guardado;
      d.limpiar();
      const cont = d.el('div', 'tienda');
      const arriba = d.el('div', 'mapa-arriba', null, cont);
      d.el('h1', null, HP.t('tienda.titulo'), arriba);
      d.dato(arriba, ctx => D().moneda(ctx, 22, 22, 18), G.datos.plata);

      const grilla = d.el('div', 'mejoras', null, cont);
      HP.MEJORAS.forEach(k => {
        const n = HP.nivelMejora(k), precio = HP.precioMejora(k);
        const tarjeta = d.el('div', 'mejora', null, grilla);
        const fila = d.el('div', 'mejora-fila', null, tarjeta);
        d.dibujo(110, 96, (ctx, w, h) => icono(ctx, k, w, h), fila);
        const txt = d.el('div', 'mejora-texto', null, fila);
        d.el('h2', null, HP.t('mejora.' + k + '.nombre'), txt);
        d.dibujo(100, 26, (ctx, w, h) => niveles(ctx, n, w, h), txt);
        if (precio == null) return; // nivel 3: no hay más para comprar
        d.el('p', null, HP.t('mejora.' + k + '.' + (n + 1)), tarjeta);
        const compra = d.el('div', 'mejora-compra', null, tarjeta);
        const p = d.el('div', 'dato chico', null, compra);
        d.dibujo(30, 30, ctx => D().moneda(ctx, 15, 15, 12), p);
        d.el('b', null, String(precio), p);
        const b = d.boton(HP.t('boton.comprar'), () => {
          if (!HP.comprarMejora(k)) return;
          HP.audio.tocar('completa');
          this.armar();
        }, compra);
        if (G.datos.plata < precio) b.disabled = true;
      });

      const bs = d.el('div', 'botones', null, cont);
      if (this.datos.siguiente) d.boton(HP.t('boton.seguir'), () => HP.jugarDia(this.datos.siguiente.local, this.datos.siguiente.dia), bs);
      d.boton(HP.t('boton.mapa'), () => HP.cambiarEscena('mapa'), bs, !!this.datos.siguiente);
    },

    salir() { HP.dom.limpiar(); },
    actualizar() {},
    dibujar(ctx) { HP.escenas.mapa.dibujar(ctx); },
  };
})(window.HP);
