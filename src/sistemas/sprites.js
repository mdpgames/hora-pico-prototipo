// Sprites de arte/ (lista en arte/lista.js). Se cargan con <img>, así funciona con doble clic (file://).
// Si un sprite no cargó, cada función de dibujo usa su versión por código.
(function (HP) {
  'use strict';
  const img = {};
  (window.ARTE_LISTA || []).forEach(n => {
    const i = new Image();
    i.src = (window.ARTE_DATOS && window.ARTE_DATOS[n]) || 'arte/' + n + '.png?v=1797021885'; // ARTE_DATOS: el HTML único trae el arte adentro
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

  // Algunos sprites traen humo dibujado arriba; el juego ya hace su propio humo, así que se recorta
  // (fracción del alto donde empieza la comida). Así lo quemado tiene el mismo tamaño que lo cocido.
  const SIN_HUMO = { 'medallon-quemado': 0.42, 'papas-quemadas': 0.24 };
  const imagenBase = HP.dibujo.imagen;
  HP.dibujo.imagen = function (ctx, nombre, cx, cy, ancho) {
    const desde = SIN_HUMO[nombre];
    if (!desde) return imagenBase(ctx, nombre, cx, cy, ancho);
    const i = HP.sprite(nombre);
    if (!i) return false;
    const sy = i.naturalHeight * desde, sh = i.naturalHeight - sy, alto = ancho * sh / i.naturalWidth;
    ctx.drawImage(i, 0, sy, i.naturalWidth, sh, cx - ancho / 2, cy - alto / 2, ancho, alto);
    return true;
  };

  // Cliente armado con piezas: cuerpo + cabeza lisa + cara según el tramo de paciencia.
  // Las cabezas y las caras se recortaron con la celda entera, así que comparten tamaño y posición.
  // Piel media y centro de la cara de cada cabeza (fracción del ancho de la celda), medidos con
  // herramientas/mascaras-piel.ps1. La cara se achica y se centra en la cara de cada cabeza, y se recorta
  // con su máscara de piel: así los cachetes y las cejas no pisan el contorno ni el pelo.
  const PIEL = { 1: '#fdd0a8', 2: '#e4a479', 3: '#b77045', 4: '#fdcfa7', 5: '#e9a87b' };
  const CENTRO = { 1: 0.535, 2: 0.50, 3: 0.492, 4: 0.481, 5: 0.487 };
  const A = { // proporciones medidas sobre la hoja de clientes (fracciones de la celda)
    mentonCabeza: 0.9,   // dónde está el mentón dentro de la celda de la cabeza
    caraCabeza: 0.64,    // centro de la cara dentro de la celda de la cabeza
    caraCelda: 0.49,     // centro de los rasgos dentro de la celda de la cara
    rasgosX: 0.5225,     // centro entre los ojos dentro de la celda de la cara
    escalaCara: 0.86,    // la cara de la hoja es más ancha que las caras de las cabezas
    ojoY: 0.44, ojoX: [0.345, 0.70], ojoR: 0.1,
  };
  // Cabeza + cara ya armadas, una vez por combinación (no se recalcula en cada cuadro)
  const cacheCabeza = {};
  function cabezaArmada(n, tramo, ojosCerrados) {
    const clave = n + '|' + tramo + '|' + (ojosCerrados ? 1 : 0);
    if (cacheCabeza[clave]) return cacheCabeza[clave];
    const cabeza = HP.sprite('cabeza-' + n), cara = HP.sprite('cara-' + tramo) || HP.sprite('cara-contento');
    if (!cabeza || !cara) return null;
    const W = cabeza.naturalWidth, H = cabeza.naturalHeight, K = 2; // al doble, para que no se vea borroso
    const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const out = lienzo(W * K, H * K), o = out.getContext('2d');
    o.drawImage(cabeza, 0, 0, W * K, H * K);
    // la cara, en su propia capa, recortada con la piel
    const capa = lienzo(W * K, H * K), c = capa.getContext('2d');
    const s = A.escalaCara, fw = W * K * s, fh = H * K * s;
    const fx = W * K * CENTRO[n] - fw * A.rasgosX, fy = H * K * A.caraCabeza - fh * A.caraCelda;
    c.drawImage(cara, fx, fy, fw, fh);
    if (ojosCerrados && tramo !== 'feliz') { // parpadeo: se tapan los ojos con piel y se dibuja una rayita
      c.fillStyle = PIEL[n]; c.strokeStyle = HP.COLOR.contorno; c.lineWidth = fw * 0.025; c.lineCap = 'round';
      A.ojoX.forEach(ox => {
        const ex = fx + fw * ox, ey = fy + fh * A.ojoY;
        c.beginPath(); c.ellipse(ex, ey, fw * A.ojoR, fh * A.ojoR * 1.25, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.moveTo(ex - fw * 0.05, ey + fh * 0.01); c.lineTo(ex + fw * 0.05, ey + fh * 0.01); c.stroke();
      });
    }
    const mascara = HP.sprite('cabeza-' + n + '-piel');
    if (mascara) { c.globalCompositeOperation = 'destination-in'; c.drawImage(mascara, 0, 0, W * K, H * K); }
    o.drawImage(capa, 0, 0);
    return (cacheCabeza[clave] = out);
  }

  // Cuerpo con la piel (cuello y manos) del mismo tono que la cabeza: se multiplica la máscara
  // arte/cuerpo-N-piel.png (herramientas/mascaras-cuerpo.ps1) por piel de la cabeza / piel del cuerpo.
  const PIEL_CUERPO = { 1: '#fbcca0', 2: '#fbc392', 3: '#fcc08e', 4: '#fcc18f', 5: '#fccc9f' };
  const cacheCuerpo = {};
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  function cuerpoArmado(n, cabeza) {
    const clave = n + '|' + cabeza;
    if (cacheCuerpo[clave] !== undefined) return cacheCuerpo[clave];
    const cuerpo = HP.sprite('cuerpo-' + n), mascara = HP.sprite('cuerpo-' + n + '-piel');
    if (!cuerpo) return null;
    const objetivo = rgb(PIEL[cabeza]), base = rgb(PIEL_CUERPO[n]);
    const k = objetivo.map((v, i) => Math.min(1, v / base[i]));
    if (k.every(v => v > 0.97)) { cacheCuerpo[clave] = cuerpo; return cuerpo; }
    if (!mascara) return cuerpo; // todavía cargando: se arma en el próximo cuadro
    const W = cuerpo.naturalWidth, H = cuerpo.naturalHeight;
    const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const tinta = mk(), t = tinta.getContext('2d');
    [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => t.drawImage(mascara, dx, dy)); // 1 px más, para tapar el borde suave
    t.globalCompositeOperation = 'source-in';
    t.fillStyle = 'rgb(' + k.map(v => Math.round(v * 255)).join(',') + ')'; t.fillRect(0, 0, W, H);
    const out = mk(), o = out.getContext('2d');
    o.drawImage(cuerpo, 0, 0);
    o.globalCompositeOperation = 'multiply'; o.drawImage(tinta, 0, 0);
    o.globalCompositeOperation = 'destination-in'; o.drawImage(cuerpo, 0, 0);
    cacheCuerpo[clave] = out;
    return out;
  }

  HP.dibujo.clienteArte = function (ctx, cx, piesY, t, aspecto, tramo, bob, ojosCerrados) {
    const cuerpo = cuerpoArmado(aspecto.cuerpo, aspecto.cabeza), cabeza = HP.sprite('cabeza-' + aspecto.cabeza);
    const armada = cabezaArmada(aspecto.cabeza, tramo, ojosCerrados);
    if (!cuerpo || !cabeza || !armada) return null;
    const cw = t * 1.15 * (0.9 + (aspecto.ancho - 0.78) * 0.5), ch = cw * (cuerpo.naturalHeight || cuerpo.height) / (cuerpo.naturalWidth || cuerpo.width);
    const yC = piesY - ch + (bob || 0);
    ctx.drawImage(cuerpo, cx - cw / 2, yC, cw, ch);
    // cabeza: el mentón apoya un poco dentro del cuello
    const hw = t * 1.25, hh = hw * cabeza.naturalHeight / cabeza.naturalWidth;
    const hy = yC + ch * 0.06 - hh * A.mentonCabeza;
    ctx.drawImage(armada, cx - hw / 2, hy, hw, hh);
    const r = hw * 0.38;
    return { cabezaY: hy + hh * A.caraCabeza, r };
  };

  // La Jefa: pose (saluda, senala, festeja) + cara encima, recortada con la máscara de piel de la pose.
  // (x, y) = esquina de la celda; tam = lado. Centros medidos con herramientas/mascaras-piel.ps1.
  const JEFA = {
    pose: { saluda: [0.546, 0.42], senala: [0.485, 0.42], festeja: [0.424, 0.42] },
    rasgos: [0.52, 0.49], escalaCara: 0.6,
    caras: { feliz: 'feliz', contento: 'contenta', contenta: 'contenta', neutro: 'neutra', neutra: 'neutra', seria: 'seria', sorprendida: 'sorprendida' },
  };
  const cacheJefa = {};
  function jefaArmada(pose, cara) {
    const clave = pose + '|' + cara;
    if (cacheJefa[clave]) return cacheJefa[clave];
    const cuerpo = HP.sprite('jefa-' + pose), rostro = HP.sprite('jefa-cara-' + cara);
    if (!cuerpo || !rostro) return null;
    const N = cuerpo.naturalWidth * 2;
    const lienzo = () => { const c = document.createElement('canvas'); c.width = N; c.height = N; return c; };
    const out = lienzo(), o = out.getContext('2d');
    o.drawImage(cuerpo, 0, 0, N, N);
    const capa = lienzo(), c = capa.getContext('2d');
    const [hx, hy] = JEFA.pose[pose], k = JEFA.escalaCara;
    c.drawImage(rostro, N * hx - N * k * JEFA.rasgos[0], N * hy - N * k * JEFA.rasgos[1], N * k, N * k);
    const mascara = HP.sprite('jefa-' + pose + '-piel');
    if (mascara) { c.globalCompositeOperation = 'destination-in'; c.drawImage(mascara, 0, 0, N, N); }
    o.drawImage(capa, 0, 0);
    return (cacheJefa[clave] = out);
  }
  HP.dibujo.jefaArte = function (ctx, x, y, tam, pose, cara) {
    pose = JEFA.pose[pose] ? pose : 'saluda';
    const armada = jefaArmada(pose, JEFA.caras[cara] || 'contenta');
    if (!armada) return false;
    ctx.drawImage(armada, x, y, tam, tam);
    return true;
  };

  // La Jefa detrás de un pedazo de mostrador (el dibujo termina en la cintura: el mostrador tapa el corte).
  // El mostrador se arma con sus dos puntas sin deformar y el medio estirado a lo ancho.
  HP.dibujo.jefaEnMostrador = function (ctx, tam, pose, cara) {
    if (!HP.dibujo.jefaArte(ctx, 0, 0, tam, pose, cara)) return false;
    const mo = HP.sprite('mostrador');
    if (!mo) return true;
    const y0 = tam * HP.dibujo.JEFA_MOSTRADOR, alto = tam - y0, k = alto / (mo.naturalHeight * 0.4);
    const sh = alto / k, punta = 90, dp = punta * k;
    ctx.drawImage(mo, 0, 0, punta, sh, 0, y0, dp, alto);
    ctx.drawImage(mo, punta, 0, mo.naturalWidth - 2 * punta, sh, dp, y0, tam - 2 * dp, alto);
    ctx.drawImage(mo, mo.naturalWidth - punta, 0, punta, sh, tam - dp, y0, dp, alto);
    return true;
  };
  HP.dibujo.JEFA_MOSTRADOR = 0.86;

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
