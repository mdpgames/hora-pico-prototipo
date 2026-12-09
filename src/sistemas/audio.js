// Sonido sintetizado con Web Audio (sin archivos) [06-R28].
// Buses: efectos, música y ambiente → maestro → compresor. Máximo 12 voces con prioridad A > B > C [06-R22].
// Los avisos importantes tienen su energía entre 300 y 2000 Hz [06-R13] y siempre van con algo visible [06-R14].
(function (HP) {
  'use strict';

  const A = {
    ctx: null, maestro: null, buses: {}, voces: [], silencio: false,
    MAX_VOCES: 12, MAX_IGUALES: 2,
  };
  HP.audio = A;

  const PRIO = { A: 3, B: 2, C: 1 };

  A.iniciar = function () {
    if (A.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    A.ctx = new AC();
    const comp = A.ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.15;
    comp.connect(A.ctx.destination);
    A.maestro = A.ctx.createGain(); A.maestro.gain.value = 0.8; A.maestro.connect(comp);
    ['efectos', 'musica', 'ambiente'].forEach(n => { const g = A.ctx.createGain(); g.connect(A.maestro); A.buses[n] = g; });
    A.buses.musica.gain.value = 0.35;   // música debajo de los efectos [06-R24]
    A.buses.ambiente.gain.value = 0.3;
    A.setVolumenes(A.vol);
  };

  // Opciones: Música y Sonidos por separado [10-R35]
  A.vol = { musica: true, sonidos: true };
  A.setVolumenes = function (v) {
    A.vol = Object.assign({}, A.vol, v);
    if (!A.ctx) return;
    A.buses.musica.gain.value = A.vol.musica ? 0.35 : 0;
    A.buses.efectos.gain.value = A.vol.sonidos ? 1 : 0;
    A.buses.ambiente.gain.value = A.vol.sonidos ? 0.3 : 0;
  };

  // El navegador deja el audio suspendido hasta el primer toque [06-R25]. En F3 pasa al toque de JUGAR.
  HP.audioDesbloquear = function () {
    A.iniciar();
    if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume();
  };
  document.addEventListener('visibilitychange', () => {
    if (!A.ctx) return;
    if (document.hidden) A.ctx.suspend(); else A.ctx.resume();
  });

  A.setSilencio = function (si) {
    A.silencio = si;
    if (A.maestro) A.maestro.gain.value = si ? 0 : 0.8;
  };

  // ---- Gestor de voces
  function pedirVoz(nombre, prio, dur) {
    const ahora = A.ctx.currentTime;
    A.voces = A.voces.filter(v => v.fin > ahora);
    if (A.voces.filter(v => v.nombre === nombre).length >= A.MAX_IGUALES) return null;
    if (A.voces.length >= A.MAX_VOCES) {
      // se corta la de menor prioridad (la más vieja entre iguales); si todas pesan más, no suena
      let peor = null;
      A.voces.forEach(v => { if (!peor || v.prio < peor.prio || (v.prio === peor.prio && v.ini < peor.ini)) peor = v; });
      if (!peor || peor.prio > prio) return null;
      peor.cortar();
      A.voces.splice(A.voces.indexOf(peor), 1);
    }
    const salida = A.ctx.createGain();
    salida.connect(A.buses.efectos);
    const voz = { nombre, prio, ini: ahora, fin: ahora + dur, salida, cortar() { try { salida.gain.setTargetAtTime(0, A.ctx.currentTime, 0.01); } catch (e) { /* nada */ } } };
    A.voces.push(voz);
    return voz;
  }

  // Nota simple: oscilador con envolvente. f puede ser [desde, hasta] para un barrido.
  function nota(salida, t0, f, dur, tipo, vol, ataque) {
    const c = A.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = tipo || 'sine';
    if (Array.isArray(f)) { o.frequency.setValueAtTime(f[0], t0); o.frequency.exponentialRampToValueAtTime(f[1], t0 + dur); }
    else o.frequency.setValueAtTime(f, t0);
    const at = ataque || 0.005;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + at);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(salida);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  let bufRuido = null;
  function ruido(salida, t0, dur, filtro, fFiltro, vol, q) {
    const c = A.ctx;
    if (!bufRuido) {
      bufRuido = c.createBuffer(1, c.sampleRate * 1, c.sampleRate);
      const d = bufRuido.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = c.createBufferSource(); s.buffer = bufRuido; s.loop = true;
    const f = c.createBiquadFilter(); f.type = filtro || 'bandpass';
    if (Array.isArray(fFiltro)) { f.frequency.setValueAtTime(fFiltro[0], t0); f.frequency.exponentialRampToValueAtTime(fFiltro[1], t0 + dur); }
    else f.frequency.value = fFiltro || 1000;
    f.Q.value = q || 1;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(salida);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.02);
  }

  const semi = n => Math.pow(2, n / 12);
  const variar = () => semi(Math.random() * 2 - 1); // ±1 semitono [06-R9]

  // ---- Catálogo. Cada sonido: prioridad, duración y cómo se arma. p = multiplicador de tono.
  // Los marcados fijo:true no se varían: tienen que reconocerse siempre igual [06-R12].
  const S = {
    toque:     { prio: 'B', dur: 0.08, f(o, t, p) { ruido(o, t, 0.06, 'bandpass', 800 * p, 0.35, 2); } },
    pop:       { prio: 'B', dur: 0.1,  f(o, t, p) { nota(o, t, [420 * p, 760 * p], 0.08, 'sine', 0.35); } },
    tunc:      { prio: 'B', dur: 0.1,  f(o, t, p) { nota(o, t, [330 * p, 220 * p], 0.09, 'triangle', 0.4); ruido(o, t, 0.04, 'lowpass', 900, 0.15); } },
    no:        { prio: 'A', dur: 0.22, fijo: true, f(o, t) { nota(o, t, 220, 0.1, 'triangle', 0.35); nota(o, t + 0.1, 165, 0.12, 'triangle', 0.35); } },
    chirrido:  { prio: 'C', dur: 0.35, f(o, t, p) { ruido(o, t, 0.3, 'bandpass', [2600 * p, 3400 * p], 0.12, 3); } },
    listo:     { prio: 'A', dur: 0.6,  fijo: true, f(o, t) { nota(o, t, 880, 0.6, 'sine', 0.28); nota(o, t, 440, 0.5, 'sine', 0.2); } },
    tic:       { prio: 'A', dur: 0.05, fijo: true, f(o, t) { nota(o, t, 1200, 0.03, 'square', 0.08); ruido(o, t, 0.03, 'highpass', 1500, 0.15); } },
    quemado:   { prio: 'A', dur: 0.7,  fijo: true, f(o, t) { ruido(o, t, 0.6, 'bandpass', [2500, 600], 0.3, 0.8); nota(o, t, 110, 0.6, 'sine', 0.35); } },
    tacho:     { prio: 'B', dur: 0.2,  f(o, t, p) { ruido(o, t, 0.16, 'lowpass', 500 * p, 0.45); nota(o, t, [180 * p, 90 * p], 0.15, 'sine', 0.3); } },
    completa:  { prio: 'B', dur: 0.4,  f(o, t) { [0, 4, 7].forEach((s, i) => nota(o, t + i * 0.06, 523 * semi(s), 0.22, 'triangle', 0.22)); } },
    llega:     { prio: 'B', dur: 0.45, f(o, t) { nota(o, t, 1046, 0.35, 'sine', 0.16); nota(o, t + 0.12, 784, 0.35, 'sine', 0.16); } },
    pide:      { prio: 'B', dur: 0.3,  f(o, t, p) { nota(o, t, [300 * p, 520 * p], 0.12, 'sine', 0.25); nota(o, t + 0.1, [380 * p, 300 * p], 0.15, 'triangle', 0.18); } },
    servir:    { prio: 'A', dur: 0.3,  f(o, t, p) { nota(o, t, 523 * p, 0.12, 'triangle', 0.3); nota(o, t + 0.09, 784 * p, 0.2, 'triangle', 0.3); } },
    cobrar:    { prio: 'B', dur: 0.22, f(o, t, p) { nota(o, t, 494 * p, 0.08, 'square', 0.12); nota(o, t + 0.07, 659 * p, 0.15, 'square', 0.12); } },
    propina:   { prio: 'B', dur: 0.35, f(o, t, p) { [0, 0.06, 0.12].forEach((d, i) => nota(o, t + d, 1318 * p * semi(i * 2), 0.12, 'sine', 0.1)); } },
    perfecto:  { prio: 'B', dur: 0.4,  fijo: true, f(o, t) { nota(o, t, 1046, 0.3, 'sine', 0.22); nota(o, t + 0.05, 1568, 0.3, 'sine', 0.14); } },
    rachaCorta:{ prio: 'B', dur: 0.3,  fijo: true, f(o, t) { nota(o, t, [700, 300], 0.28, 'sine', 0.22); } },
    critico:   { prio: 'A', dur: 0.5,  fijo: true, f(o, t) { nota(o, t, [260, 200], 0.18, 'sawtooth', 0.1); ruido(o, t + 0.22, 0.06, 'lowpass', 300, 0.35); ruido(o, t + 0.36, 0.06, 'lowpass', 300, 0.35); } },
    seVa:      { prio: 'A', dur: 0.6,  fijo: true, f(o, t) { ruido(o, t, 0.12, 'lowpass', 250, 0.5); nota(o, t + 0.05, [196, 147], 0.5, 'triangle', 0.3); } },
    feliz:     { prio: 'C', dur: 0.3,  f(o, t, p) { nota(o, t, [600 * p, 900 * p], 0.15, 'sine', 0.14); } },
    quedan20:  { prio: 'A', dur: 1.0,  fijo: true, f(o, t) { [0, 0.25].forEach(d => { nota(o, t + d, 988, 0.5, 'sine', 0.22); nota(o, t + d, 494, 0.5, 'sine', 0.15); }); } },
    cierre:    { prio: 'A', dur: 1.5,  fijo: true, f(o, t) { [784, 659, 523].forEach((f, i) => nota(o, t + i * 0.22, f, 0.9, 'sine', 0.25)); } },
    sizzle:    { prio: 'C', dur: 0.5,  f(o, t, p) { ruido(o, t, 0.45, 'bandpass', 3000 * p, 0.1, 1.5); } },
    agua:      { prio: 'C', dur: 0.5,  f(o, t, p) { ruido(o, t, 0.45, 'bandpass', [500 * p, 1400 * p], 0.12, 4); } },
    contador:  { prio: 'C', dur: 0.04, f(o, t, p) { nota(o, t, 1400 * p, 0.03, 'sine', 0.05); } },
    // Empieza el Día: 4 notas que suben ("abrimos")
    abrimos:   { prio: 'A', dur: 1.0,  fijo: true, f(o, t) { [0, 4, 7, 12].forEach((s, i) => nota(o, t + i * 0.12, 523 * semi(s), 0.3, 'triangle', 0.22)); } },
    // Día 10: stinger de fiesta (la música llega en F6)
    fiesta:    { prio: 'A', dur: 1.8,  fijo: true, f(o, t) {
      [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => nota(o, t + i * 0.11, 523 * semi(s), 0.25, 'square', 0.1));
      [0, 0.44, 0.77].forEach(d => ruido(o, t + d, 0.08, 'highpass', 3000, 0.25));
      nota(o, t + 0.8, 523 * semi(12), 0.8, 'triangle', 0.22); nota(o, t + 0.8, 523 * semi(16), 0.8, 'triangle', 0.16);
    } },
    // Cada estrella: "ting" que sube (0, +4, +7 semitonos, con opciones.tono)
    estrella:  { prio: 'A', dur: 0.4,  fijo: true, f(o, t, p) { nota(o, t, 1046 * p, 0.35, 'sine', 0.25); nota(o, t, 523 * p, 0.3, 'triangle', 0.12); } },
    // Abrir panel / volver
    panel:     { prio: 'B', dur: 0.16, f(o, t, p) { ruido(o, t, 0.14, 'bandpass', [600 * p, 1600 * p], 0.18, 2); } },
  };

  // Reproduce un sonido. opciones.tono = multiplicador extra (p. ej. la Racha: 1,06^N [06-R5]).
  A.tocar = function (nombre, opciones) {
    if (!A.ctx || A.silencio || A.ctx.state !== 'running') return;
    const s = S[nombre];
    if (!s) return;
    const voz = pedirVoz(nombre, PRIO[s.prio], s.dur);
    if (!voz) return;
    const p = (opciones && opciones.tono || 1) * (s.fijo ? 1 : variar());
    s.f(voz.salida, A.ctx.currentTime + 0.001, p);
  };
})(window.HP);
