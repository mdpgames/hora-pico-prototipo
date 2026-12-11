// DBG: herramientas de prueba para el equipo y la dirección de MDP Games.
// Siempre a mano, como en El kiosco: pestaña DEBUG abajo a la izquierda o la tecla ` (también F2). index.html?debug lo abre al arrancar.
// Con ?debug&perfil=nuevo|mitad|local1|todo el juego arranca con ese progreso. En el juego normal nada de esto cambia el juego.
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

  // Panel al estilo del de El kiosco: pestaña DEBUG abajo a la izquierda (o la tecla `), flota sobre el juego,
  // arriba el estado en vivo y abajo secciones plegables. Los interruptores dicen SÍ / NO (pedido de Lutte, 11/12/2026).
  function armarPanel() {
    const p = document.createElement('div');
    p.id = 'debug'; p.hidden = true;
    const tab = document.createElement('button');
    tab.id = 'dbgTab'; tab.textContent = 'DEBUG'; tab.setAttribute('aria-label', 'Abrir el panel Debug');
    document.body.append(p, tab);
    const botones = [];
    const SN = v => v ? 'SÍ' : 'NO';
    const refrescar = () => botones.forEach(b => {
      if (b._on) b.classList.toggle('on', !!b._on());
      if (b._txt) b.textContent = b._txt();
    });
    let destino = p;

    const cab = document.createElement('div'); cab.className = 'dh';
    const tit = document.createElement('b'); tit.textContent = 'DEBUG';
    const cerrar = document.createElement('button'); cerrar.textContent = 'Cerrar';
    cab.append(tit, cerrar); p.appendChild(cab);
    const est = document.createElement('pre'); p.appendChild(est);
    D._estado = est; // el Día escribe acá su estado en cada cuadro

    const sec = (t, abierta) => {
      const det = document.createElement('details');
      if (abierta) det.open = true;
      const s = document.createElement('summary'); s.textContent = t; det.appendChild(s);
      p.appendChild(det); destino = det;
    };
    const fila = (etiqueta) => {
      const f = document.createElement('div'); f.className = 'dr';
      const caja = destino.tagName === 'DETAILS' ? destino : destino.closest('details') || p;
      caja.appendChild(f); destino = f;
      if (etiqueta) { const s = document.createElement('span'); s.textContent = etiqueta; f.appendChild(s); }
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
    // Interruptor: el texto dice el estado ("Paciencia infinita: SÍ")
    const sw = (t, obj, k, titulo) => { const b = add('', () => obj[k] = !obj[k], () => obj[k], titulo); b._txt = () => t + ': ' + SN(obj[k]); return b; };
    const nota = (t) => { const e = document.createElement('div'); e.className = 'nota'; e.textContent = t; destino.appendChild(e); };
    // Número editable ligado a un objeto: se aplica al empezar el próximo Día
    const numero = (etiqueta, obj, clave, paso) => {
      const l = document.createElement('label'); l.className = 'num';
      l.appendChild(document.createTextNode(etiqueta));
      const i = document.createElement('input'); i.type = 'number'; i.step = paso || 0.1; i.value = obj[clave];
      i.onchange = () => { const v = parseFloat(i.value); if (!isNaN(v)) obj[clave] = v; };
      l.appendChild(i); destino.appendChild(l);
    };

    sec('Ir a', true);
    fila(); add('Portada', () => HP.cambiarEscena('portada')); add('Mapa', () => HP.cambiarEscena('mapa')); add('Tienda', () => HP.cambiarEscena('tienda'));
    fila('Día'); for (let n = 1; n <= 10; n++) add(String(n), () => HP.prueba.dia(1, n));
    fila(); add('Día de prueba', () => HP.prueba.diaPrueba(), null, 'Día corto con Perfecto y Racha'); sw('Saltar Previas', D, 'saltarPrevia');

    sec('Progreso (recarga el juego)', true);
    fila(); Object.keys(PERFILES).forEach(k => add(PERFILES[k], () => HP.prueba.perfil(k)));
    nota('También por link: ?debug&perfil=nuevo · mitad · local1 · todo');

    sec('Tiempo', true);
    fila('Velocidad'); [[0, '⏸'], [0.25, '×0,25'], [0.5, '×0,5'], [1, '×1'], [2, '×2'], [4, '×4']].forEach(([v, t]) => add(t, () => D.tiempo = v, () => D.tiempo === v));
    fila(); sw('Reloj quieto', D, 'relojQuieto', 'No llegan clientes nuevos y el Día no termina por tiempo');
    add('Reloj −30 s', () => HP.prueba.reloj(-30)); add('Reloj +30 s', () => HP.prueba.reloj(30));

    sec('Día en curso', true);
    fila('Terminar con'); [0, 1, 2, 3].forEach(n => add(n + '★', () => HP.prueba.terminar(n), null, n ? null : 'Termina sin llegar a la Meta'));
    fila(); add('+100 plata', () => HP.prueba.plata(100)); add('Reiniciar Día', () => HP.prueba.reiniciar());

    sec('Reglas');
    fila(); sw('Paciencia infinita', D, 'pacienciaInfinita'); sw('Nunca se quema', D, 'nuncaSeQuema');
    fila(); sw('Perfecto siempre', D, 'forzarPerfecto', 'Se aplica al reiniciar el Día'); sw('Racha siempre', D, 'forzarRacha', 'Se aplica al reiniciar el Día');
    sw('Ayuda dinámica', D, 'forzarAyuda', 'Más paciencia y menos clientes; al reiniciar el Día');
    fila('Destino'); add('Modo A', () => D.modoDestino = 'A', () => D.modoDestino === 'A', 'Al tocar lo listo, va solo a quien lo necesita');
    add('Modo B', () => D.modoDestino = 'B', () => D.modoDestino === 'B', 'Tocar lo listo y después el destino');

    sec('Números (al reiniciar el Día)');
    fila();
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
    fila(); add('Reiniciar Día', () => HP.prueba.reiniciar()); add('Valores originales', () => location.reload());

    sec('Tienda y plata');
    fila(); add('+500 plata', () => HP.prueba.plataGuardada(500)); add('Abrir todos los Días', () => HP.prueba.abrirTodo());
    fila(); add('Mejoras al máximo', () => HP.MEJORAS.forEach(k => HP.prueba.mejora(k, 3))); add('Sin Mejoras', () => HP.MEJORAS.forEach(k => HP.prueba.mejora(k, 0)));
    HP.MEJORAS.forEach(k => {
      fila(HP.t('mejora.' + k + '.nombre'));
      [0, 1, 2, 3].forEach(n => add(String(n), () => HP.prueba.mejora(k, n), () => HP.nivelMejora(k) === n));
    });
    fila(); add('Borrar guardado', () => HP.prueba.perfil('nuevo'));

    sec('Jugador simulado (Día 9, 20 veces, resultado en consola)');
    fila(); ['bueno', 'medio', 'flojo'].forEach(pf => add(pf, () => console.log(JSON.stringify(HP.simularVarias(pf, 1, 9, 20)))));

    sec('Día de prueba');
    fila('Puestos'); [1, 2, 3, 4].forEach(n => add(String(n), () => { D.puestos = n; HP.prueba.diaPrueba(); }, () => D.puestos === n));
    fila(); sw('Perfecto', HP.CFG.diaPrueba, 'perfectoActivo'); sw('Racha', HP.CFG.diaPrueba, 'rachaActiva');

    sec('Pantalla y accesibilidad');
    fila();
    const vert = add('', () => { D.forzar = D.vertical ? 'horizontal' : 'vertical'; D.vertical = !D.vertical; HP.ajustar(); HP.cambiarEscena(HP.nombreEscena, HP.datosEscena); }, () => D.vertical);
    vert._txt = () => 'Vertical 720×1280: ' + SN(D.vertical);
    const son = add('', () => HP.audio.setSilencio(!HP.audio.silencio), () => HP.audio.silencio);
    son._txt = () => 'Sin sonido: ' + SN(HP.audio.silencio);
    sw('Menos movimiento', D, 'menosMovimiento');
    const gris = add('', () => { D.gris = !D.gris; document.getElementById('lienzo').style.filter = D.gris ? 'grayscale(1)' : ''; }, () => D.gris);
    gris._txt = () => 'Escala de grises: ' + SN(D.gris);
    sw('Sin arte', D, 'sinSprites', 'Dibujo por código en vez de los sprites');
    sw('Zonas de toque', D, 'verZonas'); sw('FPS', D, 'verFps');

    // Estado fuera del Día (en el Día lo escribe dia.refrescarHud)
    const estadoGeneral = () => {
      if (HP.nombreEscena === 'dia') return;
      const G = HP.guardado.datos || {};
      const dias = Object.keys(G.dias || {}), estrellas = dias.reduce((s, k) => s + (G.dias[k].estrellas || 0), 0);
      const mej = HP.MEJORAS.map(k => k + ' ' + HP.nivelMejora(k)).join(' · ');
      est.textContent = 'Pantalla: ' + (HP.nombreEscena || '-') +
        '\nPlata guardada: ' + (G.plata || 0) +
        '\nDías jugados: ' + dias.length + ' · ' + estrellas + ' estrellas' +
        '\nMejoras: ' + mej +
        '\nVelocidad ×' + D.tiempo + ' · Modo ' + D.modoDestino;
    };

    const abrir = (si) => {
      p.hidden = !si; tab.hidden = si;
      try { sessionStorage.setItem('hp-dbg-abierto', si ? '1' : '0'); } catch (e) {}
      if (si) { refrescar(); estadoGeneral(); }
    };
    tab.onclick = () => abrir(true);
    cerrar.onclick = () => abrir(false);
    window.addEventListener('keydown', e => { if (e.key === '`' || e.key === 'F2') { e.preventDefault(); abrir(p.hidden); } });
    let guardado = null;
    try { guardado = sessionStorage.getItem('hp-dbg-abierto'); } catch (e) {}
    abrir(activo || guardado === '1');
    setInterval(() => { if (!p.hidden) { refrescar(); estadoGeneral(); } }, 500);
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

  {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', armarPanel);
    else armarPanel();
  }
})(window.HP);
