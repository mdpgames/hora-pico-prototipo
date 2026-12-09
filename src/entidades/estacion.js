// Estaciones de la cocina. Cada una tiene un rect y "lugares" (slots) donde vive un item.
(function (HP) {
  'use strict';
  const D = () => HP.dibujo;

  function lugaresEnFila(rect, n, tam, yOff) {
    const sep = (rect.w - n * tam) / (n + 1);
    const out = [];
    for (let i = 0; i < n; i++) out.push({ x: rect.x + sep + i * (tam + sep), y: rect.y + (yOff || 40), w: tam, h: tam, item: null, t: 0 });
    return out;
  }

  // Plancha y Freidora: cocinan con tiempo, tienen ventana Perfecto, avisan y se queman [01-R18].
  // Estados con 4 canales: color, forma, efecto e ícono [05-R8].
  class Coccion {
    constructor(nombre, rect, cfg, cantidad, tipoItem) {
      this.nombre = nombre;
      this.rect = rect;
      this.cfg = cfg;
      this.tipoItem = tipoItem;
      // con Mejoras entran más lugares: se achican para que quepan
      const tam = Math.min(cantidad > 1 ? 104 : 120, (rect.w - 12) / cantidad - 6);
      this.lugares = lugaresEnFila(rect, cantidad, tam, 36 + (104 - Math.min(104, tam)) / 2);
    }
    libre() { return this.lugares.find(l => !l.item) || null; }

    empezar(lugar) {
      const it = new HP.Item(this.tipoItem, 'crudo');
      const c = HP.util.centro(lugar);
      it.x = c.x; it.y = c.y;
      HP.juice.inflar(it, 0.5, 200);
      lugar.item = it; lugar.t = 0; lugar.proxTic = 0; lugar.proxFx = 0;
      HP.audio.tocar('pop');
      HP.audio.tocar('sizzle');
      HP.particulas.anillo(c.x, c.y, '#fff', 44);
      return it;
    }

    fase(lugar, seQuema) {
      const c = this.cfg, t = lugar.t;
      if (t < c.coccion) return 'cocinando';
      if (!seQuema) return 'listo';
      if (t >= c.quema) return 'quemado';
      if (t >= c.aviso) return 'aviso';
      return 'listo';
    }

    // Dentro de la ventana dorada (solo si el Día ya tiene Perfecto).
    enPerfecto(lugar, dia) {
      return !!(dia.reglas.perfectoActivo && lugar.item && lugar.t >= this.cfg.coccion && lugar.t <= this.cfg.perfectoHasta);
    }

    actualizar(dt, dia) {
      const seQuema = dia.reglas.seQuema && !HP.DBG.nuncaSeQuema;
      this.lugares.forEach(l => {
        if (!l.item) return;
        l.t += dt;
        if (!seQuema && l.t > this.cfg.perfectoHasta + 0.5) l.t = this.cfg.perfectoHasta + 0.5;
        const f = this.fase(l, seQuema);
        const c = HP.util.centro(l);
        const nuevo = f === 'cocinando' ? 'crudo' : f === 'quemado' ? 'quemado' : 'listo';
        if (nuevo !== l.item.estado) {
          l.item.estado = nuevo;
          if (nuevo === 'listo') {
            HP.juice.inflar(l.item, 1.25, 300);
            HP.audio.tocar('listo');
            HP.particulas.anillo(c.x, c.y, dia.reglas.perfectoActivo ? '#FFD84A' : '#fff', 50);
            for (let i = 0; i < 3; i++) HP.particulas.vapor(c.x, c.y - 20);
          }
          if (nuevo === 'quemado') {
            l.item.esc = 1.1;
            HP.tweens.agregar(l.item, { esc: 0.9 }, 400, HP.ease.salida);
            HP.audio.tocar('quemado');
            for (let i = 0; i < 4; i++) HP.particulas.humo(c.x, c.y - 10);
          }
        }
        // Tic-tac que acelera en los últimos 2 s antes de quemarse (DISENO manda: 2 s, no 3)
        if (seQuema && l.t >= this.cfg.quema - 2 && l.t < this.cfg.quema && l.t >= l.proxTic) {
          HP.audio.tocar('tic');
          const resto = this.cfg.quema - l.t;
          l.proxTic = l.t + Math.max(0.12, resto * 0.25);
        }
        // efectos continuos: chispas mientras cocina, vapor si está listo, humo si avisa o se quemó
        l.proxFx -= dt;
        if (l.proxFx <= 0) {
          if (f === 'cocinando') { if (this.nombre === 'plancha') HP.particulas.chispa(c.x + (Math.random() - 0.5) * 50, c.y); l.proxFx = 0.4; }
          else if (f === 'listo') { HP.particulas.vapor(c.x, c.y - 24); if (this.enPerfecto(l, dia)) HP.particulas.estrellita(c.x, c.y); l.proxFx = 0.3; }
          else { HP.particulas.humo(c.x, c.y - 20); l.proxFx = f === 'quemado' ? 0.35 : 0.5; }
        }
      });
    }

    dibujar(ctx, dia) {
      const d = D(), r = this.rect;
      const encendida = this.lugares.some(l => l.item);
      const conSprite = d.imagenEn(ctx, this.nombre + (encendida ? '-encendida' : ''), r);
      if (!conSprite) d.panel(ctx, r.x, r.y, r.w, r.h, this.nombre === 'plancha' ? '#9AA3A8' : '#B9A27A', 20);
      const seQuema = dia.reglas.seQuema && !HP.DBG.nuncaSeQuema;
      this.lugares.forEach(l => {
        const c = HP.util.centro(l);
        if (!conSprite) {
          ctx.beginPath(); ctx.arc(c.x, c.y, l.w * 0.47, 0, Math.PI * 2);
          ctx.fillStyle = this.nombre === 'plancha' ? '#5C6670' : '#E8C25A';
          ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
        }
        if (!l.item) return;
        const f = this.fase(l, seQuema);
        const perfecto = this.enPerfecto(l, dia);
        const prog = f === 'cocinando' ? l.t / this.cfg.coccion : 1;
        const titila = Math.floor(dia.reloj * 4) % 2 === 0; // 2 veces por segundo, < 3 por WCAG 2.3.1
        if (perfecto) {
          // ventana dorada: aro grueso que brilla y se va achicando mientras dura
          const resto = 1 - (l.t - this.cfg.coccion) / (this.cfg.perfectoHasta - this.cfg.coccion);
          ctx.save();
          ctx.shadowColor = '#FFD84A'; ctx.shadowBlur = 20;
          d.anillo(ctx, c.x, c.y, l.w * 0.5, resto, 'perfecto');
          ctx.restore();
        } else d.anillo(ctx, c.x, c.y, l.w * 0.5, prog, f, titila);
        l.item.dibujar(ctx, Math.min(this.nombre === 'plancha' ? 84 : 76, l.w * 0.85));
        const ix = c.x + l.w * 0.4, iy = c.y - l.w * 0.38;
        if (perfecto) d.estrellaIcono(ctx, ix, iy, 17);
        else if (f === 'listo' || (f === 'aviso' && titila)) d.tilde(ctx, ix, iy, 15);
        else if (f === 'quemado') d.cruz(ctx, ix, iy, 15);
      });
    }
  }

  // Máquina de bebidas: tocar la canilla llena un vaso solo [DISENO §6].
  // Con Perfecto: tocar el vaso cuando el agua pasa la franja dorada (los últimos 0,5 s).
  class Bebidas {
    constructor(rect, cfg) {
      this.nombre = 'bebidas';
      this.rect = rect;
      this.cfg = cfg;
      this.lugares = [{ x: rect.x + rect.w / 2 - 48, y: rect.y + 56, w: 96, h: 96, item: null, t: 0 }];
      this.canilla = { x: rect.x + rect.w / 2 - 40, y: rect.y + 6, w: 80, h: 44 };
    }
    libre() { return this.lugares.find(l => !l.item) || null; }
    empezar(lugar) {
      const it = new HP.Item('agua', 'crudo');
      const c = HP.util.centro(lugar);
      it.x = c.x; it.y = c.y + 4; it.nivel = 0;
      HP.juice.aplastar(it, 1.15, 0.85, 150);
      lugar.item = it; lugar.t = 0;
      HP.audio.tocar('agua');
      return it;
    }
    enPerfecto(lugar, dia) {
      return !!(dia.reglas.perfectoActivo && lugar.item && lugar.item.estado === 'crudo' && lugar.t >= this.cfg.llenado - this.cfg.perfectoAntes);
    }
    // Toque sobre el vaso mientras se llena: Perfecto si está en la franja; si no, no pasa nada.
    tocarVaso(lugar, dia) {
      if (!this.enPerfecto(lugar, dia)) return false;
      lugar.item.perfecto = true;
      lugar.t = this.cfg.llenado;
      return true;
    }
    actualizar(dt, dia) {
      this.lugares.forEach(l => {
        if (!l.item || l.item.estado === 'listo') return;
        l.t += dt;
        l.item.nivel = Math.min(1, l.t / this.cfg.llenado);
        if (l.t >= this.cfg.llenado) {
          l.item.estado = 'listo';
          l.item.nivel = 1;
          HP.juice.inflar(l.item, 1.15, 250);
          dia.bebidaLista(this, l);
        }
      });
    }
    dibujar(ctx, dia) {
      const d = D(), r = this.rect;
      const c = this.canilla;
      if (!d.imagenEn(ctx, 'bebidas', r)) {
        d.panel(ctx, r.x, r.y, r.w, r.h, '#D7E6EE', 20);
        // canilla de agua (con gota dibujada: el color solo no alcanza)
        d.rr(ctx, c.x, c.y, c.w, c.h, 12);
        ctx.fillStyle = '#7EC8F0'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
        ctx.beginPath();
        const gx = c.x + c.w / 2, gy = c.y + c.h / 2;
        ctx.moveTo(gx, gy - 13); ctx.quadraticCurveTo(gx + 11, gy + 3, gx, gy + 12); ctx.quadraticCurveTo(gx - 11, gy + 3, gx, gy - 13);
        ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
      }
      // chorro mientras llena
      const l = this.lugares[0];
      if (l.item && l.item.estado !== 'listo') {
        ctx.fillStyle = '#7EC8F0';
        ctx.fillRect(c.x + c.w / 2 - 5, c.y + c.h, 10, l.y + 30 - (c.y + c.h));
      }
      if (l.item) {
        const cx = l.x + l.w / 2, cy = l.y + l.h / 2 + 4;
        const llenando = l.item.estado !== 'listo';
        if (llenando && dia.reglas.perfectoActivo) {
          // franja dorada: la parte del vaso que se llena en los últimos 0,5 s
          const alto = 84 * 0.78 * 0.92, y1 = cy + 84 * 0.39;
          const k0 = 1 - this.cfg.perfectoAntes / this.cfg.llenado;
          const en = this.enPerfecto(l, dia);
          ctx.save();
          ctx.fillStyle = en ? 'rgba(255,200,40,0.9)' : 'rgba(255,200,40,0.45)';
          if (en) { ctx.shadowColor = '#FFD84A'; ctx.shadowBlur = 18; }
          ctx.fillRect(cx - 34, y1 - alto, 68, alto * (1 - k0));
          ctx.restore();
          if (en) d.estrellaIcono(ctx, cx + 36, cy - 36, 17);
        }
        l.item.dibujar(ctx, 84);
      } else if (!l.item) { // lugar vacío
        ctx.save(); ctx.globalAlpha = 0.25; d.vaso(ctx, l.x + l.w / 2, l.y + l.h / 2 + 4, 84, 0); ctx.restore();
      }
    }
  }

  // Calentador: lo listo espera acá sin quemarse [01-R19].
  class Calentador {
    constructor(rect, cfg) {
      this.nombre = 'calentador';
      this.rect = rect;
      const tam = Math.min(66, (rect.w - 12) / cfg.lugares - 4);
      this.lugares = lugaresEnFila(rect, cfg.lugares, tam, 64 + (66 - tam) / 2);
    }
    libre() { return this.lugares.find(l => !l.item) || null; }
    actualizar() {}
    dibujar(ctx) {
      const d = D(), r = this.rect;
      if (d.imagenEn(ctx, 'calentador-encendido', r)) {
        this.lugares.forEach(l => { if (l.item) l.item.dibujar(ctx, Math.min(64, l.w), false); });
        return;
      }
      d.panel(ctx, r.x, r.y, r.w, r.h, '#F3D9B5', 20);
      // lámpara naranja arriba
      d.rr(ctx, r.x + 16, r.y + 10, r.w - 32, 26, 12);
      ctx.fillStyle = '#FF9A3C'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
      ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = '#FF9A3C';
      ctx.beginPath(); ctx.moveTo(r.x + 30, r.y + 36); ctx.lineTo(r.x + r.w - 30, r.y + 36); ctx.lineTo(r.x + r.w - 6, r.y + r.h - 10); ctx.lineTo(r.x + 6, r.y + r.h - 10); ctx.fill();
      ctx.restore();
      this.lugares.forEach(l => {
        d.rr(ctx, l.x, l.y + l.h * 0.55, l.w, l.h * 0.35, 10);
        ctx.fillStyle = '#E6E0D6'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
        if (l.item) l.item.dibujar(ctx, Math.min(64, l.w), false);
      });
    }
  }

  // Heladera: de donde salen medallones y papas. Cada compartimento es un botón del mundo.
  class Heladera {
    constructor(rect) {
      this.nombre = 'heladera';
      this.rect = rect;
      const w = (rect.w - 36) / 2;
      this.compartimentos = [
        { tipo: 'medallon', destino: 'plancha', x: rect.x + 12, y: rect.y + 30, w, h: rect.h - 44 },
        { tipo: 'papas', destino: 'freidora', x: rect.x + 24 + w, y: rect.y + 30, w, h: rect.h - 44 },
      ];
    }
    actualizar() {}
    dibujar(ctx, dia) {
      const d = D(), r = this.rect;
      const conSprite = d.imagenEn(ctx, 'heladera', r);
      if (!conSprite) d.panel(ctx, r.x, r.y, r.w, r.h, '#E9F4F8', 20);
      this.compartimentos.forEach(c => {
        const activo = dia.estaciones[c.destino] && dia.estaciones[c.destino].activa !== false;
        ctx.save();
        ctx.translate(c._dx || 0, 0);
        if (!activo) { ctx.restore(); return; } // lo que todavía no existe no se dibuja
        if (!conSprite) {
          d.rr(ctx, c.x, c.y, c.w, c.h, 14);
          ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
        }
        const m = HP.util.centro(c);
        if (c.tipo === 'medallon') { d.medallon(ctx, m.x, m.y + 18, 70, 'crudo'); d.medallon(ctx, m.x, m.y - 2, 70, 'crudo'); }
        else d.papas(ctx, m.x, m.y + 4, 74, 'crudo');
        ctx.restore();
      });
    }
  }

  class Tacho {
    constructor(rect) { this.nombre = 'tacho'; this.rect = rect; this.tapa = 0; }
    actualizar() {}
    dibujar(ctx) {
      const d = D(), r = this.rect;
      if (HP.sprite('tacho')) {
        // la tapa se levanta con un saltito al tirar algo
        ctx.save(); ctx.translate(0, -this.tapa * 6);
        d.imagenEn(ctx, 'tacho', r);
        ctx.restore();
        return;
      }
      ctx.beginPath();
      ctx.moveTo(r.x + 10, r.y + 30); ctx.lineTo(r.x + r.w - 10, r.y + 30);
      ctx.lineTo(r.x + r.w - 20, r.y + r.h); ctx.lineTo(r.x + 20, r.y + r.h); ctx.closePath();
      ctx.fillStyle = '#8C9AA3'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
      ctx.save();
      ctx.translate(r.x + r.w / 2, r.y + 26);
      ctx.rotate(-this.tapa * 0.6);
      d.rr(ctx, -r.w / 2 + 4, -12, r.w - 8, 16, 8);
      ctx.fillStyle = '#A9B6BE'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(59,36,24,0.5)'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); const x = r.x + 30 + i * 18; ctx.moveTo(x, r.y + 46); ctx.lineTo(x - 2, r.y + r.h - 14); ctx.stroke(); }
    }
  }

  HP.Estaciones = { Coccion, Bebidas, Calentador, Heladera, Tacho };
})(window.HP);
