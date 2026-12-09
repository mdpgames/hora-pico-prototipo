// Resultado: una cosa por vez [08-R26]: estrellas de a una (con rayos y chispas), la plata cuenta para arriba
// y al final aparecen los botones. Un toque adelanta todo [08-R32]. Sin estrellas, nada de festejo [08-R29].
(function (HP) {
  'use strict';
  HP.escenas = HP.escenas || {};
  const D = () => HP.dibujo;

  function dibujarEstrella(c, llena, tam) {
    const ctx = c.getContext('2d'), k = c.width / tam;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, tam, tam);
    const r = tam * 0.44, cx = tam / 2, cy = tam / 2 + 2;
    D().estrella(ctx, cx, cy + tam * 0.05, r); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill();
    D().estrella(ctx, cx, cy, r);
    if (llena) {
      const g = ctx.createLinearGradient(0, cy - r, 0, cy + r); g.addColorStop(0, '#FFF2A8'); g.addColorStop(0.55, '#FFC93C'); g.addColorStop(1, '#F0A020');
      ctx.fillStyle = g;
    } else ctx.fillStyle = '#7A6656';
    ctx.fill();
    ctx.lineJoin = 'round'; ctx.lineWidth = tam * 0.06; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
    if (llena) { // brillo
      ctx.beginPath(); ctx.ellipse(cx - r * 0.22, cy - r * 0.25, r * 0.22, r * 0.1, -0.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill();
    }
  }

  HP.escenas.resultado = {
    entrar(datos) {
      this.datos = datos;
      const d = HP.dom, r = datos;
      d.limpiar();
      this.timers = [];
      this.listo = false;
      const capa = d.capa();

      // Título: en la cinta va el Día; el festejo, grande y torcido, solo si se ganó algo
      const titulo = r.prueba ? HP.t('resultado.sinMetaTitulo', { numero: 0 }) : HP.t('previa.titulo', { numero: r.numero });
      const panel = d.panel(capa, 'resultado', !r.meta && r.paso ? HP.t('resultado.listo', { numero: r.numero }) : titulo);
      this.panel = panel;
      d.dibujo(190, 190, ctx => { if (!HP.dibujo.jefaEnMostrador(ctx, 190, r.estrellas === 3 ? 'festeja' : 'saluda', !r.paso ? 'seria' : r.estrellas === 3 ? 'feliz' : 'contenta')) HP.dibujo.jefa(ctx, 95, 52, 116, r.paso ? 'feliz' : 'neutro'); }, panel, 'jefa jefa-costado');
      const cuerpo = d.el('div', 'centro', null, panel);

      // Estrellas (Días con Meta): ranuras vacías que se llenan de a una
      this.estrellasEl = [];
      if (r.meta) {
        const zona = d.el('div', 'zona-estrellas', null, cuerpo);
        this.rayos = d.el('div', 'rayos', null, zona);
        [88, 112, 88].forEach((tam, i) => {
          const c = d.dibujo(tam, tam, () => {}, zona, 'estrella-res' + (i === 1 ? ' medio' : ''));
          c.dataset.tam = tam;
          dibujarEstrella(c, false, tam);
          this.estrellasEl.push(c);
        });
      }
      if (r.meta && r.paso) d.el('div', 'titulo-grande festejo', HP.t('resultado.estrellas' + r.estrellas), cuerpo);
      if (r.meta && !r.paso) d.el('p', null, HP.t('resultado.sinMeta', { cantidad: r.falta }), cuerpo);
      // Tras 2 derrotas en este Día, se ofrece Sin apuro; apagado, decide el jugador [10-R12]
      if (!r.paso && !r.prueba && !HP.opcion('sinApuro') && HP.guardado.derrotas(r.local, r.numero) >= 2) HP.filaOpcion('sinApuro', d.el('div', 'lista-opciones oferta', null, cuerpo));

      // Datos: plata (cuenta para arriba), clientes atendidos y los que se fueron, mejor Racha
      const datosFila = d.el('div', 'fila-datos', null, cuerpo);
      const plata = d.dato(datosFila, ctx => D().moneda(ctx, 22, 22, 18), r.paso ? 0 : r.plata);
      this.plataEl = plata.querySelector('b'); this.plataEl.classList.add('numero');
      [d.dato(datosFila, ctx => HP.dibujo.caraIcono(ctx, 22, 22, 17, 'feliz'), r.servidos),
        d.dato(datosFila, ctx => HP.dibujo.caraIcono(ctx, 22, 22, 17, 'enojado'), r.perdidos)]
        .concat(r.rachaActiva ? [d.dato(datosFila, ctx => D().llama(ctx, 22, 22, 18, 1), r.rachaMax)] : [])
        .forEach(e => e.querySelector('b').classList.add('numero'));

      // Algo nuevo para ver
      if (r.premio) d.el('p', 'aviso', HP.t('resultado.premio', { cantidad: r.premio }), cuerpo);
      if (r.sueldo) d.el('p', 'aviso', HP.t('resultado.sueldo', { cantidad: r.sueldo }), cuerpo);
      if (r.localNuevo) d.el('p', 'aviso', HP.t('resultado.localAbierto', { numero: r.localNuevo }), cuerpo);
      // la Tienda se abre la primera vez que se pasa el Día 5 del Local 1
      if (r.paso && r.primeraVez && r.local === HP.CFG.tiendaDesde.local && r.numero === HP.CFG.tiendaDesde.dia) d.el('p', 'aviso', HP.t('tienda.abierta'), cuerpo);

      // Mañana: dibujo de la próxima novedad
      const sig = r.paso && !r.prueba ? HP.guardado.siguiente(r.local, r.numero) : null;
      const R2 = sig ? HP.datosDia(sig.local, sig.dia) : null;
      if (R2 && R2.novedad) {
        const m = d.el('div', 'manana', null, cuerpo);
        m.style.justifyContent = 'center';
        d.el('span', null, HP.t('resultado.manana'), m);
        d.dibujo(120, 70, ctx => HP.dibujo.novedad(ctx, R2.novedad, 60, 35, 70), m);
      }

      // Botones: aparecen al final de la secuencia; el principal respira
      const bs = d.el('div', 'botones' + (r.paso ? ' tarde' : ''), null, panel);
      this.botones = bs;
      let principal;
      if (r.prueba) {
        principal = d.boton(HP.t('boton.repetir'), () => HP.cambiarEscena('dia', { prueba: true }), bs);
      } else {
        // Desde que existe la Tienda, entre un Día y el otro se pasa por ella si te alcanza para alguna Mejora;
        // ahí se puede seguir sin comprar. (Papa's Burgeria [01] + Royal Match [inv. 10 R2]; Lutte 09/12/2026.)
        const ir = (dia, boton) => () => (HP.tiendaAbierta() && HP.alcanzaParaAlgo()) ? HP.cambiarEscena('tienda', { siguiente: dia, boton }) : HP.jugarDia(dia.local, dia.dia);        const este = { local: r.local, dia: r.numero };
        if (r.paso && sig) principal = d.boton(HP.t('boton.seguir'), ir(sig, 'boton.seguir'), bs);
        const rep = d.boton(HP.t('boton.repetir'), ir(este, 'boton.repetir'), bs, !!principal);
        if (!principal) principal = rep;
        d.boton(HP.t('boton.mapa'), () => HP.cambiarEscena('mapa'), bs, true);
      }
      if (principal) principal.classList.add('respira');

      HP.audio.tocar(r.paso ? 'completa' : 'panel');
      if (r.paso) {
        // secuencia: estrellas → plata → botones
        let t = 450;
        for (let i = 0; i < (r.estrellas || 0); i++, t += 450) this.timers.push(setTimeout(() => this.mostrarEstrella(i), t));
        this.timers.push(setTimeout(() => this.contarPlata(), t));
        this.timers.push(setTimeout(() => this.terminar(), t + 800));
        capa.addEventListener('pointerdown', () => { if (!this.listo) this.saltear(); });
      }
    },

    mostrarEstrella(i) {
      const c = this.estrellasEl && this.estrellasEl[i];
      if (!c || c.dataset.llena) return;
      c.dataset.llena = '1';
      dibujarEstrella(c, true, +c.dataset.tam);
      if (this.rayos) this.rayos.classList.add('ya');
      if (!HP.menosMov()) {
        c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
        // chispas que salen de la estrella
        const zona = c.parentNode, cx = c.offsetLeft + c.offsetWidth / 2, cy = c.offsetTop + c.offsetHeight / 2;
        for (let k = 0; k < 10; k++) {
          const s = document.createElement('div'); s.className = 'chispa';
          const ang = (k / 10) * Math.PI * 2 + Math.random() * 0.4, dist = 60 + Math.random() * 50;
          s.style.left = (cx - 6) + 'px'; s.style.top = (cy - 6) + 'px';
          s.style.setProperty('--dx', Math.cos(ang) * dist + 'px'); s.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
          zona.appendChild(s);
          setTimeout(() => s.remove(), 700);
        }
      }
      HP.audio.tocar('estrella', { tono: Math.pow(2, [0, 4, 7][i] / 12) });
    },

    // La plata sube de 0 al total en ~0,7 s con un tic que sube de tono
    contarPlata() {
      const total = this.datos.plata || 0, el = this.plataEl;
      if (!el || this.contando) return;
      if (HP.menosMov() || total === 0) { el.textContent = String(total); return; }
      this.contando = true;
      const t0 = performance.now(), dur = 700;
      let ultimo = -1;
      const paso = (ahora) => {
        const k = Math.min(1, (ahora - t0) / dur), v = Math.round(total * (1 - Math.pow(1 - k, 3)));
        el.textContent = String(v);
        const tic = Math.floor(k * 12);
        if (tic !== ultimo) { ultimo = tic; HP.audio.tocar('contador', { tono: 1 + k * 0.6 }); }
        if (k < 1 && this.contando) this.raf = requestAnimationFrame(paso);
        else { el.textContent = String(total); this.contando = false; HP.juice && el.animate && el.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }); }
      };
      this.raf = requestAnimationFrame(paso);
    },

    terminar() {
      this.listo = true;
      if (this.botones) this.botones.classList.add('ya');
    },

    saltear() {
      this.timers.forEach(clearTimeout);
      for (let i = 0; i < (this.datos.estrellas || 0); i++) this.mostrarEstrella(i);
      this.contando = false; cancelAnimationFrame(this.raf);
      if (this.plataEl) this.plataEl.textContent = String(this.datos.plata || 0);
      this.terminar();
    },

    salir() { (this.timers || []).forEach(clearTimeout); this.contando = false; cancelAnimationFrame(this.raf); HP.dom.limpiar(); },
    actualizar() {},
    dibujar(ctx) {
      const dia = HP.escenas.dia;
      if (dia && dia.puestos) dia.dibujar(ctx);
    },
  };
})(window.HP);
