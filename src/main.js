// Arranque: escalado con bandas (letterbox), bucle con requestAnimationFrame y cambio de escenas.
(function (HP) {
  'use strict';

  const lienzo = document.getElementById('lienzo');
  const marco = document.getElementById('marco');
  const capaUi = document.getElementById('ui');
  const ctx = lienzo.getContext('2d');

  HP.vista = { escala: 1, offX: 0, offY: 0, dpr: 1 };

  // Orientación: el layout sigue a la pantalla (vertical si es más alta que ancha). En debug se puede forzar.
  // En pleno Día no se cambia (habría que reiniciarlo): se ve con bandas y el cambio se aplica en la próxima pantalla.
  function quiereVertical() {
    if (HP.DBG.forzar) return HP.DBG.forzar === 'vertical';
    return window.innerHeight > window.innerWidth;
  }
  function enPlenoDia() { const d = HP.escenas.dia; return HP.nombreEscena === 'dia' && d && !d.terminado; }
  HP.ajustar = function () {
    const quiere = quiereVertical();
    if (quiere !== !!HP.DBG.vertical && !enPlenoDia()) {
      HP.DBG.vertical = quiere;
      if (HP.escenaActual && !HP.cambiando) { ajustarYa(); return cambiarYa(HP.nombreEscena, HP.datosEscena); }
    }
    ajustarYa();
  };
  function ajustarYa() {
    const L = HP.L(), W = L.w, H = L.h;
    // el panel de debug flota sobre el juego: no le saca lugar
    const vw = window.innerWidth, vh = window.innerHeight;
    const escala = Math.min(vw / W, vh / H);
    const offX = Math.floor((vw - W * escala) / 2), offY = Math.floor((vh - H * escala) / 2);
    // Tope de resolución: más de 1,75 píxeles reales por píxel del juego no se nota (el arte no tiene más detalle)
    // y en monitores grandes o 4K multiplicaba el trabajo de cada cuadro.
    const dpr = Math.max(0.5, Math.min(window.devicePixelRatio || 1, 2, 1.75 / escala));
    HP.vista = { escala, offX, offY, dpr };
    // ext: toda la pantalla en coordenadas del juego (la zona segura es 0..W × 0..H); los fondos la llenan
    document.body.classList.toggle('vertical', !!HP.DBG.vertical);
    HP.vista.ext = { x: -offX / escala, y: -offY / escala, w: vw / escala, h: vh / escala };
    [marco, capaUi].forEach(e => { e.style.width = W + 'px'; e.style.height = H + 'px'; });
    marco.style.transform = 'translate(' + offX + 'px,' + offY + 'px) scale(' + escala + ')';
    lienzo.style.width = vw + 'px'; lienzo.style.height = vh + 'px';
    lienzo.width = Math.round(vw * dpr);
    lienzo.height = Math.round(vh * dpr);
    quietoDibujado = false; // al cambiar el tamaño el lienzo se borra: hay que volver a pintarlo
  }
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
    HP.datosEscena = datos;
    if (quiereVertical() !== !!HP.DBG.vertical) { HP.DBG.vertical = quiereVertical(); ajustarYa(); } // giró durante el Día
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
  let quietoDibujado = false; // en la Pausa la imagen no cambia: momento del último repintado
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

    // en la Pausa se repinta 4 veces por segundo (por si cambió una Opción), no 60
    if (quieto && quietoDibujado && ahora - quietoDibujado < 250 && !HP.DBG.verFps) return requestAnimationFrame(cuadro);
    quietoDibujado = quieto ? ahora : false;
    const v = HP.vista, L = HP.L();
    const e = v.ext || { x: 0, y: 0, w: L.w, h: L.h };
    ctx.setTransform(v.escala * v.dpr, 0, 0, v.escala * v.dpr, v.offX * v.dpr, v.offY * v.dpr);
    ctx.fillStyle = '#2B1D14'; ctx.fillRect(e.x, e.y, e.w, e.h);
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
  HP.aplicarMarca(); HP.aplicarOpciones();
  HP.entrada.iniciar(lienzo);
  HP.ajustar();
  HP.cambiarEscena('portada');
  requestAnimationFrame(cuadro);
})(window.HP);
