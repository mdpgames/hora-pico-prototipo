// Auditoría de tamaños (solo debug): mide en píxeles CSS reales de la pantalla cada texto y cada dibujo,
// del DOM y del canvas, y lista los que quedan por debajo del mínimo. Uso en consola: HP.auditar().
// Umbrales: investigacion/09-revision-visual.md.
(function (HP) {
  'use strict';
  HP.MINIMOS = { textoPx: 14, iconoPx: 24, toquePx: 44 }; // 09-R1–R4 (piso; la meta es más)

  HP.auditar = function (opciones) {
    const o = Object.assign({ mostrar: true }, opciones);
    const esc = HP.vista.escala, M = HP.MINIMOS, malos = [];
    // DOM: tamaño de letra real y botones (zona de toque)
    document.querySelectorAll('#ui *').forEach(el => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.opacity === '0') return;
      const propio = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (propio) {
        const px = parseFloat(cs.fontSize) * esc;
        if (px < M.textoPx) malos.push({ tipo: 'texto DOM', px: +px.toFixed(1), min: M.textoPx, que: el.textContent.trim().slice(0, 40), clase: el.className });
      }
      if (el.tagName === 'BUTTON') {
        const lado = Math.min(r.width, r.height);
        if (lado < M.toquePx) malos.push({ tipo: 'botón', px: +lado.toFixed(1), min: M.toquePx, que: el.textContent.trim().slice(0, 30) || el.getAttribute('aria-label'), clase: el.className });
      }
      if (el.tagName === 'CANVAS' || el.tagName === 'IMG') {
        const lado = Math.min(r.width, r.height);
        if (lado < M.iconoPx) malos.push({ tipo: 'dibujo DOM', px: +lado.toFixed(1), min: M.iconoPx, que: el.parentElement && el.parentElement.className });
      }
    });
    // Canvas: se espía un cuadro de dibujo (texto con fillText/D.texto y sprites con drawImage)
    const ctx = document.getElementById('lienzo').getContext('2d');
    const orig = { fillText: ctx.fillText, drawImage: ctx.drawImage };
    const visto = new Map();
    const escalaActual = () => { const m = ctx.getTransform(); return Math.hypot(m.a, m.b) / (HP.vista.dpr || 1); };
    ctx.fillText = function (t, x, y) {
      const tam = parseFloat((ctx.font.match(/(\d+(\.\d+)?)px/) || [])[1] || 0) * escalaActual();
      const k = 'texto canvas|' + String(t).slice(0, 30);
      if (tam && tam < M.textoPx && (!visto.has(k) || visto.get(k).px > tam)) visto.set(k, { tipo: 'texto canvas', px: +tam.toFixed(1), min: M.textoPx, que: String(t).slice(0, 30) });
      return orig.fillText.apply(this, arguments);
    };
    ctx.drawImage = function (img) {
      const a = arguments, w = a.length >= 9 ? a[7] : a[3], h = a.length >= 9 ? a[8] : a[4];
      if (w && h && img && img.src) {
        const lado = Math.max(Math.abs(w), Math.abs(h)) * escalaActual(); // el lado mayor: un medallón es chato
        const nombre = img.src.split('/').pop().split('?')[0];
        const k = 'sprite|' + nombre;
        if (lado < M.iconoPx && lado > 2 && (!visto.has(k) || visto.get(k).px > lado)) visto.set(k, { tipo: 'sprite canvas', px: +lado.toFixed(1), min: M.iconoPx, que: nombre });
      }
      return orig.drawImage.apply(this, arguments);
    };
    try {
      const v = HP.vista, e = v.ext;
      ctx.setTransform(v.escala * v.dpr, 0, 0, v.escala * v.dpr, v.offX * v.dpr, v.offY * v.dpr);
      if (HP.escenaActual && HP.escenaActual.dibujar) HP.escenaActual.dibujar(ctx);
    } finally { ctx.fillText = orig.fillText; ctx.drawImage = orig.drawImage; }
    visto.forEach(v => malos.push(v));
    malos.sort((a, b) => a.px / a.min - b.px / b.min);
    const res = { pantalla: HP.nombreEscena, ventana: innerWidth + '×' + innerHeight, escala: +esc.toFixed(3), problemas: malos };
    if (o.mostrar) console.table(malos);
    return res;
  };
})(window.HP);
