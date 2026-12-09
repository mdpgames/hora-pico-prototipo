// Opciones del jugador (se guardan al tocar) [10-R37]: Sin apuro, Música, Sonidos, Letra grande, Menos movimiento. Panel con filas "nombre + SÍ/NO" grandes.
// Se abre desde el Mapa (OPCIONES) y desde la Pausa.
(function (HP) {
  'use strict';
  const POR_DEFECTO = { sinApuro: false, musica: true, sonidos: true, letraGrande: false, menosMov: false };
  HP.opcion = function (k) {
    const o = HP.guardado.datos.opciones || {};
    return k in o ? o[k] : POR_DEFECTO[k];
  };
  HP.setOpcion = function (k, v) {
    const G = HP.guardado;
    G.datos.opciones = Object.assign({}, G.datos.opciones, { [k]: v });
    G.guardar();
    HP.aplicarOpciones();
  };
  HP.aplicarOpciones = function () {
    if (HP.audio && HP.audio.setVolumenes) HP.audio.setVolumenes({ musica: HP.opcion('musica'), sonidos: HP.opcion('sonidos') });
    document.body.classList.toggle('letra-grande', HP.opcion('letraGrande'));
    document.body.classList.toggle('menos-mov', HP.menosMov());
  };

  // Lista de opciones del panel, en orden. Cada una: clave y texto (en textos.js: opciones.<clave>).
  HP.OPCIONES = ['sinApuro', 'musica', 'sonidos', 'letraGrande', 'menosMov'];

  HP.abrirOpciones = function (alCerrar) {
    const d = HP.dom;
    const capa = d.capa(); capa.classList.add('capa-opciones');
    const cerrar = () => { capa.remove(); if (alCerrar) alCerrar(); };
    const panel = d.panel(capa, 'opciones', HP.t('opciones.titulo'), cerrar);
    const lista = d.el('div', 'lista-opciones', null, panel);
    HP.OPCIONES.forEach(k => HP.filaOpcion(k, lista));
    const bs = d.el('div', 'botones', null, panel);
    d.boton(HP.t('boton.listo'), cerrar, bs).classList.add('respira');
    return capa;
  };

  // Una fila: nombre (y su línea de qué hace, en texto plano) + botón SÍ / NO. También la usa el Resultado [10-R12].
  HP.filaOpcion = function (k, padre) {
    const d = HP.dom;
    {
      const f = d.el('div', 'opcion', null, padre);
      const nom = d.el('div', 'opcion-nombre', null, f);
      d.el('span', null, HP.t('opciones.' + k), nom);
      if (HP.hayTexto('opciones.' + k + 'Info')) d.el('p', 'opcion-info', HP.t('opciones.' + k + 'Info'), nom);
      const b = d.boton('', () => { HP.setOpcion(k, !HP.opcion(k)); pintar(); }, f);
      b.classList.add('opcion-valor');
      const pintar = () => {
        const si = HP.opcion(k);
        b.textContent = HP.t(si ? 'opciones.si' : 'opciones.no');
        b.classList.toggle('comprar', si); b.classList.toggle('secundario', !si);
        b.setAttribute('aria-pressed', si ? 'true' : 'false');
      };
      pintar();
      return f;
    }
  };
})(window.HP);
