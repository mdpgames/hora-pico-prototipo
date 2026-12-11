// Escena del Día: clientes, cocina, Bandejas, entrega, cobro, Meta y fin del Día.
// entrar({ local, dia }) juega un Día de datos/niveles.js; entrar({ prueba: true }) juega CFG.diaPrueba.
(function (HP) {
  'use strict';

  const U = HP.util;
  HP.escenas = HP.escenas || {};

  // Normaliza un Día de niveles.js o el Día de prueba a un solo formato.
  function armarReglas(datos) {
    if (datos && datos.prueba) {
      const p = HP.CFG.diaPrueba;
      return Object.assign({ local: 0, numero: 0, fin: 'reloj', primeros: [], variacion: p.llegada.variacion, fiesta: false, novedad: null },
        p, { llegada: p.llegada.tramos, primero: p.llegada.primero });
    }
    return HP.datosDia(datos.local, datos.dia);
  }

  const dia = {
    activo: false,
    simulando: false,

    entrar(datos) {
      datos = datos || { local: 1, dia: 1 };
      this.datosEntrada = datos;
      const CFG = HP.CFG, L = HP.L(), E = HP.Estaciones;
      const R = this.reglas = Object.assign({}, armarReglas(datos));
      // debug: forzar Perfecto y Racha en cualquier Día
      if (HP.DBG.forzarPerfecto) R.perfectoActivo = true;
      if (HP.DBG.forzarRacha) R.rachaActiva = true;
      this.azar = U.azar(R.semilla + (this.simulando ? Math.floor(Math.random() * 1e6) : 0));

      // Ayuda dinámica: 2 derrotas seguidas → más paciencia y menos clientes (y se avisa en la Previa)
      const derrotas = R.local ? HP.guardado.derrotas(R.local, R.numero) : 0;
      this.ayudado = !this.simulando && (derrotas >= CFG.ayuda.derrotasParaAyudar || HP.DBG.forzarAyuda);
      // Mejoras compradas (el jugador simulado puede usar otros niveles)
      const M = this.mejoras = HP.efectosMejoras(this.nivelesSim || (datos.prueba ? {} : HP.guardado.datos.mejoras));
      this.factorFila = M.factorFila;
      this.factorPaciencia = 1 + Math.min((this.ayudado ? CFG.ayuda.pacienciaExtra : 0) + M.pacienciaExtra, CFG.ayuda.topePacienciaTotal);
      this.factorClientes = (this.ayudado ? 1 - CFG.ayuda.menosClientes : 1) * (this.simulando ? 1 : HP.DBG.clientesX);
      this.regalo = !this.simulando && HP.guardado.datos.regaloPendiente;

      this.reloj = 0;
      // Sin apuro (Opciones): los clientes no se van y el Día dura 1 minuto más [03-R11; 10]
      this.sinApuro = !this.simulando && HP.opcion('sinApuro');
      this.duracion = R.reloj ? R.reloj + (this.sinApuro ? HP.CFG.sinApuroExtraS : 0) : 0;
      this.plata = 0; this.plataVista = 0;
      this.servidos = 0; this.perdidos = 0; this.quemados = 0;
      this.textos = [];
      this.seleccion = null;
      this.pausado = false; this.recordatorio = null;
      this.cerrado = false; this.terminado = false; this.tVacio = 0; this.tLibre = 0;
      this.siguienteId = 1;
      this.racha = 0; this.rachaMax = 0; this.perfectos = 0;
      this.hudPlata = { pop: 1 }; this.hudRacha = { pop: 1, alfa: 1 }; this.hudMeta = { brillo: 0 };
      this.avisado20 = false; this.estrellasLogradas = 0;
      HP.tweens.limpiar();
      HP.particulas.limpiar();
      HP.ayuda.reiniciar(this);

      // Puestos y Bandejas
      const n = (HP.DBG.puestos && datos.prueba) ? HP.DBG.puestos : R.puestos;
      const P = L.puestos, ancho = Math.min(P.ancho, P.area / n);
      this.puestos = [];
      for (let i = 0; i < n; i++) {
        const cx = P.centroX + (i - (n - 1) / 2) * ancho;
        const bw = Math.min(L.bandeja.w, ancho - 20);
        const b = new HP.Bandeja(i, { x: cx - bw / 2, y: L.bandeja.y, w: bw, h: L.bandeja.h });
        this.puestos.push({ cx, cliente: null, bandeja: b });
      }
      this.fila = [];
      this.clientes = [];

      // Estaciones: solo las del Día (lo que no está, no se dibuja)
      const C = M.estaciones;
      this.estaciones = {
        heladera: new E.Heladera(L.heladera),
        plancha: new E.Coccion('plancha', L.plancha, C.plancha, C.plancha.lugares, 'medallon'),
        freidora: new E.Coccion('freidora', L.freidora, C.freidora, C.freidora.canastas, 'papas'),
        bebidas: new E.Bebidas(L.bebidas, C.bebidas),
        calentador: new E.Calentador(L.calentador, C.calentador),
        tacho: new E.Tacho(L.tacho),
      };
      for (const k in this.estaciones) this.estaciones[k].activa = k === 'heladera'
        ? (R.estaciones.includes('plancha') || R.estaciones.includes('freidora'))
        : R.estaciones.includes(k);

      this.programa = this.armarPrograma();
      this.totalClientes = this.programa.length;
      this.calcularMeta();
      this.activo = true;
      if (!this.simulando) {
        HP.dom.limpiar();
        this.armarHud();
        HP.audio.tocar(R.fiesta ? 'fiesta' : 'abrimos');
        if (R.fiesta) HP.particulas.confeti(HP.L().w / 2, 200, 20);
      }
    },

    salir() { this.activo = false; clearInterval(this.cuentaId); this.capaPausa = null; HP.dom.limpiar(); },

    activa(k) { return this.estaciones[k] && this.estaciones[k].activa !== false; },

    // ---- Programa de llegadas (con semilla: el mismo Día siempre trae lo mismo)
    armarPrograma() {
      const R = this.reglas, az = this.azar, lista = [];
      const nuevoPedido = (i) => {
        if (R.primeros[i]) return R.primeros[i].slice();
        const n = az.entero(R.itemsPorPedido[0], R.itemsPorPedido[1]);
        const menu = R.menu.slice(), pedido = [];
        for (let k = 0; k < n && menu.length; k++) pedido.push(menu.splice(Math.floor(az() * menu.length), 1)[0]);
        return pedido;
      };
      const paciencia = R.paciencia_s ? R.paciencia_s * this.factorPaciencia * (this.simulando ? 1 : HP.DBG.pacienciaX) : null;
      // El primer cliente de cada Día del Local 1 nunca se va [07-R4]
      const nuncaSeVa = (i) => i === 0 && (R.local === 1 || R.local === 0);
      // Tipo de cliente (Vecino, Tranqui, Apurado, Camionero): cambia la paciencia y la Propina (DISENO §7.2)
      const tipoDe = (i) => {
        if (R.primerosTipos && R.primerosTipos[i]) return R.primerosTipos[i];
        if (!R.tipos) return 'vecino';
        let x = az();
        for (const k in R.tipos) { if (x < R.tipos[k]) return k; x -= R.tipos[k]; }
        return 'vecino';
      };
      const cliente = (t, i) => {
        const tipo = tipoDe(i), k = (HP.CFG.tipos[tipo] || HP.CFG.tipos.vecino).paciencia;
        // el Camionero pide siempre todo el menú (pedido de 3 cosas)
        const pedido = tipo === 'camionero' && !(R.primeros && R.primeros[i]) ? R.menu.slice() : nuevoPedido(i);
        return { t, tipo, pedido, paciencia_s: paciencia ? paciencia * k : null, nuncaSeVa: nuncaSeVa(i) };
      };
      let t = R.primero != null ? R.primero : 1.0;
      if (R.reloj) {
        while (t < this.duracion - 8) {
          lista.push(cliente(t, lista.length));
          const frac = t / this.duracion;
          const tramo = R.llegada.find(tr => frac <= tr[0]) || R.llegada[R.llegada.length - 1];
          t += tramo[1] / this.factorClientes * (1 + (az() * 2 - 1) * R.variacion);
        }
      } else {
        const total = Math.max(1, Math.round(R.clientes * this.factorClientes));
        for (let i = 0; i < total; i++) {
          lista.push(cliente(t, i));
          t += R.llegada * (1 + (az() * 2 - 1) * R.variacion);
        }
      }
      return lista;
    },

    // Meta (DISENO §8): marcas sobre el ingreso esperado del Día
    calcularMeta() {
      const R = this.reglas, M = HP.CFG.meta;
      if (!R.meta) { this.meta = null; return; }
      let esperado = 0;
      this.programa.forEach(c => {
        const precio = c.pedido.reduce((s, p) => s + this.precio(p), 0);
        esperado += precio * M.exito * (1 + M.propinaMedia) * (R.perfectoActivo ? 1 + M.extraPerfecto : 1) * (R.rachaActiva ? 1 + M.extraRacha : 1);
      });
      this.meta = { esperado, marcas: M.marcas.map(f => Math.round(esperado * f)) };
    },

    precio(producto) {
      const R = this.reglas;
      return HP.CFG.precios[producto] * Math.pow(1 + HP.CFG.preciosSubaPorLocal, Math.max(0, (R.local || 1) - 1));
    },

    estrellas() {
      if (!this.meta) return 0;
      return this.meta.marcas.filter(m => this.plata >= m).length;
    },

    clientesQueFaltan() {
      const R = this.reglas;
      if (R.fin === 'atender') return Math.max(0, this.totalClientes - this.servidos);
      if (R.fin === 'pasar') return Math.max(0, this.totalClientes - this.servidos - this.perdidos);
      return this.programa.length + this.fila.length + this.puestos.filter(p => p.cliente).length;
    },

    // ---- Bucle
    actualizar(dt) {
      if (this.pausado || this.terminado || this.recordatorio) return;
      dt *= HP.DBG.tiempo;
      if (!HP.DBG.relojQuieto || this.simulando) this.reloj += dt;
      const R = this.reglas;

      if (R.reloj) {
        if (!this.avisado20 && this.duracion - this.reloj <= 20) { this.avisado20 = true; HP.audio.tocar('quedan20'); }
        if (!this.cerrado && this.reloj >= this.duracion) { this.cerrado = true; this.programa.length = 0; HP.audio.tocar('cierre'); }
      }
      // Nunca más de 4 s con un Puesto libre y nadie esperando (pedido de Lutte, 09/12/2026):
      // si pasa, el resto del programa se adelanta para que el siguiente llegue ya (mismos clientes, mismo espaciado).
      const libre = this.puestos.some(p => !p.cliente) && this.fila.length === 0;
      this.tLibre = libre ? (this.tLibre || 0) + dt : 0;
      if (!this.cerrado && this.programa.length && this.tLibre >= HP.CFG.esperaMaxS && this.programa[0].t > this.reloj) {
        const adelanto = this.programa[0].t - this.reloj;
        this.programa.forEach(c => { c.t -= adelanto; });
        this.tLibre = 0;
      }
      while (!this.cerrado && this.programa.length && this.programa[0].t <= this.reloj) this.llegaCliente(this.programa.shift());

      this.puestos.forEach(p => {
        if (p.entregaEn == null) return;
        p.entregaEn -= dt;
        if (p.entregaEn <= 0) { p.entregaEn = null; this.entregar(p); }
      });
      for (const k in this.estaciones) if (this.activa(k)) this.estaciones[k].actualizar(dt, this);
      this.clientes.slice().forEach(c => c.actualizar(dt, this));

      this.plataVista = Math.min(this.plata, this.plataVista + Math.max(1, (this.plata - this.plataVista) * dt * 8));
      this.textos.forEach(t => (t.vida -= dt));
      this.textos = this.textos.filter(t => t.vida > 0);
      for (const it of this.todosLosItems()) if (it.sacudir > 0) it.sacudir -= dt * 1000;
      this.estaciones.heladera.compartimentos.forEach(c => { if (c.sacudir > 0) c.sacudir -= dt * 1000; });
      this.puestos.forEach(p => { if (p.bandeja.sacudir > 0) p.bandeja.sacudir -= dt * 1000; });
      HP.particulas.actualizar(dt);
      HP.ayuda.actualizar(this, dt);

      // Sin nadie por llegar ni en el local, el Día cierra ya (pedido de Lutte, 11/12/2026): si el jugador va rápido,
      // los adelantos de esperaMaxS vacían el programa antes de tiempo y el reloj seguía corriendo con el local vacío.
      if (R.reloj && !this.cerrado && this.programa.length === 0 && this.clientes.length === 0) {
        this.tVacio = (this.tVacio || 0) + dt;
        if (this.tVacio >= HP.CFG.cierreVacioS) { this.cerrado = true; HP.audio.tocar('cierre'); }
      } else this.tVacio = 0;
      // Fin del Día
      if (R.fin === 'reloj' && this.cerrado && this.clientes.length === 0) this.terminar();
      if (R.fin !== 'reloj' && this.clientesQueFaltan() === 0 && this.clientes.every(c => c.estado === 'saliendo')) this.terminar();
      if (!this.simulando) this.refrescarHud();
    },

    todosLosItems() {
      const out = [];
      for (const k in this.estaciones) (this.estaciones[k].lugares || []).forEach(l => l.item && out.push(l.item));
      this.puestos.forEach(p => out.push(...p.bandeja.items));
      return out;
    },

    // ---- Clientes
    llegaCliente(datos) {
      const L = HP.L();
      if (this.reglas.paciencia_s == null) datos.paciencia_s = 9999;
      const c = new HP.Cliente(this.siguienteId++, datos, this.azar);
      // que no se repita la cabeza ni el cuerpo de alguien que ya está en pantalla (si hay de dónde elegir)
      const elegir = (k) => {
        const usados = this.clientes.map(o => o.aspecto[k]);
        const libres = [1, 2, 3, 4, 5].filter(n => !usados.includes(n));
        if (libres.length && usados.includes(c.aspecto[k])) c.aspecto[k] = libres[this.azar.entero(0, libres.length - 1)];
      };
      elegir('cabeza'); elegir('cuerpo');
      this.clientes.push(c);
      HP.audio.tocar('llega');
      c.x = -70; c.piesY = L.pies; c.esc = 0.72;
      const libre = this.puestos.find(p => !p.cliente);
      if (libre) this.sentar(c, libre);
      else { this.fila.push(c); c.estado = 'fila'; this.acomodarFila(); }
    },

    sentar(c, puesto) {
      puesto.cliente = c;
      c.estado = 'puesto';
      c.puesto = this.puestos.indexOf(puesto);
      c.pidio = false;
      c.tPedir = 0.6;
      HP.tweens.agregar(c, { x: puesto.cx, piesY: HP.L().pies, esc: 1 }, 520, HP.ease.entradaSalida);
    },

    acomodarFila() {
      const F = HP.L().fila;
      const paso = Math.min(48, (F.w - 30) / Math.max(1, this.fila.length - 1));
      this.fila.forEach((c, i) => {
        HP.tweens.agregar(c, { x: F.x + F.w - 40 - i * paso, piesY: HP.L().pies, esc: 0.72 }, 400, HP.ease.salida);
      });
    },

    liberarPuesto(puesto) {
      puesto.cliente = null;
      // lo que quedó en la Bandeja vuelve al Calentador si hay lugar; si no, se pierde sin costo
      puesto.bandeja.vaciar().forEach(it => this.alCalentador(it) || this.desvanecer(it));
      if (this.fila.length) {
        const sig = this.fila.shift();
        this.sentar(sig, puesto);
        this.acomodarFila();
      }
    },

    pacienciaCongelada(c) {
      return HP.DBG.pacienciaInfinita || this.sinApuro || this.reglas.paciencia_s == null || (c.estado === 'puesto' && !c.pidio) || c.feliz > 0;
    },

    clienteSeVa(c) {
      if (c.nuncaSeVa) { c.paciencia = 0.1; return; } // el primer cliente del Día espera siempre
      this.perdidos++;
      HP.audio.tocar('seVa');
      this.cortarRacha();
      this.irse(c, false);
    },

    irse(c, contento) {
      const i = this.fila.indexOf(c);
      if (i >= 0) { this.fila.splice(i, 1); this.acomodarFila(); }
      const puesto = this.puestos.find(p => p.cliente === c);
      c.estado = 'saliendo';
      if (puesto) this.liberarPuesto(puesto);
      const salida = () => HP.tweens.agregar(c, { x: HP.L().salidaX, alfa: contento ? 1 : 0.6 }, 900, HP.ease.entradaSalida, () => {
        this.clientes = this.clientes.filter(o => o !== c);
      });
      if (contento && !HP.menosMov()) {
        // anticipación: se agacha y después salta [05 §4.2]
        HP.tweens.agregar(c, { salto: 34 }, 160, HP.ease.salida, () => HP.tweens.agregar(c, { salto: 0 }, 200, HP.ease.rebote, salida));
      } else salida();
    },

    // ---- Destino de lo listo
    bandejaPara(producto) {
      let mejor = null;
      this.puestos.forEach(p => {
        const c = p.cliente;
        if (!c || c.estado !== 'puesto' || !p.bandeja.falta(producto, c)) return;
        if (!mejor || c.paciencia < mejor.cliente.paciencia) mejor = p;
      });
      return mejor;
    },

    alBandeja(item, puesto) {
      const destino = puesto.bandeja.poner(item, puesto.cliente);
      if (!destino) return false;
      const completa = puesto.bandeja.completa(puesto.cliente);
      this.vuelo(item, destino, () => {
        if (completa && puesto.bandeja.completa(puesto.cliente)) {
          HP.audio.tocar('completa');
          const r = puesto.bandeja.rect;
          HP.particulas.anillo(r.x + r.w / 2, r.y + r.h / 2, '#FFD84A', 90);
          // Entrega sola (pedido de Lutte, 09/12/2026): un instante para que se vea la Bandeja completa
          puesto.entregaEn = HP.CFG.entregaSolaS;
        }
      });
      return true;
    },

    alCalentador(item) {
      const cal = this.estaciones.calentador;
      if (!this.activa('calentador') || item.estado !== 'listo') return false;
      const l = cal.libre();
      if (!l) return false;
      l.item = item;
      const c = U.centro(l);
      this.vuelo(item, { x: c.x, y: c.y + 8 });
      return true;
    },

    vuelo(item, destino, alLlegar) {
      HP.audio.tocar('pop');
      HP.juice.volar(item, destino, 300, () => { HP.audio.tocar('tunc'); if (alLlegar) alLlegar(); });
    },

    desvanecer(item) { item.alfa = 0; },

    // La Máquina de bebidas terminó de llenar: el vaso queda ahí hasta que lo toques (pedido de Lutte, 11/12/2026: nada se sirve solo).
    bebidaLista() {},

    // Envía lo listo: a la Bandeja que lo necesita (la de menos paciencia), o al Calentador.
    enviar(item, quitar) {
      if (item.estado === 'quemado') return this.tirar(item, quitar);
      const p = this.bandejaPara(item.producto);
      if (p) { quitar(); this.alBandeja(item, p); this.fallos = 0; return true; }
      if (quitar.desde !== 'calentador' && this.activa('calentador') && this.estaciones.calentador.libre()) {
        quitar(); this.alCalentador(item); return true;
      }
      this.fallo(item);
      return false;
    },

    // Toque que no sirve: sacudón y sonido, sin costo [07-R18]. Dos seguidos → aparece la mano.
    fallo(obj) {
      if (obj) obj.sacudir = 260;
      HP.audio.tocar('no');
      this.fallos++;
    },

    tirar(item, quitar) {
      const t = this.estaciones.tacho;
      quitar();
      this.quemados++;
      const r = t.rect;
      HP.audio.tocar('tacho');
      this.cortarRacha();
      HP.tweens.agregar(t, { tapa: 1 }, 120, HP.ease.salida);
      HP.tweens.agregar(item, { x: r.x + r.w / 2, y: r.y + 40, esc: 0.3, alfa: 0.2 }, 320, HP.ease.entradaSalida, () => {
        HP.tweens.agregar(t, { tapa: 0 }, 200, HP.ease.rebote);
        this.tirados = (this.tirados || []).filter(x => x !== item);
      });
      this.tirados = (this.tirados || []).concat(item);
      return true;
    },

    entregar(puesto) {
      const c = puesto.cliente, b = puesto.bandeja;
      if (!c || !b.completa(c)) return false;
      const CFG = HP.CFG, R = this.reglas;
      const precio = c.pedido.reduce((s, p) => s + this.precio(p), 0);
      const tipo = CFG.tipos[c.tipo] || CFG.tipos.vecino;
      let propina = precio * CFG.propina.max * (c.corazones / CFG.paciencia.corazones) * tipo.propina;
      if (this.regalo && propina > 0) { propina *= 2; this.regalo = false; HP.guardado.datos.regaloPendiente = false; HP.guardado.guardar(); }
      const bonoPerfecto = R.perfectoActivo
        ? b.items.filter(i => i.perfecto).reduce((s, i) => s + this.precio(c.pedido[i.hueco]) * CFG.perfecto.bono, 0) : 0;
      // La Racha que ya traías multiplica este pedido; después sube 1 (decisión propia: el primero no tiene bono).
      const rachaMult = R.rachaActiva ? 1 + CFG.racha.paso * Math.min(this.racha, CFG.racha.tope) : 1;
      const cobro = Math.round((precio + propina + bonoPerfecto) * rachaMult);
      const todoPerfecto = R.perfectoActivo && b.items.every(i => i.perfecto);

      if (R.rachaActiva) {
        this.racha++;
        this.rachaMax = Math.max(this.rachaMax, this.racha);
        this.hudRacha.alfa = 1;
        HP.juice.pop(this.hudRacha, 1.4);
      }
      // "tun-tin" que sube 1 semitono por cada entrega seguida, tope una octava [06-R5,R6]
      HP.audio.tocar('servir', { tono: R.rachaActiva ? Math.pow(1.06, Math.min(Math.max(0, this.racha - 1), 12)) : 1 });
      HP.audio.tocar('feliz');
      const cx = puesto.cx, cy = b.rect.y + b.rect.h / 2;
      // estallido de entrega: anillo dorado y chispas desde la Bandeja
      if (!this.simulando) {
        HP.particulas.anillo(cx, cy, '#FFD84A', 70);
        for (let k = 0; k < 8; k++) HP.particulas.chispa(cx + (Math.random() - 0.5) * 60, cy);
        for (let k = 0; k < 3; k++) HP.particulas.estrellita(cx, cy - 40);
      }
      if (todoPerfecto) {
        HP.audio.tocar('perfecto');
        HP.particulas.confeti(cx, cy - 20, 14);
        this.texto('Perfecto', cx, cy - 150, '#FFD84A', 1.2);
      }
      this.ganar(cobro, { x: cx, y: b.rect.y - 10 }, propina >= precio * 0.2);
      this.servidos++;
      this.fallos = 0;
      c.feliz = 1200;
      b.vaciar();
      this.irse(c, true);
      return true;
    },

    // Suma plata: el número sale del pedido y las monedas vuelan al contador, que hace "pop" al recibirlas.
    ganar(n, desde, conPropina) {
      const antes = this.estrellas();
      this.plata += n;
      const L = HP.L();
      const p = desde || { x: 120, y: 40 };
      this.texto('+' + n, p.x, p.y, '#FFD84A', 1.1);
      const monedas = Math.max(1, Math.min(8, Math.ceil(n / 4)));
      for (let i = 0; i < monedas; i++) {
        HP.particulas.moneda(p.x + (Math.random() - 0.5) * 40, p.y, { x: L.hud.plata, y: L.hud.fila }, i * 0.05, () => {
          HP.juice.pop(this.hudPlata, 1.2);
          HP.audio.tocar(i === 0 ? 'cobrar' : 'contador');
          if (i === 0 && conPropina) HP.audio.tocar('propina');
        });
      }
      // Cada marca de la Meta que se pasa: sonido creciente; la primera, banda dorada + confeti sin pausar [DISENO §8]
      const ahora = this.estrellas();
      for (let e = antes + 1; e <= ahora; e++) {
        HP.audio.tocar('estrella', { tono: Math.pow(2, [0, 4, 7][e - 1] / 12) });
        this.hudMeta.brillo = 1;
        HP.tweens.agregar(this.hudMeta, { brillo: 0 }, 1500, HP.ease.salida);
        if (e === 1) {
          const m = L.hud.meta;
          HP.particulas.confeti(m.x + m.w / 2, (m.y || L.hud.fila) + 20, 16);
        }
      }
    },

    texto(txt, x, y, color, vida) {
      if (this.simulando) return;
      const t = { texto: txt, x, y, vida: vida || 1, color: color || '#FFD84A', esc: 0.6 };
      this.textos.push(t);
      HP.tweens.agregar(t, { y: y - 40, esc: 1 }, 400, HP.ease.rebote);
    },

    cortarRacha() {
      if (!this.reglas.rachaActiva || this.racha === 0) return;
      if (this.racha >= 2) HP.audio.tocar('rachaCorta');
      this.racha = 0;
      HP.tweens.agregar(this.hudRacha, { alfa: 0 }, 400, HP.ease.salida);
    },

    perfectoHecho(item) {
      item.perfecto = true;
      this.perfectos++;
      HP.audio.tocar('perfecto');
      HP.particulas.anillo(item.x, item.y, '#FFD84A', 50);
      for (let i = 0; i < 4; i++) HP.particulas.estrellita(item.x, item.y);
      this.texto('Perfecto', item.x, item.y - 60, '#FFD84A', 0.9);
    },

    // ---- Entrada
    // ---- Entrada. Tocar y arrastrar hacen lo mismo [07-R11, R12] (pedido de Lutte, 09/12/2026):
    // sobre algo que se puede llevar, la acción espera a soltar; si se movió, es un arrastre.
    alPresionar(p) {
      if (this.simulando || this.recordatorio || this.pausado || this.terminado) return this.tocar(p);
      const f = this.fuenteArrastre(p);
      if (!f) return this.tocar(p);
      this.pendiente = { p, f };
      this.tSinToque = 0; this.mano = null;
      if (f.item) HP.juice.aplastar(f.item, 1.12, 0.9, 120); // respuesta inmediata al toque [08-R33]
      else f.comp.sacudir = 80;
    },

    // ¿Hay algo para llevar debajo del dedo? Un ítem listo o quemado (o un vaso lleno), o un compartimento de la Heladera.
    fuenteArrastre(p) {
      const E = this.estaciones;
      for (const k of ['plancha', 'freidora', 'bebidas', 'calentador']) {
        if (!this.activa(k)) continue;
        const l = this.lugarElegido(k, p);
        if (l && l.item && l.item.estado !== 'crudo') return { k, l, item: l.item };
        if (l) return null; // tocó esta estación pero no hay nada para llevar
      }
      if (this.activa('heladera')) {
        const inf = r => U.inflar(r, HP.CFG.toque.inflar);
        for (const comp of E.heladera.compartimentos) if (U.dentro(p, inf(comp)) && this.activa(comp.destino)) return { comp };
      }
      return null;
    },

    // Qué lugar de una estación toca el punto: el lugar mismo o, si tocó otra parte de la estación,
    // el lugar con algo listo más cercano (después quemado, después crudo; en la Máquina, el vaso o el primer lugar).
    lugarElegido(k, p) {
      const est = this.estaciones[k], inf = r => U.inflar(r, HP.CFG.toque.inflar);
      for (const l of est.lugares) if (U.dentro(p, inf(l))) return l;
      if (!U.dentro(p, inf(est.rect))) return null;
      const peso = l => !l.item ? 9 : l.item.estado === 'listo' ? 0 : l.item.estado === 'quemado' ? 1 : 2;
      let mejor = null, mp = 99, md = 1e9;
      est.lugares.forEach(l => {
        const w = peso(l), c = U.centro(l), d = (c.x - p.x) ** 2 + (c.y - p.y) ** 2;
        if (w < mp || (w === mp && d < md)) { mejor = l; mp = w; md = d; }
      });
      if (mejor && !mejor.item && k !== 'bebidas') return null; // estación vacía: no hay nada que hacer
      return mejor;
    },

    alArrastrar(p) {
      const pe = this.pendiente;
      if (!pe) return;
      if (!this.arrastre) {
        const f = pe.f;
        if (f.item) {
          const it = f.item;
          if ((f.k === 'plancha' || f.k === 'freidora') && it.estado === 'listo' && this.estaciones[f.k].enPerfecto(f.l, this)) this.perfectoHecho(it);
          it._vuelo = null; it.arrastrado = true;
          this.arrastre = { item: it, l: f.l, k: f.k, origen: U.centro(f.l), y0: it.y - U.centro(f.l).y };
        } else {
          const it = new HP.Item(f.comp.tipo, 'crudo');
          it.arrastrado = true; it.esc = 1;
          this.arrastre = { item: it, comp: f.comp };
        }
        HP.audio.tocar('pop');
      }
      const it = this.arrastre.item;
      it.x = p.x; it.y = p.y - 14; // un poco arriba del dedo, para que no lo tape [01-R24]
    },

    alSoltar(p, info) {
      const a = this.arrastre, pe = this.pendiente;
      this.arrastre = null; this.pendiente = null;
      // Toque que se corre [10-R18]: si se suelta cerca del inicio o en la misma estación, es un toque, no un arrastre
      if (a && pe && this.fueToque(a, pe, p)) {
        a.item.arrastrado = false;
        if (!a.comp) { a.item.x = a.origen.x; a.item.y = a.origen.y + (a.y0 || 0); }
        return this.tocar(pe.p);
      }
      if (a) return this.soltarArrastre(a, p);
      if (pe) this.tocar(pe.p);
    },

    fueToque(a, pe, p) {
      if (Math.sqrt(U.dist2(p, pe.p)) < HP.CFG.toque.toqueQueSeCorre) return true;
      const est = pe.f && this.estaciones[pe.f.k];
      return !!(est && est.rect && U.dentro(p, U.inflar(est.rect, HP.CFG.toque.inflar)));
    },

    soltarArrastre(a, p) {
      const it = a.item, E = this.estaciones, L = HP.L(), inf = r => U.inflar(r, HP.CFG.toque.inflar);
      it.arrastrado = false;
      // Desde la Heladera: se suelta sobre su estación (Plancha o Freidora) y empieza a cocinarse
      if (a.comp) {
        const dest = E[a.comp.destino];
        if (U.dentro(p, inf(dest.rect)) || dest.lugares.some(l => U.dentro(p, inf(l)))) {
          const l = dest.libre();
          if (!l) { this.fallo(a.comp); return; }
          const nuevo = dest.empezar(l), c1 = U.centro(l);
          nuevo.x = p.x; nuevo.y = p.y;
          HP.juice.volar(nuevo, c1, 160);
        } else HP.audio.tocar('toque');
        return;
      }
      const l = a.l, quitar = () => { if (l.item === it) l.item = null; };
      quitar.desde = a.k;
      const volver = () => HP.tweens.agregar(it, { x: a.origen.x, y: a.origen.y + (a.y0 || 0) }, 180, HP.ease.salida);
      // a una Bandeja (o al cliente de ese Puesto)
      for (const pu of this.puestos) {
        const c = pu.cliente, zc = L.zonaCliente;
        const zonaCliente = c && c.estado === 'puesto' ? { x: pu.cx - 90, y: zc.y, w: 180, h: zc.h } : null;
        if (U.dentro(p, inf(pu.bandeja.rect)) || (zonaCliente && U.dentro(p, zonaCliente))) {
          if (it.estado === 'listo' && c && c.estado === 'puesto' && pu.bandeja.falta(it.producto, c)) { quitar(); this.alBandeja(it, pu); this.fallos = 0; }
          else { volver(); this.fallo(it); }
          return;
        }
      }
      // al Tacho
      if (this.activa('tacho') && U.dentro(p, inf(E.tacho.rect))) { this.tirar(it, quitar); return; }
      // al Calentador
      if (a.k !== 'calentador' && this.activa('calentador') && U.dentro(p, inf(E.calentador.rect))) {
        if (it.estado === 'listo' && E.calentador.libre()) { quitar(); this.alCalentador(it); }
        else { volver(); this.fallo(it); }
        return;
      }
      volver();
    },

    tocar(p) {
      if (this.recordatorio) { this.cerrarRecordatorio(); return; }
      if (this.pausado || this.terminado) return;
      this.tSinToque = 0;
      this.mano = null;
      const inf = r => U.inflar(r, HP.CFG.toque.inflar);
      const E = this.estaciones, L = HP.L();
      const modoB = HP.DBG.modoDestino === 'B';

      // 0) HUD: contador de clientes o barra de Meta → recordatorio del objetivo [07-R9]
      if (p.y < L.hud.alto) {
        const z = this.zonaObjetivo();
        if (z && U.dentro(p, z)) { this.abrirRecordatorio(); return; }
      }

      // 1) Bandejas y clientes en Puesto: entregar (o, en Modo B, destino de lo elegido)
      for (const pu of this.puestos) {
        const c = pu.cliente;
        const zc = L.zonaCliente;
        const zonaCliente = c && c.estado === 'puesto' ? { x: pu.cx - 90, y: zc.y, w: 180, h: zc.h } : null;
        if (U.dentro(p, inf(pu.bandeja.rect)) || (zonaCliente && U.dentro(p, zonaCliente))) {
          if (modoB && this.seleccion) {
            const s = this.seleccion;
            if (c && pu.bandeja.falta(s.item.producto, c)) { s.quitar(); this.alBandeja(s.item, pu); this.soltarSeleccion(); }
            else this.fallo(s.item);
            return;
          }
          if (!this.entregar(pu)) {
            pu.bandeja.sacudir = 200;
            HP.audio.tocar('toque');
            if (c && c.pidio) this.fallos++;
          }
          return;
        }
      }

      // 2) Lugares con item en Plancha, Freidora, Máquina de bebidas y Calentador
      for (const k of ['plancha', 'freidora', 'bebidas', 'calentador']) {
        if (!this.activa(k)) continue;
        const est = E[k];
        { const l = this.lugarElegido(k, p);
          if (!l) continue;
          if (l.item) {
            const it = l.item;
            if (it.estado === 'crudo') {
              if (k === 'bebidas' && est.tocarVaso(l, this)) { this.perfectoHecho(it); return; }
              it.sacudir = 160; HP.audio.tocar('toque'); return; // todavía se cocina
            }
            if ((k === 'plancha' || k === 'freidora') && it.estado === 'listo' && est.enPerfecto(l, this)) this.perfectoHecho(it);
            const quitar = () => { if (l.item === it) l.item = null; };
            quitar.desde = k;
            if (it.estado === 'quemado') { this.tirar(it, quitar); return; }
            if (modoB) { this.elegir(it, quitar); return; }
            this.enviar(it, quitar);
            return;
          }
          if (k === 'bebidas') { est.empezar(l); return; }
          if (k === 'calentador' && modoB && this.seleccion) {
            const s = this.seleccion;
            if (s.quitar.desde !== 'calentador') { s.quitar(); this.alCalentador(s.item); }
            this.soltarSeleccion();
            return;
          }
        }
      }

      // 3) Canilla de agua
      if (this.activa('bebidas') && U.dentro(p, inf(E.bebidas.canilla))) {
        const l = E.bebidas.libre();
        if (l) E.bebidas.empezar(l);
        else {
          const it = E.bebidas.lugares[0].item;
          const lb = E.bebidas.lugares[0];
          if (it.estado === 'crudo' && E.bebidas.tocarVaso(lb, this)) { this.perfectoHecho(it); return; }
          if (it.estado === 'listo') {
            // tocar la Máquina con el vaso lleno lo sirve igual que tocar el vaso (decisión 09/12/2026)
            const quitar = () => { if (lb.item === it) lb.item = null; };
            quitar.desde = 'bebidas';
            if (HP.DBG.modoDestino === 'B') this.elegir(it, quitar); else this.enviar(it, quitar);
            return;
          }
          this.fallo(it);
        }
        return;
      }

      // 4) Heladera: medallón → Plancha, papas → Freidora
      if (this.activa('heladera')) {
        for (const comp of E.heladera.compartimentos) {
          if (!U.dentro(p, inf(comp))) continue;
          if (!this.activa(comp.destino)) return;
          const destino = E[comp.destino];
          const l = destino.libre();
          if (l) {
            const it = destino.empezar(l);
            const c0 = U.centro(comp), c1 = U.centro(l);
            it.x = c0.x; it.y = c0.y;
            HP.juice.volar(it, c1, 220);
          } else this.fallo(comp); // no hay lugar
          return;
        }
      }

      // 5) Tacho (Modo B: tirar lo elegido)
      if (modoB && this.seleccion && this.activa('tacho') && U.dentro(p, inf(E.tacho.rect))) {
        const s = this.seleccion;
        s.item.estado = 'quemado';
        this.tirar(s.item, s.quitar);
        this.soltarSeleccion();
        return;
      }

      if (this.seleccion) this.soltarSeleccion();
    },

    elegir(item, quitar) {
      if (this.seleccion && this.seleccion.item === item) { this.soltarSeleccion(); return; }
      this.seleccion = { item, quitar };
      HP.audio.tocar('pop');
      HP.juice.aplastar(item, 0.9, 1.1, 100);
    },
    soltarSeleccion() { this.seleccion = null; },

    // ---- Recordatorio del objetivo (se cierra con un toque; el Día espera)
    zonaObjetivo() {
      const L = HP.L(), H = L.hud;
      if (this.meta) return { x: H.meta.x - 10, y: (H.meta.y || H.fila) - 30, w: H.meta.w + 20, h: 60 };
      if (!this.reglas.reloj) return { x: H.faltan - 30, y: 0, w: 140, h: H.alto };
      return null;
    },
    abrirRecordatorio() {
      if (this.simulando) return;
      HP.audio.tocar('toque');
      const d = HP.dom;
      const capa = d.capa();
      capa.addEventListener('pointerdown', () => this.cerrarRecordatorio());
      const panel = d.el('div', 'panel', null, capa);
      const txt = this.meta
        ? HP.t('objetivo.meta', { cantidad: this.meta.marcas[0] })
        : HP.t('objetivo.atender', { cantidad: this.clientesQueFaltan() });
      d.el('p', null, txt, panel);
      if (this.meta) panel.appendChild(HP.dom.marcasMeta(this.meta.marcas));
      this.recordatorio = capa;
    },
    cerrarRecordatorio() {
      if (this.recordatorio) { this.recordatorio.remove(); this.recordatorio = null; }
    },

    // ---- Fin
    terminar() {
      if (this.terminado) return;
      this.terminado = true;
      const R = this.reglas;
      const estrellas = this.estrellas();
      const paso = !R.meta || estrellas >= 1;
      const datos = {
        local: R.local, numero: R.numero, prueba: !R.local,
        plata: this.plata, servidos: this.servidos, perdidos: this.perdidos,
        rachaMax: this.rachaMax, perfectos: this.perfectos, quemados: this.quemados,
        rachaActiva: R.rachaActiva, meta: this.meta, estrellas, paso,
        falta: this.meta ? Math.max(0, this.meta.marcas[0] - this.plata) : 0,
        ayudas: this.manoMostradas || 0,
      };
      this.resultadoDatos = datos;
      if (this.simulando) return;
      if (R.local) Object.assign(datos, HP.guardado.registrarDia(R.local, R.numero, this.plata, estrellas, paso, R.meta));
      setTimeout(() => HP.cambiarEscena('resultado', datos), 500);
    },

    pausar(si) {
      if (this.terminado) return;
      this.pausado = si;
      const d = HP.dom;
      if (si) {
        this.cerrarRecordatorio();
        this.capaPausa = d.capa();
        const panel = d.panel(this.capaPausa, 'pausa', HP.t('pausa.titulo'));
        panel.style.paddingTop = '70px';
        // VOLVER grande arriba; lo que pierde el Día (REPETIR, MAPA) chico, abajo y separado [10-R42]
        const bs = d.el('div', 'botones', null, panel);
        d.boton(HP.t('boton.volver'), () => this.cuentaYVolver(), bs).classList.add('respira', 'grande');
        const chicos = d.el('div', 'botones pausa-chicos', null, panel);
        d.boton(HP.t('boton.opciones'), () => HP.abrirOpciones(), chicos, true);
        d.boton(HP.t('boton.repetir'), () => HP.cambiarEscena('dia', this.datosEntrada), chicos, true);
        if (this.reglas.local) d.boton(HP.t('boton.mapa'), () => HP.cambiarEscena('mapa'), chicos, true);
      } else if (this.capaPausa) { this.capaPausa.remove(); this.capaPausa = null; }
    },

    // Al volver de la Pausa, 3, 2, 1 antes de que corra el reloj: que la mano llegue a la pantalla [10-R39]
    cuentaYVolver() {
      if (this.capaPausa) { this.capaPausa.remove(); this.capaPausa = null; }
      const capa = HP.dom.capa(); capa.classList.add('capa-cuenta');
      this.capaPausa = capa;
      const num = HP.dom.el('div', 'cuenta-atras', '3', capa);
      let n = 3;
      const paso = () => {
        if (this.capaPausa !== capa) return;
        if (document.hidden) { capa.remove(); this.capaPausa = null; return this.pausar(true); }
        n--;
        if (n <= 0) { capa.remove(); this.capaPausa = null; this.pausado = false; return; }
        num.textContent = String(n);
        num.classList.remove('late'); void num.offsetWidth; num.classList.add('late');
      };
      this.cuentaId = setInterval(() => { paso(); if (this.capaPausa !== capa) clearInterval(this.cuentaId); }, HP.CFG.cuentaVolverMs);
    },

    // ---- HUD (el botón de pausa es DOM: es un botón de verdad)
    armarHud() {
      const b = HP.dom.boton('II', () => this.pausar(true));
      b.setAttribute('aria-label', HP.t('pausa.titulo'));
      Object.assign(b.style, { position: 'absolute', right: HP.L().hud.pausaDer + 'px', top: '4px', minWidth: '88px', width: '88px', minHeight: '88px', padding: '0 0 4px', fontSize: '34px' }); // 09-R1: 44 px CSS a escala 0,5
    },
    refrescarHud() {
      if (HP.DBG._estado) {
        const R = this.reglas;
        HP.DBG._estado.textContent =
          (R.local ? 'Local ' + R.local + ' · Día ' + R.numero : 'Día de prueba') +
          '\nreloj ' + this.reloj.toFixed(1) + (R.reloj ? ' / ' + this.duracion : '') +
          '\nfaltan ' + this.clientesQueFaltan() + ' · fila ' + this.fila.length +
          '\natendidos ' + this.servidos + ' · se fueron ' + this.perdidos +
          '\nplata ' + this.plata + (this.meta ? ' · Meta ' + this.meta.marcas.join('/') : '') +
          '\nracha ' + this.racha + ' (máx ' + this.rachaMax + ') · perfectos ' + this.perfectos +
          '\nmodo ' + HP.DBG.modoDestino + ' · partículas ' + HP.particulas.lista.length +
          (this.ayudado ? '\nAYUDA DINÁMICA' : '') + (this.cerrado ? '\nCERRADO' : '');
      }
    },

    // ---- Dibujo
    // Fondo del Local con arte: plaza arriba, azulejos abajo, mostrador y mesada estirados a lo ancho.
    // En la imagen del fondo, la plaza termina al 60,6 % del alto; ese borde va justo debajo del mostrador.
    dibujarFondoArte(ctx, L) {
      const f = HP.sprite('fondo-local1'), mo = HP.sprite('mostrador'), me = HP.sprite('mesada');
      if (!f || !mo || !me) return false;
      // Todo se estira hasta los bordes de la pantalla (ext), no solo la zona segura: sin bandas a los costados.
      const e = HP.vista.ext || { x: 0, y: 0, w: L.w, h: L.h };
      const W = L.w, iw = f.naturalWidth, ih = f.naturalHeight, corte = ih * 0.606;
      const X0 = e.x, WW = e.w, Y0 = Math.min(0, e.y), Y1 = Math.max(L.h, e.y + e.h);
      const yb = L.mostrador.y + L.mostrador.h * 0.5;
      // plaza (recortada si hace falta para no deformarla)
      let sw = Math.min(iw, corte * WW / (yb - Y0)), shp = Math.min(corte, sw * (yb - Y0) / WW);
      ctx.drawImage(f, (iw - sw) / 2, corte - shp, sw, shp, X0, Y0, WW, yb - Y0);
      // azulejos
      const sh = ih - corte; sw = Math.min(iw, sh * WW / (Y1 - yb));
      ctx.drawImage(f, (iw - sw) / 2, corte, sw, sh, X0, yb, WW, Y1 - yb);
      // mesada: alto fijo (las patas de las máquinas apoyan sobre la tapa, al 25 % del dibujo); a lo ancho llega a los bordes
      const kMe = (W + 28) / me.naturalWidth, hMe = me.naturalHeight * kMe;
      (L.mesas || [L.cocinaY + 200]).forEach(y => ctx.drawImage(me, X0 - 14, y - hMe * 0.25, WW + 28, hMe));
      // mostrador: sin deformar, se ve la tapa y el canto; abajo, borde y sombra sobre la pared de la cocina
      const kMo = (W + 24) / mo.naturalWidth, yMo = L.mostrador.y - 16;
      const altoMo = Math.min(mo.naturalHeight * kMo, L.cocinaY - 2 - yMo), corteMo = altoMo / kMo;
      const gr = ctx.createLinearGradient(0, yMo + altoMo, 0, yMo + altoMo + 16);
      gr.addColorStop(0, 'rgba(59,36,24,0.28)'); gr.addColorStop(1, 'rgba(59,36,24,0)');
      ctx.fillStyle = gr; ctx.fillRect(X0, yMo + altoMo, WW, 16);
      ctx.drawImage(mo, 0, 0, mo.naturalWidth, corteMo, X0 - 12, yMo, WW + 24, altoMo);
      ctx.fillStyle = HP.COLOR.contorno; ctx.fillRect(X0, yMo + altoMo - 3, WW, 3);
      return true;
    },

    // El fondo no se mueve: se pinta una vez, ya escalado a los píxeles de la pantalla, y en cada cuadro
    // se copia entero. Reescalar plaza, mostrador y mesada en cada cuadro era lo que más costaba.
    fondoEnCache(ctx, L) {
      const lz = ctx.canvas, v = HP.vista, f = HP.sprite('fondo-local1');
      if (!f || !HP.sprite('mostrador') || !HP.sprite('mesada')) return false;
      const clave = [lz.width, lz.height, v.escala, v.offX, v.offY, v.dpr, L.w, L.h, this.reglas.fiesta ? 1 : 0, (L.mesas || []).join()].join('|');
      let c = this._fondo;
      if (!c || c.clave !== clave) {
        c = this._fondo = this._fondo || { lienzo: document.createElement('canvas') };
        c.clave = clave;
        c.lienzo.width = lz.width; c.lienzo.height = lz.height;
        const g = c.lienzo.getContext('2d');
        g.setTransform(v.escala * v.dpr, 0, 0, v.escala * v.dpr, v.offX * v.dpr, v.offY * v.dpr);
        g.imageSmoothingQuality = 'high'; // se hace una sola vez: vale la pena la mejor calidad
        this.dibujarFondoArte(g, L);
        if (this.reglas.fiesta) this.dibujarGuirnaldas(g, L);
      }
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c.lienzo, 0, 0); ctx.restore();
      return true;
    },

    dibujar(ctx) {
      const D = HP.dibujo, L = HP.L(), W = L.w, H = L.h;
      // fondo con arte (F4): plaza, mostrador y mesada. Si no cargó, el dibujo por código de abajo.
      if (this.fondoEnCache(ctx, L)) {
        // ya incluye las guirnaldas
      } else {
        ctx.fillStyle = '#FCEBD2'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#F6DDBA';
        for (let x = 0; x < W; x += 80) ctx.fillRect(x, L.hud.alto, 40, L.mostrador.y - L.hud.alto);
        if (this.reglas.fiesta) this.dibujarGuirnaldas(ctx, L);
        ctx.fillStyle = '#C68E5A'; ctx.fillRect(0, L.mostrador.y, W, L.mostrador.h);
        ctx.fillStyle = '#A8723F'; ctx.fillRect(0, L.cocinaY - 14, W, 14);
        ctx.fillStyle = '#E9DCC8'; ctx.fillRect(0, L.cocinaY, W, H - L.cocinaY);
        ctx.strokeStyle = '#D8C8AE'; ctx.lineWidth = 2;
        for (let x = 0; x < W; x += 64) { ctx.beginPath(); ctx.moveTo(x, L.cocinaY); ctx.lineTo(x, H); ctx.stroke(); }
      }

      this.puestos.forEach(pu => {
        ctx.fillStyle = 'rgba(59,36,24,0.12)';
        ctx.beginPath(); ctx.ellipse(pu.cx, L.pies + 6, 70, 12, 0, 0, Math.PI * 2); ctx.fill();
      });

      // Clientes (los de la Fila primero, atrás)
      const enFila = this.clientes.filter(c => c.estado === 'fila' || c.estado === 'entrando');
      const otros = this.clientes.filter(c => !enFila.includes(c));
      enFila.slice().reverse().forEach(c => {
        const info = c.dibujar(ctx);
        if (c.estado === 'fila' && this.reglas.paciencia_s != null && !this.sinApuro) c.dibujarCorazones(ctx, c.x, info.cabezaY - info.r - 16 - (this.fila.indexOf(c) % 2) * 22, 13);
      });
      otros.forEach(c => c.dibujar(ctx));

      // Bandejas, corazones y globos de los Puestos (los corazones, desde que la paciencia baja)
      this.puestos.forEach(pu => {
        const c = pu.cliente && pu.cliente.estado === 'puesto' ? pu.cliente : null;
        pu.bandeja.dibujar(ctx, c, this.reloj);
        if (c) {
          if (this.reglas.paciencia_s != null && !this.sinApuro) c.dibujarCorazones(ctx, pu.cx, L.corazonesY, 22); // sin apuro no hay corazones
          c.dibujarGlobo(ctx, pu.cx, L.globoY, pu.bandeja);
        }
      });

      // Estaciones del Día
      ['heladera', 'plancha', 'calentador', 'freidora', 'bebidas', 'tacho'].forEach(k => {
        if (!this.activa(k)) return;
        const est = this.estaciones[k];
        if (k === 'heladera') est.compartimentos.forEach(c => c._dx = c.sacudir > 0 ? Math.sin(c.sacudir / 18) * 6 : 0);
        est.dibujar(ctx, this);
      });
      (this.tirados || []).forEach(it => it.dibujar(ctx, 70));

      if (this.seleccion) {
        const it = this.seleccion.item;
        ctx.save();
        ctx.lineWidth = 6; ctx.strokeStyle = '#FFB400'; ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -this.reloj * 40;
        ctx.beginPath(); ctx.arc(it.x, it.y, 58, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      HP.particulas.dibujar(ctx);
      HP.ayuda.dibujar(ctx, this);
      this.dibujarHud(ctx);

      // ítem arrastrado: más grande, con sombra, encima de todo
      if (this.arrastre) {
        const it = this.arrastre.item, t = it.tipo === 'agua' ? 70 : 84;
        ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.ellipse(it.x, it.y + t * 0.55, t * 0.4, t * 0.12, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        it.arriba = true; it.esc = 1.15; it.dibujar(ctx, t, false); it.arriba = false; it.esc = 1;
      }

      this.textos.forEach(t => {
        ctx.save();
        ctx.globalAlpha = Math.min(1, t.vida / 0.3);
        ctx.translate(t.x, t.y); ctx.scale(t.esc || 1, t.esc || 1);
        HP.dibujo.texto(ctx, t.texto, 0, 0, 42, { alinear: 'center', color: t.color || '#FFD84A' });
        ctx.restore();
      });

      if (HP.DBG.verZonas) this.dibujarZonas(ctx);
    },

    dibujarGuirnaldas(ctx, L) {
      const colores = ['#E5413A', '#FFC93C', '#1F9E89', '#4A90C2'];
      for (let fila = 0; fila < 2; fila++) {
        const y0 = L.hud.alto + 20 + fila * 50;
        ctx.strokeStyle = '#8A5A3A'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, y0);
        for (let x = 0; x <= L.w; x += 160) ctx.quadraticCurveTo(x + 80, y0 + 30, x + 160, y0);
        ctx.stroke();
        for (let x = 20 + fila * 40; x < L.w; x += 80) {
          const yy = y0 + 12 + Math.sin((x % 160) / 160 * Math.PI) * 12;
          ctx.fillStyle = colores[(x / 40 + fila) % 4 | 0];
          ctx.beginPath(); ctx.moveTo(x - 12, yy); ctx.lineTo(x + 12, yy); ctx.lineTo(x, yy + 24); ctx.closePath(); ctx.fill();
        }
      }
    },

    dibujarHud(ctx) {
      const D = HP.dibujo, L = HP.L(), H = L.hud, W = L.w, R = this.reglas;
      const y = H.fila;
      // franja del HUD: crema con borde oscuro y sombra sobre la escena
      const gb = ctx.createLinearGradient(0, 0, 0, H.alto);
      gb.addColorStop(0, '#FFF6E2'); gb.addColorStop(1, '#F2D9AE');
      const e = HP.vista.ext || { x: 0, y: 0, w: W }, ey = Math.min(0, e.y);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(e.x, H.alto, e.w, 6);
      ctx.fillStyle = gb; ctx.fillRect(e.x, ey, e.w, H.alto - ey);
      ctx.fillStyle = HP.COLOR.contorno; ctx.fillRect(e.x, H.alto - 4, e.w, 4);
      ctx.textBaseline = 'middle';
      // plata: moneda dibujada + número (ícono + número, sin rótulo)
      D.moneda(ctx, H.plata, y, 20);
      ctx.save(); ctx.translate(H.plata + 28, y); ctx.scale(this.hudPlata.pop, this.hudPlata.pop);
      D.texto(ctx, String(Math.floor(this.plataVista)), 0, 0, 38);
      ctx.restore();

      if (R.rachaActiva && this.hudRacha.alfa > 0.01 && (this.racha > 0 || this.hudRacha.alfa < 1)) {
        ctx.save();
        ctx.globalAlpha = this.hudRacha.alfa;
        ctx.translate(H.racha, y); ctx.scale(this.hudRacha.pop, this.hudRacha.pop);
        D.llama(ctx, 0, 0, 22, Math.min(this.racha, 5) / 5);
        D.texto(ctx, String(this.racha), 22, 0, 34, { color: '#FFD08A' });
        ctx.restore();
      }

      // Días sin reloj: clientes que faltan (cabecita + número)
      if (!R.reloj) {
        const cx = H.faltan;
        D.cabecita(ctx, cx, y);
        D.texto(ctx, String(this.clientesQueFaltan()), cx + 28, y, 38);
      }

      // Meta: barra de plata con 3 marcas; brilla al pasar cada una
      if (this.meta) this.dibujarMeta(ctx, H);

      // Reloj: esfera que se vacía + tiempo; naranja en los últimos 20 s
      if (R.reloj) {
        const rx = H.reloj, resto = Math.max(0, this.duracion - this.reloj);
        ctx.beginPath(); ctx.arc(rx, y, 22, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
        if (resto > 0) {
          ctx.beginPath(); ctx.moveTo(rx, y);
          ctx.arc(rx, y, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (resto / this.duracion));
          ctx.closePath(); ctx.fillStyle = resto < 20 ? '#FF8A3D' : '#7EC8F0'; ctx.fill();
        }
        ctx.beginPath(); ctx.arc(rx, y, 22, 0, Math.PI * 2); ctx.lineWidth = 4; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
        D.texto(ctx, this.cerrado ? '0:00' : U.formatoReloj(resto), rx + 32, y, 38, resto < 20 && !this.cerrado ? { color: '#FFB27A' } : undefined);
      }
    },

    dibujarMeta(ctx, H) {
      const D = HP.dibujo, m = H.meta, y = m.y || H.fila;
      const tope = this.meta.marcas[2] * 1.12;
      const k = Math.min(1, this.plataVista / tope);
      const alto = 26;
      ctx.save();
      if (this.hudMeta.brillo > 0) { ctx.shadowColor = '#FFD84A'; ctx.shadowBlur = 24 * this.hudMeta.brillo; }
      D.rr(ctx, m.x, y - alto / 2, m.w, alto, alto / 2);
      ctx.fillStyle = '#6B5240'; ctx.fill(); // canal hundido
      ctx.restore();
      if (k > 0) {
        const oro = this.estrellas() >= 1, g = ctx.createLinearGradient(0, y - alto / 2, 0, y + alto / 2);
        g.addColorStop(0, oro ? '#FFE88A' : '#A6E07E'); g.addColorStop(0.6, oro ? '#FFC93C' : '#6DBE45'); g.addColorStop(1, oro ? '#E8A21E' : '#4E9A30');
        D.rr(ctx, m.x + 3, y - alto / 2 + 3, Math.max(alto - 6, (m.w - 6) * k), alto - 6, (alto - 6) / 2);
        ctx.fillStyle = g; ctx.fill();
        D.rr(ctx, m.x + 10, y - alto / 2 + 6, Math.max(0, (m.w - 6) * k - 18), 5, 2.5);
        ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill(); // brillo
      }
      D.rr(ctx, m.x, y - alto / 2, m.w, alto, alto / 2);
      ctx.lineWidth = 4; ctx.strokeStyle = HP.COLOR.contorno; ctx.stroke();
      // marcas con su estrella (llena si se pasó)
      this.meta.marcas.forEach((v, i) => {
        const x = m.x + m.w * (v / tope);
        ctx.strokeStyle = HP.COLOR.contorno; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x, y - alto / 2); ctx.lineTo(x, y + alto / 2); ctx.stroke();
        ctx.fillStyle = this.plata >= v ? '#FFC93C' : '#8C7A6A';
        D.estrella(ctx, x, y - alto / 2 - 2, 15); ctx.fill();
        ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.stroke();
      });
    },

    dibujarZonas(ctx) {
      const inf = r => U.inflar(r, HP.CFG.toque.inflar);
      ctx.save(); ctx.strokeStyle = 'rgba(255,0,200,0.8)'; ctx.lineWidth = 2;
      const caja = r => { const z = inf(r); ctx.strokeRect(z.x, z.y, z.w, z.h); };
      this.puestos.forEach(pu => caja(pu.bandeja.rect));
      const E = this.estaciones;
      ['plancha', 'freidora', 'bebidas', 'calentador'].forEach(k => this.activa(k) && E[k].lugares.forEach(caja));
      if (this.activa('bebidas')) caja(E.bebidas.canilla);
      if (this.activa('heladera')) E.heladera.compartimentos.forEach(caja);
      if (this.activa('tacho')) caja(E.tacho.rect);
      const z = this.zonaObjetivo(); if (z) ctx.strokeRect(z.x, z.y, z.w, z.h);
      ctx.restore();
    },
  };

  HP.escenas.dia = dia;
})(window.HP);
