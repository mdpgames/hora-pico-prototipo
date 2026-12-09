// Capa de UI en DOM (paneles y botones de verdad). El mundo del juego va en el canvas.
(function (HP) {
  'use strict';

  const ui = () => document.getElementById('ui');

  HP.dom = {
    limpiar() { ui().innerHTML = ''; },

    el(tag, clase, texto, padre) {
      const e = document.createElement(tag);
      if (clase) e.className = clase;
      if (texto != null) e.textContent = texto;
      (padre || ui()).appendChild(e);
      return e;
    },

    // Botón real: relieve, borde y reacción. Los informativos nunca usan esto.
    boton(texto, fn, padre, secundario) {
      const b = HP.dom.el('button', 'boton' + (secundario ? ' secundario' : ''), texto, padre);
      b.addEventListener('click', ev => {
        ev.stopPropagation();
        HP.audioDesbloquear && HP.audioDesbloquear();
        HP.audio.tocar('toque');
        fn();
      });
      return b;
    },

    capa() { return HP.dom.el('div', 'capa'); },

    // Dibujo hecho con las funciones de HP.dibujo dentro de un <canvas> chico (íconos, Jefa, novedades).
    dibujo(w, h, fn, padre, clase) {
      const c = document.createElement('canvas');
      const dpr = Math.min(2, window.devicePixelRatio || 1) * Math.max(1, HP.vista ? HP.vista.escala : 1);
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      c.style.width = w + 'px'; c.style.height = h + 'px';
      c.className = clase || 'dibujito';
      const ctx = c.getContext('2d');
      ctx.scale(dpr, dpr);
      fn(ctx, w, h);
      if (padre) padre.appendChild(c);
      return c;
    },

    // Ícono + número, sin rótulo (plata, clientes, Racha).
    dato(padre, dibujar, valor) {
      const e = HP.dom.el('div', 'dato', null, padre);
      HP.dom.dibujo(44, 44, dibujar, e);
      HP.dom.el('b', null, String(valor), e);
      return e;
    },

    // Las 3 marcas de la Meta: estrella + plata necesaria
    marcasMeta(marcas) {
      const fila = document.createElement('div');
      fila.className = 'marcas';
      marcas.forEach((v, i) => {
        const m = HP.dom.el('div', 'marca', null, fila);
        HP.dom.dibujo(26 + i * 24, 36, (ctx, w, h) => {
          for (let k = 0; k <= i; k++) {
            ctx.fillStyle = '#FFC93C';
            HP.dibujo.estrella(ctx, 13 + k * 24, h / 2, 11); ctx.fill();
            ctx.lineWidth = 2; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
          }
        }, m);
        const n = HP.dom.el('span', null, null, m);
        HP.dom.dibujo(26, 26, ctx => HP.dibujo.moneda(ctx, 13, 13, 10), n);
        HP.dom.el('b', null, String(v), n);
      });
      return fila;
    },
  };
})(window.HP);
