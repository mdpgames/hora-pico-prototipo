// DBG: interruptores de prueba. En el juego normal no cambian nada. Panel con index.html?debug (F2 lo achica).
(function (HP) {
  'use strict';

  const activo = /[?&]debug\b/.test(location.search);

  HP.DBG = {
    activo,
    tiempo: 1,             // multiplicador del tiempo del juego
    pacienciaInfinita: false,
    nuncaSeQuema: false,
    modoDestino: 'A',      // A: lo listo va solo a quien lo necesita · B: tocar origen y destino
    verZonas: false,
    verFps: false,
    puestos: null,         // null = lo que diga el Día
    menosMovimiento: false,
    gris: false,
    vertical: false,       // layout vertical 720×1280 de prueba [03-R17]
  };

  const D = HP.DBG;

  function armarPanel() {
    const p = document.createElement('div');
    p.id = 'debug';
    document.body.appendChild(p);

    const sec = (t) => { const h = document.createElement('h3'); h.textContent = t; p.appendChild(h); };
    const btn = (t, fn, onFn) => {
      const b = document.createElement('button');
      b.textContent = t;
      b.onclick = () => { fn(); refrescar(); };
      b._on = onFn;
      p.appendChild(b);
      return b;
    };
    const botones = [];
    const refrescar = () => botones.forEach(b => b._on && b.classList.toggle('on', !!b._on()));
    const add = (...a) => botones.push(btn(...a));

    add('« F2', () => p.classList.toggle('chico'));
    sec('Tiempo');
    add('×0,25', () => D.tiempo = 0.25, () => D.tiempo === 0.25);
    add('×1', () => D.tiempo = 1, () => D.tiempo === 1);
    add('×4', () => D.tiempo = 4, () => D.tiempo === 4);
    sec('Reglas');
    add('Paciencia infinita', () => D.pacienciaInfinita = !D.pacienciaInfinita, () => D.pacienciaInfinita);
    add('Nunca se quema', () => D.nuncaSeQuema = !D.nuncaSeQuema, () => D.nuncaSeQuema);
    sec('Destino de lo listo');
    add('Modo A (solo)', () => D.modoDestino = 'A', () => D.modoDestino === 'A');
    add('Modo B (tocar destino)', () => D.modoDestino = 'B', () => D.modoDestino === 'B');
    sec('Puestos (reinicia)');
    [1, 2, 3, 4].forEach(n => add(String(n), () => { D.puestos = n; HP.prueba.diaPrueba(); }, () => D.puestos === n));
    sec('Pantalla');
    add('Vertical 720×1280', () => { D.vertical = !D.vertical; HP.ajustar(); HP.cambiarEscena(HP.nombreEscena === 'dia' ? 'dia' : HP.nombreEscena, HP.escenaActual.datosEntrada || HP.escenaActual.datos); }, () => D.vertical);
    sec('Local 1');
    add('Mapa', () => HP.cambiarEscena('mapa'));
    add('Portada', () => HP.cambiarEscena('portada'));
    for (let n = 1; n <= 10; n++) add('D' + n, () => HP.prueba.dia(1, n));
    add('Abrir todo', () => HP.prueba.abrirTodo());
    add('Borrar guardado', () => { HP.guardado.borrar(); HP.cambiarEscena('portada'); });
    sec('Jugador simulado (D9, 20 veces)');
    ['bueno', 'medio', 'flojo'].forEach(pf => add(pf, () => console.log(JSON.stringify(HP.simularVarias(pf, 1, 9, 20)))));
    sec('Día de prueba F1–F2 (con Perfecto y Racha)');
    add('Jugar Día de prueba', () => HP.prueba.diaPrueba());
    add('Perfecto', () => { const r = HP.CFG.diaPrueba; r.perfectoActivo = !r.perfectoActivo; }, () => HP.CFG.diaPrueba.perfectoActivo);
    add('Racha', () => { const r = HP.CFG.diaPrueba; r.rachaActiva = !r.rachaActiva; }, () => HP.CFG.diaPrueba.rachaActiva);
    sec('Accesibilidad');
    add('Sin sonido', () => HP.audio.setSilencio(!HP.audio.silencio), () => HP.audio.silencio);
    add('Menos movimiento', () => D.menosMovimiento = !D.menosMovimiento, () => D.menosMovimiento);
    add('Escala de grises', () => { D.gris = !D.gris; document.getElementById('lienzo').style.filter = D.gris ? 'grayscale(1)' : ''; }, () => D.gris);
    sec('Ver');
    add('Zonas de toque', () => D.verZonas = !D.verZonas, () => D.verZonas);
    add('FPS', () => D.verFps = !D.verFps, () => D.verFps);
    sec('Día');
    add('+500 plata', () => HP.prueba.plata(500));
    add('Terminar ★0', () => HP.prueba.terminar(0));
    add('★1', () => HP.prueba.terminar(1));
    add('★2', () => HP.prueba.terminar(2));
    add('★3', () => HP.prueba.terminar(3));
    add('Reiniciar Día', () => HP.prueba.reiniciar());
    sec('Estado');
    const est = document.createElement('div');
    est.className = 'estado';
    p.appendChild(est);
    D._estado = est;
    refrescar();

    window.addEventListener('keydown', e => { if (e.key === 'F2') { e.preventDefault(); p.classList.toggle('chico'); } });
  }

  // Atajos de consola: prueba.plata(n), prueba.dia(local, dia), prueba.terminar(estrellas), prueba.simular(perfil, local, dia, veces)
  HP.prueba = {
    plata(n) { const d = HP.escenas.dia; if (d && d.activo) d.ganar(n || 500); },
    // Termina el Día ya. Con estrellas, pone la plata justa para esa cantidad (0 = no llega a la Meta).
    terminar(estrellas) {
      const d = HP.escenas.dia;
      if (!d || !d.activo || d.terminado) return;
      if (estrellas != null && d.meta) d.plata = estrellas === 0 ? Math.max(0, d.meta.marcas[0] - 1) : d.meta.marcas[estrellas - 1];
      d.terminar();
    },
    reiniciar() { const d = HP.escenas.dia; HP.cambiarEscena('dia', d && d.datosEntrada); },
    dia(local, numero) { HP.jugarDia(local || 1, numero || 1); },
    diaPrueba() { HP.cambiarEscena('dia', { prueba: true }); },
    simular(perfil, local, numero, veces) { return HP.simularVarias(perfil || 'medio', local || 1, numero || 9, veces || 20); },
    abrirTodo() {
      for (let n = 1; n <= 10; n++) { const k = '1-' + n; if (!HP.guardado.datos.dias[k]) HP.guardado.datos.dias[k] = { estrellas: 0, mejorPlata: 0, jugado: true }; }
      HP.guardado.datos.primeraVez = false; HP.guardado.guardar(); HP.cambiarEscena('mapa');
    },
  };
  window.prueba = HP.prueba;

  if (activo) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', armarPanel);
    else armarPanel();
  }
})(window.HP);
