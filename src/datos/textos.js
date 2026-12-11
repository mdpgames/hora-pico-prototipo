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
      tienda: 'TIENDA', comprar: 'COMPRAR', opciones: 'OPCIONES', cerrar: 'Cerrar', portada: 'Portada', listo: 'LISTO',
    },
    // Tienda: cada Mejora dice qué cambia el nivel que comprás (aprende: dato literal, con número).
    tienda: {
      titulo: 'Tienda',
      abierta: 'Se abrió la Tienda: comprá Mejoras para tu cocina.',
    },
    mejora: {
      plancha: { nombre: 'Plancha grande', 1: 'La Plancha cocina 3 medallones a la vez.', 2: 'La Plancha cocina 4 medallones a la vez.', 3: 'Los medallones se cocinan 20 % más rápido.' },
      freidora: { nombre: 'Freidora doble', 1: 'La Freidora cocina 2 papas a la vez.', 2: 'Las papas se cocinan 15 % más rápido.', 3: 'La franja Perfecto de las papas dura 0,6 segundos más.' },
      calentador: { nombre: 'Calentador grande', 1: 'El Calentador tiene 4 lugares.', 2: 'El Calentador tiene 5 lugares.', 3: 'El Calentador tiene 6 lugares.' },
      timbre: { nombre: 'Timbre de la Fila', 1: 'En la Fila, la paciencia baja 20 % más lento.', 2: 'En la Fila, la paciencia baja 40 % más lento.', 3: 'En la Fila, la paciencia baja 60 % más lento.' },
      parlante: { nombre: 'Parlante del local', 1: 'Todos los clientes tienen 10 % más paciencia.', 2: 'Todos los clientes tienen 20 % más paciencia.', 3: 'Todos los clientes tienen 30 % más paciencia.' },
      maquina: { nombre: 'Máquina rápida', 1: 'La Máquina de bebidas llena un vaso en 1,6 segundos.', 2: 'La Máquina de bebidas llena un vaso en 1,3 segundos.', 3: 'La Máquina de bebidas llena un vaso en 1 segundo.' },
    },
    // Previa: una línea de la Jefa con lo nuevo del Día (aprende).
    previa: {
      titulo: 'Día {numero}',
      plancha: 'Tocá el medallón en la Heladera. Cuando esté listo, tocalo otra vez.',
      puesto2: 'Ahora atendés dos Puestos. Cada cliente tiene su Bandeja.',
      corazones: 'Los corazones son la paciencia. Si se vacían, el cliente se va.',
      freidora: 'Tocá las papas en la Heladera. Cuando estén listas, tocalas otra vez.',
      dosItems: 'Algunos clientes piden dos cosas. Completá la Bandeja y se entrega sola.',
      quemado: 'Si dejás algo mucho tiempo, se quema. Tocalo y va al Tacho.',
      calentador: 'Lo listo que nadie pidió va al Calentador. Ahí no se quema.',
      meta: 'Tenés {minutos} minutos. Llegá a la Meta y ganás estrellas.',
      fiesta: '¡Hoy es la inauguración! Viene más gente que nunca.',
      repetirMeta: 'Llegá a la Meta y ganás estrellas.',
      perfecto: 'Tocá lo listo mientras tiene el aro dorado. Es Perfecto: cobrás 10 % más.',
      puesto3: 'Ahora atendés tres Puestos. Cada cliente tiene su Bandeja.',
      tranqui: 'El cliente de sombrero es Tranqui: espera más, pero deja menos Propina.',
      racha: 'Atendé sin que nadie se vaya y sin tirar nada. Esa es la Racha: cada pedido paga hasta 30 % más.',
      apurado: 'El cliente del reloj es Apurado: se va rápido, pero deja más Propina.',
      tresItems: 'Ahora hay pedidos de tres cosas. Completá la Bandeja y se entrega sola.',
      puesto4: 'Ahora atendés cuatro Puestos. Cada cliente tiene su Bandeja.',
      calor: 'Hace calor: los clientes tienen 10 % menos de paciencia.',
      apurados: 'Hoy vienen muchos clientes Apurado. Atendelos primero: se van rápido.',
      camionero: 'El cliente de gorra es Camionero: pide las tres cosas y tiene mucha paciencia.',
      tranquis: 'Hoy vienen muchos clientes Tranqui. Pueden esperar: atendé primero a los demás.',
      horaPico: 'Hora pico: en el medio del Día, por 30 segundos, llegan clientes sin parar.',
      fiestaLocal: '¡Último Día del Local! Viene más gente que nunca.',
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
    opciones: { titulo: 'Opciones', sinApuro: 'Sin apuro', sinApuroInfo: 'Los clientes no se van y tenés 1 minuto más por Día.', musica: 'Música', sonidos: 'Sonidos', letraGrande: 'Letra grande', menosMov: 'Menos movimiento', si: 'SÍ', no: 'NO' },
    mapa: {
      local1: 'El Carrito de la plaza',
      local2: 'El Local del barrio',
      local3: 'El Patio de comidas',
      local4: 'El Parador de playa',
      local5: 'El Parador de ruta',
      local6: 'La Gran apertura',
      local: 'Local {numero}',
      jugarDia: 'JUGAR DÍA {numero}',
    },
  };
  HP.TEXTOS = T;

  // HP.t('resultado.sinMeta', { cantidad: 12 })
  HP.hayTexto = clave => typeof clave.split('.').reduce((o, k) => (o ? o[k] : undefined), T) === 'string';
  HP.t = function (clave, vars) {
    let s = clave.split('.').reduce((o, k) => (o ? o[k] : undefined), T);
    if (typeof s !== 'string') { console.warn('Falta el texto', clave); return clave; }
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m));
    return s;
  };
})(window.HP);
