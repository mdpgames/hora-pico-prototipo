// Todos los textos que ve el jugador. Oraciones enteras con variables {cantidad}; nada se arma pegando pedazos.
// Escritos con el método del CLAUDE.md global y revisados contra plan/GLOSARIO.md.
// Habla la Jefa, con voseo. Aprende: claro, una idea. Celebra: con voz. Pierde: seco y literal.
(function (HP) {
  'use strict';

  const T = {
    portada: {
      titulo: 'Hora Pico',
      marca: 'Un juego de {marca}',
    },
    boton: {
      jugar: 'JUGAR', seguir: 'SEGUIR', volver: 'VOLVER', repetir: 'REPETIR', mapa: 'MAPA',
    },
    // Previa: una línea de la Jefa con lo nuevo del Día (aprende).
    previa: {
      plancha: 'Tocá el medallón en la Heladera. Cuando esté listo, tocalo otra vez.',
      puesto2: 'Ahora atendés dos Puestos. Cada cliente tiene su Bandeja.',
      corazones: 'Los corazones son la paciencia. Si se vacían, el cliente se va.',
      freidora: 'Tocá las papas en la Heladera. Cuando estén listas, tocalas otra vez.',
      dosItems: 'Algunos clientes piden dos cosas. Entregá cuando la Bandeja brille.',
      quemado: 'Si dejás algo mucho tiempo, se quema. Tocalo y va al Tacho.',
      calentador: 'Lo listo que nadie pidió va al Calentador. Ahí no se quema.',
      meta: 'Tenés {minutos} minutos. Llegá a la Meta y ganás estrellas.',
      fiesta: '¡Hoy es la inauguración! Viene más gente que nunca.',
      repetirMeta: 'Llegá a la Meta y ganás estrellas.',
    },
    ayudaDinamica: 'Esta vez vienen menos clientes y tienen más paciencia.',
    regreso: 'Volviste. Tu primera Propina vale doble.',
    // Recordatorio del objetivo (tocar el contador o la barra de Meta) [07-R9]
    objetivo: {
      atender: 'Atendé {cantidad} clientes más.',
      meta: 'Meta: llegá a {cantidad} de plata.',
    },
    resultado: {
      listo: '¡Día {numero} listo!',
      estrellas1: '¡Llegaste a la Meta!',
      estrellas2: '¡2 estrellas! Vas muy bien.',
      estrellas3: '¡3 estrellas! La plaza habla de vos.',
      sinMetaTitulo: 'Día {numero}',
      sinMeta: 'No llegaste a la Meta. Te faltaron {cantidad} de plata.',
      manana: 'Mañana:',
      premio: 'Estrellas nuevas: +{cantidad} de plata.',
      sueldo: 'Sueldo: +{cantidad} de plata.',
      localAbierto: 'Se abrió el Local {numero}.',
    },
    pausa: { titulo: 'Pausa' },
    mapa: {
      local1: 'El Carrito de la plaza',
      local: 'Local {numero}',
    },
  };
  HP.TEXTOS = T;

  // HP.t('resultado.sinMeta', { cantidad: 12 })
  HP.t = function (clave, vars) {
    let s = clave.split('.').reduce((o, k) => (o ? o[k] : undefined), T);
    if (typeof s !== 'string') { console.warn('Falta el texto', clave); return clave; }
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m));
    return s;
  };
})(window.HP);
