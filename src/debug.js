// DBG: herramientas de prueba para el equipo y la dirección de MDP Games.
// Armado como el Debug de Desvíos (11/12/2026): pestaña DEBUG en el borde izquierdo (o la tecla `, también F2) abre la hoja
// "Debug · pruebas" con 5 pestañas, el interruptor Modo prueba y el estado en vivo abajo. index.html?debug la abre al arrancar.
// Con ?debug&perfil=nuevo|mitad|local1|todo el juego arranca con ese progreso. En el juego normal nada de esto cambia el juego.
(function (HP) {
  'use strict';

  const params = new URLSearchParams(location.search);
  const activo = params.has('debug');
  const leerSesion = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const escribirSesion = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* nada */ } };

  HP.DBG = {
    activo,
    perfilInicial: activo ? params.get('perfil') : null,
    modoPrueba: leerSesion('hp-dbg-prueba') === '1', // no se guarda nada (como el Modo prueba de Desvíos)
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
  let guardarReal = null; // HP.guardado.guardar sin el filtro del Modo prueba

  // ---- Perfiles de progreso: arman el guardado como lo tendría un jugador en ese punto (guardan aunque esté el Modo prueba)
  const PERFILES = {
    nuevo: 'Jugador nuevo',
    mitad: 'Mitad del Local 1',
    local1: 'Local 1 terminado',
    todo: 'Todo abierto (6 Locales)',
  };
  function aplicarPerfil(nombre) {
    const G = HP.guardado;
    const guardar = guardarReal || G.guardar;
    G.borrar();
    if (nombre === 'nuevo') { guardar(); return; }
    const hasta = nombre === 'mitad' ? 5 : 10;
    const estrellas = nombre === 'todo' ? 3 : 2;
    const locales = nombre === 'todo' ? HP.LOCALES : 1; // Todo abierto: los 6 Locales jugados con 3 estrellas
    for (let l = 1; l <= locales; l++) for (let n = 1; n <= hasta; n++) {
      const R = HP.datosDia(l, n);
      if (R) G.registrarDia(l, n, 40 + n * 8, R.meta ? estrellas : 0, true, !!R.meta);
    }
    if (nombre === 'todo') G.datos.plata = 9999;
    guardar();
  }

  const enDia = () => { const d = HP.escenas && HP.escenas.dia; return HP.nombreEscena === 'dia' && d && d.activo && !d.terminado; };
  const fmt = (v) => String(Math.round(v * 100) / 100).replace('.', ',');

  function armarPanel() {
    // El Modo prueba filtra el guardado del juego
    guardarReal = HP.guardado.guardar;
    HP.guardado.guardar = function () { if (!D.modoPrueba) guardarReal(); };

    const el = (tag, clase, texto, padre) => {
      const e = document.createElement(tag);
      if (clase) e.className = clase;
      if (texto != null) e.textContent = texto;
      if (padre) padre.appendChild(e);
      return e;
    };
    const SN = v => v ? 'SÍ' : 'NO';
    const vivos = []; // elementos que se refrescan solos (on, texto, deshabilitado)
    const refrescar = () => vivos.forEach(b => {
      if (b._on) b.classList.toggle('on', !!b._on());
      if (b._txt) b.textContent = b._txt();
      if (b._off) b.disabled = !!b._off();
    });

    const tab = el('button', null, 'DEBUG');
    tab.id = 'dbgTab'; tab.setAttribute('aria-label', 'Abrir el Debug');
    const capa = el('div'); capa.id = 'dbgCapa'; capa.hidden = true;
    const hoja = el('section', null, null, capa); hoja.id = 'debug';
    hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-labelledby', 'dbgTitulo');
    document.body.append(capa, tab);

    const cab = el('div', 'dbg-cabeza', null, hoja);
    el('h2', null, 'Debug · pruebas', cab).id = 'dbgTitulo';
    const cerrar = el('button', 'dbg-cerrar', '✕', cab); cerrar.setAttribute('aria-label', 'Cerrar el Debug');

    // Pestañas
    const PEST = [['ir', 'Ir a'], ['dia', 'Día'], ['reglas', 'Reglas'], ['tienda', 'Tienda'], ['pantalla', 'Pantalla']];
    const barra = el('div', 'dbg-pestanas', null, hoja); barra.setAttribute('role', 'tablist');
    const cuerpo = el('div', 'dbg-cuerpo');
    const paginas = {};
    let pestana = leerSesion('hp-dbg-pestana') || 'ir';
    const elegir = (id) => {
      pestana = paginas[id] ? id : 'ir';
      escribirSesion('hp-dbg-pestana', pestana);
      barra.querySelectorAll('button').forEach(b => { const si = b.dataset.id === pestana; b.classList.toggle('on', si); b.setAttribute('aria-selected', si); });
      Object.keys(paginas).forEach(k => paginas[k].hidden = k !== pestana);
      cuerpo.scrollTop = 0;
    };
    PEST.forEach(([id, nombre]) => {
      const b = el('button', 'dbg-pestana', nombre, barra);
      b.dataset.id = id; b.setAttribute('role', 'tab'); b.onclick = () => elegir(id);
      paginas[id] = el('div', 'dbg-pagina', null, cuerpo);
    });

    // Modo prueba: interruptor con perilla y burbuja de ayuda
    const modo = el('div', 'dbg-modo', null, hoja);
    const modoFila = el('div', 'dbg-modo-fila', null, modo);
    const sw = el('button', 'dbg-interruptor', null, modoFila);
    sw.setAttribute('role', 'switch'); sw.setAttribute('aria-describedby', 'dbgAyudaPrueba');
    const per = el('span', 'dbg-perilla', null, sw); per.setAttribute('aria-hidden', 'true');
    const swTxt = el('span', null, null, sw);
    const ayuda = el('button', 'dbg-ayuda', '?', modoFila); ayuda.setAttribute('aria-label', 'Qué hace el Modo prueba');
    const burbuja = el('span', 'dbg-burbuja', 'Con el Modo prueba prendido no se guarda nada: al recargar, la partida vuelve a como estaba. Apagalo para probar el guardado como en el juego real.', modoFila);
    burbuja.id = 'dbgAyudaPrueba'; burbuja.setAttribute('role', 'tooltip');
    const pintarModo = () => { sw.classList.toggle('on', D.modoPrueba); sw.setAttribute('aria-checked', D.modoPrueba); swTxt.textContent = 'Modo prueba: ' + SN(D.modoPrueba); };
    sw.onclick = () => { D.modoPrueba = !D.modoPrueba; escribirSesion('hp-dbg-prueba', D.modoPrueba ? '1' : '0'); pintarModo(); };
    ayuda.onclick = () => { burbuja.classList.toggle('visible'); ayuda.setAttribute('aria-expanded', burbuja.classList.contains('visible')); };
    pintarModo();

    hoja.appendChild(cuerpo);
    const pie = el('div', 'dbg-pie', null, hoja);
    const est = el('pre', null, null, pie);
    D._estado = est; // el Día escribe acá su estado en cada cuadro

    // ---- Piezas de cada página
    let destino = null;
    const pag = (id) => { destino = paginas[id]; };
    const sub = (t) => el('p', 'dbg-sub', t, destino);
    const nota = (t) => el('p', 'dbg-nota', t, destino);
    const fila = () => el('div', 'dbg-fila', null, destino);
    // Botón: t texto, fn acción, on (función: ¿está activo?), off (función: ¿deshabilitado?), pri destacado
    const b = (padre, t, fn, o) => {
      o = o || {};
      const x = el('button', 'dbg-b' + (o.pri ? ' pri' : ''), t, padre);
      if (o.titulo) x.title = o.titulo;
      x.onclick = () => { fn(); refrescar(); };
      x._on = o.on; x._off = o.off;
      vivos.push(x);
      return x;
    };
    // Interruptor de un valor sí/no: el texto dice el estado ("Paciencia infinita: SÍ")
    const si = (padre, t, obj, k, titulo) => { const x = b(padre, '', () => obj[k] = !obj[k], { on: () => obj[k], titulo }); x._txt = () => t + ': ' + SN(obj[k]); return x; };
    // Fila de número: nombre, −, valor, +
    const numero = (nombre, obj, k, paso, min) => {
      const f = el('div', 'dbg-vel', null, destino);
      el('span', null, nombre, f);
      const menos = el('button', 'dbg-b', '−', f); menos.setAttribute('aria-label', nombre + ': menos');
      const valor = el('i', null, null, f);
      const mas = el('button', 'dbg-b', '+', f); mas.setAttribute('aria-label', nombre + ': más');
      const cambiar = (s) => { obj[k] = Math.max(min || 0, Math.round((obj[k] + s) * 1000) / 1000); refrescar(); };
      menos.onclick = () => cambiar(-paso); mas.onclick = () => cambiar(paso);
      valor._txt = () => fmt(obj[k]); vivos.push(valor);
    };
    const sinDia = () => !enDia();

    // ---- Ir a
    pag('ir');
    sub('Pantallas');
    let f = fila(); b(f, 'Portada', () => HP.cambiarEscena('portada')); b(f, 'Mapa', () => HP.cambiarEscena('mapa')); b(f, 'Tienda', () => HP.cambiarEscena('tienda'));
    let localElegido = 1;
    const tituloLocal = sub(''); tituloLocal._txt = () => 'Local ' + localElegido; vivos.push(tituloLocal);
    f = fila(); for (let l = 1; l <= 6; l++) b(f, String(l), () => localElegido = l, { on: () => localElegido === l });
    f = el('div', 'dbg-grilla', null, destino);
    for (let n = 1; n <= 10; n++) b(f, 'Día ' + n, () => HP.prueba.dia(localElegido, n), { pri: true });
    f = fila(); b(f, 'Ver su Mapa', () => { HP.prueba.abrirTodo(); HP.cambiarEscena('mapa', { local: localElegido }); });
    f = fila(); si(f, 'Saltar Previas', D, 'saltarPrevia');
    sub('Día de prueba');
    nota('Un Día corto para probar Perfecto y Racha.');
    f = fila(); [1, 2, 3, 4].forEach(n => b(f, n + (n === 1 ? ' puesto' : ' puestos'), () => { D.puestos = n; HP.prueba.diaPrueba(); }, { on: () => D.puestos === n }));
    f = fila(); si(f, 'Perfecto', HP.CFG.diaPrueba, 'perfectoActivo'); si(f, 'Racha', HP.CFG.diaPrueba, 'rachaActiva');
    f = fila(); b(f, 'Jugar Día de prueba', () => HP.prueba.diaPrueba(), { pri: true });
    sub('Progreso');
    nota('Borra la partida, arma la elegida y recarga el juego.');
    f = el('div', 'dbg-grilla', null, destino); Object.keys(PERFILES).forEach(k => b(f, PERFILES[k], () => HP.prueba.perfil(k)));
    nota('También por link: ?debug&perfil=nuevo · mitad · local1 · todo');

    // ---- Día
    pag('dia');
    const enJuego = sub('');
    enJuego._txt = () => {
      if (!enDia()) return 'No hay un Día en juego';
      const R = HP.escenas.dia.reglas;
      return R.local ? 'Estás jugando el Día ' + R.numero + ' del Local ' + R.local : 'Estás jugando el Día de prueba';
    };
    vivos.push(enJuego);
    sub('Terminar el Día');
    f = fila(); [0, 1, 2, 3].forEach(n => b(f, n ? n + ' ★' : 'Sin Meta', () => HP.prueba.terminar(n), { off: sinDia, titulo: n ? 'Termina con la plata justa para ' + n + ' estrellas' : 'Termina sin llegar a la Meta' }));
    f = fila(); b(f, '+100 de plata', () => HP.prueba.plata(100), { off: sinDia }); b(f, 'Reiniciar Día', () => HP.prueba.reiniciar(), { off: sinDia });
    sub('Reloj');
    f = fila(); [[0, 'Quieto'], [0.25, '×0,25'], [0.5, '×0,5'], [1, '×1'], [2, '×2'], [4, '×4']].forEach(([v, t]) => b(f, t, () => D.tiempo = v, { on: () => D.tiempo === v }));
    f = fila(); si(f, 'Reloj quieto', D, 'relojQuieto', 'No llegan clientes nuevos y el Día no termina por tiempo');
    f = fila(); b(f, '−30 s', () => HP.prueba.reloj(-30), { off: sinDia }); b(f, '+30 s', () => HP.prueba.reloj(30), { off: sinDia });
    sub('Jugador simulado');
    nota('Juega el Día 9 veinte veces. El resultado sale en la consola.');
    f = fila(); ['bueno', 'medio', 'flojo'].forEach(pf => b(f, pf, () => console.log(JSON.stringify(HP.simularVarias(pf, 1, 9, 20)))));

    // ---- Reglas
    pag('reglas');
    sub('Interruptores');
    f = fila(); si(f, 'Paciencia infinita', D, 'pacienciaInfinita'); si(f, 'Nunca se quema', D, 'nuncaSeQuema');
    f = fila(); si(f, 'Perfecto siempre', D, 'forzarPerfecto', 'Se aplica al reiniciar el Día'); si(f, 'Racha siempre', D, 'forzarRacha', 'Se aplica al reiniciar el Día');
    f = fila(); si(f, 'Ayuda dinámica', D, 'forzarAyuda', 'Más paciencia y menos clientes; al reiniciar el Día');
    sub('Destino de lo listo');
    f = fila();
    b(f, 'Modo A', () => D.modoDestino = 'A', { on: () => D.modoDestino === 'A', titulo: 'Al tocar lo listo, va solo a quien lo necesita' });
    b(f, 'Modo B', () => D.modoDestino = 'B', { on: () => D.modoDestino === 'B', titulo: 'Tocar lo listo y después el destino' });
    sub('Números');
    nota('Se aplican al reiniciar el Día. Recargar vuelve a los valores del juego.');
    numero('Paciencia ×', D, 'pacienciaX', 0.1, 0.1);
    numero('Clientes ×', D, 'clientesX', 0.1, 0.1);
    const E = HP.CFG.estaciones;
    numero('Plancha: cocción (s)', E.plancha, 'coccion', 0.5, 0.5);
    numero('Plancha: se quema (s)', E.plancha, 'quema', 0.5, 0.5);
    numero('Freidora: cocción (s)', E.freidora, 'coccion', 0.5, 0.5);
    numero('Freidora: se quema (s)', E.freidora, 'quema', 0.5, 0.5);
    numero('Bebidas: llenado (s)', E.bebidas, 'llenado', 0.5, 0.5);
    numero('Fila: paciencia ×', HP.CFG.paciencia, 'factorFila', 0.1, 0.1);
    numero('Propina máxima', HP.CFG.propina, 'max', 0.05);
    ['hamburguesa', 'papas', 'agua'].forEach(k => numero('Precio ' + k, HP.CFG.precios, k, 1));
    [0, 1, 2].forEach(i => numero('Meta ' + (i + 1) + ' ★ ×', HP.CFG.meta.marcas, i, 0.01));
    f = fila(); b(f, 'Reiniciar Día', () => HP.prueba.reiniciar(), { off: sinDia, pri: true }); b(f, 'Valores del juego', () => location.reload());

    // ---- Tienda
    pag('tienda');
    const plataTxt = sub(''); plataTxt._txt = () => 'Plata guardada: ' + ((HP.guardado.datos || {}).plata || 0); vivos.push(plataTxt);
    f = fila(); b(f, '+500 de plata', () => HP.prueba.plataGuardada(500)); b(f, 'Abrir todos los Días', () => HP.prueba.abrirTodo());
    sub('Mejoras');
    f = fila(); b(f, 'Todas al máximo', () => HP.MEJORAS.forEach(k => HP.prueba.mejora(k, 3))); b(f, 'Sin Mejoras', () => HP.MEJORAS.forEach(k => HP.prueba.mejora(k, 0)));
    HP.MEJORAS.forEach(k => {
      const m = el('div', 'dbg-mejora', null, destino);
      el('span', null, HP.t('mejora.' + k + '.nombre'), m);
      [0, 1, 2, 3].forEach(n => b(m, String(n), () => HP.prueba.mejora(k, n), { on: () => HP.nivelMejora(k) === n }));
    });
    sub('Partida');
    f = fila(); b(f, 'Borrar guardado', () => { if (confirm('¿Borrar la partida guardada? Se pierden los Días, la plata y las Mejoras.')) HP.prueba.perfil('nuevo'); });

    // ---- Pantalla
    pag('pantalla');
    sub('Pantalla');
    f = fila();
    const vert = b(f, '', () => { D.forzar = D.vertical ? 'horizontal' : 'vertical'; D.vertical = !D.vertical; HP.ajustar(); HP.cambiarEscena(HP.nombreEscena, HP.datosEscena); }, { on: () => D.vertical });
    vert._txt = () => 'Vertical 720×1280: ' + SN(D.vertical);
    f = fila(); si(f, 'Sin arte', D, 'sinSprites', 'Dibujo por código en vez de los sprites'); si(f, 'Zonas de toque', D, 'verZonas');
    f = fila(); si(f, 'FPS', D, 'verFps');
    b(f, 'Medir UI', () => { if (HP.auditar) console.log('HP.auditar()', HP.auditar()); }, { titulo: 'El resultado sale en la consola' });
    sub('Accesibilidad');
    f = fila();
    const son = b(f, '', () => HP.audio.setSilencio(!HP.audio.silencio), { on: () => HP.audio.silencio });
    son._txt = () => 'Sin sonido: ' + SN(HP.audio.silencio);
    si(f, 'Menos movimiento', D, 'menosMovimiento');
    f = fila();
    const gris = b(f, '', () => { D.gris = !D.gris; document.getElementById('lienzo').style.filter = D.gris ? 'grayscale(1)' : ''; }, { on: () => D.gris });
    gris._txt = () => 'Escala de grises: ' + SN(D.gris);

    // Estado fuera del Día (en el Día lo escribe dia.refrescarHud)
    const estadoGeneral = () => {
      if (HP.nombreEscena === 'dia') return;
      const G = HP.guardado.datos || {};
      const dias = Object.keys(G.dias || {}), estrellas = dias.reduce((s, k) => s + (G.dias[k].estrellas || 0), 0);
      const mej = HP.MEJORAS.map(k => k + ' ' + HP.nivelMejora(k)).join(' · ');
      est.textContent = 'Pantalla: ' + (HP.nombreEscena || '-') + ' · plata guardada ' + (G.plata || 0) +
        '\nDías jugados: ' + dias.length + ' · ' + estrellas + ' estrellas' +
        '\nMejoras: ' + mej +
        '\nVelocidad ×' + fmt(D.tiempo) + ' · Modo ' + D.modoDestino + (D.modoPrueba ? ' · MODO PRUEBA' : '');
    };

    const abrir = (s) => {
      capa.hidden = !s; tab.hidden = s;
      escribirSesion('hp-dbg-abierto', s ? '1' : '0');
      if (s) { refrescar(); estadoGeneral(); }
    };
    tab.onclick = () => abrir(true);
    cerrar.onclick = () => abrir(false);
    capa.addEventListener('click', e => { if (e.target === capa) abrir(false); });
    window.addEventListener('keydown', e => { if (e.key === '`' || e.key === 'F2') { e.preventDefault(); abrir(capa.hidden); } });
    elegir(pestana);
    abrir(activo || leerSesion('hp-dbg-abierto') === '1');
    setInterval(() => { if (!capa.hidden) { refrescar(); estadoGeneral(); } }, 400);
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
    // Marca como jugados todos los Días de todos los Locales, con 3 estrellas los que no tenían (así se abren todos los Locales)
    abrirTodo() {
      for (let l = 1; l <= HP.LOCALES; l++) for (let n = 1; n <= 10; n++) {
        const k = l + '-' + n, R = HP.datosDia(l, n);
        if (R && !HP.guardado.datos.dias[k]) HP.guardado.datos.dias[k] = { estrellas: R.meta ? 3 : 0, mejorPlata: 0, jugado: true };
      }
      HP.guardado.datos.primeraVez = false; HP.guardado.guardar(); HP.cambiarEscena('mapa');
    },
  };
  window.prueba = HP.prueba;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', armarPanel);
  else armarPanel();
})(window.HP);
