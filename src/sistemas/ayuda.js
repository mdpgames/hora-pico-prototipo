// Ayuda: qué conviene tocar ahora (lo usa la mano que señala y el jugador simulado).
// La mano aparece a los 5 s sin tocar nada con un pedido sin empezar, o tras fallar 2 veces [07-R5; DISENO §8.1].
(function (HP) {
  'use strict';

  const U = HP.util;
  const A = {};
  HP.ayuda = A;

  // Cuántos de cada producto faltan en las Bandejas, descontando lo que ya está en camino.
  A.faltantes = function (dia) {
    const E = dia.estaciones;
    const falta = { hamburguesa: 0, papas: 0, agua: 0 };
    dia.puestos.forEach(p => {
      const c = p.cliente;
      if (!c || !c.pidio || c.estado !== 'puesto') return;
      c.pedido.forEach((pr, k) => { if (!p.bandeja.items.some(i => i.hueco === k)) falta[pr]++; });
    });
    const enCamino = { hamburguesa: 0, papas: 0, agua: 0 };
    const contar = (lugares) => lugares.forEach(l => { if (l.item && l.item.estado !== 'quemado') enCamino[l.item.tipo === 'medallon' ? 'hamburguesa' : l.item.tipo]++; });
    ['plancha', 'freidora', 'bebidas', 'calentador'].forEach(k => { if (dia.activa(k)) contar(E[k].lugares); });
    for (const k in falta) falta[k] = Math.max(0, falta[k] - enCamino[k]);
    return falta;
  };

  // Devuelve { punto, que } con lo más útil para tocar, o null.
  A.sugerencia = function (dia) {
    const E = dia.estaciones, C = U.centro;
    // 1) Bandeja completa: entregar
    for (const p of dia.puestos) if (p.cliente && p.cliente.estado === 'puesto' && p.bandeja.completa(p.cliente)) return { punto: C(p.bandeja.rect), que: 'entregar' };
    // 2) Lo listo o quemado en Plancha y Freidora
    for (const k of ['plancha', 'freidora']) {
      if (!dia.activa(k)) continue;
      for (const l of E[k].lugares) {
        if (!l.item || l.item.estado === 'crudo') continue;
        if (l.item.estado === 'quemado') return { punto: C(l), que: 'tirar' };
        if (dia.bandejaPara(l.item.producto) || (dia.activa('calentador') && E.calentador.libre())) return { punto: C(l), que: 'sacar' };
      }
    }
    // 3) Lo del Calentador que alguien necesita
    if (dia.activa('calentador')) {
      for (const l of E.calentador.lugares) if (l.item && dia.bandejaPara(l.item.producto)) return { punto: C(l), que: 'sacar' };
    }
    // 4) Empezar lo que falta
    const f = A.faltantes(dia);
    if (f.hamburguesa && dia.activa('plancha') && E.plancha.libre()) return { punto: C(E.heladera.compartimentos[0]), que: 'cocinar' };
    if (f.papas && dia.activa('freidora') && E.freidora.libre()) return { punto: C(E.heladera.compartimentos[1]), que: 'cocinar' };
    if (f.agua && dia.activa('bebidas') && E.bebidas.libre()) return { punto: C(E.bebidas.canilla), que: 'cocinar' };
    // 5) Vaso lleno que espera en la Máquina y alguien lo necesita
    const lb = E.bebidas.lugares[0];
    if (dia.activa('bebidas') && lb.item && lb.item.estado === 'listo' && dia.bandejaPara('agua')) return { punto: C(lb), que: 'sacar' };
    return null;
  };

  // ---- Mano que señala
  A.reiniciar = function (dia) {
    dia.tSinToque = 0;
    dia.fallos = 0;
    dia.mano = null;
  };

  A.actualizar = function (dia, dt) {
    dia.tSinToque += dt;
    const R = dia.reglas;
    // En el primer Día del juego la mano aparece antes: es el tutorial sin texto (decisión propia, sin fuente).
    const espera = R.local === 1 && R.numero === 1 ? 1.5 : HP.CFG.ayuda.manoInactividad;
    const hayPedido = dia.puestos.some(p => p.cliente && p.cliente.pidio && p.cliente.estado === 'puesto');
    const quiere = (hayPedido && dia.tSinToque >= espera) || dia.fallos >= HP.CFG.ayuda.manoFallos;
    if (!quiere) { dia.mano = null; return; }
    const s = A.sugerencia(dia);
    if (!s) { dia.mano = null; return; }
    if (!dia.mano || dia.mano.punto.x !== s.punto.x || dia.mano.punto.y !== s.punto.y) {
      dia.mano = { punto: s.punto, t: 0 };
      if (!dia.manoMostradas) dia.manoMostradas = 0;
      dia.manoMostradas++;
    }
    dia.mano.t += dt;
  };

  A.dibujar = function (ctx, dia) {
    const m = dia.mano;
    if (!m) return;
    const toque = HP.menosMov() ? 0 : Math.abs(Math.sin(m.t * 3.2)) * 18; // la mano "toca" una y otra vez
    const x = m.punto.x + 10, y = m.punto.y + 18 + toque;
    ctx.save();
    ctx.globalAlpha = Math.min(1, m.t * 4);
    // aro donde toca
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(m.punto.x, m.punto.y, 26 + (18 - toque), 0, Math.PI * 2); ctx.stroke();
    ctx.translate(x, y); ctx.rotate(-0.35);
    HP.dibujo.mano(ctx, 0, 0, 70);
    ctx.restore();
  };
})(window.HP);
