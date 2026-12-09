// Entrada unificada con Pointer Events (mouse, dedo y lápiz con el mismo código) [07-R34].
// Convierte a coordenadas lógicas 1280×720 y avisa a la escena actual:
//   alPresionar(p) · alArrastrar(p, inicio) · alSoltar(p, { arrastro, inicio })
(function (HP) {
  'use strict';

  const E = { abajo: null };
  HP.entrada = E;

  E.aLogico = function (ev) {
    const v = HP.vista;
    return { x: (ev.clientX - v.offX) / v.escala, y: (ev.clientY - v.offY) / v.escala };
  };

  E.iniciar = function (lienzo) {
    lienzo.addEventListener('pointerdown', ev => {
      ev.preventDefault();
      if (lienzo.setPointerCapture) { try { lienzo.setPointerCapture(ev.pointerId); } catch (e) { /* nada */ } }
      if (E.abajo) return; // un solo puntero a la vez
      const p = E.aLogico(ev);
      E.abajo = { id: ev.pointerId, inicio: p, ultimo: p, arrastro: false };
      HP.audioDesbloquear && HP.audioDesbloquear();
      const esc = HP.escenaActual;
      if (esc && esc.alPresionar) esc.alPresionar(p);
    });
    lienzo.addEventListener('pointermove', ev => {
      const p = E.aLogico(ev);
      E.puntero = p;
      if (!E.abajo || ev.pointerId !== E.abajo.id) return;
      E.abajo.ultimo = p;
      if (!E.abajo.arrastro && Math.sqrt(HP.util.dist2(p, E.abajo.inicio)) > HP.CFG.toque.umbralArrastre) E.abajo.arrastro = true;
      const esc = HP.escenaActual;
      if (E.abajo.arrastro && esc && esc.alArrastrar) esc.alArrastrar(p, E.abajo.inicio);
    });
    const soltar = ev => {
      if (!E.abajo || ev.pointerId !== E.abajo.id) return;
      const p = E.aLogico(ev);
      const info = { arrastro: E.abajo.arrastro, inicio: E.abajo.inicio };
      E.abajo = null;
      const esc = HP.escenaActual;
      if (esc && esc.alSoltar) esc.alSoltar(p, info);
    };
    lienzo.addEventListener('pointerup', soltar);
    lienzo.addEventListener('pointercancel', soltar);
    lienzo.addEventListener('contextmenu', ev => ev.preventDefault());
  };
})(window.HP);
