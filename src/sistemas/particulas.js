// Partículas por código: vapor, chispas, humo, monedas, confeti, anillo y destello.
// Tope de 40 en pantalla para no tapar la información [05 §4.3].
(function (HP) {
  'use strict';

  const MAX = 40;
  const P = { lista: [] };
  HP.particulas = P;

  const CONFETI = ['#E5413A', '#FFC93C', '#1F9E89', '#4A90C2'];

  function agregar(p) {
    if (HP.menosMov() && p.tipo !== 'moneda' && p.tipo !== 'anillo') return null;
    if (P.lista.length >= MAX) {
      // se descarta primero lo decorativo
      const i = P.lista.findIndex(q => q.tipo !== 'moneda');
      if (i < 0) return null;
      P.lista.splice(i, 1);
    }
    p.t = 0;
    P.lista.push(p);
    return p;
  }

  P.vapor = (x, y) => agregar({ tipo: 'vapor', x: x + (Math.random() - 0.5) * 30, y, vx: (Math.random() - 0.5) * 10, vy: -40, vida: 1.0, r: 6 });
  P.humo = (x, y) => agregar({ tipo: 'humo', x: x + (Math.random() - 0.5) * 30, y, vx: (Math.random() - 0.5) * 14, vy: -34, vida: 1.3, r: 8 });
  P.chispa = (x, y) => agregar({ tipo: 'chispa', x, y, vx: (Math.random() - 0.5) * 160, vy: -80 - Math.random() * 120, g: 420, vida: 0.45, r: 3 });
  P.anillo = (x, y, color, r) => agregar({ tipo: 'anillo', x, y, vida: 0.35, r: r || 30, color: color || '#fff' });
  P.estrellita = (x, y) => agregar({ tipo: 'estrellita', x: x + (Math.random() - 0.5) * 60, y: y + (Math.random() - 0.5) * 40, vx: 0, vy: -20, vida: 0.6, r: 9 });
  P.confeti = (x, y, n) => {
    for (let i = 0; i < (n || 12); i++) {
      agregar({ tipo: 'confeti', x, y, vx: (Math.random() - 0.5) * 380, vy: -220 - Math.random() * 220, g: 620, vida: 1.1, r: 5,
        color: CONFETI[i % 4], rot: Math.random() * 6, vrot: (Math.random() - 0.5) * 14 });
    }
  };
  // Moneda que vuela al contador; alLlegar se llama una vez.
  P.moneda = (x, y, destino, demora, alLlegar) => agregar({ tipo: 'moneda', x0: x, y0: y, x, y, destino, demora: demora || 0, vida: 0.65 + (demora || 0), alLlegar });

  P.actualizar = function (dt) {
    for (let i = P.lista.length - 1; i >= 0; i--) {
      const p = P.lista[i];
      p.t += dt;
      if (p.tipo === 'moneda') {
        const k = Math.max(0, (p.t - p.demora) / (p.vida - p.demora));
        const e = HP.ease.entradaSalida(Math.min(1, k));
        p.x = p.x0 + (p.destino.x - p.x0) * e;
        p.y = p.y0 + (p.destino.y - p.y0) * e - Math.sin(Math.PI * Math.min(1, k)) * 90;
        if (k >= 1) { if (p.alLlegar) p.alLlegar(); P.lista.splice(i, 1); }
        continue;
      }
      if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; }
      if (p.g) p.vy += p.g * dt;
      if (p.vrot) p.rot += p.vrot * dt;
      if (p.t >= p.vida) P.lista.splice(i, 1);
    }
  };

  P.dibujar = function (ctx) {
    P.lista.forEach(p => {
      const k = Math.min(1, p.t / p.vida);
      ctx.save();
      switch (p.tipo) {
        case 'vapor':
          ctx.globalAlpha = 0.6 * (1 - k);
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r + k * 10, 0, Math.PI * 2); ctx.fill();
          break;
        case 'humo':
          ctx.globalAlpha = 0.7 * (1 - k);
          ctx.fillStyle = '#4E4E4E';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r + k * 12, 0, Math.PI * 2); ctx.fill();
          break;
        case 'chispa':
          ctx.globalAlpha = 1 - k;
          ctx.fillStyle = '#FFC93C';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
          break;
        case 'anillo':
          ctx.globalAlpha = 1 - k;
          ctx.strokeStyle = p.color; ctx.lineWidth = 6 * (1 - k) + 1;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.6 + k * 0.9), 0, Math.PI * 2); ctx.stroke();
          break;
        case 'estrellita': {
          ctx.globalAlpha = 1 - k;
          ctx.translate(p.x, p.y); ctx.scale(1 - k * 0.5, 1 - k * 0.5);
          ctx.fillStyle = '#FFD84A'; ctx.strokeStyle = '#B07800'; ctx.lineWidth = 2;
          estrella(ctx, 0, 0, p.r); ctx.fill(); ctx.stroke();
          break;
        }
        case 'confeti':
          ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
          ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = p.color; ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
          break;
        case 'moneda': {
          if (p.t < p.demora) break;
          ctx.translate(p.x, p.y);
          ctx.scale(Math.abs(Math.cos(p.t * 10)) * 0.8 + 0.2, 1); // gira escalando en X
          ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2);
          ctx.fillStyle = '#FFC93C'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#3B2418'; ctx.stroke();
          break;
        }
      }
      ctx.restore();
    });
  };

  function estrella(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
  }
  HP.dibujo.estrella = estrella;

  P.limpiar = () => { P.lista.length = 0; };
})(window.HP);
