// Portada: la plaza del Local, el logo con rayos suaves detrás, la Jefa saludando detrás del mostrador
// con la comida, y JUGAR grande que respira [08 §2]. Primera vez → Día 1 directo, sin menús [07-R29].
(function (HP) {
  'use strict';
  HP.escenas = HP.escenas || {};

  HP.escenas.portada = {
    entrar() {
      const d = HP.dom;
      d.limpiar();
      const capa = d.el('div', 'portada');
      d.boton(HP.t('boton.jugar'), () => {
        // JUGAR siempre juega: el primer Día o el próximo sin jugar. El Mapa es opcional [10].
        if (HP.guardado.datos.primeraVez) return HP.cambiarEscena('dia', { local: 1, dia: 1 });
        const prox = HP.proximoDia();
        if (prox) HP.jugarDia(prox.local, prox.dia); else HP.cambiarEscena('mapa');
      }, capa).classList.add('grande', 'respira');
      d.el('p', 'marca-de', HP.t('portada.marca', { marca: HP.MARCA.nombre }), capa);
      this.t = 0;
    },
    salir() { HP.dom.limpiar(); },
    actualizar(dt) { this.t += dt; },
    dibujar(ctx) {
      const L = HP.L(), D = HP.dibujo, quieto = HP.menosMov(), t = quieto ? 0 : this.t;
      const horizontal = L.w > L.h;
      // fondo: la plaza entera, con viñeta
      const f = HP.sprite('fondo-local1');
      const e = HP.vista.ext || { x: 0, y: 0, w: L.w, h: L.h }; // toda la pantalla
      if (f) {
        HP.dibujo.fondoPlaza(ctx, f, e.x, e.y, e.w, e.h);
      } else { ctx.fillStyle = '#FCEBD2'; ctx.fillRect(e.x, e.y, e.w, e.h); }
      const v = ctx.createRadialGradient(L.w / 2, L.h * 0.35, Math.min(L.w, L.h) * 0.25, L.w / 2, L.h / 2, Math.max(e.w, e.h) * 0.8);
      v.addColorStop(0, 'rgba(43,29,20,0)'); v.addColorStop(1, 'rgba(43,29,20,0.5)');
      ctx.fillStyle = v; ctx.fillRect(e.x, e.y, e.w, e.h);

      // rayos suaves y lentos detrás del logo (quietos con Menos movimiento) [08-R17]
      const lx = L.w / 2, ly = horizontal ? 190 : 300, rr = horizontal ? 330 : 380;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(t * 0.5);
      const gr = ctx.createRadialGradient(0, 0, 40, 0, 0, rr);
      gr.addColorStop(0, 'rgba(255,236,150,0.55)'); gr.addColorStop(1, 'rgba(255,236,150,0)');
      ctx.fillStyle = gr;
      for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, rr, i * Math.PI / 6, i * Math.PI / 6 + 0.26); ctx.closePath(); ctx.fill(); }
      ctx.restore();

      // mostrador con la comida y la Jefa detrás
      const mo = HP.sprite('mostrador'), yMo = horizontal ? L.h - 190 : L.h - 330;
      const js = horizontal ? 230 : 250, jx = horizontal ? L.w - js - 70 : L.w - js - 20;
      if (D.jefaArte) { ctx.save(); ctx.translate(jx, yMo - js * 0.8 + Math.sin(t * 2.2) * 3); D.jefaArte(ctx, 0, 0, js, 'saluda', 'contenta'); ctx.restore(); }
      if (mo) {
        const k = (L.w + 40) / mo.naturalWidth, h = Math.max(mo.naturalHeight * k, e.y + e.h - yMo + 4);
        ctx.drawImage(mo, e.x - 20, yMo, e.w + 40, h);
      }
      const yc = yMo + 8, tam = horizontal ? 120 : 130;
      const comida = [[0.2, 'hamburguesa'], [0.36, 'papas'], [0.52, 'vaso']];
      comida.forEach(([fx, que], i) => {
        const x = L.w * fx, y = yc - tam * 0.42 + Math.sin(t * 3 + i * 1.3) * 5;
        if (que === 'hamburguesa') D.hamburguesa(ctx, x, y, tam, true);
        else if (que === 'papas') D.papas(ctx, x, y - 6, tam, 'listo');
        else D.vaso(ctx, x, y - 6, tam, 1, 'agua');
      });

      // logo (Codex) o, si no está, el título dibujado con la fuente display
      const logo = HP.sprite('logo');
      const s = 1 + (quieto ? 0 : Math.sin(t * 2) * 0.015);
      ctx.save(); ctx.translate(lx, ly); ctx.scale(s, s);
      if (logo) {
        const w = horizontal ? 600 : 620, h = w * logo.naturalHeight / logo.naturalWidth;
        ctx.drawImage(logo, -w / 2, -h / 2, w, h);
      } else {
        ctx.rotate(-0.05);
        D.texto(ctx, HP.t('portada.titulo'), 0, 0, horizontal ? 130 : 120, { alinear: 'center', color: '#FFC93C', grosor: 0.16 });
      }
      ctx.restore();
    },
  };
})(window.HP);
