// Item: lo que se cocina y viaja a una Bandeja.
// tipo: 'medallon' | 'papas' | 'agua' · estado: 'crudo' | 'listo' | 'quemado'
(function (HP) {
  'use strict';

  let siguienteId = 1;

  class Item {
    constructor(tipo, estado) {
      this.id = siguienteId++;
      this.tipo = tipo;
      this.estado = estado || 'crudo';
      this.x = 0; this.y = 0;
      this.esc = 1; this.escX = 1; this.escY = 1;
      this.alfa = 1;
      this.nivel = 0;        // vasos: cuánto se llenó (0..1)
      this.perfecto = false; // se usa desde que existe el Perfecto
      this.sacudir = 0;      // ms de sacudón lateral que quedan
    }

    // Qué producto del pedido cubre este item cuando está listo.
    get producto() {
      if (this.estado !== 'listo') return null;
      if (this.tipo === 'medallon') return 'hamburguesa';
      return this.tipo; // 'papas', 'agua'
    }

    dibujar(ctx, t, enBandeja) {
      if (this.arrastrado && !this.arriba) return; // el que se arrastra se dibuja último, encima de todo
      const D = HP.dibujo;
      HP.juice.posicion(this);
      ctx.save();
      let dx = 0;
      if (this.sacudir > 0) dx = Math.sin(this.sacudir / 18) * 8;
      ctx.translate(this.x + dx, this.y);
      ctx.scale(this.esc * this.escX, this.esc * this.escY);
      ctx.globalAlpha = this.alfa;
      if (this.tipo === 'medallon') {
        if (enBandeja) D.hamburguesa(ctx, 0, 0, t, true);
        else D.medallon(ctx, 0, 0, t, this.estado);
      } else if (this.tipo === 'papas') {
        D.papas(ctx, 0, 0, t, this.estado);
      } else if (this.tipo === 'agua') {
        D.vaso(ctx, 0, 0, t, this.estado === 'listo' ? 1 : this.nivel, 'agua');
      }
      ctx.restore();
      // lo hecho en Perfecto lleva su estrellita en la Bandeja
      if (this.perfecto && enBandeja && !this._vuelo) D.estrellaIcono(ctx, this.x + t * 0.36, this.y - t * 0.3, 11);
    }
  }

  HP.Item = Item;
})(window.HP);
