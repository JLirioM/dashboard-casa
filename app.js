/* Dashboard Casa: web del marco de la cocina y de los móviles.
   Escrita en JavaScript antiguo (ES5, XMLHttpRequest, sin flex gap) a propósito,
   para que funcione en el navegador del marco aunque sea un Android viejo. */
(function () {
  'use strict';

  // ---------- Ajustes fijos ----------

  var VERSION = '7'; // súbela junto con version.txt en cada cambio: los aparatos se recargan solos
  var PUENTE = 'https://script.google.com/macros/s/AKfycbyvITjsuDBhZDR3dxBV4HudVnitNDg1RoMPeMl_YuB38G6gzcR1Rc3XAL4yhT0RxhT-NA/exec';
  var CADA_DATOS = 60 * 1000;
  var CADA_TIEMPO = 30 * 60 * 1000;
  var NOCHE_TRAS = 60 * 1000; // en horario de noche, pasa a modo noche tras 1 min sin tocar

  var COLORES = {
    'Javi': '#E53935', 'Rocío': '#212121', 'Alba': '#8E24AA', 'Alejandra': '#EC407A',
    'Niñas': '#43A047', 'Todos': '#1E88E5', 'Los dos': '#1E88E5',
    'Abuelos Lirio': '#5E35B1', 'Abuelos Cerezo': '#A3132B'
  };
  var PERSONAS = ['Javi', 'Rocío', 'Alba', 'Alejandra', 'Niñas', 'Todos'];
  var PARA = ['Javi', 'Rocío', 'Los dos'];
  var QUIENES = ['Javi', 'Rocío', 'Pantalla'];
  var CATEGORIAS = ['Fruta y verdura', 'Carne y pescado', 'Lácteos y huevos', 'Panadería', 'Despensa',
    'Congelados', 'Bebidas', 'Limpieza', 'Higiene', 'Otros'];
  var TURNOS = { 'Mañana': [1, 0, 0], 'Doblete': [1, 1, 0], 'Guardia': [1, 1, 1] };
  var TURNO_LARGO = { 'Mañana': 'de mañana', 'Doblete': 'de doblete (mañana y tarde)', 'Guardia': 'de guardia (mañana, tarde y noche)' };
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre',
    'octubre', 'noviembre', 'diciembre'];

  // Palabras para adivinar la categoría de un producto nuevo (el orden importa).
  var PISTAS = [
    ['Despensa', ['tomate frito', 'atún', 'arroz', 'pasta', 'macarr', 'espagueti', 'aceite', 'sal ', 'azúcar', 'harina',
      'garbanzo', 'lenteja', 'alubia', 'café', 'cacao', 'galleta', 'cereal', 'vinagre', 'especia', 'caldo', 'conserva', 'mermelada']],
    ['Congelados', ['congelad', 'helado', 'guisante', 'pizza']],
    ['Fruta y verdura', ['patata', 'puerro', 'brócoli', 'brocoli', 'tomate', 'lechuga', 'cebolla', 'ajo', 'manzana', 'plátano',
      'platano', 'naranja', 'mandarina', 'fresa', 'zanahoria', 'pimiento', 'calabac', 'pepino', 'limón', 'limon', 'uva', 'pera',
      'aguacate', 'espinaca', 'fruta', 'verdura', 'champiñ', 'berenjena', 'melón', 'sandía', 'kiwi']],
    ['Carne y pescado', ['pollo', 'contramuslo', 'pechuga', 'ternera', 'cerdo', 'carne', 'pescado', 'merluza', 'salmón',
      'salmon', 'gamba', 'lomo', 'filete', 'hamburguesa', 'pavo', 'chuleta', 'costilla', 'bacalao', 'sardina']],
    ['Lácteos y huevos', ['leche', 'yogur', 'queso', 'huevo', 'mantequilla', 'nata']],
    ['Panadería', ['pan', 'bollo', 'magdalena', 'tostada', 'picos', 'croissant']],
    ['Bebidas', ['agua', 'zumo', 'refresco', 'cerveza', 'vino', 'coca', 'batido']],
    ['Limpieza', ['lavavajillas', 'detergente', 'lejía', 'lejia', 'friegasuelos', 'basura', 'estropajo', 'papel de cocina',
      'suavizante', 'limpia', 'bayeta']],
    ['Higiene', ['champú', 'champu', 'gel', 'pasta de dientes', 'dientes', 'desodorante', 'papel higiénico', 'papel higienico',
      'compresa', 'cepillo', 'crema', 'pañal', 'toallita']]
  ];

  // ---------- Estado ----------

  var E = {
    datos: null, vista: 'inicio', error: null, cargando: false, enVuelo: 0, ultimaCarga: null,
    tiempo: null, ultimoToque: ahoraMs(), diaPintado: '',
    recien: {}, verComprados: false, verHechas: false, catTocada: false,
    recetaFila: null, paso: 0, ingredientes: {},
    fotoIdx: 0, fotoActual: null, fotoCache: {}, fotoOrden: [], fotoCambio: 0
  };
  var memoria = {};

  // ---------- Utilidades ----------

  function ahoraMs() { return new Date().getTime(); }
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function limpiar(s) { return String(s || '').replace(/^\s+|\s+$/g, ''); }
  function mayus(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function num(t, def) { var v = parseFloat(String(t || '').replace(',', '.')); return isNaN(v) ? def : v; }

  function leer(k) {
    try { var v = window.localStorage.getItem(k); return v === null ? (memoria[k] || null) : v; } catch (e) { return memoria[k] || null; }
  }
  function guardar(k, v) {
    if (v === null) delete memoria[k]; else memoria[k] = v;
    try { if (v === null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); } catch (e) { }
  }

  // ---------- Fechas ----------

  function dia(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function hoy() { return dia(new Date()); }
  function sumar(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function claveDia(d) { return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); }
  function fecha(t) {
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(limpiar(t));
    return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null;
  }
  function entre(a, b) { return Math.round((dia(b).getTime() - dia(a).getTime()) / 86400000); }
  function mismoDia(a, b) { return a && b && claveDia(a) === claveDia(b); }
  function horaTexto(d) { d = d || new Date(); return dos(d.getHours()) + ':' + dos(d.getMinutes()); }
  function corta(d) { return dos(d.getDate()) + '/' + dos(d.getMonth() + 1); }
  function nombreDia(d) {
    var n = entre(hoy(), d), base = DIAS[d.getDay()] + ' ' + d.getDate();
    if (n === 0) return 'Hoy · ' + base;
    if (n === 1) return 'Mañana · ' + base;
    return mayus(base);
  }
  function lunes(d) { var w = (d.getDay() + 6) % 7; return sumar(d, -w); }
  // Lunes de la semana que importa: en sábado y domingo, la que empieza.
  function lunesUtil() { var h = hoy(), l = lunes(h); return (h.getDay() === 0 || h.getDay() === 6) ? sumar(l, 7) : l; }
  function minutos(t) { var m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; }

  // ---------- Datos de la hoja ----------

  function cfg(k, def) { var c = E.datos && E.datos.config; return c && c[k] ? c[k] : def; }
  function color(n) { return cfg('Color ' + n, COLORES[n] || '#8C867B'); }
  function filas(n) { return (E.datos && E.datos[n]) || []; }

  function eventosDe(d) {
    var r = [];
    filas('calendario').forEach(function (f) {
      if (f.Estado === 'Cancelado') return;
      var base = fecha(f.Fecha);
      if (!base) return;
      var n = entre(base, d), hasta = fecha(f.Hasta), rep = f.Repetir || 'No', vale = false;
      if (n < 0 || (hasta && entre(hasta, d) > 0)) return;
      if (rep === 'Semanal') vale = n % 7 === 0;
      else if (rep === 'Mensual') vale = d.getDate() === base.getDate();
      else if (rep === 'Anual') vale = d.getDate() === base.getDate() && d.getMonth() === base.getMonth();
      else vale = n === 0;
      if (vale) r.push({ hora: f['Hora inicio'] || '', fin: f['Hora fin'] || '', titulo: f['Título'] || '', quien: f['Quién'] || 'Todos', lugar: f.Lugar || '' });
    });
    r.sort(function (a, b) {
      var x = a.hora ? minutos(a.hora) : -1, y = b.hora ? minutos(b.hora) : -1;
      return x - y;
    });
    return r;
  }

  function turnoDe(d) {
    var t = null;
    filas('turnos').forEach(function (f) {
      if (f.Estado !== 'Cancelado' && TURNOS[f.Turno] && mismoDia(fecha(f.Fecha), d)) t = f.Turno;
    });
    return t;
  }

  function abuelosDe(d) {
    var r = { vienen: '', duerme: '' };
    filas('abuelos').forEach(function (f) {
      if (f.Estado === 'Cancelado' || !mismoDia(fecha(f.Fecha), d)) return;
      if (f.Vienen) r.vienen = f.Vienen;
      if (f.Duerme) r.duerme = f.Duerme;
    });
    return r;
  }

  // Hace falta abuela la noche antes de cada guardia y la noche de la guardia.
  function faltaAbuela(d) {
    return (turnoDe(d) === 'Guardia' || turnoDe(sumar(d, 1)) === 'Guardia') && !abuelosDe(d).duerme;
  }

  function compraVisible() {
    return filas('compra').filter(function (f) {
      return f.Estado === 'Pendiente' || (f.Estado === 'Comprado' && (E.verComprados || E.recien['Compra' + f.fila]));
    });
  }
  function compraPendiente() { return filas('compra').filter(function (f) { return f.Estado === 'Pendiente'; }); }

  function tareasVisibles() {
    var l = filas('tareas').filter(function (f) {
      return f.Estado === 'Pendiente' || (f.Estado === 'Hecha' && (E.verHechas || E.recien['Tareas' + f.fila]));
    });
    l.sort(function (a, b) {
      var x = fecha(a['Fecha límite']), y = fecha(b['Fecha límite']);
      if (a.Estado !== b.Estado) return a.Estado === 'Pendiente' ? -1 : 1;
      if (x && y) return x.getTime() - y.getTime();
      if (x) return -1;
      if (y) return 1;
      return (a.Prioridad === 'Alta' ? -1 : 0) - (b.Prioridad === 'Alta' ? -1 : 0);
    });
    return l;
  }

  function vence(f) {
    var fl = fecha(f['Fecha límite']);
    if (!fl) return { texto: 'Sin fecha', tarde: false };
    var n = entre(hoy(), fl);
    if (n < 0) return { texto: n === -1 ? 'Venció ayer' : 'Venció el ' + corta(fl), tarde: true };
    if (n === 0) return { texto: 'Vence hoy', tarde: true };
    if (n === 1) return { texto: 'Vence mañana', tarde: false };
    if (n < 7) return { texto: 'Vence el ' + DIAS[fl.getDay()], tarde: false };
    return { texto: 'Vence el ' + corta(fl), tarde: false };
  }

  function recetas() { return filas('recetas').filter(function (f) { return f.Estado !== 'Archivada' && f.Nombre; }); }
  function lineas(t) {
    return String(t || '').split(/\r?\n/).map(limpiar).filter(function (x) { return x; });
  }

  function adivinarCategoria(p) {
    p = ' ' + String(p || '').toLowerCase() + ' ';
    for (var i = 0; i < PISTAS.length; i++) {
      for (var j = 0; j < PISTAS[i][1].length; j++) {
        var w = PISTAS[i][1][j];
        if (w === 'pan' ? / pan(es)? /.test(p) : p.indexOf(w) >= 0) return PISTAS[i][0];
      }
    }
    return 'Otros';
  }

  function esNoche() {
    var d = minutos(cfg('Modo noche desde', '23:00')), h = minutos(cfg('Modo noche hasta', '07:00'));
    var n = new Date(), m = n.getHours() * 60 + n.getMinutes();
    if (d === null || h === null) return false;
    return d > h ? (m >= d || m < h) : (m >= d && m < h);
  }

  // ---------- Comunicación con el puente ----------

  function llamar(obj, bien, mal) {
    obj.clave = leer('dc_clave');
    obj.quien = leer('dc_quien') || 'Pantalla';
    var x = new XMLHttpRequest();
    x.open('POST', PUENTE, true);
    x.setRequestHeader('Content-Type', 'text/plain;charset=utf-8');
    try { x.timeout = 45000; } catch (e) { }
    var hecho = false;
    function fin(ok, v) { if (hecho) return; hecho = true; if (ok) bien(v); else if (mal) mal(v); }
    x.onreadystatechange = function () {
      if (x.readyState !== 4) return;
      if (x.status === 200) {
        var r;
        try { r = JSON.parse(x.responseText); } catch (e) { return fin(false, 'Respuesta no válida'); }
        if (r && r.error) return fin(false, r.error);
        return fin(true, r);
      }
      fin(false, x.status ? 'Error ' + x.status : 'Sin conexión');
    };
    x.ontimeout = function () { fin(false, 'Tarda demasiado'); };
    x.send(JSON.stringify(obj));
  }

  function cargar() {
    if (!leer('dc_clave') || E.cargando) return;
    E.cargando = true;
    llamar({ accion: 'leer' }, function (r) {
      E.cargando = false;
      if (E.enVuelo > 0) { setTimeout(cargar, 3000); return; }
      var primera = !E.datos || !E.ultimaCargaReal;
      if (!E.ultimaCargaReal) { E.ultimaCargaReal = true; buscarVersion(); } // primera conexión tras arrancar: mira si hay versión nueva
      E.datos = r;
      E.error = null;
      E.ultimaCarga = new Date();
      try { window.localStorage.setItem('dc_datos', JSON.stringify(r)); window.localStorage.setItem('dc_datos_hora', String(ahoraMs())); } catch (e) { }
      prepararFotos();
      if (primera) cargarTiempo();
      pintar();
    }, function (err) {
      E.cargando = false;
      E.error = err;
      clearTimeout(cargar.reintento);
      cargar.reintento = setTimeout(cargar, 15000); // sin conexión: reintenta pronto
      if (err === 'Clave incorrecta') {
        guardar('dc_clave', null);
        E.datos = null;
        try { window.localStorage.removeItem('dc_datos'); } catch (e) { }
        aviso('La clave no es correcta. Escríbela otra vez.');
      }
      pintar();
    });
  }

  function cambiarEstado(hoja, f, nuevo) {
    if (!f || !f.fila) return;
    var antes = f.Estado;
    var a = hoja === 'Compra' ? f.Producto : f.Tarea;
    f.Estado = nuevo;
    E.recien[hoja + f.fila] = true;
    E.enVuelo++;
    pintar();
    llamar({ tipo: 'estado', hoja: hoja, fila: f.fila, estado: nuevo, a: a }, function () {
      E.enVuelo--;
    }, function (err) {
      E.enVuelo--;
      f.Estado = antes;
      aviso('No se ha guardado: ' + err);
      pintar();
    });
  }

  function nuevaFila(hoja, valores, temporal, textoOk) {
    if (temporal) { temporal.fila = null; temporal.temporal = true; E.datos[hoja.toLowerCase()].push(temporal); }
    E.enVuelo++;
    pintar();
    llamar({ tipo: 'nueva', hoja: hoja, valores: valores }, function () {
      E.enVuelo--;
      aviso(textoOk);
      cargar();
    }, function (err) {
      E.enVuelo--;
      if (temporal) {
        var l = E.datos[hoja.toLowerCase()], i = l.indexOf(temporal);
        if (i >= 0) l.splice(i, 1);
      }
      aviso('No se ha guardado: ' + err);
      pintar();
    });
  }

  // ---------- Tiempo (Open-Meteo, sin clave) ----------

  function cargarTiempo() {
    var lat = num(cfg('Latitud'), 37.2225), lon = num(cfg('Longitud'), -3.6897);
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&timezone=Europe%2FMadrid&forecast_days=2';
    var x = new XMLHttpRequest();
    x.open('GET', url, true);
    x.onreadystatechange = function () {
      if (x.readyState === 4 && x.status === 200) {
        try { E.tiempo = JSON.parse(x.responseText); pintar(); } catch (e) { }
      }
    };
    x.send();
  }

  function descTiempo(code, deDia) {
    if (code === 0) return { t: 'Despejado', i: deDia ? 'sol' : 'luna' };
    if (code === 1) return { t: 'Casi despejado', i: deDia ? 'sol' : 'luna' };
    if (code === 2) return { t: 'Algunas nubes', i: 'solnube' };
    if (code === 3) return { t: 'Nublado', i: 'nube' };
    if (code === 45 || code === 48) return { t: 'Niebla', i: 'niebla' };
    if (code >= 51 && code <= 57) return { t: 'Llovizna', i: 'lluvia' };
    if (code >= 61 && code <= 67) return { t: 'Lluvia', i: 'lluvia' };
    if (code >= 71 && code <= 77) return { t: 'Nieve', i: 'nieve' };
    if (code >= 80 && code <= 82) return { t: 'Chubascos', i: 'lluvia' };
    if (code === 85 || code === 86) return { t: 'Nieve', i: 'nieve' };
    if (code >= 95) return { t: 'Tormenta', i: 'tormenta' };
    return { t: '', i: 'nube' };
  }

  function infoTiempo() {
    var w = E.tiempo;
    if (!w || !w.current || !w.daily) return null;
    var d = descTiempo(w.current.weather_code, w.current.is_day !== 0);
    var r = {
      temp: Math.round(w.current.temperature_2m), texto: d.t, icono: d.i,
      max: Math.round(w.daily.temperature_2m_max[0]), min: Math.round(w.daily.temperature_2m_min[0]),
      lluvia: w.daily.precipitation_probability_max ? w.daily.precipitation_probability_max[0] : null,
      maxManana: Math.round(w.daily.temperature_2m_max[1]), minManana: Math.round(w.daily.temperature_2m_min[1]),
      horas: []
    };
    if (w.hourly && w.hourly.time) {
      var n = new Date(), ref = claveDia(n) + 'T' + dos(n.getHours()) + ':00', i0 = -1;
      for (var i = 0; i < w.hourly.time.length; i++) if (w.hourly.time[i] >= ref) { i0 = i; break; }
      if (i0 >= 0) {
        [2, 5, 8].forEach(function (k) {
          var j = i0 + k;
          if (j < w.hourly.time.length) r.horas.push({ h: +w.hourly.time[j].slice(11, 13) + ' h', t: Math.round(w.hourly.temperature_2m[j]) });
        });
      }
    }
    return r;
  }

  // ---------- Fotos ----------

  function prepararFotos() {
    var ids = (E.datos && E.datos.fotos) || [];
    if (E.fotoOrden.length === ids.length) return;
    E.fotoOrden = ids.slice(0);
    for (var i = E.fotoOrden.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = E.fotoOrden[i];
      E.fotoOrden[i] = E.fotoOrden[j];
      E.fotoOrden[j] = t;
    }
    E.fotoIdx = -1;
  }

  function pedirFoto(id, listo) {
    if (E.fotoCache[id]) { listo(E.fotoCache[id]); return; }
    llamar({ accion: 'foto', id: id }, function (r) {
      var url = 'data:' + r.tipo + ';base64,' + r.datos;
      var claves = [];
      for (var k in E.fotoCache) if (E.fotoCache.hasOwnProperty(k)) claves.push(k);
      if (claves.length >= 5) delete E.fotoCache[claves[0]];
      E.fotoCache[id] = url;
      listo(url);
    }, function () { });
  }

  function siguienteFoto() {
    if (!E.fotoOrden.length) return;
    E.fotoIdx = (E.fotoIdx + 1) % E.fotoOrden.length;
    var id = E.fotoOrden[E.fotoIdx];
    pedirFoto(id, function (url) {
      // Mide la foto antes de enseñarla: las verticales llevan la hora y el tiempo a los lados.
      var im = new Image();
      im.onload = function () {
        E.fotoProp = im.naturalHeight ? im.naturalWidth / im.naturalHeight : 1.5;
        E.fotoActual = url;
        if (E.vista === 'fotos') pintar();
      };
      im.onerror = function () { E.fotoProp = 1.5; E.fotoActual = url; if (E.vista === 'fotos') pintar(); };
      im.src = url;
      var sig = E.fotoOrden[(E.fotoIdx + 1) % E.fotoOrden.length];
      if (sig !== id) pedirFoto(sig, function () { });
    });
  }

  // ---------- Iconos ----------

  function svg(d, t, extra) {
    return '<svg class="ico" width="' + (t || 24) + '" height="' + (t || 24) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' +
      (extra || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  }
  var RAYOS = '<path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>';
  var NUBE = '<path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 11.2 3.5 3.5 0 0 0 7 18z"/>';
  var LUNA = '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>';
  var ICONOS_TIEMPO = {
    sol: '<circle cx="12" cy="12" r="4.5"/>' + RAYOS,
    luna: LUNA,
    solnube: '<path d="M8 3v1.5M3.5 8H5M4.6 4.6l1 1M11.4 4.6l-1 1"/><path d="M5.6 10.6A3.5 3.5 0 0 1 11.4 7"/>' + NUBE,
    nube: NUBE,
    lluvia: '<path d="M7 15h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 8.2 3.5 3.5 0 0 0 7 15z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
    nieve: '<path d="M7 15h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 8.2 3.5 3.5 0 0 0 7 15z"/><path d="M8 19h.01M12 21h.01M16 19h.01"/>',
    tormenta: '<path d="M7 15h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 8.2 3.5 3.5 0 0 0 7 15z"/><path d="M12 15l-2 4h4l-2 4"/>',
    niebla: '<path d="M4 9h16M3 13h18M5 17h14"/>'
  };
  var I = {
    casa: svg('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'),
    libro: svg('<path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h13"/><path d="M9 7h6M9 11h6"/>'),
    cal: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    foto: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'),
    luna: svg(LUNA),
    lunaP: svg(LUNA, 15, 2.4),
    carro: svg('<path d="M3 4h2l2.4 11h11L21 7H6.2"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>'),
    tarea: svg('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>'),
    abuelos: svg('<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20a6 6 0 0 1 12 0M10 20a6 6 0 0 1 12 0"/>'),
    izq: svg('<path d="M15 5l-7 7 7 7"/>'),
    der: svg('<path d="M9 5l7 7-7 7"/>', 18, 2.2),
    derN: svg('<path d="M9 5l7 7-7 7"/>'),
    derG: svg('<path d="M9 5l7 7-7 7"/>', 26, 2.2),
    izqG: svg('<path d="M15 5l-7 7 7 7"/>', 26, 2.2),
    mas: svg('<path d="M12 5v14M5 12h14"/>', 22, 2.4),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 18, 3),
    rueda: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    reloj: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>'),
    cama: svg('<path d="M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 18h18M3 21v-3M21 21v-3M7 10V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3"/>', 26, 1.8)
  };
  function iconoTiempo(nombre, t) { return svg(ICONOS_TIEMPO[nombre] || NUBE, t || 56, 1.6); }

  // ---------- Piezas comunes ----------

  function segs(t) {
    var s = '<span class="segs" aria-hidden="true">';
    TURNOS[t].forEach(function (x) { s += '<i class="' + (x ? 'on' : '') + '"></i>'; });
    return s + '</span>';
  }

  function chipsDia(d) {
    var h = '', t = turnoDe(d), a = abuelosDe(d);
    if (t) h += '<span class="chip chip-turno">Rocío · ' + esc(t) + segs(t) + '</span>';
    if (a.vienen) h += '<span class="chip" style="background:' + esc(color(a.vienen)) + ';color:#fff">' + esc(a.vienen) + '</span>';
    if (a.duerme) h += '<span class="chip chip-duerme">' + I.lunaP + 'Duerme ' + esc(a.duerme) + '</span>';
    else if (faltaAbuela(d)) h += '<span class="chip chip-falta">' + I.lunaP + '¿Quién duerme?</span>';
    return h;
  }

  function filaEvento(e) {
    return '<div class="ev"><span class="ev-hora">' + esc(e.hora || 'Todo el día') + '</span>' +
      '<i class="punto" style="background:' + esc(color(e.quien)) + '"></i>' +
      '<span class="ev-titulo">' + esc(e.titulo) + (e.lugar ? '<span class="ev-lugar"> · ' + esc(e.lugar) + '</span>' : '') + '</span>' +
      '<span class="ev-quien">' + esc(e.quien) + '</span></div>';
  }

  function bloqueDia(d, vacioTexto) {
    var ev = eventosDe(d), chips = chipsDia(d);
    var h = '<div class="dia"><div class="dia-cab"><span class="dia-nombre">' + esc(nombreDia(d)) + '</span>' + chips + '</div>';
    if (ev.length) ev.forEach(function (e) { h += filaEvento(e); });
    else if (vacioTexto) h += '<div class="nada">' + vacioTexto + '</div>';
    return h + '</div>';
  }

  function leyenda() {
    var h = '';
    PERSONAS.forEach(function (p) { h += '<span class="ley"><i class="punto" style="background:' + esc(color(p)) + '"></i>' + esc(p) + '</span>'; });
    return h;
  }

  function caja(hecho, redonda) {
    return '<span class="caja' + (redonda ? ' redonda' : '') + (hecho ? ' marcada' : '') + '">' + (hecho ? I.check : '') + '</span>';
  }

  function itemCompra(f) {
    var hecho = f.Estado === 'Comprado';
    return '<button type="button" class="item' + (hecho ? ' hecho' : '') + (f.temporal ? ' temporal' : '') + '"' +
      (f.fila ? ' data-accion="compra" data-fila="' + f.fila + '"' : '') + '>' + caja(hecho) +
      '<span class="item-texto">' + esc(f.Producto) + '</span>' +
      (f.Cantidad ? '<span class="item-cant">' + esc(f.Cantidad) + '</span>' : '') + '</button>';
  }

  function gruposCompra(lista) {
    var g = {}, orden = [];
    lista.forEach(function (f) {
      var c = CATEGORIAS.indexOf(f['Categoría']) >= 0 ? f['Categoría'] : 'Otros';
      if (!g[c]) { g[c] = []; }
      g[c].push(f);
    });
    CATEGORIAS.forEach(function (c) { if (g[c]) orden.push({ nombre: c, items: g[c] }); });
    return orden;
  }

  function itemTarea(f, conPara) {
    var hecho = f.Estado === 'Hecha', v = vence(f);
    return '<button type="button" class="item item-tarea' + (hecho ? ' hecho' : '') + (f.temporal ? ' temporal' : '') + '"' +
      (f.fila ? ' data-accion="tarea" data-fila="' + f.fila + '"' : '') + '>' + caja(hecho, true) +
      '<span class="item-col"><span class="item-texto">' + esc(f.Tarea) + '</span>' +
      '<span class="item-meta' + (v.tarde && !hecho ? ' tarde' : '') + '">' +
      (conPara ? '<i class="punto" style="background:' + esc(color(f.Para || 'Javi')) + '"></i>' + esc(f.Para || '') + ' · ' : '') +
      esc(v.texto) + '</span></span>' +
      (f.Prioridad === 'Alta' && !hecho ? '<span class="etq-alta">Alta</span>' : '') + '</button>';
  }

  function bloqueTiempo(grande) {
    var w = infoTiempo(), ciudad = cfg('Ciudad', 'Atarfe');
    if (!w) return '<div class="tiempo"><div class="t-texto"><b>' + esc(ciudad) + '</b><span>Cargando el tiempo…</span></div></div>';
    var h = '<div class="tiempo"><span class="t-icono">' + iconoTiempo(w.icono, grande ? 56 : 30) + '</span>' +
      '<span class="t-temp">' + w.temp + '°</span><div class="t-texto"><b>' + esc(ciudad) + ' · ' + esc(w.texto) + '</b>' +
      '<span>Máx ' + w.max + '° · Mín ' + w.min + '°' + (w.lluvia !== null ? ' · Lluvia ' + w.lluvia + ' %' : '') + '</span></div>';
    if (grande && w.horas.length) {
      h += '<div class="t-horas">';
      w.horas.forEach(function (x) { h += '<div><span>' + x.h + '</span><b>' + x.t + '°</b></div>'; });
      h += '</div>';
    }
    return h + '</div>';
  }

  function estadoSync() {
    if (E.error) return '<span class="sync mal"><i></i>Sin conexión · datos de las ' + (E.ultimaCarga ? horaTexto(E.ultimaCarga) : '--:--') + ' · reintentando</span>';
    if (E.enVuelo) return '<span class="sync"><i class="amarillo"></i>Guardando…</span>';
    return '<span class="sync"><i></i>Hoja sincronizada a las ' + (E.ultimaCarga ? horaTexto(E.ultimaCarga) : '--:--') + '</span>';
  }

  function boton(ir, icono, texto, activo) {
    return '<button type="button" class="nav-b' + (activo ? ' activo' : '') + '" data-ir="' + ir + '">' + icono + '<span>' + texto + '</span></button>';
  }

  function navMarco(activa) {
    return '<nav class="nav-marco">' + boton('inicio', I.casa, 'Inicio', activa === 'inicio') + boton('recetas', I.libro, 'Recetas', activa === 'recetas' || activa === 'cocina') +
      boton('calendario', I.cal, 'Calendario', activa === 'calendario') + boton('fotos', I.foto, 'Fotos', false) + boton('noche', I.luna, 'Noche', false) +
      estadoSync() + '<button type="button" class="nav-b solo-icono" data-ir="ajustes" aria-label="Ajustes">' + I.rueda + '</button></nav>';
  }

  function tabbar(activa) {
    function t(ir, icono, texto) {
      return '<button type="button" class="tab' + (activa === ir ? ' activo' : '') + '" data-ir="' + ir + '">' + icono + '<span>' + texto + '</span></button>';
    }
    return '<nav class="tabbar">' + t('inicio', I.casa, 'Inicio') + t('compra', I.carro, 'Compra') + t('tareas', I.tarea, 'Tareas') +
      t('calendario', I.cal, 'Calendario') + t('recetas', I.libro, 'Recetas') + '</nav>';
  }

  function barra(titulo, sub, derecha) {
    var marco = modo() === 'marco';
    return '<header class="barra">' + (marco ? '<button type="button" class="volver" data-ir="inicio">' + I.izq + 'Inicio</button>' : '') +
      '<div class="barra-t"><h1>' + titulo + '</h1>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' +
      (derecha || '') + (marco ? '<span class="reloj-p js-hora">' + horaTexto() + '</span>' : '') + '</header>';
  }

  function envolver(contenido, activa) {
    if (modo() === 'marco') return '<div class="pantalla">' + contenido + '</div>';
    return '<div class="movil"><div class="movil-cont">' + contenido + '</div>' + tabbar(activa) + '</div>';
  }

  // ---------- Vistas ----------

  function vAlta() {
    var q = leer('dc_quien') || '';
    var h = '<div class="alta"><h1>Dashboard Casa</h1><p>Escribe la clave del puente y di de quién es este aparato. Solo se pide una vez.</p>' +
      '<label for="alta-clave">Clave</label><input id="alta-clave" type="password" autocomplete="off" autocapitalize="off" spellcheck="false">' +
      '<div class="lbl">Este aparato es de</div><div class="quienes">';
    QUIENES.forEach(function (x) {
      h += '<button type="button" class="opcion' + (q === x ? ' activo' : '') + '" data-accion="quien" data-valor="' + esc(x) + '">' + (x === 'Pantalla' ? 'El marco de la cocina' : esc(x)) + '</button>';
    });
    return h + '</div><button type="button" class="principal" data-accion="guardar-alta">Entrar</button></div>';
  }

  function vInicio() {
    if (modo() === 'movil') return vInicioMovil();
    var n = new Date();
    var cab = '<header class="cab"><div class="cab-reloj"><span class="reloj js-hora">' + horaTexto() + '</span><div><h1>' + mayus(DIAS[n.getDay()]) +
      '</h1><div class="sub">' + n.getDate() + ' de ' + MESES[n.getMonth()] + ' de ' + n.getFullYear() + '</div></div></div>' + bloqueTiempo(true) + '</header>';

    var agenda = '<section class="panel p-agenda"><div class="panel-cab"><h2>Próximos días</h2><button type="button" class="ver" data-ir="calendario">Ver todo' + I.der + '</button></div>' +
      '<div class="leyenda">' + leyenda() + '</div><div class="dias">';
    for (var i = 0; i < 4; i++) agenda += bloqueDia(sumar(hoy(), i), i === 0 ? 'Nada apuntado' : '');
    agenda += '</div></section>';

    var pend = compraPendiente().length;
    var compra = '<section class="panel p-compra"><div class="panel-cab"><h2>Compra</h2><span class="cuenta">' + pend + '</span>' +
      '<button type="button" class="ver" data-ir="compra">Ver todo' + I.der + '</button></div><div class="lista">';
    var gc = gruposCompra(compraVisible());
    if (!gc.length) compra += '<div class="nada">No falta nada</div>';
    gc.forEach(function (g) { compra += '<div class="grupo">' + esc(g.nombre) + '</div>'; g.items.forEach(function (f) { compra += itemCompra(f); }); });
    compra += '</div></section>';

    var tareas = '<section class="panel p-tareas"><div class="panel-cab"><h2>Tareas</h2><span class="cuenta">' +
      filas('tareas').filter(function (f) { return f.Estado === 'Pendiente'; }).length + '</span>' +
      '<button type="button" class="ver" data-ir="tareas">Ver todo' + I.der + '</button></div><div class="lista">';
    var tl = tareasVisibles();
    if (!tl.length) tareas += '<div class="nada">Nada pendiente</div>';
    tl.forEach(function (f) { tareas += itemTarea(f, true); });
    tareas += '</div></section>';

    return '<div class="pantalla">' + cab + '<main class="paneles">' + agenda + compra + tareas + '</main>' + navMarco('inicio') + '</div>';
  }

  function vInicioMovil() {
    var n = new Date(), w = infoTiempo();
    var h = '<header class="m-cab"><div><div class="sub">' + mayus(DIAS[n.getDay()]) + '</div><h1>' + n.getDate() + ' de ' + MESES[n.getMonth()] + '</h1></div>' +
      '<div class="m-cab-d">' + (w ? '<span class="m-tiempo">' + iconoTiempo(w.icono, 26) + '<b>' + w.temp + '°</b>' + esc(cfg('Ciudad', 'Atarfe')) + '</span>' : '') +
      '<button type="button" class="solo-icono" data-ir="ajustes" aria-label="Ajustes">' + I.rueda + '</button></div></header>';
    h += '<section class="tarjeta">' + bloqueDia(hoy(), 'Nada apuntado') + bloqueDia(sumar(hoy(), 1), 'Nada apuntado') + '</section>';

    var pend = compraPendiente();
    h += '<button type="button" class="tarjeta enlace" data-ir="compra"><span class="t-col"><b>Compra · ' + pend.length + '</b><span class="sub corta">' +
      (pend.length ? esc(pend.map(function (f) { return f.Producto; }).join(', ')) : 'No falta nada') + '</span></span>' + I.der + '</button>';

    var tp = filas('tareas').filter(function (f) { return f.Estado === 'Pendiente'; });
    var tarde = tp.filter(function (f) { return vence(f).tarde; });
    h += '<button type="button" class="tarjeta enlace" data-ir="tareas"><span class="t-col"><b>Tareas · ' + tp.length + '</b><span class="sub' + (tarde.length ? ' tarde' : '') + '">' +
      (tarde.length ? tarde.length + ' para hoy o vencidas · ' + esc(tarde[0].Tarea) : (tp.length ? esc(tp[0].Tarea) : 'Nada pendiente')) + '</span></span>' + I.der + '</button>';

    var finde = hoy().getDay() === 0 || hoy().getDay() === 6;
    h += '<button type="button" class="tarjeta enlace columna" data-ir="calendario"><span class="t-fila"><b>Abuelos ' + (finde ? 'la semana que viene' : 'esta semana') + '</b>' + I.der + '</span><span class="semana">';
    var l = lunesUtil();
    for (var i = 0; i < 5; i++) {
      var d = sumar(l, i), a = abuelosDe(d);
      h += '<span class="sem-dia" style="' + (a.vienen ? 'background:' + esc(color(a.vienen)) + ';color:#fff' : '') + '"><b>' + DIAS_CORTOS[d.getDay()] + ' ' + d.getDate() +
        '</b><span>' + esc(a.vienen ? a.vienen.replace('Abuelos ', '') : '—') + '</span></span>';
    }
    h += '</span></button>';

    h += '<button type="button" class="tarjeta enlace" data-ir="recetas"><span class="t-col"><b>Recetas · ' + recetas().length + '</b><span class="sub">Modo cocina con pasos grandes</span></span>' + I.der + '</button>';
    h += '<div class="pie">' + estadoSync() + '</div>';
    return envolver(h, 'inicio');
  }

  function formCompra() {
    var h = '<div class="form"><label class="oculto" for="nuevo-producto">Producto</label>' +
      '<input id="nuevo-producto" type="text" placeholder="Añadir producto…" autocomplete="off">' +
      '<label class="oculto" for="nueva-cat">Categoría</label><select id="nueva-cat">';
    CATEGORIAS.forEach(function (c) { h += '<option' + (c === 'Otros' ? ' selected' : '') + '>' + esc(c) + '</option>'; });
    return h + '</select><button type="button" class="principal" data-accion="anadir-compra">' + I.mas + '<span>Añadir</span></button></div>';
  }

  function vCompra() {
    var pend = compraPendiente().length;
    var der = '<button type="button" class="sec' + (E.verComprados ? ' activo' : '') + '" data-accion="ver-comprados">' + (E.verComprados ? 'Ocultar comprados' : 'Ver comprados') + '</button>';
    var h = barra('Compra', pend + ' por comprar · por pasillos', der) + formCompra() + '<div class="rejilla">';
    var g = gruposCompra(compraVisible());
    if (!g.length) h += '<div class="nada grande">No falta nada. Añade lo que se acabe aquí arriba o díselo a Claude con «casa compra …».</div>';
    g.forEach(function (x) {
      h += '<section class="bloque"><h2>' + esc(x.nombre) + '</h2>';
      x.items.forEach(function (f) { h += itemCompra(f); });
      h += '</section>';
    });
    return envolver(h + '</div>', 'compra');
  }

  function vTareas() {
    var quien = leer('dc_quien');
    var def = quien === 'Rocío' ? 'Rocío' : 'Javi';
    var der = '<button type="button" class="sec' + (E.verHechas ? ' activo' : '') + '" data-accion="ver-hechas">' + (E.verHechas ? 'Ocultar hechas' : 'Ver hechas') + '</button>';
    var h = barra('Tareas', 'Por persona y por fecha límite', der);
    h += '<div class="form"><label class="oculto" for="nueva-tarea">Tarea</label><input id="nueva-tarea" type="text" placeholder="Añadir tarea…" autocomplete="off">' +
      '<label class="oculto" for="nueva-para">Para</label><select id="nueva-para">';
    PARA.forEach(function (p) { h += '<option' + (p === def ? ' selected' : '') + '>' + esc(p) + '</option>'; });
    h += '</select><label class="marca"><input id="nueva-urgente" type="checkbox"> Urgente</label>' +
      '<button type="button" class="principal" data-accion="anadir-tarea">' + I.mas + '<span>Añadir</span></button></div><div class="columnas">';
    var todas = tareasVisibles();
    PARA.forEach(function (p) {
      var l = todas.filter(function (f) { return (f.Para || 'Javi') === p; });
      var pend = l.filter(function (f) { return f.Estado === 'Pendiente'; }).length;
      h += '<section class="bloque col"><div class="col-cab"><i class="punto g" style="background:' + esc(color(p)) + '"></i><h2>' + esc(p) + '</h2><span class="sub">' + pend + ' pendientes</span></div>';
      if (!l.length) h += '<div class="nada">Nada pendiente</div>';
      l.forEach(function (f) { h += itemTarea(f, false); });
      h += '</section>';
    });
    return envolver(h + '</div>', 'tareas');
  }

  function celdaCal(d) {
    var t = turnoDe(d), a = abuelosDe(d), ev = eventosDe(d), marco = modo() === 'marco';
    var esHoy = mismoDia(d, hoy()), pasado = entre(hoy(), d) < 0, finde = d.getDay() === 0 || d.getDay() === 6;
    var etiqueta = esHoy ? 'Hoy' : (marco ? (d.getDate() === 1 ? MESES[d.getMonth()] : '') : DIAS[d.getDay()] + ' · ' + MESES[d.getMonth()]);
    var h = '<div class="celda' + (finde ? ' finde' : '') + (esHoy ? ' hoy' : '') + (pasado ? ' pasado' : '') + '"><div class="celda-num"><b>' + d.getDate() + '</b><span>' + esc(etiqueta) + '</span>' +
      (a.vienen ? '<span class="vienen-c" style="background:' + esc(color(a.vienen)) + '">' + esc(a.vienen.replace('Abuelos ', '')) + '</span>' : '') + '</div>';
    if (t) {
      h += '<div class="turno-c"><span>Rocío · ' + esc(t) + '</span><span class="mtn">';
      ['M', 'T', 'N'].forEach(function (l, k) { h += '<i class="' + (TURNOS[t][k] ? 'on' : '') + '">' + l + '</i>'; });
      h += '</span></div>';
    }
    var max = marco ? 3 : 99;
    ev.slice(0, max).forEach(function (e) {
      h += '<div class="ev-c"><i class="punto" style="background:' + esc(color(e.quien)) + '"></i>' + (e.hora ? '<span class="ev-c-h">' + esc(e.hora) + '</span>' : '') +
        '<span class="ev-c-t">' + esc(e.titulo) + (marco ? '' : '<span class="ev-lugar"> · ' + esc(e.quien) + (e.lugar ? ' · ' + esc(e.lugar) : '') + '</span>') + '</span></div>';
    });
    if (ev.length > max) h += '<div class="mas">+' + (ev.length - max) + ' más</div>';
    if (a.duerme) h += '<div class="duerme"><span>' + I.lunaP + 'Duerme</span><b>' + esc(a.duerme) + '</b></div>';
    else if (!pasado && faltaAbuela(d)) h += '<div class="falta">' + I.lunaP + '¿Quién duerme?</div>';
    return h + '</div>';
  }

  function vCalendario() {
    var l = sumar(lunes(hoy()), 14 * (E.semana || 0)), fin = sumar(l, 13);
    var sub = 'Del ' + DIAS[l.getDay()] + ' ' + l.getDate() + (l.getMonth() !== fin.getMonth() ? ' de ' + MESES[l.getMonth()] : '') +
      ' al ' + DIAS[fin.getDay()] + ' ' + fin.getDate() + ' de ' + MESES[fin.getMonth()];
    var botones = '<span class="pasar"><button type="button" class="sec" data-accion="semanas" data-valor="-1">' + I.izq + '<span class="txt">Anteriores</span></button>' +
      (E.semana ? '<button type="button" class="sec" data-accion="semanas" data-valor="0">Hoy</button>' : '') +
      '<button type="button" class="sec" data-accion="semanas" data-valor="1"><span class="txt">Siguientes</span>' + I.derN + '</button></span>';
    var ley = '<div class="leyenda">' + leyenda() +
      '<span class="ley"><i class="cuadro" style="background:' + esc(color('Abuelos Lirio')) + '"></i>Abuelos Lirio</span>' +
      '<span class="ley"><i class="cuadro" style="background:' + esc(color('Abuelos Cerezo')) + '"></i>Abuelos Cerezo</span>' +
      '<span class="ley"><i class="cuadro" style="background:#1E3A5F"></i>Duerme en casa</span>' +
      '<span class="ley"><i class="cuadro" style="background:#212121"></i>Turno de Rocío (M · T · N)</span></div>';
    var h = barra('Calendario', sub, modo() === 'marco' ? botones : '') + ley;
    if (modo() === 'marco') {
      h += '<div class="semana-cab">';
      ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].forEach(function (x) { h += '<span>' + x + '</span>'; });
      h += '</div>';
      for (var s = 0; s < 2; s++) {
        h += '<div class="semana-fila">';
        for (var i = 0; i < 7; i++) h += celdaCal(sumar(l, s * 7 + i));
        h += '</div>';
      }
    } else {
      h += '<div class="pasar-m">' + botones + '</div><div class="lista-dias">';
      for (var j = 0; j < 14; j++) {
        if (j === 7) h += '<div class="sep-semana">Semana del ' + sumar(l, 7).getDate() + ' de ' + MESES[sumar(l, 7).getMonth()] + '</div>';
        if (!E.semana && entre(hoy(), sumar(l, j)) < 0) continue; // en el móvil, la semana actual empieza hoy
        h += celdaCal(sumar(l, j));
      }
      h += '</div><div class="pasar-m">' + botones + '</div>';
    }
    return envolver(h, 'calendario');
  }

  function vRecetas() {
    var l = recetas();
    var h = barra('Recetas', l.length ? 'Toca una para cocinar' : '') + '<div class="recetas">';
    if (!l.length) h += '<div class="nada grande">Todavía no hay recetas. Díselo a Claude con «casa receta …» y aparecerán aquí.</div>';
    l.forEach(function (r) {
      var meta = [r.Tipo, r.Raciones ? r.Raciones + ' raciones' : '', r.Minutos ? r.Minutos + ' min' : ''].filter(function (x) { return x; }).join(' · ');
      h += '<button type="button" class="receta" data-accion="receta" data-fila="' + r.fila + '"><b>' + esc(r.Nombre) + (r.Favorita === 'Sí' ? ' <span class="fav">★</span>' : '') +
        '</b><span class="sub">' + esc(meta) + '</span></button>';
    });
    return envolver(h + '</div>', 'recetas');
  }

  function vCocina() {
    var r = null;
    filas('recetas').forEach(function (f) { if (f.fila === E.recetaFila) r = f; });
    if (!r) { E.vista = 'recetas'; return vRecetas(); }
    var ings = lineas(r.Ingredientes), pasos = lineas(r.Pasos);
    if (E.paso >= pasos.length) E.paso = Math.max(0, pasos.length - 1);
    var meta = [r.Tipo, r.Raciones ? r.Raciones + ' raciones' : '', r.Minutos ? r.Minutos + ' min' : ''].filter(function (x) { return x; }).join(' · ');
    var h = (modo() === 'marco' ? barra(esc(r.Nombre), esc(meta)).replace('data-ir="inicio">' + I.izq + 'Inicio', 'data-ir="recetas">' + I.izq + 'Recetas') : barra(esc(r.Nombre), esc(meta)));
    h += '<div class="cocina"><section class="panel ings"><div class="panel-cab"><h2>Ingredientes</h2><span class="sub">Toca para marcar</span></div><div class="lista">';
    ings.forEach(function (x, i) {
      var m = !!E.ingredientes[i];
      h += '<button type="button" class="item' + (m ? ' hecho' : '') + '" data-accion="ing" data-i="' + i + '">' + caja(m) + '<span class="item-texto">' + esc(x) + '</span></button>';
    });
    if (!ings.length) h += '<div class="nada">Sin ingredientes apuntados</div>';
    h += '</div></section><section class="panel paso">';
    if (pasos.length) {
      h += '<div class="paso-cab">Paso ' + (E.paso + 1) + ' de ' + pasos.length + '</div><div class="barras">';
      for (var i = 0; i < pasos.length; i++) h += '<i class="' + (i <= E.paso ? 'on' : '') + '"></i>';
      h += '</div><p class="paso-texto">' + esc(pasos[E.paso].replace(/^\d+[\.\)]\s*/, '')) + '</p>' +
        '<div class="paso-botones"><button type="button" class="sec grande" data-accion="paso-ant"' + (E.paso === 0 ? ' disabled' : '') + '>' + I.izqG + 'Anterior</button>' +
        '<button type="button" class="principal grande" data-accion="paso-sig">' + (E.paso === pasos.length - 1 ? 'Terminado' : 'Siguiente') + I.derG + '</button></div>';
    } else {
      h += '<p class="paso-texto">Esta receta no tiene pasos apuntados.</p>';
    }
    return envolver(h + '</section></div>', 'recetas');
  }

  function vFotos() {
    var n = new Date(), w = infoTiempo(), ev = eventosDe(hoy()).filter(function (e) { return !e.hora || minutos(e.hora) >= n.getHours() * 60 + n.getMinutes(); });
    var sig = ev.length ? ev[0] : null;
    var W = window.innerWidth || 1280, H = window.innerHeight || 800, lado = 0;
    if (E.fotoActual && E.fotoProp && E.fotoProp < 1 && W > H) {
      lado = Math.floor((W - Math.round(H * E.fotoProp)) / 2);
      if (lado < 240) lado = 0;
    }
    if (lado) {
      var tam = Math.min(110, Math.floor((lado - 56) / 2.9));
      var izq = '<span class="lado izq" style="width:' + lado + 'px"><span class="reloj js-hora" style="font-size:' + tam + 'px">' + horaTexto() + '</span>' +
        '<b>' + mayus(DIAS[n.getDay()]) + '</b><span class="l">' + n.getDate() + ' de ' + MESES[n.getMonth()] + '</span>' +
        (sig ? '<span class="l ev-f"><i class="punto" style="background:' + esc(color(sig.quien)) + '"></i>' + esc((sig.hora ? sig.hora + ' · ' : '') + sig.titulo) + '</span>' : '') + '</span>';
      var der = '<span class="lado der" style="width:' + lado + 'px">' + (w ? '<span class="lado-ico">' + iconoTiempo(w.icono, 72) + '</span><b class="t-temp">' + w.temp + '°</b>' +
        '<span class="l">' + esc(w.texto) + '</span><span class="l">' + esc(cfg('Ciudad', 'Atarfe')) + ' · ' + w.max + '° / ' + w.min + '°</span>' : '') + '</span>';
      return '<button type="button" class="fotos vertical" data-ir="inicio" aria-label="Volver al inicio"><span id="foto" class="foto" style="left:' + lado + 'px;right:' + lado +
        'px;background-image:url(&quot;' + E.fotoActual + '&quot;)"></span>' + izq + der + '</button>';
    }
    var fondo = E.fotoActual ? ' style="background-image:url(&quot;' + E.fotoActual + '&quot;)"' : '';
    return '<button type="button" class="fotos" data-ir="inicio" aria-label="Volver al inicio"><span id="foto" class="foto"' + fondo + '></span>' +
      (E.fotoActual ? '' : '<span class="foto-vacia">' + I.foto + (E.fotoOrden.length ? 'Cargando foto…' : 'La carpeta de fotos está vacía') + '</span>') +
      '<span class="foto-pie"><span class="fp-izq"><span class="reloj js-hora">' + horaTexto() + '</span><span class="fp-col"><b>' + mayus(DIAS[n.getDay()]) + ', ' + n.getDate() + ' de ' + MESES[n.getMonth()] + '</b>' +
      (sig ? '<span><i class="punto" style="background:' + esc(color(sig.quien)) + '"></i>' + esc((sig.hora ? sig.hora + ' · ' : '') + sig.titulo + ' · ' + sig.quien) + '</span>' : '') +
      '</span></span>' + (w ? '<span class="fp-der">' + iconoTiempo(w.icono, 40) + '<span class="fp-col"><b class="t-temp">' + w.temp + '°</b><span>' + esc(cfg('Ciudad', 'Atarfe')) + ' · ' + w.max + '° / ' + w.min + '°</span></span></span>' : '') +
      '</span></button>';
  }

  function vNoche() {
    var n = new Date(), w = infoTiempo(), madrugada = n.getHours() < 12;
    // Pasada la medianoche, "esta noche" es la del día anterior y "mañana" ya es hoy.
    var noche = madrugada ? sumar(hoy(), -1) : hoy(), man = madrugada ? hoy() : sumar(hoy(), 1);
    var a = abuelosDe(noche), t = turnoDe(man), am = abuelosDe(man), ev = eventosDe(man);
    var h = '<button type="button" class="noche" data-ir="inicio" aria-label="Encender la pantalla"><span class="n-centro"><span class="n-reloj js-hora">' + horaTexto() + '</span>' +
      '<span class="n-fecha">' + mayus(DIAS[n.getDay()]) + ', ' + n.getDate() + ' de ' + MESES[n.getMonth()] + '</span>';
    if (a.duerme) h += '<span class="n-duerme">' + I.cama + 'Esta noche duerme ' + esc(a.duerme) + '</span>';
    else if (faltaAbuela(noche)) h += '<span class="n-duerme">' + I.cama + 'Esta noche falta abuela para dormir</span>';
    h += '</span><span class="n-pie"><span class="fp-col"><b class="n-tit">' + (madrugada ? 'Hoy, ' : 'Mañana, ') + DIAS[man.getDay()] + ' ' + man.getDate() + '</b>';
    var lineasM = [];
    if (t) lineasM.push('Rocío ' + TURNO_LARGO[t]);
    if (am.vienen) lineasM.push('Vienen ' + am.vienen);
    ev.slice(0, 3).forEach(function (e) { lineasM.push((e.hora ? e.hora + ' · ' : '') + e.titulo + ' · ' + e.quien); });
    if (!lineasM.length) lineasM.push('Nada apuntado');
    lineasM.forEach(function (x) { h += '<span>' + esc(x) + '</span>'; });
    h += '</span><span class="fp-col der">' + (w ? '<span>' + I.luna + 'Esta noche ' + w.min + '° · Mañana ' + w.maxManana + '°</span>' : '') +
      '<span class="n-peq">Toca para encender · modo noche de ' + esc(cfg('Modo noche desde', '23:00')) + ' a ' + esc(cfg('Modo noche hasta', '07:00')) + '</span></span></span></button>';
    return h;
  }

  function vAjustes() {
    var q = leer('dc_quien') || 'Pantalla';
    var h = barra('Ajustes', '') + '<div class="ajustes"><div class="lbl">Este aparato es de</div><div class="quienes">';
    QUIENES.forEach(function (x) {
      h += '<button type="button" class="opcion' + (q === x ? ' activo' : '') + '" data-accion="quien" data-valor="' + esc(x) + '">' + (x === 'Pantalla' ? 'El marco de la cocina' : esc(x)) + '</button>';
    });
    h += '</div><p class="sub">Lo que añadas o taches desde aquí se apunta a nombre de ' + esc(q === 'Pantalla' ? 'la pantalla' : q) + '.</p>' +
      '<div class="botones"><button type="button" class="sec" data-accion="recargar">Recargar datos</button>' +
      '<button type="button" class="sec" data-accion="olvidar">Olvidar la clave en este aparato</button></div>' +
      '<p class="sub">Dashboard Casa · versión ' + VERSION + ' · ' + estadoSync() + '</p></div>';
    return envolver(h, 'inicio');
  }

  var VISTAS = {
    inicio: vInicio, compra: vCompra, tareas: vTareas, calendario: vCalendario, agenda: vCalendario, abuelos: vCalendario,
    recetas: vRecetas, cocina: vCocina, fotos: vFotos, noche: vNoche, ajustes: vAjustes
  };

  // ---------- Pintar ----------

  function modo() {
    var w = window.innerWidth || document.documentElement.clientWidth, h = window.innerHeight || document.documentElement.clientHeight;
    return w >= 900 && w >= h ? 'marco' : 'movil';
  }

  function pintar() {
    var act = document.activeElement;
    if (act && /^(INPUT|SELECT|TEXTAREA)$/.test(act.tagName) && act.id !== 'alta-clave') { E.pendiente = true; return; }
    E.pendiente = false;
    var app = $('app');
    document.body.className = 'modo-' + modo() + ' vista-' + E.vista;
    if (!leer('dc_clave')) {
      if (!$('alta-clave')) app.innerHTML = vAlta();
      return;
    }
    if (!E.datos) {
      app.innerHTML = '<div class="cargando">' + (E.error ? 'No se puede leer la hoja: ' + esc(E.error) + '<br><button type="button" class="sec" data-accion="recargar">Reintentar</button>' : 'Cargando…') + '</div>';
      return;
    }
    E.diaPintado = claveDia(hoy());
    app.innerHTML = (VISTAS[E.vista] || vInicio)();
  }

  function actualizarHoras() {
    var t = horaTexto(), l = document.querySelectorAll ? document.querySelectorAll('.js-hora') : [];
    for (var i = 0; i < l.length; i++) l[i].innerHTML = t;
  }

  function aviso(txt) {
    var a = $('aviso');
    if (!a) return;
    a.innerHTML = esc(txt);
    a.className = 'aviso visible';
    clearTimeout(aviso.t);
    aviso.t = setTimeout(function () { a.className = 'aviso'; }, 3500);
  }

  function ir(v) {
    if (v === 'fotos') { E.fotoCambio = ahoraMs(); if (!E.fotoActual) siguienteFoto(); }
    if (v !== 'noche') E.nocheManual = false;
    if ((v === 'calendario' || v === 'agenda' || v === 'abuelos') && E.vista !== 'calendario') E.semana = 0;
    if (v === 'agenda' || v === 'abuelos') v = 'calendario';
    E.vista = v;
    try { window.scrollTo(0, 0); } catch (e) { }
    pintar();
  }

  // ---------- Acciones ----------

  function buscarFila(hoja, fila) {
    var r = null;
    filas(hoja).forEach(function (f) { if (String(f.fila) === String(fila)) r = f; });
    return r;
  }

  function accion(a, el) {
    var fila = el.getAttribute('data-fila');
    if (a === 'compra') {
      var c = buscarFila('compra', fila);
      if (c) cambiarEstado('Compra', c, c.Estado === 'Comprado' ? 'Pendiente' : 'Comprado');
    } else if (a === 'tarea') {
      var t = buscarFila('tareas', fila);
      if (t) cambiarEstado('Tareas', t, t.Estado === 'Hecha' ? 'Pendiente' : 'Hecha');
    } else if (a === 'anadir-compra') {
      var inp = $('nuevo-producto'), sel = $('nueva-cat'), p = limpiar(inp && inp.value);
      if (!p) { if (inp) inp.focus(); return; }
      var cat = sel ? sel.value : 'Otros';
      inp.value = '';
      inp.blur();
      E.catTocada = false;
      nuevaFila('Compra', { 'Producto': mayus(p), 'Categoría': cat, 'Estado': 'Pendiente' },
        { Producto: mayus(p), 'Categoría': cat, Estado: 'Pendiente' }, mayus(p) + ' añadido a la compra');
    } else if (a === 'anadir-tarea') {
      var it = $('nueva-tarea'), tx = limpiar(it && it.value);
      if (!tx) { if (it) it.focus(); return; }
      var para = $('nueva-para').value, urg = $('nueva-urgente').checked;
      it.value = '';
      it.blur();
      nuevaFila('Tareas', { 'Tarea': mayus(tx), 'Para': para, 'Prioridad': urg ? 'Alta' : 'Normal', 'Estado': 'Pendiente' },
        { Tarea: mayus(tx), Para: para, Prioridad: urg ? 'Alta' : 'Normal', Estado: 'Pendiente' }, 'Tarea añadida');
    } else if (a === 'semanas') {
      var paso = +el.getAttribute('data-valor');
      E.semana = paso === 0 ? 0 : (E.semana || 0) + paso;
      pintar();
    } else if (a === 'ver-comprados') {
      E.verComprados = !E.verComprados; pintar();
    } else if (a === 'ver-hechas') {
      E.verHechas = !E.verHechas; pintar();
    } else if (a === 'receta') {
      E.recetaFila = +fila; E.paso = 0; E.ingredientes = {}; ir('cocina');
    } else if (a === 'ing') {
      var i = el.getAttribute('data-i'); E.ingredientes[i] = !E.ingredientes[i]; pintar();
    } else if (a === 'paso-ant') {
      if (E.paso > 0) { E.paso--; pintar(); }
    } else if (a === 'paso-sig') {
      var r = buscarFila('recetas', E.recetaFila), n = r ? lineas(r.Pasos).length : 0;
      if (E.paso < n - 1) { E.paso++; pintar(); } else ir('recetas');
    } else if (a === 'quien') {
      guardar('dc_quien', el.getAttribute('data-valor'));
      var botones = document.querySelectorAll('.quienes .opcion');
      for (var k = 0; k < botones.length; k++) botones[k].className = 'opcion' + (botones[k] === el ? ' activo' : '');
      if (leer('dc_clave') && E.vista === 'ajustes') pintar();
    } else if (a === 'guardar-alta') {
      var cl = limpiar($('alta-clave').value);
      if (!cl) { aviso('Escribe la clave'); return; }
      if (!leer('dc_quien')) guardar('dc_quien', modo() === 'marco' ? 'Pantalla' : 'Javi');
      guardar('dc_clave', cl);
      $('alta-clave').blur();
      E.vista = 'inicio';
      pintar();
      cargar();
    } else if (a === 'olvidar') {
      guardar('dc_clave', null); E.datos = null; E.vista = 'inicio';
      try { window.localStorage.removeItem('dc_datos'); } catch (e) { }
      pintar();
    } else if (a === 'recargar') {
      E.error = null; cargar(); aviso('Recargando…');
    }
  }

  function alPulsar(ev) {
    var antes = E.ultimoToque;
    E.ultimoToque = ahoraMs();
    var t = ev.target;
    while (t && t !== document) {
      if (t.getAttribute) {
        if (t.disabled) return;
        var dIr = t.getAttribute('data-ir'), dAc = t.getAttribute('data-accion');
        if (dIr) { ir(dIr); if (dIr === 'noche') E.nocheManual = true; return; }
        if (dAc) { accion(dAc, t); return; }
      }
      t = t.parentNode;
    }
    if ((E.vista === 'fotos' || E.vista === 'noche') && ahoraMs() - antes > 300) ir('inicio');
  }

  // ---------- Reloj, salvapantallas y modo noche ----------

  function tick() {
    actualizarHoras();
    if (E.datos && E.diaPintado && E.diaPintado !== claveDia(hoy())) pintar();
    if (E.pendiente) pintar();
    if (!E.datos || !leer('dc_clave') || modo() !== 'marco') return;
    if (E.vista === 'cocina' || E.vista === 'ajustes') return;
    var quieto = ahoraMs() - E.ultimoToque, noche = esNoche();
    if (noche) {
      if (E.vista !== 'noche' && quieto > NOCHE_TRAS) ir('noche');
      return;
    }
    if (E.vista === 'noche') { if (!E.nocheManual) ir('inicio'); return; }
    var espera = num(cfg('Salvapantallas tras (minutos)'), 5) * 60000;
    if (E.vista !== 'fotos' && quieto > espera && E.fotoOrden.length) { ir('fotos'); return; }
    if (E.vista === 'fotos' && ahoraMs() - E.fotoCambio > num(cfg('Cambio de foto (segundos)'), 30) * 1000) {
      E.fotoCambio = ahoraMs();
      siguienteFoto();
    }
  }

  // ---------- Arranque ----------

  function leerHash() {
    var h = String(window.location.hash || '').replace(/^#/, '');
    if (!h) return;
    var p = {};
    h.split('&').forEach(function (x) {
      var kv = x.split('=');
      try { p[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); } catch (e) { }
    });
    if (p.quien && QUIENES.indexOf(p.quien) >= 0) guardar('dc_quien', p.quien);
    if (p.clave) guardar('dc_clave', p.clave);
    if (p.clave || p.quien) {
      try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) { window.location.hash = ''; }
    }
  }

  // Busca una versión nueva de la web y recarga la página (sin interrumpir si se está escribiendo o cocinando).
  function buscarVersion() {
    var x = new XMLHttpRequest();
    x.open('GET', 'version.txt?t=' + ahoraMs(), true);
    x.onreadystatechange = function () {
      if (x.readyState !== 4 || x.status !== 200) return;
      var v = limpiar(x.responseText);
      if (!v || v === VERSION) return;
      var act = document.activeElement;
      if (E.vista === 'cocina' || (act && /^(INPUT|SELECT|TEXTAREA)$/.test(act.tagName))) return;
      window.location.replace(window.location.pathname + '?v=' + encodeURIComponent(v));
    };
    x.send();
  }

  function iniciar() {
    leerHash();
    // Arranca con los últimos datos guardados en este aparato, por si aún no hay conexión.
    try {
      var guardados = window.localStorage.getItem('dc_datos'), hora = +window.localStorage.getItem('dc_datos_hora');
      if (guardados && leer('dc_clave')) { E.datos = JSON.parse(guardados); E.ultimaCarga = hora ? new Date(hora) : null; prepararFotos(); }
    } catch (e) { }
    document.addEventListener('click', alPulsar, false);
    document.addEventListener('touchstart', function () { E.ultimoToque = ahoraMs(); }, false);
    document.addEventListener('keydown', function (ev) {
      E.ultimoToque = ahoraMs();
      if (ev.keyCode !== 13 || !ev.target) return;
      var id = ev.target.id;
      if (id === 'nuevo-producto') accion('anadir-compra', ev.target);
      else if (id === 'nueva-tarea') accion('anadir-tarea', ev.target);
      else if (id === 'alta-clave') accion('guardar-alta', ev.target);
    }, false);
    document.addEventListener('input', function (ev) {
      if (ev.target && ev.target.id === 'nuevo-producto' && !E.catTocada) {
        var s = $('nueva-cat');
        if (s) s.value = adivinarCategoria(ev.target.value);
      }
    }, false);
    document.addEventListener('change', function (ev) {
      if (ev.target && ev.target.id === 'nueva-cat') E.catTocada = true;
    }, false);
    document.addEventListener('focusout', function () { setTimeout(function () { if (E.pendiente) pintar(); }, 50); }, false);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) cargar(); }, false);
    var ancho = modo();
    window.addEventListener('resize', function () { if (modo() !== ancho) { ancho = modo(); pintar(); } }, false);

    pintar();
    cargar();
    setInterval(tick, 10000);
    setInterval(cargar, CADA_DATOS);
    setInterval(buscarVersion, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) buscarVersion(); }, false);
    window.addEventListener('online', function () { cargar(); buscarVersion(); }, false);
    setInterval(function () { if (E.datos) cargarTiempo(); }, CADA_TIEMPO);
  }

  iniciar();
})();
