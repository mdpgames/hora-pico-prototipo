// Mapa: camino con un círculo por Día sobre la plaza ilustrada (como los mapas de niveles de los casuales [08 §2]).
// Los Días jugados son dorados, el que sigue es más grande y respira; los cerrados van con candado (dibujo, no botón).
// Abajo, los otros Locales como carteles: candado y estrellas que piden (informativo).
(function (HP) {
  'use strict';
  HP.escenas = HP.escenas || {};
  const D = () => HP.dibujo;

  // Abre un Día: Previa si trae algo que contar; si no, directo al Día.
  // El próximo Día sin jugar (el primero abierto y no jugado). null si ya jugaste todos los abiertos.
  HP.proximoDia = function () {
    const G = HP.guardado;
    for (let l = 1; l <= HP.LOCALES; l++) {
      if (!HP.NIVELES[l] || !HP.NIVELES[l].dias) continue;
      for (let n = 1; n <= HP.DIAS_POR_LOCAL; n++) if (G.abierto(l, n) && !G.jugado(l, n)) return { local: l, dia: n };
    }
    return null;
  };

  HP.jugarDia = function (local, numero) {
    const R = HP.datosDia(local, numero);
    if (!R) return;
    HP.escenas.mapa.local = local; // al volver, el Mapa muestra este Local
    const ayuda = HP.guardado.derrotas(local, numero) >= HP.CFG.ayuda.derrotasParaAyudar;
    if (!HP.DBG.saltarPrevia && (R.novedad || R.meta || ayuda || HP.guardado.datos.regaloPendiente)) HP.cambiarEscena('previa', { local, dia: numero });
    else HP.cambiarEscena('dia', { local, dia: numero });
  };

  // Fondo de los menús: la plaza del Local, desenfocada y con un velo cálido, más una viñeta [08-R14, R15].
  // Se arma una vez por tamaño (offscreen) y queda en caché.
  // Plaza llenando un rectángulo. Si el rectángulo es más alto que la imagen (teléfono vertical), el toldo se dibuja
  // a lo ancho, sin agrandarlo, y debajo va el resto de la plaza ampliado: así el toldo no queda gigante.
  HP.dibujo.fondoPlaza = function (ctx, f, x, y, w, h) {
    const iw = f.naturalWidth, ih = f.naturalHeight;
    if (h / w <= (ih / iw) * 1.15) {
      const k = Math.max(w / iw, h / ih), dw = iw * k, dh = ih * k;
      return ctx.drawImage(f, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    }
    const TOLDO = ih * 0.174, CIELO = ih * 0.15; // alto del toldo con las ondas; donde empieza el cielo
    const k = w / iw, hT = TOLDO * k, y0 = y + CIELO * k;
    const sh = ih - CIELO, kk = Math.max(w / iw, (y + h - y0) / sh), sw = w / kk;
    ctx.drawImage(f, (iw - sw) / 2, CIELO, sw, sh, x, y0, w, sh * kk);
    ctx.drawImage(f, 0, 0, iw, TOLDO, x, y, w, hT);
  };

  let cacheFondo = null;
  HP.dibujo.fondoMenu = function (ctx, L) {
    const f = HP.sprite('fondo-local1');
    const e = HP.vista.ext || { x: 0, y: 0, w: L.w, h: L.h };
    const clave = [e.x, e.y, e.w, e.h].map(Math.round).join('x') + (f ? 'f' : '');
    if (!cacheFondo || cacheFondo.clave !== clave) {
      // se arma del tamaño de toda la pantalla (ext): la zona segura queda en el medio
      L = { w: Math.round(e.w), h: Math.round(e.h) };
      const c = document.createElement('canvas'); c.width = L.w; c.height = L.h;
      const g = c.getContext('2d');
      if (f) {
        g.filter = 'blur(3px) saturate(0.85)';
        HP.dibujo.fondoPlaza(g, f, -8, -8, L.w + 16, L.h + 16);
        g.filter = 'none';
      } else { g.fillStyle = '#CFE8E0'; g.fillRect(0, 0, L.w, L.h); }
      g.fillStyle = 'rgba(255, 236, 200, 0.18)'; g.fillRect(0, 0, L.w, L.h);
      const v = g.createRadialGradient(L.w / 2, L.h * 0.45, Math.min(L.w, L.h) * 0.3, L.w / 2, L.h / 2, Math.max(L.w, L.h) * 0.75);
      v.addColorStop(0, 'rgba(43,29,20,0)'); v.addColorStop(1, 'rgba(43,29,20,0.55)');
      g.fillStyle = v; g.fillRect(0, 0, L.w, L.h);
      cacheFondo = { clave, c };
    }
    ctx.drawImage(cacheFondo.c, e.x, e.y);
  };

  // Posiciones de los 10 Días: camino en zigzag (5 por fila en horizontal, 3 en vertical)
  function nodos(L) {
    const horizontal = L.w > L.h, cols = horizontal ? 5 : 3;
    const x0 = L.w * (horizontal ? 0.12 : 0.17), x1 = L.w * (horizontal ? 0.88 : 0.83);
    const y0 = horizontal ? 236 : 330, dy = horizontal ? 172 : 190; // abajo queda lugar para JUGAR
    const out = [];
    for (let i = 0; i < HP.DIAS_POR_LOCAL; i++) {
      const fila = Math.floor(i / cols), k = i % cols, col = fila % 2 ? cols - 1 - k : k;
      out.push({ x: x0 + (x1 - x0) * col / (cols - 1), y: y0 + fila * dy + (col % 2 ? 26 : -10) });
    }
    return out;
  }

  // Carteles de los otros Locales, abajo (5: todos menos el que se está viendo)
  function carteles(L, actual) {
    const otros = []; for (let l = 1; l <= HP.LOCALES; l++) if (l !== actual) otros.push(l);
    const n = otros.length, horizontal = L.w > L.h;
    const ancho = horizontal ? 210 : 130, alto = horizontal ? 104 : 108, gap = horizontal ? 20 : 8;
    const total = n * ancho + (n - 1) * gap, x0 = (L.w - total) / 2, y = L.h - alto - (horizontal ? 18 : 40);
    return otros.map((l, i) => ({ l, x: x0 + i * (ancho + gap), y, ancho, alto }));
  }
  const tieneDias = l => !!(HP.NIVELES[l] && HP.NIVELES[l].dias);
  const abierto = l => tieneDias(l) && HP.guardado.localAbierto(l);

  HP.escenas.mapa = {
    entrar(datos) {
      const d = HP.dom, G = HP.guardado, L = HP.L();
      d.limpiar();
      HP.audio.tocar('panel');
      // El regalo de regreso se cuenta solo en la Previa, cuando se usa (decisión de Lutte, 11/12/2026)
      this.t = 0;
      const cont = d.el('div', 'mapa');
      const arriba = d.el('div', 'arriba', null, cont);
      // Volver a la Portada: flecha arriba a la izquierda, sin texto (pedido de Lutte, 11/12/2026)
      const atras = d.boton('', () => HP.cambiarEscena('portada'), arriba, true);
      atras.classList.add('boton-atras'); atras.setAttribute('aria-label', HP.t('boton.portada'));
      atras.innerHTML = '<svg viewBox="0 0 24 24" width="46" height="46" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      d.plata(arriba, G.datos.plata, 52);
      d.el('div', 'espacio', null, arriba);
      if (HP.tiendaAbierta()) d.boton(HP.t('boton.tienda'), () => HP.cambiarEscena('tienda'), arriba).classList.add('comprar');
      d.boton(HP.t('boton.opciones'), () => HP.abrirOpciones(), arriba, true);

      // El Local que se ve: el elegido, o el que se estaba viendo (al girar la pantalla), o el del próximo Día, o el último abierto
      const prox0 = HP.proximoDia();
      const pedido = (datos && datos.local) || this.local;
      let l = pedido && abierto(pedido) ? pedido : prox0 ? prox0.local : 1;
      if (!(pedido && abierto(pedido)) && !prox0) for (let k = 1; k <= HP.LOCALES; k++) if (abierto(k)) l = k;
      this.local = l;
      const NL = HP.NIVELES[l];
      const cinta = d.el('div', 'cinta chica titulo-local', HP.t('mapa.local' + l), cont);
      // en apaisado el título va en la fila de arriba (como en la Tienda): así la Jefa entra arriba de los Días de la primera fila
      // con TIENDA arriba a la derecha, el título se corre un poco a la izquierda para no tocarla
      Object.assign(cinta.style, { top: (L.w > L.h ? 18 : 110) + 'px', left: (L.w > L.h && HP.tiendaAbierta() ? 'calc(50% - 50px)' : '50%'), right: 'auto', width: 'auto', padding: '0 40px 4px', transform: 'translateX(-50%)' });
      this.pos = nodos(L);
      this.estado = [];
      let siguiente = null;
      for (let n = 1; n <= HP.DIAS_POR_LOCAL; n++) {
        const p = this.pos[n - 1], abierto = G.abierto(l, n), jugado = G.jugado(l, n);
        this.estado.push({ abierto, jugado, meta: !!NL.dias[n].meta, estrellas: G.estrellas(l, n) });
        if (!abierto) continue;
        const nodo = d.el('div', 'nodo', null, cont);
        nodo.style.left = p.x + 'px'; nodo.style.top = p.y + 'px';
        const b = d.boton(String(n), () => HP.jugarDia(l, n), nodo);
        b.classList.add('boton-dia');
        if (jugado) b.classList.add('jugado');
        else if (!siguiente) { b.classList.add('nuevo'); siguiente = n; }
      }
      this.siguiente = siguiente;
      this.jefaEn = siguiente || this.estado.reduce((u, e, i) => (e.jugado ? i + 1 : u), 1); // todo jugado: la Jefa queda en el último

      // Estrellas y Jefa van en el DOM, encima de los círculos (dibujadas en el lienzo quedaban tapadas por los botones)
      this.estado.forEach((e, i) => {
        if (!e.meta) return;
        const p = this.pos[i];
        const c = d.dibujo(120, 48, (ctx, w) => {
          for (let k = 0; k < 3; k++) {
            const ang = (k - 1) * 0.42, x = w / 2 + Math.sin(ang) * 62, y = Math.cos(ang) * 62 - 40;
            ctx.fillStyle = k < e.estrellas ? '#FFC93C' : '#6B5A4A';
            D().estrella(ctx, x, y, k === 1 ? 15 : 13); ctx.fill();
            ctx.lineWidth = 3; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
          }
        }, cont, 'estrellas-nodo');
        c.style.left = (p.x - 60) + 'px'; c.style.top = (p.y + 36) + 'px';
      });
      this.jefaEl = null;
      if (this.jefaEn) {
        const p = this.pos[this.jefaEn - 1];
        const c = d.dibujo(100, 124, () => {}, cont, 'jefa-mapa');
        // Siempre arriba de su Día, al 80 % y con el pico apoyado en el círculo: así no toca el Día de la fila de arriba
        this.jefaEsc = 0.8;
        const jy = p.y - 76;
        c.style.left = (p.x - 50) + 'px'; c.style.top = (jy - 50) + 'px';
        c.style.transformOrigin = '50px 50px';
        this.jefaEl = c; this.jefaDibujada = false;
      }

      // JUGAR grande abajo: juega el próximo Día sin tener que entender el camino [10]. Es el único que respira.
      // Los otros Locales abiertos son botones: llevan a su camino de Días
      this.carteles = carteles(L, l);
      this.carteles.forEach(c => {
        if (!abierto(c.l)) return;
        const b = d.boton(HP.t('mapa.local', { numero: c.l }), () => HP.cambiarEscena('mapa', { local: c.l }), cont, true);
        b.classList.add('cartel-local');
        Object.assign(b.style, { left: c.x + 'px', top: c.y + 'px', width: c.ancho + 'px', height: c.alto + 'px' });
      });

      // JUGAR juega el próximo Día de este Local
      let prox = null;
      for (let n = 1; n <= HP.DIAS_POR_LOCAL && !prox; n++) if (G.abierto(l, n) && !G.jugado(l, n)) prox = { local: l, dia: n };
      if (prox) {
        const j = d.boton(HP.t('mapa.jugarDia', { numero: prox.dia }), () => HP.jugarDia(prox.local, prox.dia), cont);
        j.classList.add('grande', 'respira', 'jugar-mapa');
        cont.classList.add('con-jugar');
      }
    },
    salir() { HP.dom.limpiar(); },
    // Devuelve true cuando ya pudo usar el arte (si el sprite no cargó, se reintenta en el próximo cuadro)
    dibujarJefa(c) {
      const Dd = D(), ctx = c.getContext('2d'), k = c.width / 100;
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, 100, 124);
      const R0 = 40, cx = 50, cy = 50;
      ctx.beginPath(); ctx.arc(cx, cy + 4, R0 + 4, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 14, cy + R0 - 4); ctx.lineTo(cx, cy + R0 + 18); ctx.lineTo(cx + 14, cy + R0 - 4); ctx.closePath();
      ctx.fillStyle = '#FFF8EA'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, R0, 0, Math.PI * 2); ctx.fillStyle = '#FFF8EA'; ctx.fill();
      let listo = false;
      ctx.save(); ctx.clip();
      const s = R0 * 3.1; // la cabeza de la Jefa ocupa el círculo
      ctx.translate(cx - s * 0.52, cy - s * 0.36);
      if (Dd.jefaArte) listo = Dd.jefaArte(ctx, 0, 0, s, 'saluda', 'contenta') === true;
      ctx.restore();
      ctx.beginPath(); ctx.arc(cx, cy, R0, 0, Math.PI * 2); ctx.lineWidth = 5; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
      return listo;
    },
    actualizar(dt) { this.t = (this.t || 0) + dt; },
    dibujar(ctx) {
      const L = HP.L(), Dd = D();
      Dd.fondoMenu(ctx, L);
      const pos = this.pos || nodos(L), est = this.estado || [];

      // camino: borde oscuro, cuerpo crema y línea punteada; dorado hasta el último Día jugado
      const ruta = () => {
        ctx.beginPath(); ctx.moveTo(pos[0].x, pos[0].y);
        for (let i = 1; i < pos.length; i++) {
          const a = pos[i - 1], b = pos[i];
          if (Math.abs(a.y - b.y) > 60) { const sx = a.x > L.w / 2 ? 1 : -1, cx = a.x + sx * 110; ctx.bezierCurveTo(cx, a.y, cx, b.y, b.x, b.y); }
          else ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 30, b.x, b.y);
        }
      };
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ruta(); ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 46; ctx.translate(0, 6); ctx.stroke(); ctx.translate(0, -6);
      ruta(); ctx.strokeStyle = HP.COLOR.contorno; ctx.lineWidth = 44; ctx.stroke();
      ruta(); ctx.strokeStyle = '#F6E3C0'; ctx.lineWidth = 34; ctx.stroke();
      ruta(); ctx.strokeStyle = '#D9B98A'; ctx.lineWidth = 5; ctx.setLineDash([14, 16]); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();

      // Días cerrados: disco gris con candado (dibujo, no botón)
      pos.forEach((p, i) => {
        const e = est[i];
        if (e && !e.abierto) {
          ctx.beginPath(); ctx.arc(p.x, p.y, 34, 0, Math.PI * 2);
          ctx.fillStyle = '#CFC4B6'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
          Dd.candado(ctx, p.x, p.y + 2, 32);
        }
      });

      // Retrato de la Jefa en un globo redondo con pico, arriba del Día que sigue (canvas propio, encima de los círculos)
      if (this.jefaEl) {
        if (!this.jefaDibujada) this.jefaDibujada = this.dibujarJefa(this.jefaEl);
        const bob = HP.menosMov() ? 0 : Math.sin(this.t * 3) * 4;
        this.jefaEl.style.transform = 'translateY(' + bob.toFixed(1) + 'px) scale(' + this.jefaEsc + ')';
      }

      // Los otros Locales cerrados: carteles con candado y las estrellas que piden (los abiertos son botones del DOM)
      const G = HP.guardado;
      (this.carteles || carteles(L, this.local || 1)).forEach(({ l, x, y, ancho, alto }) => {
        if (abierto(l)) return;
        Dd.rr(ctx, x, y + 6, ancho, alto, 18); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill();
        Dd.rr(ctx, x, y, ancho, alto, 18);
        const gr = ctx.createLinearGradient(0, y, 0, y + alto); gr.addColorStop(0, '#C99A62'); gr.addColorStop(1, '#A87A47');
        ctx.fillStyle = gr; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
        Dd.texto(ctx, HP.t('mapa.local', { numero: l }), x + ancho / 2, y + 28, 30, { alinear: 'center' }); // 09-R3
        Dd.candado(ctx, x + ancho / 2 - 34, y + 72, 40);
        ctx.fillStyle = '#FFC93C'; Dd.estrella(ctx, x + ancho / 2 + 10, y + 72, 18); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
        Dd.texto(ctx, String(G.estrellasParaAbrir(l)), x + ancho / 2 + 34, y + 72, 32);
      });
    },
  };
})(window.HP);
