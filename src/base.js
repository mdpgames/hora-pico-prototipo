// Espacio global del juego y utilidades. Scripts clásicos (sin módulos) para que abra con doble clic.
window.HP = window.HP || {};

(function (HP) {
  'use strict';

  HP.util = {
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    lerp: (a, b, t) => a + (b - a) * t,
    // Rectángulo agrandado: la zona de toque es más grande que el dibujo.
    inflar(r, f) {
      const dx = r.w * f / 2, dy = r.h * f / 2;
      return { x: r.x - dx, y: r.y - dy, w: r.w + dx * 2, h: r.h + dy * 2 };
    },
    dentro: (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h,
    centro: (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 }),
    dist2: (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2,
    // Aleatorio con semilla (mulberry32): mismo Día, misma secuencia.
    azar(semilla) {
      let s = semilla >>> 0;
      const f = () => {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      f.entero = (a, b) => a + Math.floor(f() * (b - a + 1));
      f.elegir = (lista) => lista[Math.floor(f() * lista.length)];
      return f;
    },
    formatoReloj(seg) {
      seg = Math.max(0, Math.ceil(seg));
      return Math.floor(seg / 60) + ':' + String(seg % 60).padStart(2, '0');
    },
  };

  // Curvas de animación.
  HP.ease = {
    lineal: t => t,
    salida: t => 1 - (1 - t) ** 3,
    entradaSalida: t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
    rebote(t) { // sobrepasa un poco y vuelve
      const c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
    },
  };

  // Animaciones simples por tiempo. No bloquean la entrada: la lógica ya cambió, esto solo se ve.
  HP.tweens = {
    lista: [],
    agregar(obj, props, dur, curva, alTerminar) {
      const desde = {};
      for (const k in props) desde[k] = obj[k];
      const tw = { obj, desde, hasta: props, dur: Math.max(1, dur), t: 0, curva: curva || HP.ease.salida, alTerminar };
      this.lista.push(tw);
      return tw;
    },
    actualizar(dtMs) {
      for (let i = this.lista.length - 1; i >= 0; i--) {
        const tw = this.lista[i];
        tw.t += dtMs;
        const k = Math.min(1, tw.t / tw.dur);
        const e = tw.curva(k);
        for (const p in tw.hasta) tw.obj[p] = tw.desde[p] + (tw.hasta[p] - tw.desde[p]) * e;
        if (k >= 1) {
          this.lista.splice(i, 1);
          if (tw.alTerminar) tw.alTerminar();
        }
      }
    },
    limpiar() { this.lista.length = 0; },
  };

  // Menos movimiento: preferencia del sistema o interruptor de DBG (Opciones llega en F5).
  const prefiere = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  HP.menosMov = () => prefiere || !!(HP.DBG && HP.DBG.menosMovimiento) || !!(HP.opcion && HP.opcion('menosMov'));
})(window.HP);
