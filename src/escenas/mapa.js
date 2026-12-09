// Mapa: los 6 Locales. El Local 1 muestra sus 10 Días; los demás, candado y estrellas que piden.
(function (HP) {
  'use strict';
  HP.escenas = HP.escenas || {};
  const D = () => HP.dibujo;

  // Abre un Día: Previa si trae algo que contar; si no, directo al Día.
  HP.jugarDia = function (local, numero) {
    const R = HP.datosDia(local, numero);
    if (!R) return;
    const ayuda = HP.guardado.derrotas(local, numero) >= HP.CFG.ayuda.derrotasParaAyudar;
    if (!HP.DBG.saltarPrevia && (R.novedad || R.meta || ayuda || HP.guardado.datos.regaloPendiente)) HP.cambiarEscena('previa', { local, dia: numero });
    else HP.cambiarEscena('dia', { local, dia: numero });
  };

  HP.escenas.mapa = {
    entrar() {
      const d = HP.dom, G = HP.guardado;
      d.limpiar();
      HP.audio.tocar('panel');
      const cont = d.el('div', 'mapa');
      // plata acumulada
      const arriba = d.el('div', 'mapa-arriba', null, cont);
      d.dato(arriba, ctx => D().moneda(ctx, 22, 22, 18), G.datos.plata);
      if (HP.tiendaAbierta()) d.boton(HP.t('boton.tienda'), () => HP.cambiarEscena('tienda'), arriba);

      const locales = d.el('div', 'locales', null, cont);
      for (let l = 1; l <= HP.LOCALES; l++) {
        const abierto = G.localAbierto(l);
        const tarjeta = d.el('div', 'local' + (abierto ? '' : ' cerrado'), null, locales);
        d.el('h2', null, l === 1 ? HP.t('mapa.local1') : HP.t('mapa.local', { numero: l }), tarjeta);
        const L = HP.NIVELES[l];
        if (!abierto || !L.dias) {
          // candado + estrellas que pide (informativo, sin forma de botón)
          const info = d.el('div', 'local-candado', null, tarjeta);
          d.dibujo(60, 60, ctx => D().candado(ctx, 30, 30, 44), info);
          if (!abierto) {
            const falta = d.el('div', 'dato chico', null, info);
            d.dibujo(30, 30, ctx => { ctx.fillStyle = '#FFC93C'; D().estrella(ctx, 15, 15, 12); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke(); }, falta);
            d.el('b', null, String(G.estrellasParaAbrir(l)), falta);
          }
          continue;
        }
        const dias = d.el('div', 'dias', null, tarjeta);
        for (let n = 1; n <= HP.DIAS_POR_LOCAL; n++) {
          const celda = d.el('div', 'dia-celda', null, dias);
          if (G.abierto(l, n)) {
            const b = d.boton(String(n), () => HP.jugarDia(l, n), celda);
            b.classList.add('boton-dia');
            if (!G.jugado(l, n)) b.classList.add('nuevo');
          } else {
            d.dibujo(56, 56, ctx => D().candado(ctx, 28, 28, 34), celda, 'dia-cerrado');
          }
          if (L.dias[n].meta) {
            const e = G.estrellas(l, n);
            d.dibujo(72, 26, ctx => {
              for (let k = 0; k < 3; k++) {
                ctx.fillStyle = k < e ? '#FFC93C' : '#FFFFFF';
                D().estrella(ctx, 12 + k * 24, 13, 10); ctx.fill();
                ctx.lineWidth = 1.5; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
              }
            }, celda, 'dia-estrellas');
          }
        }
      }

      // Regalo de regreso (se cuenta cuando pasa)
      if (G.datos.regaloPendiente) d.el('p', 'aviso', HP.t('regreso'), cont);
    },
    salir() { HP.dom.limpiar(); },
    actualizar() {},
    dibujar(ctx) {
      const L = HP.L();
      ctx.fillStyle = '#CFE8E0'; ctx.fillRect(0, 0, L.w, L.h);
      // plaza: caminitos y árboles simples
      ctx.fillStyle = '#B5D9A8';
      for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc((i * 173) % L.w, (i * 97) % L.h, 60, 0, Math.PI * 2); ctx.fill(); }
    },
  };
})(window.HP);
