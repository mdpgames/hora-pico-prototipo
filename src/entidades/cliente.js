// Cliente: llega, espera en la Fila o en un Puesto, pide con dibujos, pierde paciencia y se va.
(function (HP) {
  'use strict';

  const ASPECTOS_ROPA = ['#4A90C2', '#7BB662', '#C9607A', '#E0A030', '#8E6CC0', '#3FA7A0'];
  const PELOS = ['#3B2418', '#7A4A22', '#D9B24A', '#2B2B2B', '#A0522D'];

  class Cliente {
    constructor(id, datos, azar) {
      this.id = id;
      this.tipo = datos.tipo || 'vecino';
      this.pedido = datos.pedido;               // ej.: ['hamburguesa', 'agua']
      this.pacienciaTotal = datos.paciencia_s;  // segundos de 5 a 0 corazones
      this.nuncaSeVa = !!datos.nuncaSeVa;
      this.paciencia = 1;                       // fracción 0..1
      this.estado = 'entrando';                 // entrando · fila · puesto · saliendo
      this.puesto = -1;
      this.pidio = false;
      this.tPedir = 0;
      this.x = -80; this.piesY = 380; this.esc = 0.6;
      this.bob = 0; this.salto = 0; this.alfa = 1;
      this.globoEsc = 0;
      this.feliz = 0;    // ms de cara feliz tras recibir el pedido
      this.parpadeo = 1 + azar() * 3;
      this.sacudir = 0;
      this.tramoAnterior = 'contento';
      this.fase = azar() * 10;
      this.aspecto = {
        ropa: azar.elegir(ASPECTOS_ROPA),
        pelo: azar.elegir(PELOS),
        piel: azar.elegir(HP.COLOR.pieles),
        ancho: 0.78 + azar() * 0.22,
        // piezas de arte (F4): cuerpo y cabeza de las hojas de Codex
        cuerpo: 1 + azar.entero(0, 4),
        cabeza: 1 + azar.entero(0, 4),
      };
    }

    // Corazones de 0 a 5, de a medio [01-R3].
    get corazones() { return Math.ceil(this.paciencia * 10 - 1e-6) / 2; }

    get tramo() {
      if (this.feliz > 0) return 'feliz';
      const c = this.corazones;
      if (c >= 4) return 'contento';
      if (c >= 3) return 'neutro';
      if (c >= 2) return 'impaciente';
      return 'enojado';
    }

    actualizar(dt, dia) {
      this.fase += dt;
      // parpadeo cada 3–5 s [05 §4.2]
      this.parpadeo -= dt;
      if (this.parpadeo < -0.12) this.parpadeo = 3 + Math.random() * 2;
      if (this.sacudir > 0) this.sacudir -= dt * 1000;
      // cambio de tramo de paciencia: la cara cambia y el cliente se sacude; al llegar a enojado, suena una vez
      const tr = this.tramo;
      if (tr !== this.tramoAnterior && this.estado !== 'saliendo') {
        if (tr === 'impaciente' || tr === 'enojado') this.sacudir = 200;
        if (tr === 'enojado') HP.audio.tocar('critico');
        this.tramoAnterior = tr;
      }
      if (this.feliz > 0) this.feliz -= dt * 1000;
      // respira y, si está impaciente, golpea el pie más rápido [05 §4.2]
      const vel = { contento: 2, feliz: 6, neutro: 2.4, impaciente: 5, enojado: 8 }[this.tramo];
      this.bob = Math.sin(this.fase * vel) * (this.tramo === 'impaciente' || this.tramo === 'enojado' ? 3 : 1.5);

      if (this.estado === 'puesto' && !this.pidio) {
        this.tPedir -= dt;
        if (this.tPedir <= 0) {
          this.pidio = true;
          HP.audio.tocar('pide');
          HP.tweens.agregar(this, { globoEsc: 1 }, 260, HP.ease.rebote);
        }
      }

      if ((this.estado === 'fila' || this.estado === 'puesto') && !dia.pacienciaCongelada(this)) {
        const factor = this.estado === 'fila' ? (dia.factorFila != null ? dia.factorFila : HP.CFG.paciencia.factorFila) : 1;
        this.paciencia -= (dt / this.pacienciaTotal) * factor;
        if (this.paciencia <= 0) {
          this.paciencia = 0;
          dia.clienteSeVa(this);
        }
      }
    }

    dibujar(ctx) {
      const D = HP.dibujo;
      ctx.save();
      ctx.globalAlpha = this.alfa;
      const piesY = this.piesY - this.salto;
      const dx = this.sacudir > 0 && !HP.menosMov() ? Math.sin(this.sacudir / 15) * 5 : 0;
      const bob = HP.menosMov() ? 0 : this.bob;
      const info = D.cliente(ctx, this.x + dx, piesY, this.esc, this.aspecto, this.tramo, bob, this.parpadeo < 0);
      if (this.tipo !== 'vecino') D.accesorio(ctx, this.tipo, this.x + dx, info.cabezaY, info.r);
      if (this.tramo === 'enojado' && this.estado !== 'saliendo') {
        D.nubeEnojo(ctx, this.x + info.r * 0.9, info.cabezaY - info.r * 1.1, 14 * this.esc / 0.6 * 0.6);
      }
      ctx.restore();
      return info;
    }

    // Corazones bajo la cabeza, sobre un panel claro para que se lean [05-R3].
    dibujarCorazones(ctx, cx, cy, s) {
      const D = HP.dibujo, n = HP.CFG.paciencia.corazones, paso = s * 1.15;
      const w = paso * n + 10;
      D.rr(ctx, cx - w / 2, cy - s * 0.7, w, s * 1.4, s * 0.5);
      ctx.fillStyle = 'rgba(255,253,247,0.92)'; ctx.fill();
      const c = this.corazones;
      for (let i = 0; i < n; i++) {
        const lleno = c >= i + 1 ? 1 : c >= i + 0.5 ? 0.5 : 0;
        D.corazon(ctx, cx - (paso * (n - 1)) / 2 + i * paso, cy, s, lleno);
      }
    }

    // Globo con el pedido en dibujos, máx. 4 por fila [05-R28].
    dibujarGlobo(ctx, cx, cy, bandeja) {
      if (!this.pidio || this.globoEsc <= 0.01) return;
      const D = HP.dibujo, n = this.pedido.length;
      const w = Math.max(96, 22 + n * 70), h = 86;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(this.globoEsc, this.globoEsc);
      D.rr(ctx, -w / 2, -h / 2, w, h, 24);
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
      // colita hacia la cabeza
      ctx.beginPath(); ctx.moveTo(-12, h / 2 - 2); ctx.lineTo(0, h / 2 + 16); ctx.lineTo(12, h / 2 - 2); ctx.closePath();
      ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillRect(-10, h / 2 - 6, 20, 6);
      this.pedido.forEach((prod, k) => {
        const x = -((n - 1) * 70) / 2 + k * 70;
        const hecho = bandeja && bandeja.items.some(i => i.hueco === k);
        D.producto(ctx, prod, x, 0, 56);
        if (hecho) D.tilde(ctx, x + 22, 22, 12);
      });
      ctx.restore();
    }
  }

  HP.Cliente = Cliente;
})(window.HP);
