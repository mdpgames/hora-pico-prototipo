// Portada: título, "Un juego de [Marca]" y JUGAR. Primera vez → Día 1 directo, sin menús [07-R29].
(function (HP) {
  'use strict';
  HP.escenas = HP.escenas || {};

  HP.escenas.portada = {
    entrar() {
      const d = HP.dom;
      d.limpiar();
      const capa = d.el('div', 'portada');
      d.el('h1', 'titulo-juego', HP.t('portada.titulo'), capa);
      d.el('p', 'marca', HP.t('portada.marca', { marca: HP.MARCA.nombre }), capa);
      d.boton(HP.t('boton.jugar'), () => {
        if (HP.guardado.datos.primeraVez) HP.cambiarEscena('dia', { local: 1, dia: 1 });
        else HP.cambiarEscena('mapa');
      }, capa).classList.add('grande');
      this.t = 0;
    },
    salir() { HP.dom.limpiar(); },
    actualizar(dt) { this.t += dt; },
    dibujar(ctx) {
      const L = HP.L();
      // fondo: toldo del local con rayas que se mecen
      ctx.fillStyle = '#FCEBD2'; ctx.fillRect(0, 0, L.w, L.h);
      const n = Math.ceil(L.w / 80);
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = i % 2 ? '#FFF6E5' : HP.MARCA.color;
        const caida = 60 + Math.sin(this.t * 1.5 + i * 0.6) * (HP.menosMov() ? 0 : 4);
        ctx.beginPath(); ctx.moveTo(i * 80, 0); ctx.lineTo(i * 80 + 80, 0); ctx.lineTo(i * 80 + 80, caida); ctx.arc(i * 80 + 40, caida, 40, 0, Math.PI); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#C68E5A'; ctx.fillRect(0, L.h - 140, L.w, 140);
      const D = HP.dibujo, y = L.h - 150;
      D.hamburguesa(ctx, L.w * 0.25, y, 110, true);
      D.papas(ctx, L.w * 0.5, y - 10, 110, 'listo');
      D.vaso(ctx, L.w * 0.75, y - 10, 110, 1, 'agua');
    },
  };
})(window.HP);
