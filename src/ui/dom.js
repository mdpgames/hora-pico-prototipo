// Capa de UI en DOM (paneles y botones de verdad). El mundo del juego va en el canvas.
(function (HP) {
  'use strict';

  const ui = () => document.getElementById('ui');

  HP.dom = {
    limpiar() { ui().innerHTML = ''; },

    el(tag, clase, texto, padre) {
      const e = document.createElement(tag);
      if (clase) e.className = clase;
      if (clase && /(^| )cinta( |$)/.test(clase)) {
        // Cinta de título: puntas plegadas detrás, banda encima y el texto arriba de todo
        ['cola izq', 'cola der', 'banda'].forEach(c => { const p = document.createElement('span'); p.className = c; e.appendChild(p); });
        const t = document.createElement('span'); t.className = 'texto'; t.textContent = texto == null ? '' : texto; e.appendChild(t);
      } else if (texto != null) e.textContent = texto;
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

    // Panel con marco, cinta de título y, si hay cerrar, el botón redondo en la esquina [08-R12]
    panel(capa, clase, titulo, cerrar) {
      const p = HP.dom.el('div', 'panel' + (clase ? ' ' + clase : ''), null, capa);
      if (titulo) HP.dom.el('div', 'cinta', titulo, p);
      if (cerrar) {
        const x = HP.dom.boton('×', cerrar, p);
        x.classList.add('boton-cerrar'); x.setAttribute('aria-label', HP.t('boton.cerrar'));
      }
      // Si el contenido (Letra grande, avisos extra) no entra en el alto de la pantalla, el panel se achica un poco (hasta 0,92, para que los botones sigan midiendo ≥ 40 px CSS)
      if (window.ResizeObserver) new ResizeObserver(() => {
        const max = (HP.DBG && HP.DBG.vertical ? 1280 : 720) - 48;
        const s = Math.max(0.92, Math.min(1, max / (p.offsetHeight || 1)));
        p.style.scale = s < 1 ? String(s) : '';
      }).observe(p);
      return p;
    },

    // Número con la moneda (informativo: sin forma de botón)
    plata(padre, valor, tam, clase) {
      const e = HP.dom.el('div', clase || 'plata', null, padre);
      HP.dom.dibujo(tam || 40, tam || 40, ctx => HP.dibujo.moneda(ctx, (tam || 40) / 2, (tam || 40) / 2, (tam || 40) * 0.44), e);
      HP.dom.el('b', 'numero', String(valor), e);
      return e;
    },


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
      // el dibujo se hace en 44 y se muestra en 52 (09-R4)
      HP.dom.dibujo(52, 52, (ctx, w, h) => { ctx.save(); ctx.scale(52 / 44, 52 / 44); dibujar(ctx, 44, 44); ctx.restore(); }, e);
      HP.dom.el('b', null, String(valor), e);
      return e;
    },

    // Las 3 marcas de la Meta: estrella + plata necesaria
    marcasMeta(marcas) {
      const fila = document.createElement('div');
      fila.className = 'marcas';
      marcas.forEach((v, i) => {
        const m = HP.dom.el('div', 'marca', null, fila);
        // estrellas de 48 px y moneda de 44 (09-R4: 24 px CSS a escala 0,5)
        HP.dom.dibujo(50 + i * 38, 50, (ctx, w, h) => {
          for (let k = 0; k <= i; k++) {
            ctx.fillStyle = '#FFC93C';
            HP.dibujo.estrella(ctx, 25 + k * 38, h / 2, 22); ctx.fill();
            ctx.lineWidth = 3; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
          }
        }, m);
        const n = HP.dom.el('span', null, null, m);
        HP.dom.dibujo(48, 48, ctx => HP.dibujo.moneda(ctx, 24, 24, 21), n);
        HP.dom.el('b', null, String(v), n);
      });
      return fila;
    },
  };

  // ---- Color de la marca → escala de 4 tonos [08-R37]. Los colores de función no cambian [08-R38].
  function aHsl(hex) {
    const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min; s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
    }
    return [h, s * 100, l * 100];
  }
  const hsl = (h, s, l) => 'hsl(' + h.toFixed(0) + ' ' + s.toFixed(0) + '% ' + Math.max(0, Math.min(100, l)).toFixed(0) + '%)';
  HP.aplicarMarca = function () {
    const [h, s, l] = aHsl(HP.MARCA.color), st = document.documentElement.style;
    st.setProperty('--accion', HP.MARCA.color);
    st.setProperty('--accion-claro', hsl(h, s, l + 15));
    st.setProperty('--accion-oscuro', hsl(h, s, l * 0.7));
    st.setProperty('--accion-sombra', hsl(h, s, l * 0.55));
  };
})(window.HP);
