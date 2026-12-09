// DBG: herramientas de prueba para el equipo y la dirección de MDP Games.
// Se abre con index.html?debug (F2 achica el panel). Con ?debug&perfil=nuevo|mitad|local1|todo
// el juego arranca con ese progreso. En el juego normal nada de esto cambia el juego.
(function (HP) {
  'use strict';

  const params = new URLSearchParams(location.search);
  const activo = params.has('debug');

  HP.DBG = {
    activo,
    perfilInicial: activo ? params.get('perfil') : null,
    tiempo: 1,             // multiplicador del tiempo del Día (0 = todo quieto)
    relojQuieto: false,    // el reloj del Día no avanza: no llegan clientes nuevos ni termina por tiempo
    pacienciaInfinita: false,
    nuncaSeQuema: false,
    forzarPerfecto: false, // Perfecto activo en cualquier Día
    forzarRacha: false,    // Racha activa en cualquier Día
    forzarAyuda: false,    // ayuda dinámica aunque no haya 2 derrotas
    saltarPrevia: false,   // los Días arrancan sin Previa
    pacienciaX: 1,         // multiplica la paciencia de los clientes del Día
    clientesX: 1,          // multiplica la cantidad de clientes del Día
    modoDestino: 'A',      // A: lo listo va solo a quien lo necesita · B: tocar origen y destino
    verZonas: false,
    verFps: false,
    puestos: null,         // null = lo que diga el Día (solo Día de prueba)
    menosMovimiento: false,
    gris: false,
    sinSprites: false,     // dibujo por código en vez del arte
    vertical: false,       // layout actual: lo elige main.js según la pantalla [03-R17]
    forzar: null,          // 'vertical' u 'horizontal' para forzarlo desde el panel
  };
  const D = HP.DBG;

  // ---- Perfiles de progreso: arman el guardado como lo tendría un jugador en ese punto
  const PERFILES = {
    nuevo: 'Jugador nuevo (primera vez)',
    mitad: 'Mitad del Local 1 (Días 1–5, Tienda abierta)',
    local1: 'Local 1 terminado (Sueldo cobrado, Local 2 abierto)',
    todo: 'Todo abierto, 3★ y 9999 de plata',
  };
  function aplicarPerfil(nombre) {
    const G = HP.guardado;
    G.borrar();
    if (nombre === 'nuevo') { G.guardar(); return; }
    const hasta = nombre === 'mitad' ? 5 : 10;
    const estrellas = nombre === 'todo' ? 3 : 2;
    for (let n = 1; n <= hasta; n++) {
      const R = HP.datosDia(1, n);
      G.registrarDia(1, n, 40 + n * 8, R.meta ? estrellas : 0, true, !!R.meta);
    }
    if (nombre === 'todo') G.datos.plata = 9999;
    G.guardar();
  }

  function armarPanel() {
    const p = document.createElement('div');
    p.id = 'debug';
    document.body.appendChild(p);
    const botones = [];
    const refrescar = () => botones.forEach(b => b._on && b.classList.toggle('on', !!b._on()));
    let destino = p;

    const sec = (t, abierta) => {
      const det = document.createElement('details');
      if (abierta) det.open = true;
      const s = document.createElement('summary'); s.textContent = t; det.appendChild(s);
      p.appendChild(det); destino = det;
    };
    const add = (t, fn, onFn, titulo) => {
      const b = document.createElement('button');
      b.textContent = t;
      if (titulo) b.title = titulo;
      b.onclick = () => { fn(); refrescar(); };
      b._on = onFn;
      destino.appendChild(b);
      botones.push(b);
      return b;
    };
    const nota = (t) => { const e = document.createElement('div'); e.className = 'nota'; e.textContent = t; destino.appendChild(e); };
    // Número editable ligado a un objeto: se aplica al empezar el próximo Día
    const numero = (etiqueta, obj, clave, paso) => {
      const fila = document.createElement('label'); fila.className = 'num';
      fila.appendChild(document.createTextNode(etiqueta));
      const i = document.createElement('input'); i.type = 'number'; i.step = paso || 0.1; i.value = obj[clave];
      i.onchange = () => { const v = parseFloat(i.value); if (!isNaN(v)) obj[clave] = v; };
      fila.appendChild(i); destino.appendChild(fila);
      numeros.push(() => { i.value = obj[clave]; });
    };
    const numeros = [];

    const barra = document.createElement('div'); barra.className = 'barra';
    p.appendChild(barra); destino = barra;
    add('« F2', () => { p.classList.toggle('chico'); HP.ajustar(); }, null, 'Achicar el panel');
    add('⏸ Todo quieto', () => D.tiempo = D.tiempo === 0 ? 1 : 0, () => D.tiempo === 0, 'Congela el Día: clientes, cocina y reloj');

    sec('Progreso (recarga el juego)', true);
    Object.keys(PERFILES).forEach(k => add(PERFILES[k], () => HP.prueba.perfil(k)));
    nota('También por link: ?debug&perfil=nuevo · mitad · local1 · todo');

    sec('Ir a', true);
    add('Portada', () => HP.cambiarEscena('portada'));
    add('Mapa', () => HP.cambiarEscena('mapa'));
    add('Tienda', () => HP.cambiarEscena('tienda'));
    for (let n = 1; n <= 10; n++) add('D' + n, () => HP.prueba.dia(1, n));
    add('Día de prueba', () => HP.prueba.diaPrueba(), null, 'Día corto con Perfecto y Racha');
    add('Saltar Previas', () => D.saltarPrevia = !D.saltarPrevia, () => D.saltarPrevia);

    sec('Tiempo', true);
    [[0, '⏸'], [0.25, '×0,25'], [0.5, '×0,5'], [1, '×1'], [2, '×2'], [4, '×4']].forEach(([v, t]) => add(t, () => D.tiempo = v, () => D.tiempo === v));
    add('Reloj quieto', () => D.relojQuieto = !D.relojQuieto, () => D.relojQuieto, 'No llegan clientes nuevos y el Día no termina por tiempo');
    add('Reloj −30 s', () => HP.prueba.reloj(-30));
    add('Reloj +30 s', () => HP.prueba.reloj(30));

    sec('Día en curso', true);
    add('Terminar ★0', () => HP.prueba.terminar(0), null, 'Termina sin llegar a la Meta');
    add('★1', () => HP.prueba.terminar(1));
    add('★2', () => HP.prueba.terminar(2));
    add('★3', () => HP.prueba.terminar(3));
    add('+100 plata', () => HP.prueba.plata(100));
    add('Reiniciar Día', () => HP.prueba.reiniciar());

    sec('Reglas');
    add('Paciencia infinita', () => D.pacienciaInfinita = !D.pacienciaInfinita, () => D.pacienciaInfinita);
    add('Nunca se quema', () => D.nuncaSeQuema = !D.nuncaSeQuema, () => D.nuncaSeQuema);
    add('Perfecto siempre', () => D.forzarPerfecto = !D.forzarPerfecto, () => D.forzarPerfecto, 'Se aplica al reiniciar el Día');
    add('Racha siempre', () => D.forzarRacha = !D.forzarRacha, () => D.forzarRacha, 'Se aplica al reiniciar el Día');
    add('Ayuda dinámica', () => D.forzarAyuda = !D.forzarAyuda, () => D.forzarAyuda, 'Más paciencia y menos clientes; al reiniciar el Día');
    add('Modo A', () => D.modoDestino = 'A', () => D.modoDestino === 'A', 'Lo listo va solo a quien lo necesita');
    add('Modo B', () => D.modoDestino = 'B', () => D.modoDestino === 'B', 'Tocar lo listo y después el destino');

    sec('Números (al reiniciar el Día)');
    numero('Paciencia ×', D, 'pacienciaX');
    numero('Clientes ×', D, 'clientesX');
    const E = HP.CFG.estaciones;
    numero('Plancha: cocción s', E.plancha, 'coccion');
    numero('Plancha: se quema s', E.plancha, 'quema');
    numero('Freidora: cocción s', E.freidora, 'coccion');
    numero('Freidora: se quema s', E.freidora, 'quema');
    numero('Bebidas: llenado s', E.bebidas, 'llenado');
    numero('Fila: paciencia ×', HP.CFG.paciencia, 'factorFila');
    numero('Propina máx.', HP.CFG.propina, 'max', 0.05);
    ['hamburguesa', 'papas', 'agua'].forEach(k => numero('Precio ' + k, HP.CFG.precios, k, 1));
    [0, 1, 2].forEach(i => numero('Meta ★' + (i + 1) + ' ×', HP.CFG.meta.marcas, i, 0.01));
    add('Reiniciar Día', () => HP.prueba.reiniciar());
    add('Valores originales', () => { location.reload(); });

    sec('Tienda y plata');
    add('+500 plata', () => HP.prueba.plataGuardada(500));
    add('Abrir todos los Días', () => HP.prueba.abrirTodo());
    add('Mejoras al máximo', () => { HP.MEJORAS.forEach(k => HP.prueba.mejora(k, 3)); });
    add('Sin Mejoras', () => { HP.MEJORAS.forEach(k => HP.prueba.mejora(k, 0)); });
    HP.MEJORAS.forEach(k => {
      nota(HP.t('mejora.' + k + '.nombre'));
      [0, 1, 2, 3].forEach(n => add(String(n), () => HP.prueba.mejora(k, n), () => HP.nivelMejora(k) === n));
    });
    add('Borrar guardado', () => HP.prueba.perfil('nuevo'));

    sec('Jugador simulado (Día 9, 20 veces, resultado en consola)');
    ['bueno', 'medio', 'flojo'].forEach(pf => add(pf, () => console.log(JSON.stringify(HP.simularVarias(pf, 1, 9, 20)))));

    sec('Día de prueba');
    [1, 2, 3, 4].forEach(n => add(n + ' Puestos', () => { D.puestos = n; HP.prueba.diaPrueba(); }, () => D.puestos === n));
    add('Perfecto', () => { const r = HP.CFG.diaPrueba; r.perfectoActivo = !r.perfectoActivo; }, () => HP.CFG.diaPrueba.perfectoActivo);
    add('Racha', () => { const r = HP.CFG.diaPrueba; r.rachaActiva = !r.rachaActiva; }, () => HP.CFG.diaPrueba.rachaActiva);

    sec('Pantalla y accesibilidad');
    add('Vertical 720×1280', () => { D.forzar = D.vertical ? 'horizontal' : 'vertical'; D.vertical = !D.vertical; HP.ajustar(); HP.cambiarEscena(HP.nombreEscena, HP.datosEscena); }, () => D.vertical);
    add('Sin sonido', () => HP.audio.setSilencio(!HP.audio.silencio), () => HP.audio.silencio);
    add('Menos movimiento', () => D.menosMovimiento = !D.menosMovimiento, () => D.menosMovimiento);
    add('Escala de grises', () => { D.gris = !D.gris; document.getElementById('lienzo').style.filter = D.gris ? 'grayscale(1)' : ''; }, () => D.gris);
    add('Sin arte', () => D.sinSprites = !D.sinSprites, () => D.sinSprites, 'Dibujo por código en vez de los sprites');
    add('Zonas de toque', () => D.verZonas = !D.verZonas, () => D.verZonas);
    add('FPS', () => D.verFps = !D.verFps, () => D.verFps);

    sec('Estado', true);
    const est = document.createElement('div');
    est.className = 'estado';
    destino.appendChild(est);
    D._estado = est;
    refrescar();
    setInterval(refrescar, 500);

    window.addEventListener('keydown', e => { if (e.key === 'F2') { e.preventDefault(); p.classList.toggle('chico'); HP.ajustar(); } });
  }

  // Atajos de consola: prueba.perfil('mitad'), prueba.dia(1, 9), prueba.terminar(2), prueba.mejora('plancha', 3)…
  HP.prueba = {
    perfil(nombre, sinRecargar) {
      aplicarPerfil(nombre);
      if (sinRecargar) return;
      const u = new URL(location.href); u.searchParams.delete('perfil'); u.searchParams.set('debug', '');
      location.href = u.toString().replace('debug=', 'debug');
    },
    plata(n) { const d = HP.escenas.dia; if (d && d.activo && HP.nombreEscena === 'dia') d.ganar(n || 100); else HP.prueba.plataGuardada(n || 100); },
    plataGuardada(n) { HP.guardado.datos.plata += n; HP.guardado.guardar(); if (HP.nombreEscena !== 'dia') HP.cambiarEscena(HP.nombreEscena, HP.escenaActual.datos); },
    // Termina el Día ya. Con estrellas, pone la plata justa para esa cantidad (0 = no llega a la Meta).
    terminar(estrellas) {
      const d = HP.escenas.dia;
      if (!d || !d.activo || d.terminado) return;
      if (estrellas != null && d.meta) d.plata = estrellas === 0 ? Math.max(0, d.meta.marcas[0] - 1) : d.meta.marcas[estrellas - 1];
      d.terminar();
    },
    reloj(s) { const d = HP.escenas.dia; if (d && d.activo) d.reloj = Math.max(0, d.reloj + s); },
    reiniciar() { const d = HP.escenas.dia; HP.cambiarEscena('dia', (d && d.datosEntrada) || { local: 1, dia: 1 }); },
    dia(local, numero) { HP.jugarDia(local || 1, numero || 1); },
    diaPrueba() { HP.cambiarEscena('dia', { prueba: true }); },
    simular(perfil, local, numero, veces) { return HP.simularVarias(perfil || 'medio', local || 1, numero || 9, veces || 20); },
    mejora(k, n) {
      const G = HP.guardado; G.datos.mejoras = G.datos.mejoras || {}; G.datos.mejoras[k] = n; G.guardar();
      if (HP.nombreEscena === 'tienda') HP.cambiarEscena('tienda', HP.escenaActual.datos);
    },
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
