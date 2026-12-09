// Arranque: escalado con bandas (letterbox), bucle con requestAnimationFrame y cambio de escenas.
(function (HP) {
  'use strict';

  const lienzo = document.getElementById('lienzo');
  const marco = document.getElementById('marco');
  const capaUi = document.getElementById('ui');
  const ctx = lienzo.getContext('2d');

  HP.vista = { escala: 1, offX: 0, offY: 0, dpr: 1 };

  HP.ajustar = function () {
    const L = HP.L(), W = L.w, H = L.h;
    const panel = document.getElementById('debug');
    const anchoDebug = HP.DBG.activo ? (panel && panel.classList.contains('chico') ? 34 : 280) : 0;
    const vw = window.innerWidth - anchoDebug, vh = window.innerHeight;
    const escala = Math.min(vw / W, vh / H);
    const offX = Math.floor((vw - W * escala) / 2), offY = Math.floor((vh - H * escala) / 2);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    HP.vista = { escala, offX, offY, dpr };
    [marco, lienzo, capaUi].forEach(e => { e.style.width = W + 'px'; e.style.height = H + 'px'; });
    marco.style.transform = 'translate(' + offX + 'px,' + offY + 'px) scale(' + escala + ')';
    lienzo.width = Math.round(W * escala * dpr);
    lienzo.height = Math.round(H * escala * dpr);
    // con el layout horizontal, pedir girar el teléfono si está vertical
    const vertical = !HP.DBG.vertical && window.innerHeight > window.innerWidth && window.innerWidth < 900;
    document.getElementById('girar').classList.toggle('visible', vertical);
  };
  window.addEventListener('resize', HP.ajustar);
  window.addEventListener('orientationchange', HP.ajustar);

  // ---- Escenas
  HP.escenas = HP.escenas || {};
  HP.escenaActual = null;
  function cambiarYa(nombre, datos) {
    document.body.classList.toggle('menos-mov', HP.menosMov());
    const prev = HP.escenaActual;
    if (prev && prev.salir) prev.salir();
    HP.escenaActual = HP.escenas[nombre];
    HP.nombreEscena = nombre;
    if (HP.escenaActual.entrar) HP.escenaActual.entrar(datos);
  }
  // Cambio de pantalla con cortina: tapa en 160 ms, cambia y destapa. Los paneles sobre el Día (Pausa, Resultado) no la usan.
  HP.cambiarEscena = function (nombre, datos) {
    const c = document.getElementById('cortina');
    const sinCortina = !c || !HP.escenaActual || HP.menosMov() || (HP.escenas.dia && HP.escenas.dia.simulando) || nombre === 'resultado' || HP.cambiando;
    if (sinCortina) return cambiarYa(nombre, datos);
    HP.cambiando = true;
    c.classList.add('tapa');
    setTimeout(() => {
      HP.cambiando = false;
      cambiarYa(nombre, datos);
      c.classList.remove('tapa');
    }, 170);
  };

  // Pausa automática si la pestaña se oculta [07-R30].
  document.addEventListener('visibilitychange', () => {
    const d = HP.escenas.dia;
    if (document.hidden && HP.nombreEscena === 'dia' && d && !d.pausado && !d.terminado) d.pausar(true);
  });
  window.addEventListener('keydown', e => {
    const d = HP.escenas.dia;
    if ((e.key === 'Escape' || e.key === 'p') && HP.nombreEscena === 'dia' && d) d.pausar(!d.pausado);
  });

  // ---- Bucle
  let anterior = performance.now(), fps = 60;
  function cuadro(ahora) {
    const dtMs = Math.min(50, ahora - anterior); // tope 50 ms: si la pestaña se trabó, no salta
    anterior = ahora;
    fps = fps * 0.95 + (1000 / Math.max(1, dtMs)) * 0.05;
    const d = HP.escenas.dia;
    const enDia = HP.nombreEscena === 'dia';
    const quieto = enDia && d && (d.pausado || d.recordatorio);
    if (!quieto) HP.tweens.actualizar(dtMs * (enDia ? HP.DBG.tiempo : 1));
    if (!enDia) HP.particulas.actualizar(dtMs / 1000);
    const esc = HP.escenaActual;
    if (esc && esc.actualizar) esc.actualizar(dtMs / 1000);

    const v = HP.vista, L = HP.L();
    ctx.setTransform(v.escala * v.dpr, 0, 0, v.escala * v.dpr, 0, 0);
    ctx.clearRect(0, 0, L.w, L.h);
    if (esc && esc.dibujar) esc.dibujar(ctx);
    if (!enDia) HP.particulas.dibujar(ctx);
    if (HP.DBG.verFps) {
      ctx.fillStyle = '#000'; ctx.fillRect(L.w / 2 - 45, 4, 90, 26);
      ctx.fillStyle = '#0f0'; ctx.font = '16px Consolas, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(Math.round(fps) + ' fps', L.w / 2 - 37, 8);
    }
    requestAnimationFrame(cuadro);
  }

  // el canvas no espera a la tipografía: se pide al arrancar (se redibuja en cada cuadro)
  if (document.fonts && document.fonts.load) { document.fonts.load('800 36px Nunito').catch(() => {}); document.fonts.load('36px "Lilita One"').catch(() => {}); }
  // debug: ?debug&perfil=… arranca con ese progreso
  if (HP.DBG.perfilInicial) {
    HP.prueba.perfil(HP.DBG.perfilInicial, true);
    history.replaceState(null, '', location.pathname + '?debug'); // si recargás, no vuelve a borrar el progreso
  }
  HP.guardado.cargar();
  HP.aplicarMarca();
  HP.entrada.iniciar(lienzo);
  HP.ajustar();
  if (HP.DBG.activo) setTimeout(HP.ajustar, 0); // el panel de debug se arma después
  HP.cambiarEscena('portada');
  requestAnimationFrame(cuadro);
})(window.HP);
