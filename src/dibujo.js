// Dibujo provisorio por código (F1–F3). En F4 se reemplaza por sprites; las firmas se mantienen.
(function (HP) {
  'use strict';

  const C = {
    contorno: '#3B2418',
    crema: '#FFF6E5',
    madera: '#E8C9A0',
    maderaMedia: '#C68E5A',
    menta: '#CFE8E0',
    tomate: '#E5413A',
    queso: '#FFC93C',
    pan: '#E9A23B',
    panClaro: '#F6C66E',
    carneCruda: '#F2A1A1',
    carneCocida: '#8B4A2B',
    quemado: '#3A2A24',
    papas: '#FFD86B',
    papasCrudas: '#F3E7C0',
    agua: '#7EC8F0',
    gaseosa: '#5A2E1A',
    ok: '#1F9E89',
    error: '#E5413A',
    dorado: '#FFB400',
    mejillas: '#FF9AA2',
    pieles: ['#FFD9B8', '#D9A07A', '#8D5A3B'],
  };
  HP.COLOR = C;

  const D = {};
  HP.dibujo = D;

  D.rr = function (ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  function relleno(ctx, color, grosor) {
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = grosor || 4;
    ctx.strokeStyle = C.contorno;
    ctx.stroke();
  }

  D.panel = function (ctx, x, y, w, h, color, r) {
    D.rr(ctx, x, y, w, h, r || 18);
    relleno(ctx, color || C.crema, 4);
  };

  // ---- Ingredientes y productos. (cx, cy) = centro; t = tamaño de referencia (≈ ancho).
  D.medallon = function (ctx, cx, cy, t, estado) {
    if (D.imagen && D.imagen(ctx, 'medallon-' + (estado === 'listo' ? 'cocido' : estado === 'quemado' ? 'quemado' : 'crudo'), cx, cy, t * 0.95)) return;
    const k = estado === 'listo' ? 1.1 : estado === 'quemado' ? 0.85 : 1;
    const w = t * 0.9 * k, h = t * (estado === 'crudo' ? 0.32 : 0.42) * k;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
    relleno(ctx, estado === 'crudo' ? C.carneCruda : estado === 'listo' ? C.carneCocida : C.quemado);
    if (estado === 'listo') { // brillo
      ctx.beginPath();
      ctx.ellipse(cx - w * 0.2, cy - h * 0.15, w * 0.12, h * 0.12, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fill();
    }
    if (estado === 'quemado') { // grietas
      ctx.strokeStyle = '#120a07';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.25, cy - h * 0.1); ctx.lineTo(cx - w * 0.05, cy + h * 0.15); ctx.lineTo(cx + w * 0.1, cy - h * 0.1);
      ctx.moveTo(cx + w * 0.15, cy + h * 0.1); ctx.lineTo(cx + w * 0.3, cy - h * 0.05);
      ctx.stroke();
    }
  };

  D.hamburguesa = function (ctx, cx, cy, t, conCarne) {
    if (D.imagen && D.imagen(ctx, conCarne ? 'hamburguesa' : 'pan', cx, cy - (conCarne ? t * 0.08 : 0), t * (conCarne ? 0.95 : 1.05))) return;
    const w = t * 0.95;
    // pan de abajo
    D.rr(ctx, cx - w / 2, cy + t * 0.08, w, t * 0.2, t * 0.08);
    relleno(ctx, C.pan);
    if (conCarne) {
      D.rr(ctx, cx - w * 0.52, cy - t * 0.06, w * 1.04, t * 0.17, t * 0.08);
      relleno(ctx, C.carneCocida);
      // pan de arriba (cúpula)
      ctx.beginPath();
      ctx.moveTo(cx - w / 2, cy - t * 0.06);
      ctx.quadraticCurveTo(cx - w / 2, cy - t * 0.45, cx, cy - t * 0.45);
      ctx.quadraticCurveTo(cx + w / 2, cy - t * 0.45, cx + w / 2, cy - t * 0.06);
      ctx.closePath();
      relleno(ctx, C.pan);
      ctx.fillStyle = C.crema; // semillas
      [[-0.2, -0.28], [0.05, -0.33], [0.22, -0.24], [-0.05, -0.2]].forEach(([dx, dy]) => {
        ctx.beginPath(); ctx.ellipse(cx + dx * w, cy + dy * t, t * 0.03, t * 0.018, 0.4, 0, Math.PI * 2); ctx.fill();
      });
    } else {
      // pan abierto esperando la carne: tapa al costado, más clara
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(cx - w / 2, cy + t * 0.02);
      ctx.quadraticCurveTo(cx, cy - t * 0.3, cx + w / 2, cy + t * 0.02);
      ctx.closePath();
      relleno(ctx, C.panClaro, 3);
      ctx.globalAlpha = 1;
    }
  };

  D.papas = function (ctx, cx, cy, t, estado) {
    if (D.imagen && D.imagen(ctx, 'papas-' + (estado === 'crudo' ? 'crudas' : estado === 'quemado' ? 'quemadas' : 'listas'), cx, cy, t * (estado === 'crudo' ? 0.95 : 0.75))) return;
    const color = estado === 'crudo' ? C.papasCrudas : estado === 'quemado' ? '#5A3D2A' : C.papas;
    // palitos
    for (let i = -3; i <= 3; i++) {
      const x = cx + i * t * 0.09, alto = t * (0.42 + ((i * 7) % 3) * 0.05);
      D.rr(ctx, x - t * 0.035, cy - alto * 0.75, t * 0.07, alto, 3);
      relleno(ctx, color, 2.5);
    }
    // cucurucho
    ctx.beginPath();
    ctx.moveTo(cx - t * 0.36, cy - t * 0.08);
    ctx.lineTo(cx + t * 0.36, cy - t * 0.08);
    ctx.lineTo(cx + t * 0.26, cy + t * 0.38);
    ctx.lineTo(cx - t * 0.26, cy + t * 0.38);
    ctx.closePath();
    relleno(ctx, C.tomate);
    if (estado === 'quemado') {
      ctx.fillStyle = 'rgba(40,25,20,0.35)';
      ctx.fill();
    }
  };

  D.vaso = function (ctx, cx, cy, t, nivel, bebida) {
    const vacio = HP.sprite && HP.sprite('vaso-vacio'), lleno = HP.sprite && HP.sprite('vaso-agua');
    if (vacio && lleno && bebida !== 'gaseosa') {
      // vaso vacío y, encima, la parte de abajo del vaso lleno según el nivel
      const w = t * 0.66, h = w * vacio.naturalHeight / vacio.naturalWidth, x = cx - w / 2, y = cy - h / 2;
      ctx.drawImage(vacio, x, y, w, h);
      const k = Math.min(1, Math.max(0, nivel || 0));
      if (k > 0) {
        const fondo = 0.1, tope = 0.27; // parte del sprite donde está el agua (de abajo hacia arriba)
        const corte = k >= 1 ? 0 : 1 - (fondo + (1 - fondo - tope) * k);
        const sy = lleno.naturalHeight * corte;
        ctx.drawImage(lleno, 0, sy, lleno.naturalWidth, lleno.naturalHeight - sy, x, y + h * corte, w, h * (1 - corte));
      }
      return;
    }
    const arriba = t * 0.62, abajo = t * 0.46, alto = t * 0.78;
    const y0 = cy - alto / 2, y1 = cy + alto / 2;
    const camino = () => {
      ctx.beginPath();
      ctx.moveTo(cx - arriba / 2, y0); ctx.lineTo(cx + arriba / 2, y0);
      ctx.lineTo(cx + abajo / 2, y1); ctx.lineTo(cx - abajo / 2, y1); ctx.closePath();
    };
    camino();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fill();
    if (nivel > 0) {
      ctx.save();
      camino(); ctx.clip();
      const yl = y1 - alto * Math.min(1, nivel) * 0.92;
      ctx.fillStyle = bebida === 'gaseosa' ? C.gaseosa : C.agua;
      ctx.fillRect(cx - arriba, yl, arriba * 2, y1 - yl);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(cx - arriba * 0.3, yl + 4, arriba * 0.1, (y1 - yl) * 0.6);
      ctx.restore();
    }
    camino();
    ctx.lineWidth = 4; ctx.strokeStyle = C.contorno; ctx.stroke();
  };

  // Producto genérico por nombre (para globos y Bandejas).
  D.producto = function (ctx, nombre, cx, cy, t, opciones) {
    opciones = opciones || {};
    if (nombre === 'agua' || nombre === 'gaseosa') D.vaso(ctx, cx, cy, t, 1, nombre);
    else if (nombre === 'hamburguesa') D.hamburguesa(ctx, cx, cy, t, opciones.conCarne !== false);
    else if (nombre === 'papas') D.papas(ctx, cx, cy, t, 'listo');
  };

  // ---- Íconos de estado (siempre con forma, no solo color) [05-R8]
  D.tilde = function (ctx, cx, cy, r) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    relleno(ctx, C.ok, 3);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.28; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(cx - r * 0.45, cy); ctx.lineTo(cx - r * 0.1, cy + r * 0.38); ctx.lineTo(cx + r * 0.5, cy - r * 0.35); ctx.stroke();
    ctx.lineCap = 'butt';
  };
  D.cruz = function (ctx, cx, cy, r) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    relleno(ctx, C.error, 3);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.28; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.38, cy - r * 0.38); ctx.lineTo(cx + r * 0.38, cy + r * 0.38);
    ctx.moveTo(cx + r * 0.38, cy - r * 0.38); ctx.lineTo(cx - r * 0.38, cy + r * 0.38);
    ctx.stroke(); ctx.lineCap = 'butt';
  };

  // Accesorio de cada tipo de cliente (DISENO §7.2): se distinguen por la silueta, no por el color.
  // Tranqui: sombrero de paja · Apurado: reloj grande al lado de la cabeza · Camionero: gorra.
  D.accesorio = function (ctx, tipo, cx, cabezaY, r) {
    if (tipo === 'tranqui') {
      const y = cabezaY - r * 0.78;
      ctx.beginPath(); ctx.ellipse(cx, y, r * 1.35, r * 0.28, 0, 0, Math.PI * 2); relleno(ctx, '#E8C66A', 3);
      D.rr(ctx, cx - r * 0.62, y - r * 0.62, r * 1.24, r * 0.66, r * 0.3); relleno(ctx, '#E8C66A', 3);
      ctx.fillStyle = '#C9607A'; ctx.fillRect(cx - r * 0.6, y - r * 0.16, r * 1.2, r * 0.14);
    } else if (tipo === 'apurado') {
      const x = cx + r * 1.25, y = cabezaY - r * 0.6, rr = r * 0.55;
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); relleno(ctx, '#fff', 3);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - rr * 0.7); ctx.moveTo(x, y); ctx.lineTo(x + rr * 0.5, y + rr * 0.15);
      ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = C.contorno; ctx.stroke();
    } else if (tipo === 'camionero') {
      const y = cabezaY - r * 0.55;
      ctx.beginPath(); ctx.arc(cx, y, r * 0.88, Math.PI, 0); ctx.closePath(); relleno(ctx, '#C94A3A', 3);
      D.rr(ctx, cx + r * 0.2, y - r * 0.08, r * 1.05, r * 0.22, r * 0.1); relleno(ctx, '#9E3328', 3);
    }
  };

  // Estrella dorada en círculo: ícono del Perfecto (se distingue del tilde también en gris).
  D.estrellaIcono = function (ctx, cx, cy, r) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    relleno(ctx, C.dorado, 3);
    ctx.fillStyle = '#fff';
    D.estrella(ctx, cx, cy + r * 0.05, r * 0.68); ctx.fill();
  };

  // Anillo de progreso de cocción. fase: 'cocinando' | 'listo' | 'aviso' | 'quemado'
  D.anillo = function (ctx, cx, cy, r, prog, fase, titila) {
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(59,36,24,0.25)'; ctx.stroke();
    let color = '#F5F5F5';
    if (fase === 'listo') color = C.ok;
    if (fase === 'aviso') color = titila ? C.error : '#FFFFFF'; // rojo ↔ blanco: se nota también sin color
    if (fase === 'quemado') color = C.quemado;
    if (fase === 'perfecto') { color = C.dorado; ctx.lineWidth = 12; }
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, prog));
    ctx.strokeStyle = color; ctx.stroke();
  };

  // ---- Corazones de paciencia: lleno, medio, vacío
  D.corazon = function (ctx, cx, cy, s, lleno) {
    const camino = () => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.45);
      ctx.bezierCurveTo(cx - s * 0.75, cy - s * 0.05, cx - s * 0.45, cy - s * 0.6, cx, cy - s * 0.22);
      ctx.bezierCurveTo(cx + s * 0.45, cy - s * 0.6, cx + s * 0.75, cy - s * 0.05, cx, cy + s * 0.45);
      ctx.closePath();
    };
    camino(); ctx.fillStyle = '#fff'; ctx.fill();
    if (lleno > 0) {
      ctx.save(); camino(); ctx.clip();
      ctx.fillStyle = C.tomate;
      ctx.fillRect(cx - s, cy - s, lleno >= 1 ? s * 2 : s, s * 2);
      ctx.restore();
    }
    camino(); ctx.lineWidth = 2.5; ctx.strokeStyle = C.contorno; ctx.stroke();
  };

  // ---- Cliente provisorio. tramo: 'contento' | 'neutro' | 'impaciente' | 'enojado' | 'feliz'
  D.cliente = function (ctx, cx, piesY, esc, aspecto, tramo, bob, ojosCerrados) {
    const t = 120 * esc;
    const conArte = D.clienteArte && D.clienteArte(ctx, cx, piesY, t, aspecto, tramo, bob, ojosCerrados);
    if (conArte) return conArte;
    const cuerpoW = t * aspecto.ancho, cuerpoH = t * 0.9;
    const yC = piesY - cuerpoH + (bob || 0);
    // cuerpo
    D.rr(ctx, cx - cuerpoW / 2, yC, cuerpoW, cuerpoH + 10, t * 0.3);
    relleno(ctx, aspecto.ropa);
    // cabeza
    const r = t * 0.42, cy = yC - r * 0.75;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    relleno(ctx, aspecto.piel);
    // pelo simple
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.15, r * 1.0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.lineWidth = r * 0.35; ctx.strokeStyle = aspecto.pelo; ctx.stroke();
    D.cara(ctx, cx, cy + r * 0.1, r, tramo, ojosCerrados, aspecto.piel);
    return { cabezaY: cy, r };
  };

  D.cara = function (ctx, cx, cy, r, tramo, ojosCerrados, piel) {
    const ojoY = cy - r * 0.05, ojoX = r * 0.36;
    ctx.fillStyle = C.contorno;
    // ojos (parpadeo: rayita)
    if (ojosCerrados) {
      ctx.strokeStyle = C.contorno; ctx.lineWidth = r * 0.07; ctx.lineCap = 'round';
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(cx + s * ojoX - r * 0.1, ojoY); ctx.lineTo(cx + s * ojoX + r * 0.1, ojoY); ctx.stroke(); });
    } else [-1, 1].forEach(s => {
      ctx.beginPath(); ctx.ellipse(cx + s * ojoX, ojoY, r * 0.1, r * 0.14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(cx + s * ojoX - r * 0.03, ojoY - r * 0.05, r * 0.04, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.contorno;
    });
    // mejillas
    ctx.fillStyle = C.mejillas;
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(cx + s * r * 0.55, cy + r * 0.2, r * 0.14, r * 0.08, 0, 0, Math.PI * 2); ctx.fill(); });
    // cejas (el rasgo más grande, [05 §4.2])
    ctx.strokeStyle = C.contorno; ctx.lineWidth = r * 0.1; ctx.lineCap = 'round';
    const ceja = { contento: 0, feliz: -0.1, neutro: 0, impaciente: 0.15, enojado: 0.35 }[tramo] || 0;
    [-1, 1].forEach(s => {
      ctx.beginPath();
      ctx.moveTo(cx + s * (ojoX - r * 0.18), ojoY - r * 0.3 - (tramo === 'enojado' ? 0 : ceja * r * 0.3));
      ctx.lineTo(cx + s * (ojoX + r * 0.18), ojoY - r * 0.3 - (tramo === 'enojado' ? ceja * r * 0.6 : 0));
      ctx.stroke();
    });
    // boca
    ctx.beginPath();
    const by = cy + r * 0.42;
    if (tramo === 'feliz') {
      ctx.arc(cx, by - r * 0.08, r * 0.28, 0.1, Math.PI - 0.1); ctx.closePath();
      ctx.fillStyle = C.contorno; ctx.fill();
    } else if (tramo === 'contento') {
      ctx.arc(cx, by - r * 0.12, r * 0.22, 0.3, Math.PI - 0.3); ctx.stroke();
    } else if (tramo === 'neutro') {
      ctx.moveTo(cx - r * 0.16, by); ctx.lineTo(cx + r * 0.16, by); ctx.stroke();
    } else if (tramo === 'impaciente') {
      ctx.moveTo(cx - r * 0.18, by + r * 0.02); ctx.quadraticCurveTo(cx, by - r * 0.08, cx + r * 0.18, by + r * 0.06); ctx.stroke();
    } else {
      ctx.arc(cx, by + r * 0.14, r * 0.2, Math.PI + 0.35, -0.35); ctx.stroke();
    }
    ctx.lineCap = 'butt';
  };

  // Nubecita en punta sobre el cliente enojado (forma = urgencia) [05-R19]
  D.nubeEnojo = function (ctx, cx, cy, s) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, rr = i % 2 ? s * 0.5 : s;
      ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr * 0.8);
    }
    ctx.closePath();
    relleno(ctx, '#6B6B6B', 2.5);
  };

  // Llamita de la Racha. fuerza 0..1 la hace más grande y más amarilla.
  D.llama = function (ctx, cx, cy, s, fuerza) {
    const k = 0.8 + 0.3 * (fuerza || 0);
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * k);
    ctx.quadraticCurveTo(cx + s * 0.75, cy - s * 0.1, cx + s * 0.5, cy + s * 0.45);
    ctx.quadraticCurveTo(cx, cy + s * 0.8, cx - s * 0.5, cy + s * 0.45);
    ctx.quadraticCurveTo(cx - s * 0.75, cy - s * 0.1, cx, cy - s * k);
    ctx.closePath();
    relleno(ctx, '#FF8A3D', 3);
    ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.25, s * 0.22, s * 0.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD84A'; ctx.fill();
  };

  // Mano que señala con el índice (ayuda). (x, y) = punta del dedo.
  D.mano = function (ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    // dedo índice
    D.rr(ctx, -s * 0.09, 0, s * 0.18, s * 0.55, s * 0.09);
    relleno(ctx, '#FFFFFF', 3);
    // palma con los otros dedos doblados
    D.rr(ctx, -s * 0.12, s * 0.38, s * 0.5, s * 0.42, s * 0.16);
    relleno(ctx, '#FFFFFF', 3);
    ctx.strokeStyle = C.contorno; ctx.lineWidth = 2;
    [0.1, 0.22].forEach(dx => { ctx.beginPath(); ctx.moveTo(s * dx, s * 0.42); ctx.lineTo(s * dx, s * 0.56); ctx.stroke(); });
    // puño de la manga
    D.rr(ctx, -s * 0.14, s * 0.76, s * 0.54, s * 0.16, s * 0.05);
    relleno(ctx, '#4A90C2', 3);
    ctx.restore();
  };

  D.moneda = function (ctx, cx, cy, r) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    relleno(ctx, '#FFC93C', 4);
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#B07800'; ctx.stroke();
  };

  // Texto display en el lienzo: sombra dura, contorno grueso por fuera y relleno claro [08-R18, R23]
  D.FUENTE = '"Lilita One", Nunito, "Trebuchet MS", sans-serif';
  D.texto = function (ctx, txt, x, y, tam, opciones) {
    const o = opciones || {};
    ctx.save();
    ctx.font = tam + 'px ' + D.FUENTE;
    ctx.textAlign = o.alinear || 'left'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.miterLimit = 2;
    const g = tam * (o.grosor || 0.2);
    ctx.fillStyle = C.contorno; ctx.strokeStyle = C.contorno; ctx.lineWidth = g * 2;
    ctx.strokeText(txt, x, y + tam * 0.08); ctx.fillText(txt, x, y + tam * 0.08); // sombra
    ctx.strokeText(txt, x, y);
    if (o.degrade !== false) {
      const gr = ctx.createLinearGradient(0, y - tam * 0.45, 0, y + tam * 0.45);
      gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, o.color || '#FFF1C9');
      ctx.fillStyle = gr;
    } else ctx.fillStyle = o.color || '#fff';
    ctx.fillText(txt, x, y);
    const w = ctx.measureText(txt).width;
    ctx.restore();
    return w;
  };

  // Cara como ícono (Resultado): disco de piel con contorno y los rasgos encima, para que se lea sobre el panel claro
  D.caraIcono = function (ctx, cx, cy, r, tramo) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    relleno(ctx, '#FDD0A8', Math.max(2, r * 0.14));
    D.cara(ctx, cx, cy + r * 0.08, r * 0.82, tramo);
  };

  D.cabecita = function (ctx, cx, cy) {
    ctx.beginPath(); ctx.arc(cx, cy - 6, 13, 0, Math.PI * 2);
    relleno(ctx, '#FFD9B8', 3);
    D.rr(ctx, cx - 16, cy + 9, 32, 17, 8);
    relleno(ctx, '#4A90C2', 3);
  };

  D.candado = function (ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.15, s * 0.32, Math.PI, 0);
    ctx.lineWidth = s * 0.12; ctx.strokeStyle = C.contorno; ctx.stroke();
    D.rr(ctx, cx - s * 0.45, cy - s * 0.15, s * 0.9, s * 0.7, s * 0.12);
    relleno(ctx, '#C9A227', 3);
    ctx.beginPath(); ctx.arc(cx, cy + s * 0.15, s * 0.08, 0, Math.PI * 2); ctx.fillStyle = C.contorno; ctx.fill();
  };

  // La Jefa provisoria: encargada adulta, delantal con el color de la marca (F4 trae el arte).
  D.jefa = function (ctx, cx, cy, s, cara) {
    const colorMarca = (HP.MARCA && HP.MARCA.color) || '#E8602C';
    // cuerpo y delantal
    D.rr(ctx, cx - s * 0.42, cy + s * 0.2, s * 0.84, s * 0.8, s * 0.3);
    relleno(ctx, '#FFFFFF', 4);
    D.rr(ctx, cx - s * 0.26, cy + s * 0.32, s * 0.52, s * 0.62, s * 0.1);
    relleno(ctx, colorMarca, 3);
    // cabeza
    const r = s * 0.3;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    relleno(ctx, '#D9A07A', 4);
    // rodete
    ctx.beginPath(); ctx.arc(cx, cy - r * 1.05, r * 0.38, 0, Math.PI * 2);
    relleno(ctx, '#5A3420', 3);
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.2, r * 1.0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.lineWidth = r * 0.35; ctx.strokeStyle = '#5A3420'; ctx.stroke();
    D.cara(ctx, cx, cy + r * 0.1, r, cara || 'contento', false);
  };

  // Dibujo de cada novedad para la Previa y el "Mañana:" del Resultado.
  // Dibujo de cada novedad (Previa y "Mañana:"). Entra en un rectángulo de 1,7 s × s centrado en (cx, cy).
  // Usa el arte del juego cuando está; si no, el dibujo por código.
  D.novedad = function (ctx, clave, cx, cy, s) {
    const spr = (n, x, y, w) => { const i = HP.sprite && HP.sprite(n); if (!i) return false; const h = w * i.naturalHeight / i.naturalWidth; ctx.drawImage(i, x - w / 2, y - h, w, h); return h; };
    const arte = HP.sprite && HP.sprite('mostrador');
    if (arte) switch (clave) {
      case 'plancha': if (spr('plancha-encendida', cx, cy + s * 0.48, s * 1.25)) { D.medallon(ctx, cx, cy - s * 0.02, s * 0.42, 'listo'); return; } break;
      case 'freidora': if (spr('freidora-encendida', cx, cy + s * 0.48, s * 0.95)) { D.papas(ctx, cx, cy - s * 0.12, s * 0.42, 'listo'); return; } break;
      case 'calentador': if (spr('calentador-encendido', cx, cy + s * 0.48, s * 1.1)) { D.hamburguesa(ctx, cx, cy + s * 0.12, s * 0.34, true); return; } break;
      case 'puesto2': { // dos clientes, cada uno detrás de su Bandeja en el mostrador
        const a1 = { cuerpo: 2, cabeza: 3, ancho: 0.9 }, a2 = { cuerpo: 4, cabeza: 1, ancho: 0.85 };
        const t = s * 0.36, pies = cy + s * 0.34, yMo = cy + s * 0.24;
        if (!D.clienteArte || !D.clienteArte(ctx, cx - s * 0.42, pies, t, a1, 'contento', 0, false)) break;
        D.clienteArte(ctx, cx + s * 0.42, pies, t, a2, 'contento', 0, false);
        const mo = HP.sprite('mostrador');
        ctx.drawImage(mo, 0, 0, mo.naturalWidth, mo.naturalHeight * 0.45, cx - s * 0.85, yMo, s * 1.7, s * 0.3);
        ctx.fillStyle = C.contorno; ctx.fillRect(cx - s * 0.85, yMo + s * 0.3 - 2, s * 1.7, 2);
        [-1, 1].forEach(k => { if (!spr('bandeja', cx + k * s * 0.42, yMo + s * 0.06, s * 0.48)) { D.rr(ctx, cx + k * s * 0.42 - s * 0.3, yMo, s * 0.6, s * 0.12, 6); relleno(ctx, '#F4E9D8', 2); } });
        return;
      }
    }
    switch (clave) {
      case 'plancha':
        D.rr(ctx, cx - s * 0.55, cy - s * 0.3, s * 1.1, s * 0.6, s * 0.12); relleno(ctx, '#9AA3A8');
        D.medallon(ctx, cx, cy, s * 0.7, 'listo');
        break;
      case 'puesto2':
        D.cliente(ctx, cx - s * 0.32, cy + s * 0.45, s * 0.006, { ropa: '#4A90C2', pelo: '#3B2418', piel: '#FFD9B8', ancho: 0.85 }, 'contento', 0);
        D.cliente(ctx, cx + s * 0.32, cy + s * 0.45, s * 0.006, { ropa: '#C9607A', pelo: '#D9B24A', piel: '#D9A07A', ancho: 0.85 }, 'contento', 0);
        break;
      case 'corazones':
        for (let i = 0; i < 5; i++) D.corazon(ctx, cx - s * 0.5 + i * s * 0.25, cy, s * 0.22, i < 3 ? 1 : i === 3 ? 0.5 : 0);
        break;
      case 'freidora':
        D.papas(ctx, cx, cy, s * 0.8, 'listo');
        break;
      case 'dosItems':
        D.hamburguesa(ctx, cx - s * 0.28, cy + s * 0.05, s * 0.5, true);
        D.vaso(ctx, cx + s * 0.3, cy, s * 0.5, 1, 'agua');
        break;
      case 'quemado':
        D.medallon(ctx, cx - s * 0.2, cy, s * 0.6, 'quemado');
        D.cruz(ctx, cx + s * 0.12, cy - s * 0.2, s * 0.12);
        break;
      case 'calentador':
        D.rr(ctx, cx - s * 0.5, cy - s * 0.4, s, s * 0.16, s * 0.08); relleno(ctx, '#FF9A3C');
        D.hamburguesa(ctx, cx, cy + s * 0.12, s * 0.5, true);
        break;
      case 'meta':
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = '#FFC93C'; D.estrella(ctx, cx - s * 0.35 + i * s * 0.35, cy, s * 0.17); ctx.fill();
          ctx.lineWidth = 3; ctx.strokeStyle = C.contorno; ctx.stroke();
        }
        break;
      case 'fiesta':
        ctx.beginPath(); ctx.moveTo(cx - s * 0.7, cy - s * 0.2); ctx.quadraticCurveTo(cx, cy - s * 0.05, cx + s * 0.7, cy - s * 0.2); ctx.lineWidth = 3; ctx.strokeStyle = C.contorno; ctx.stroke();
        ['#E5413A', '#FFC93C', '#1F9E89', '#4A90C2'].forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          const x = cx - s * 0.45 + i * s * 0.3;
          ctx.moveTo(x - s * 0.12, cy - s * 0.15); ctx.lineTo(x + s * 0.12, cy - s * 0.15); ctx.lineTo(x, cy + s * 0.2); ctx.closePath();
          ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = C.contorno; ctx.stroke();
        });
        break;
      case 'perfecto':
        D.medallon(ctx, cx, cy, s * 0.6, 'listo');
        D.anillo(ctx, cx, cy, s * 0.42, 0.7, 'perfecto');
        break;
      case 'puesto3': case 'puesto4': {
        const n = clave === 'puesto3' ? 3 : 4, ropas = ['#4A90C2', '#C9607A', '#7BB662', '#E0A030'];
        for (let i = 0; i < n; i++) D.cliente(ctx, cx + (i - (n - 1) / 2) * s * (n === 3 ? 0.5 : 0.4), cy + s * 0.38, s * (n === 3 ? 0.32 : 0.28) / 120,
          { ropa: ropas[i], pelo: '#3B2418', piel: '#FFD9B8', ancho: 0.85, cuerpo: 1 + i, cabeza: 1 + ((i + 2) % 5) }, 'contento', 0);
        break;
      }
      case 'tranqui': case 'tranquis': case 'apurado': case 'apurados': case 'camionero': {
        const tipo = clave.replace(/s$/, ''), info = D.cliente(ctx, cx, cy + s * 0.4, s * 0.34 / 120, { ropa: '#4A90C2', pelo: '#3B2418', piel: '#FFD9B8', ancho: 0.9, cuerpo: 2, cabeza: 3 }, 'contento', 0);
        D.accesorio(ctx, tipo, cx, info.cabezaY, info.r);
        break;
      }
      case 'racha':
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx - s * 0.4 + i * s * 0.4, cy, s * 0.17, 0, Math.PI * 2); relleno(ctx, '#FFC93C', 3); }
        ctx.fillStyle = C.contorno; ctx.font = (s * 0.22) + 'px "Lilita One", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ['1', '2', '3'].forEach((t, i) => ctx.fillText(t, cx - s * 0.4 + i * s * 0.4, cy + 1));
        break;
      case 'tresItems':
        D.hamburguesa(ctx, cx - s * 0.45, cy + s * 0.05, s * 0.42, true);
        D.papas(ctx, cx, cy, s * 0.42, 'listo');
        D.vaso(ctx, cx + s * 0.45, cy, s * 0.42, 1, 'agua');
        break;
      case 'calor':
        ctx.beginPath(); ctx.arc(cx, cy, s * 0.26, 0, Math.PI * 2); relleno(ctx, '#FFC93C', 3);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * s * 0.34, cy + Math.sin(a) * s * 0.34); ctx.lineTo(cx + Math.cos(a) * s * 0.48, cy + Math.sin(a) * s * 0.48); ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.strokeStyle = '#E8602C'; ctx.stroke(); }
        break;
      case 'horaPico':
        for (let i = 0; i < 5; i++) D.cliente(ctx, cx - s * 0.6 + i * s * 0.3, cy + s * 0.38 - (i % 2) * s * 0.06, s * 0.24 / 120,
          { ropa: ['#4A90C2', '#C9607A', '#7BB662', '#E0A030', '#8E6CC0'][i], pelo: '#3B2418', piel: '#FFD9B8', ancho: 0.85, cuerpo: 1 + i, cabeza: 1 + ((i + 3) % 5) }, 'contento', 0);
        break;
      case 'fiestaLocal':
        D.novedad(ctx, 'fiesta', cx, cy, s);
        break;
      case 'local':
        D.rr(ctx, cx - s * 0.45, cy - s * 0.2, s * 0.9, s * 0.55, s * 0.06); relleno(ctx, '#F3D9B5');
        ctx.beginPath(); ctx.moveTo(cx - s * 0.55, cy - s * 0.2); ctx.lineTo(cx + s * 0.55, cy - s * 0.2); ctx.lineTo(cx + s * 0.45, cy - s * 0.45); ctx.lineTo(cx - s * 0.45, cy - s * 0.45); ctx.closePath();
        relleno(ctx, '#7BB662');
        break;
    }
  };
})(window.HP);
