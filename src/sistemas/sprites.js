// Sprites de arte/ (lista en arte/lista.js). Se cargan con <img>, así funciona con doble clic (file://).
// Si un sprite no cargó, cada función de dibujo usa su versión por código.
(function (HP) {
  'use strict';
  const img = {};
  (window.ARTE_LISTA || []).forEach(n => {
    const i = new Image();
    i.src = 'arte/' + n + '.png';
    img[n] = i;
  });

  HP.sprite = function (nombre) {
    if (HP.DBG && HP.DBG.sinSprites) return null;
    const i = img[nombre];
    return i && i.complete && i.naturalWidth ? i : null;
  };

  // Dibuja un sprite centrado en (cx, cy) con el ancho dado. Devuelve false si no está.
  HP.dibujo.imagen = function (ctx, nombre, cx, cy, ancho) {
    const i = HP.sprite(nombre);
    if (!i) return false;
    const alto = ancho * i.naturalHeight / i.naturalWidth;
    ctx.drawImage(i, cx - ancho / 2, cy - alto / 2, ancho, alto);
    return true;
  };

  // Cliente armado con piezas: cuerpo + cabeza lisa + cara según el tramo de paciencia.
  // Las cabezas y las caras se recortaron con la celda entera, así que comparten tamaño y posición.
  const PIEL = { 1: '#FFD9B8', 2: '#D9A07A', 3: '#8D5A3B', 4: '#FFD9B8', 5: '#D9A07A' };
  const A = { // proporciones medidas sobre la hoja de clientes (fracciones de la celda)
    mentonCabeza: 0.9,   // dónde está el mentón dentro de la celda de la cabeza
    caraCabeza: 0.64,    // centro de la cara dentro de la celda de la cabeza
    caraCelda: 0.49,     // centro de los rasgos dentro de la celda de la cara
    ojoY: 0.44, ojoX: [0.345, 0.70], ojoR: 0.1,
  };
  HP.dibujo.clienteArte = function (ctx, cx, piesY, t, aspecto, tramo, bob, ojosCerrados) {
    const cuerpo = HP.sprite('cuerpo-' + aspecto.cuerpo), cabeza = HP.sprite('cabeza-' + aspecto.cabeza);
    const cara = HP.sprite('cara-' + tramo) || HP.sprite('cara-contento');
    if (!cuerpo || !cabeza || !cara) return null;
    const cw = t * 1.15 * (0.9 + (aspecto.ancho - 0.78) * 0.5), ch = cw * cuerpo.naturalHeight / cuerpo.naturalWidth;
    const yC = piesY - ch + (bob || 0);
    ctx.drawImage(cuerpo, cx - cw / 2, yC, cw, ch);
    // cabeza: el mentón apoya un poco dentro del cuello
    const hw = t * 1.25, hh = hw * cabeza.naturalHeight / cabeza.naturalWidth;
    const hy = yC + ch * 0.06 - hh * A.mentonCabeza;
    ctx.drawImage(cabeza, cx - hw / 2, hy, hw, hh);
    // cara: misma escala que la cabeza
    const fy = hy + hh * A.caraCabeza - hh * A.caraCelda;
    ctx.drawImage(cara, cx - hw / 2, fy, hw, hh);
    if (ojosCerrados && tramo !== 'feliz') {
      // parpadeo: se tapan los ojos con piel y se dibuja una rayita
      ctx.fillStyle = PIEL[aspecto.cabeza]; ctx.strokeStyle = HP.COLOR.contorno; ctx.lineWidth = hw * 0.025; ctx.lineCap = 'round';
      A.ojoX.forEach(ox => {
        const ex = cx - hw / 2 + hw * ox, ey = fy + hh * A.ojoY;
        ctx.beginPath(); ctx.ellipse(ex, ey, hw * A.ojoR, hh * A.ojoR * 1.25, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(ex - hw * 0.05, ey + hh * 0.01); ctx.lineTo(ex + hw * 0.05, ey + hh * 0.01); ctx.stroke();
      });
    }
    const r = hw * 0.38;
    return { cabezaY: hy + hh * A.caraCabeza, r };
  };

  // La Jefa: pose (saluda, senala, festeja) + cara encima. (x, y) = esquina de la celda; tam = lado.
  // Centro de la cara lisa en cada pose y centro de los rasgos en la celda de la cara, medidos sobre la hoja.
  const JEFA = {
    pose: { saluda: [0.58, 0.42], senala: [0.48, 0.42], festeja: [0.42, 0.42] },
    rasgos: [0.52, 0.49], escalaCara: 0.66,
    caras: { feliz: 'feliz', contento: 'contenta', contenta: 'contenta', neutro: 'neutra', neutra: 'neutra', seria: 'seria', sorprendida: 'sorprendida' },
  };
  HP.dibujo.jefaArte = function (ctx, x, y, tam, pose, cara) {
    pose = JEFA.pose[pose] ? pose : 'saluda';
    const cuerpo = HP.sprite('jefa-' + pose), rostro = HP.sprite('jefa-cara-' + (JEFA.caras[cara] || 'contenta'));
    if (!cuerpo || !rostro) return false;
    ctx.drawImage(cuerpo, x, y, tam, tam);
    const [hx, hy] = JEFA.pose[pose], k = JEFA.escalaCara;
    ctx.drawImage(rostro, x + tam * hx - tam * k * JEFA.rasgos[0], y + tam * hy - tam * k * JEFA.rasgos[1], tam * k, tam * k);
    return true;
  };

  // Dibuja un sprite dentro de un rectángulo, sin deformarlo, apoyado abajo y centrado.
  HP.dibujo.imagenEn = function (ctx, nombre, r) {
    const i = HP.sprite(nombre);
    if (!i) return false;
    const k = Math.min(r.w / i.naturalWidth, r.h / i.naturalHeight);
    const w = i.naturalWidth * k, h = i.naturalHeight * k;
    ctx.drawImage(i, r.x + (r.w - w) / 2, r.y + r.h - h, w, h);
    return true;
  };
})(window.HP);
