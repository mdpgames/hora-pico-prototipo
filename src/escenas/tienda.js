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

  HP.escenas.tienda = {
    entrar(datos) {
      this.datos = datos || {};
      this.armar();
      HP.audio.tocar('panel');
    },

    armar(comprada) {
      const d = HP.dom, G = HP.guardado, L = HP.L();
      d.limpiar();
      const cont = d.el('div', 'tienda' + (comprada ? ' sin-anim' : ''));
      const arriba = d.el('div', 'arriba', null, cont);
      this.plataEl = d.plata(arriba, G.datos.plata, 52).querySelector('b');
      const cinta = d.el('div', 'cinta chica', HP.t('tienda.titulo'), cont);
      Object.assign(cinta.style, { top: '18px', left: '50%', right: 'auto', padding: '0 70px 4px', transform: 'translateX(-50%)' });

      const grilla = d.el('div', 'mejoras', null, cont);
      HP.MEJORAS.forEach((k, i) => {
        const n = HP.nivelMejora(k), precio = HP.precioMejora(k);
        const tarjeta = d.el('div', 'mejora' + (precio == null ? ' maximo' : ''), null, grilla);
        tarjeta.style.animationDelay = (i * 50) + 'ms';
        const fila = d.el('div', 'mejora-fila', null, tarjeta);
        const ic = d.el('div', 'mejora-icono', null, fila);
        d.dibujo(60, 56, (ctx, w, h) => icono(ctx, k, w, h), ic);
        const txt = d.el('div', 'mejora-texto', null, fila);
        d.el('h2', null, HP.t('mejora.' + k + '.nombre'), txt);
        const nv = d.el('div', 'niveles', null, txt);
        for (let j = 0; j < 3; j++) d.el('div', 'nivel' + (j < n ? ' lleno' : ''), null, nv);
        if (k === comprada) {
          tarjeta.classList.add('recien');
          const ult = nv.children[n - 1];
          if (ult) ult.classList.add('recien');
        }
        if (precio == null) return; // nivel 3: no hay más para comprar
        d.el('p', null, HP.t('mejora.' + k + '.' + (n + 1)), tarjeta);
        const compra = d.el('div', 'mejora-compra', null, tarjeta);
        const alcanza = G.datos.plata >= precio;
        const b = d.boton(HP.t('boton.comprar'), () => {
          if (!HP.comprarMejora(k)) return;
          HP.audio.tocar('completa');
          this.armar(k);
          if (this.plataEl && this.plataEl.animate && !HP.menosMov()) this.plataEl.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' });
        }, compra);
        b.classList.add('comprar');
        // el precio va dentro del botón: una sola cosa para mirar y tocar
        const p = d.plata(b, precio, 48, 'precio');
        if (!alcanza) { p.querySelector('b').classList.add('falta'); b.disabled = true; }
      });

      const bs = d.el('div', 'botones', null, cont);
      if (this.datos.siguiente) d.boton(HP.t(this.datos.boton || 'boton.seguir'), () => HP.jugarDia(this.datos.siguiente.local, this.datos.siguiente.dia), bs).classList.add('respira');
      d.boton(HP.t('boton.mapa'), () => HP.cambiarEscena('mapa'), bs, !!this.datos.siguiente);

      // La página nunca tiene scroll (pedido de Lutte, 11/12/2026): si las Mejoras no entran, la grilla se achica hasta entrar.
      const ajustar = () => {
        grilla.style.zoom = '';
        const sobra = cont.scrollHeight - cont.clientHeight;
        if (sobra > 0) grilla.style.zoom = String(Math.max(0.6, (grilla.offsetHeight - sobra) / grilla.offsetHeight));
      };
      ajustar();
      requestAnimationFrame(ajustar);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustar);
    },

    salir() { HP.dom.limpiar(); },
    actualizar() {},
    dibujar(ctx) { HP.dibujo.fondoMenu(ctx, HP.L()); },
  };
})(window.HP);
