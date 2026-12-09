// Bandeja: una por Puesto. Ahí se arma el pedido del cliente de ese Puesto.
// Cada item ocupa un "hueco" del pedido (item.hueco = índice en cliente.pedido).
(function (HP) {
  'use strict';

  class Bandeja {
    constructor(indice, rect) {
      this.indice = indice;
      this.rect = rect;
      this.items = [];
    }

    // Primer hueco libre del pedido para ese producto, o -1 si no hace falta.
    huecoLibre(producto, cliente) {
      if (!cliente || !cliente.pidio) return -1;
      for (let k = 0; k < cliente.pedido.length; k++) {
        if (cliente.pedido[k] === producto && !this.items.some(i => i.hueco === k)) return k;
      }
      return -1;
    }

    falta(producto, cliente) { return this.huecoLibre(producto, cliente) >= 0; }

    completa(cliente) {
      return !!(cliente && cliente.pidio && this.items.length === cliente.pedido.length);
    }

    posicion(k, total) {
      const r = this.rect;
      const paso = Math.min(72, (r.w - 40) / Math.max(1, total - 1 || 1));
      const x0 = r.x + r.w / 2 - (total > 1 ? (paso * (total - 1)) / 2 : 0);
      return { x: x0 + paso * k, y: r.y + r.h / 2 + 2 };
    }

    // Más grande si hay menos cosas: una sola comida llena la Bandeja (pedido de Lutte, 09/12/2026)
    escala(total) { return total <= 1 ? 1.45 : total === 2 ? 1.15 : 1; }

    // Pone el item en su hueco y devuelve el destino (para animar el vuelo).
    poner(item, cliente) {
      const k = this.huecoLibre(item.producto, cliente);
      if (k < 0) return null;
      item.hueco = k;
      this.items.push(item);
      return this.posicion(k, cliente.pedido.length);
    }

    vaciar() { const v = this.items; this.items = []; return v; }

    dibujar(ctx, cliente, reloj) {
      const D = HP.dibujo, r = this.rect;
      const completa = this.completa(cliente);
      ctx.save();
      ctx.translate(this.sacudir > 0 ? Math.sin(this.sacudir / 18) * 6 : 0, 0);
      ctx.save();
      if (completa) {
        const a = 0.5 + 0.5 * Math.sin(reloj * 6);
        ctx.shadowColor = '#FFD84A';
        ctx.shadowBlur = 16 + a * 16;
      }
      const spr = HP.sprite('bandeja');
      if (spr) {
        ctx.drawImage(spr, r.x - 6, r.y - 4, r.w + 12, r.h + 8);
      } else {
        D.rr(ctx, r.x, r.y, r.w, r.h, 18);
        ctx.fillStyle = completa ? '#FFF1B8' : '#F4E9D8';
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = completa ? 6 : 4;
        ctx.strokeStyle = HP.COLOR.contorno;
        ctx.stroke();
      }
      ctx.restore();

      // Huecos del pedido: lo que falta se ve en gris; la hamburguesa muestra el pan esperando la carne.
      if (cliente && cliente.pidio) {
        cliente.pedido.forEach((prod, k) => {
          if (this.items.some(i => i.hueco === k)) return;
          const p = this.posicion(k, cliente.pedido.length);
          ctx.save();
          const e = this.escala(cliente.pedido.length);
          if (prod === 'hamburguesa') { ctx.globalAlpha = 0.9; D.hamburguesa(ctx, p.x, p.y + 6 * e, 60 * e, false); }
          else { ctx.globalAlpha = 0.22; D.producto(ctx, prod, p.x, p.y, 52 * e); }
          ctx.restore();
        });
      }
      const e = this.escala(cliente && cliente.pedido ? cliente.pedido.length : this.items.length);
      this.items.forEach(it => it.dibujar(ctx, (it.tipo === 'agua' ? 56 : 60) * e, true));
      if (completa) D.tilde(ctx, r.x + r.w - 8, r.y + 6, 18);
      ctx.restore();
    }
  }

  HP.Bandeja = Bandeja;
})(window.HP);
