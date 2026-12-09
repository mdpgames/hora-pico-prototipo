// Juice: respuestas cortas que hacen que cada toque se sienta [04 §4; 05 §4.1].
// Cada efecto junta animación + sonido + partícula. Con "Menos movimiento" se queda en lo mínimo.
(function (HP) {
  'use strict';

  const J = {};
  HP.juice = J;

  // Aplasta y rebota (squash & stretch). obj necesita escX/escY.
  J.aplastar = function (obj, fx, fy, dur) {
    if (HP.menosMov()) return;
    obj.escX = fx || 1.15; obj.escY = fy || 0.85;
    HP.tweens.agregar(obj, { escX: 1, escY: 1 }, dur || 150, HP.ease.rebote);
  };

  // Inflado corto: escala → 1 con rebote.
  J.inflar = function (obj, desde, dur) {
    if (HP.menosMov()) { obj.esc = 1; return; }
    obj.esc = desde || 1.1;
    HP.tweens.agregar(obj, { esc: 1 }, dur || 300, HP.ease.rebote);
  };

  // "Pop" de un número del HUD.
  J.pop = function (obj, cuanto) {
    if (HP.menosMov()) return;
    obj.pop = cuanto || 1.25;
    HP.tweens.agregar(obj, { pop: 1 }, 220, HP.ease.rebote);
  };

  // Vuelo en arco hacia un destino (no bloquea la entrada: la lógica ya cambió).
  J.volar = function (item, destino, dur, alLlegar) {
    const desde = { x: item.x, y: item.y };
    const v = { k: 0 };
    const alto = Math.min(120, 40 + Math.abs(destino.x - desde.x) * 0.15 + Math.abs(destino.y - desde.y) * 0.2);
    item.esc = 1.12;
    HP.tweens.agregar(v, { k: 1 }, dur || 300, HP.ease.salida, () => {
      item.x = destino.x; item.y = destino.y;
      J.aplastar(item, 1.15, 0.85, 150);
      if (alLlegar) alLlegar();
    });
    // el tween de arriba sólo mueve k: la posición se calcula acá cada cuadro
    item._vuelo = { v, desde, destino, alto };
  };

  // Llamado por cada item al dibujarse: resuelve su posición si está volando.
  J.posicion = function (item) {
    const f = item._vuelo;
    if (!f) return;
    const k = f.v.k;
    item.x = f.desde.x + (f.destino.x - f.desde.x) * k;
    item.y = f.desde.y + (f.destino.y - f.desde.y) * k - Math.sin(Math.PI * k) * f.alto;
    item.esc = 1 + 0.12 * (1 - k);
    if (k >= 1) item._vuelo = null;
  };
})(window.HP);
