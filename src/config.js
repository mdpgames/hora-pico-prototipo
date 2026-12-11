// CFG: TODO el balance del juego. Espejo de plan/DISENO.md: si cambia un número acá, cambia allá.
// Los Días están en datos/niveles.js; los textos, en datos/textos.js.
(function (HP) {
  'use strict';

  HP.CFG = {
    toque: {
      inflar: 0.20,          // zona de toque 20 % más grande que el dibujo [07-R14]
      umbralArrastre: 12,    // px lógicos para que cuente como arrastre
      toqueQueSeCorre: 60,   // soltar a menos de esto del inicio (≈ 5 mm en el celular) cuenta como toque [10-R18]
    },

    paciencia: {
      corazones: 5,
      factorFila: 0.5,       // en la Fila baja a la mitad de velocidad (DP)
    },

    precios: { agua: 4, gaseosa: 4, hamburguesa: 10, papas: 6 },
    preciosSubaPorLocal: 0.12, // +12 % por Local (DISENO §9.2)

    propina: { max: 0.30 },  // hasta +30 % del precio según corazones restantes
    perfecto: { bono: 0.10 }, // +10 % del precio de cada ítem hecho en Perfecto
    racha: { paso: 0.06, tope: 5 }, // ×(1 + 0,06 × min(racha previa, 5)): tope ×1,30

    // Meta (DISENO §8): marcas sobre el ingreso esperado del Día
    meta: {
      marcas: [0.78, 1.05, 1.23], // calibradas con el jugador simulado (F3); antes 0,70/0,85/0,95
      exito: 0.85, propinaMedia: 0.21, extraPerfecto: 0.05, extraRacha: 0.15,
      premioEstrella: [10, 15, 25], // × número de Local, solo la primera vez que se gana cada estrella
    },
    sueldoPorLocal: 100,     // al terminar cada Local: +100 × número de Local
    esperaMaxS: 4,           // con un Puesto libre y nadie en la Fila, el próximo cliente llega a más tardar en 4 s
    cierreVacioS: 1,         // si no queda nadie por llegar ni en el local, el Día cierra al segundo (aunque quede reloj)
    cuentaVolverMs: 700,     // al volver de la Pausa: 3, 2, 1, cada número dura esto
    sinApuroExtraS: 60,      // Opciones > Sin apuro: segundos más por Día (y los clientes no se van)
    entregaSolaS: 0.35,      // la Bandeja completa se entrega sola después de esto (se ve brillar un instante)
    regresoHoras: 8,         // regalo de regreso: la primera Propina vale doble
    estrellasParaAbrir: 0.60, // 60 % de las estrellas posibles en Días con Meta

    // Ayuda dinámica: solo hacia abajo (DISENO §8.1)
    ayuda: {
      derrotasParaAyudar: 2, pacienciaExtra: 0.15, menosClientes: 0.10,
      topePacienciaTotal: 0.30,
      manoInactividad: 5,    // s sin tocar nada con un pedido sin empezar
      manoFallos: 2,         // misma acción fallada 2 veces
    },

    tipos: {
      vecino: { paciencia: 1.0, propina: 1.0 },   // Propina máx. +30 %
      tranqui: { paciencia: 1.5, propina: 0.5 },  // +15 % (DISENO §7.2)
      apurado: { paciencia: 0.65, propina: 2.0 }, // +60 %
      camionero: { paciencia: 1.6, propina: 1.0 }, // pide las 3 cosas del menú
    },

    estaciones: {
      bebidas:   { llenado: 2.0, perfectoAntes: 0.5 },
      plancha:   { lugares: 2, coccion: 5.0, perfectoHasta: 6.5, aviso: 11.0, quema: 13.0 },
      freidora:  { canastas: 1, coccion: 4.0, perfectoHasta: 5.2, aviso: 9.0, quema: 11.0 },
      calentador:{ lugares: 3 },
    },

    // Día de prueba de F1–F2 (todo junto, con Perfecto y Racha). Se juega con prueba.diaPrueba().
    diaPrueba: {
      semilla: 1234, puestos: 2, reloj: 120, paciencia_s: 55,
      menu: ['agua', 'hamburguesa', 'papas'], itemsPorPedido: [1, 2],
      llegada: { primero: 1.0, tramos: [[0.25, 10], [0.75, 8], [1.0, 6]], variacion: 0.25 },
      estaciones: ['bebidas', 'plancha', 'freidora', 'calentador', 'tacho'],
      seQuema: true, perfectoActivo: true, rachaActiva: true, meta: true,
    },

    // Posiciones de todo. Horizontal 1280×720 (oficial) y vertical 720×1280 (prueba, DBG.vertical) [03-R17].
    layouts: {
      horizontal: {
        w: 1280, h: 720,
        hud: { alto: 70, fila: 35, plata: 40, racha: 200, faltan: 470, meta: { x: 300, w: 420 }, reloj: 1030, pausaDer: 14 },
        fila: { x: 20, y: 120, w: 190, h: 250 },
        puestos: { centroX: 745, ancho: 250, area: 1040 },
        pies: 394, globoY: 120, corazonesY: 374, zonaCliente: { y: 120, h: 260 }, // pies detrás del mostrador: el corte de la cadera no se ve
        bandeja: { y: 395, w: 200, h: 86 },
        mostrador: { y: 388, h: 112 }, cocinaY: 502, mesas: [700], // mesas: línea donde apoyan las patas de las máquinas (una por fila)
        salidaX: 1380,
        // anchos según la forma de cada dibujo (el sprite ocupa todo el ancho y puede subir hasta 1,2 × el alto)
        heladera: { x: 18, y: 540, w: 196, h: 160 },
        plancha: { x: 228, y: 540, w: 272, h: 160 },
        calentador: { x: 514, y: 540, w: 236, h: 160 },
        freidora: { x: 764, y: 540, w: 230, h: 160 },
        bebidas: { x: 1008, y: 540, w: 138, h: 160 },
        tacho: { x: 1160, y: 560, w: 104, h: 130 },
      },
      vertical: {
        w: 720, h: 1280,
        hud: { alto: 120, fila: 35, plata: 40, racha: 190, faltan: 330, meta: { x: 40, w: 560, y: 90 }, reloj: 470, pausaDer: 14 },
        fila: { x: 10, y: 420, w: 170, h: 200 },
        puestos: { centroX: 455, ancho: 250, area: 520 },
        pies: 644, globoY: 372, corazonesY: 624, zonaCliente: { y: 372, h: 260 },
        bandeja: { y: 645, w: 200, h: 86 },
        mostrador: { y: 638, h: 112 }, cocinaY: 752, mesas: [970, 1185],
        salidaX: 820,
        heladera: { x: 14, y: 790, w: 196, h: 180 },
        plancha: { x: 220, y: 790, w: 272, h: 180 },
        bebidas: { x: 506, y: 790, w: 130, h: 180 },
        calentador: { x: 14, y: 1010, w: 250, h: 175 },
        freidora: { x: 280, y: 1010, w: 230, h: 175 },
        tacho: { x: 560, y: 1040, w: 120, h: 145 },
      },
    },
  };

  // Layout actual (horizontal salvo que DBG.vertical esté prendido).
  HP.L = () => HP.CFG.layouts[HP.DBG && HP.DBG.vertical ? 'vertical' : 'horizontal'];

  // Marca demo inventada (white-label en F7). Nunca una marca real.
  HP.MARCA = { nombre: 'Bocado', color: '#E8602C', colorBorde: '#9E3A14' };
})(window.HP);
