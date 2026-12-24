/* Dashboard Casa: web del marco de la cocina y de los móviles.
   Escrita en JavaScript antiguo (ES5, XMLHttpRequest, sin flex gap) a propósito,
   para que funcione en el navegador del marco aunque sea un Android viejo. */
(function () {
  'use strict';

  // ---------- Ajustes fijos ----------

  var VERSION = '18'; // súbela junto con version.txt en cada cambio: los aparatos se recargan solos
  var PUENTE = 'https://script.google.com/macros/s/AKfycbyvITjsuDBhZDR3dxBV4HudVnitNDg1RoMPeMl_YuB38G6gzcR1Rc3XAL4yhT0RxhT-NA/exec';
  var CADA_DATOS = 60 * 1000;
  var CADA_TIEMPO = 30 * 60 * 1000;
  var OLVIDADA = 90 * 60 * 1000; // una receta abierta sin tocar hora y media se da por olvidada (el avance se recuerda igual)
  var NOCHE_TRAS = 60 * 1000; // en horario de noche, pasa a modo noche tras 1 min sin tocar

  // Los nombres de la familia no están en el código: llegan de la pestaña Config de la hoja (ver leerNombres).
  var COLORES = { 'Niñas': '#43A047', 'Todos': '#1E88E5', 'Los dos': '#1E88E5' };
  var OFI = '', TUR = ''; // quien tiene horario de oficina y quien trabaja a turnos
  var CRIAS = [], ABUELOS = [], ABUELAS = [], PERSONAS = [], PARA = [], QUIENES = [], PARA_RECETA = [];
  var CATEGORIAS = ['Fruta y verdura', 'Carne y pescado', 'Lácteos y huevos', 'Panadería', 'Despensa',
    'Congelados', 'Bebidas', 'Limpieza', 'Higiene', 'Niñas', 'Gato', 'Otros'];
  var DOCE_HORAS = 12 * 60 * 60 * 1000; // el avance de una receta se recuerda 12 horas
  var TURNOS = { 'Mañana': [1, 0, 0], 'Doblete': [1, 1, 0], 'Guardia': [1, 1, 1], 'Retén': [1, 0, 0] };
  var TURNO_LARGO = { 'Mañana': 'de mañana', 'Doblete': 'de doblete (mañana y tarde)', 'Guardia': 'de guardia (mañana, tarde y noche)', 'Retén': 'de retén (día rosa)' };
  var DOS_HORAS = 2 * 60 * 60 * 1000; // lo tachado se sigue viendo 2 horas en todos los aparatos
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre',
    'octubre', 'noviembre', 'diciembre'];

  // Palabras para adivinar la categoría de un producto. Sin tildes; cuentan al principio de una palabra y el orden importa.
  // Un espacio al final obliga a que sea la palabra entera.
  var PISTAS = [
    ['Gato', ['gato ', 'arenero', 'arena ', 'pienso', 'rascador']],
    ['Niñas', ['pañal', 'toallita', 'potito', 'sorbelet', 'biberon', 'chupete', 'papilla', 'tetina', 'niñas', 'bebe ', 'pasta al agua', 'bepanthol']],
    ['Otros', ['filtro']],
    ['Higiene', ['pasta de dientes', 'papel higienico', 'champu', 'gel ', 'dientes', 'desodorante', 'compresa', 'salvaslip', 'tampon',
      'cepillo', 'vaselina', 'jabon', 'crema de manos', 'crema hidratante']],
    ['Limpieza', ['lavavajillas', 'detergente', 'lejia', 'friegasuelos', 'basura', 'estropajo', 'papel de cocina', 'papel de aluminio',
      'suavizante', 'limpia', 'bayeta']],
    ['Congelados', ['congelad', 'helado', 'guisante', 'pizza']],
    ['Despensa', ['tomate frito', 'tomate triturado', 'atun', 'arroz', 'pasta', 'macarr', 'espagueti', 'fideo', 'aceite', 'aove', 'aceituna', 'sal ',
      'azucar', 'harina', 'garbanzo', 'lenteja', 'alubia', 'cafe ', 'cacao', 'galleta', 'cereal', 'avena', 'vinagre', 'especia', 'caldo', 'sopa',
      'conserva', 'lata', 'mermelada', 'miel', 'mayonesa', 'ketchup', 'mostaza', 'pepinillo', 'pisto', 'pimienta', 'pimenton', 'comino', 'curcuma',
      'oregano', 'tomillo', 'perejil', 'albahaca', 'eneldo', 'nuez moscada', 'frutos secos', 'patatas fritas']],
    ['Lácteos y huevos', ['leche', 'yogur', 'queso', 'grana padano', 'huevo', 'claras', 'mantequilla', 'nata ', 'natillas', 'cuajada', 'kefir']],
    ['Panadería', ['pan ', 'panes', 'panecillo', 'panecito', 'bollo', 'magdalena', 'tostada', 'picos', 'croissant']],
    ['Carne y pescado', ['pollo', 'contramuslo', 'pechuga', 'ternera', 'cerdo', 'carne', 'pescado', 'merluza', 'salmon', 'gamba', 'lomo',
      'filete', 'hamburguesa', 'pavo', 'chuleta', 'costilla', 'bacalao', 'sardina', 'dorada', 'lubina', 'lenguado', 'rosada', 'conejo',
      'jamon', 'salchich', 'chorizo', 'cordero', 'calamar', 'mejillon', 'langostino', 'rape ']],
    ['Fruta y verdura', ['patata', 'batata', 'boniato', 'puerro', 'brocoli', 'coliflor', 'col ', 'repollo', 'tomate', 'lechuga', 'cebolla', 'ajo ', 'ajos',
      'manzana', 'platano', 'naranja', 'mandarina', 'fresa', 'zanahoria', 'pimiento', 'calabac', 'calabaza', 'pepino', 'limon', 'uva', 'pera ', 'peras',
      'aguacate', 'espinaca', 'esparrago', 'judia', 'acelga', 'apio', 'fruta', 'verdura', 'champiñ', 'seta', 'berenjena', 'melon', 'sandia', 'kiwi']],
    ['Bebidas', ['agua ', 'zumo', 'refresco', 'cerveza', 'vino', 'coca', 'batido']]
  ];

  // ---------- Estado ----------

  var E = {
    datos: null, vista: 'inicio', error: null, cargando: false, enVuelo: 0, marca: 0, ultimaCarga: null,
    tiempo: null, ultimoToque: ahoraMs(), diaPintado: '',
    recien: {}, ocupado: {}, verComprados: false, verHechas: false, catTocada: false,
    recetaFila: null, paso: 0, ingredientes: {}, filtroRec: {}, cola: [], temp: null,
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
  function lista(t) { return String(t || '').split(',').map(function (x) { return limpiar(x).replace(/[<>&"']/g, ''); }).filter(function (x) { return x; }); }
  function opcionesAbuelos() { return ABUELOS.map(function (x, i) { return [x, x.replace('Abuelos ', ''), 'op-ab' + (i + 1)]; }); }
  // Nombres de la familia, de Config. Si faltan (datos guardados antiguos), se sacan de las filas «Color …», que van en orden.
  function leerNombres() {
    var c = (E.datos && E.datos.config) || {}, col = [], abu = [], k;
    for (k in c) if (/^Color /.test(k)) {
      k = k.slice(6);
      if (/^Abuelos /.test(k)) abu.push(k); else if (k !== 'Niñas' && k !== 'Todos') col.push(k);
    }
    OFI = lista(c['Nombre horario de oficina'] || col[0])[0] || '';
    TUR = lista(c['Nombre turnos'] || col[1])[0] || '';
    CRIAS = lista(c['Nombres niñas'] || col.slice(2).join(','));
    ABUELOS = lista(c['Nombres abuelos'] || abu.join(','));
    ABUELAS = lista(c['Nombres abuelas']);
    PERSONAS = [OFI, TUR].concat(CRIAS, ['Niñas', 'Todos']);
    PARA = [OFI, TUR, 'Los dos'];
    QUIENES = [OFI, TUR, 'Pantalla'];
    PARA_RECETA = [TUR + ' y ' + OFI, CRIAS.join(' y '), 'Todos'];
    var q = leer('dc_quien');
    if (q && c['Nombre turnos'] && QUIENES.indexOf(q) < 0) guardar('dc_quien', null);
  }
  function color(n) {
    var c = cfg('Color ' + n, COLORES[n] || '#8C867B'), m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c);
    // En modo oscuro, el negro de quien hace turnos no se vería: se pinta en blanco.
    if (esOscuro() && m && parseInt(m[1], 16) * 0.299 + parseInt(m[2], 16) * 0.587 + parseInt(m[3], 16) * 0.114 < 60) return '#EDEAE4';
    return c;
  }
  function esOscuro() {
    var t = leer('dc_tema') || 'auto';
    if (t === 'oscuro') return true;
    if (t === 'claro') return false;
    try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; }
  }
  function textoFecha(d) { return dos(d.getDate()) + '/' + dos(d.getMonth() + 1) + '/' + d.getFullYear(); }
  // Compara sin mayúsculas ni tildes («Atun» = «Atún»); la ñ se respeta.
  var TILDES = { 'á': 'a', 'à': 'a', 'é': 'e', 'è': 'e', 'í': 'i', 'ï': 'i', 'ó': 'o', 'ò': 'o', 'ú': 'u', 'ü': 'u' };
  function norm(t) { return limpiar(t).toLowerCase().replace(/[áàéèíïóòúü]/g, function (c) { return TILDES[c]; }); }
  function reciente(f) { return !!f._cierre && ahoraMs() - f._cierre < DOS_HORAS; }
  // Tachado en este aparato: también 2 horas (el marco no se recarga nunca y si no se quedaría a la vista).
  function tocado(hoja, f) { return ahoraMs() - (E.recien[hoja + f.fila] || 0) < DOS_HORAS; }
  function puenteNuevo() { return !!(E.datos && E.datos.version >= 3); }
  function puenteV(n) { return !!(E.datos && E.datos.version >= n); }
  function clave(h) { return h.toLowerCase().replace(/ /g, '_'); } // «Trabajo …» → trabajo_…
  function filas(n) { return (E.datos && E.datos[n]) || []; }

  function ultimoDia(d) { return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); }
  function eventosDe(d) {
    var r = [];
    filas('calendario').forEach(function (f) {
      if (f.Estado === 'Cancelado') return;
      var base = fecha(f.Fecha);
      if (!base) return;
      var n = entre(base, d), hasta = fecha(f.Hasta), rep = f.Repetir || 'No', vale = false;
      if (n < 0 || (hasta && entre(hasta, d) > 0)) return;
      if (rep === 'Semanal') vale = n % 7 === 0;
      else if (rep === 'Mensual') vale = d.getDate() === Math.min(base.getDate(), ultimoDia(d)); // el día 31, en los meses cortos, el último
      else if (rep === 'Anual') vale = d.getMonth() === base.getMonth() && d.getDate() === Math.min(base.getDate(), ultimoDia(d));
      else vale = n === 0 || !!hasta; // sin repetir y con «Hasta»: dura varios días
      if (vale) r.push({ fila: f.fila, rep: rep, hora: rep === 'No' && n > 0 ? '' : f['Hora inicio'] || '', fin: f['Hora fin'] || '', titulo: f['Título'] || '', quien: f['Quién'] || 'Todos', lugar: f.Lugar || '' });
    });
    r.sort(function (a, b) {
      var x = a.hora ? minutos(a.hora) : -1, y = b.hora ? minutos(b.hora) : -1;
      return x - y;
    });
    return r;
  }

  function diaRosa(t) { return /dia rosa/.test(norm(t)); }
  // Al cambiar el turno a mano se quita «Día rosa» de la nota; si no, «Mañana» seguiría saliendo como retén.
  function valoresTurno(fechaTxt, turno) {
    var v = { 'Turno': turno };
    filas('turnos').forEach(function (f) {
      if (f.Fecha === fechaTxt && f.Estado !== 'Cancelado' && diaRosa(f.Notas) && turno && turno !== 'Retén') {
        v.Notas = limpiar(f.Notas.replace(/d[ií]a rosa/i, '').replace(/^[\s·,;-]+|[\s·,;-]+$/g, ''));
      }
    });
    return v;
  }

  function turnoDe(d) {
    var t = null;
    filas('turnos').forEach(function (f) {
      if (f.Estado !== 'Cancelado' && TURNOS[f.Turno] && mismoDia(fecha(f.Fecha), d)) t = f.Turno === 'Mañana' && diaRosa(f.Notas) ? 'Retén' : f.Turno; // el día rosa viene como «Mañana»; si luego se cambia a guardia, manda la guardia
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

  function esFinde(d) { return d.getDay() === 0 || d.getDay() === 6; }
  // Trabajo de oficina: lo apuntado en «Trabajo …»; sin nada apuntado, de lunes a viernes es oficina.
  function trabajoDe(d) {
    var r = null;
    filas(clave('Trabajo ' + OFI)).forEach(function (f) {
      if (f.Estado !== 'Cancelado' && f.Tipo && mismoDia(fecha(f.Fecha), d)) r = { tipo: f.Tipo, nota: f.Notas || '' };
    });
    return r || (esFinde(d) ? null : { tipo: 'Oficina', nota: '' });
  }
  function ofiTrabaja(d) { var t = trabajoDe(d); return !!t && (t.tipo === 'Oficina' || t.tipo === 'Teletrabajo'); }
  function teletrabaja(d) { var t = trabajoDe(d); return !!t && t.tipo === 'Teletrabajo'; }
  function postGuardia(d) { return turnoDe(sumar(d, -1)) === 'Guardia'; }
  // Hacen falta abuelos el día después de una guardia (quien hace turnos duerme), también en finde o festivo,
  // y cuando quien va a la oficina trabaja y quien hace turnos también (el retén cuenta).
  function hacenFaltaAbuelos(d) { return postGuardia(d) || (ofiTrabaja(d) && !!turnoDe(d)); }
  // Hueco para apuntarlos: cualquier día que quien va a la oficina trabaja, o cuando hacen falta.
  function huecoAbuelos(d) { return hacenFaltaAbuelos(d) || ofiTrabaja(d); }
  function faltanAbuelos(d) { return hacenFaltaAbuelos(d) && !abuelosDe(d).vienen; }
  function motivoAbuelos(d) {
    if (postGuardia(d)) return TUR + ' vuelve de guardia y duerme';
    var t = turnoDe(d);
    return t ? TUR + ' tiene ' + (t === 'Retén' ? 'retén' : t.toLowerCase()) + ' y ' + OFI + ' trabaja' : '';
  }
  function iconoOfi(tipo) { return tipo === 'Teletrabajo' ? I.casaP : (tipo === 'Vacaciones' ? I.solP : (tipo === 'Festivo' ? I.banderaP : I.libreP)); }
  function textoOfi(tj) { return tj.tipo === 'Festivo' ? 'Festivo' + (tj.nota ? ' · ' + tj.nota : '') : OFI + ' · ' + tj.tipo; }

  function compraVisible() {
    return filas('compra').filter(function (f) {
      return f.Estado === 'Pendiente' || (f.Estado === 'Comprado' && (reciente(f) || tocado('Compra', f)));
    });
  }
  function compraPendiente() { return filas('compra').filter(function (f) { return f.Estado === 'Pendiente'; }); }

  function tareasVisibles() {
    var l = filas('tareas').filter(function (f) {
      return f.Estado === 'Pendiente' || (f.Estado === 'Hecha' && (E.verHechas || reciente(f) || tocado('Tareas', f)));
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
    p = ' ' + norm(p).replace(/[^a-z0-9ñ]+/g, ' ').replace(/(^| )sin [a-zñ]+/g, ' ') + ' '; // «pan sin sal» no es sal
    for (var i = 0; i < PISTAS.length; i++) {
      for (var j = 0; j < PISTAS[i][1].length; j++) if (p.indexOf(' ' + PISTAS[i][1][j]) >= 0) return PISTAS[i][0];
    }
    return 'Otros';
  }
  // La categoría con la que se compró otras veces; si no hay o era «Otros», se adivina.
  function categoriaDe(p) { var x = infoProducto(p); return x && x.c && x.c !== 'Otros' ? x.c : adivinarCategoria(p); }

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
      if (x.status) fin(false, 'Error ' + x.status); // con 0 no se sabe aún si es corte o tardanza: lo dicen onerror y ontimeout
    };
    x.onerror = function () { fin(false, 'Sin conexión'); };
    x.ontimeout = function () { fin(false, 'Tarda demasiado'); };
    x.send(JSON.stringify(obj));
  }

  function cargar() {
    if (!leer('dc_clave') || E.cargando) return;
    E.cargando = true;
    var marca = E.marca;
    llamar({ accion: 'leer' }, function (r) {
      E.cargando = false;
      // Si se ha escrito algo mientras se leía, lo leído puede ser viejo (destacharía lo recién tachado): se tira y se lee otra vez.
      if (E.enVuelo > 0 || E.marca !== marca) { setTimeout(cargar, E.enVuelo > 0 ? 3000 : 300); return; }
      var primera = !E.datos || !E.ultimaCargaReal;
      if (!E.ultimaCargaReal) { E.ultimaCargaReal = true; buscarVersion(); } // primera conexión tras arrancar: mira si hay versión nueva
      E.datos = r;
      leerNombres();
      E.claveRecien = false;
      if (E.cola.length) { aplicarCola(); if (ahoraMs() - (E.intentoCola || 0) > 25000) vaciarCola(); }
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
      // Solo se borra la clave si se acaba de escribir mal. Si ya funcionaba, se guarda y se reintenta:
      // un fallo pasajero del puente no debe dejar el marco pidiendo la clave.
      if (err === 'Clave incorrecta' && E.claveRecien) {
        E.claveRecien = false;
        guardar('dc_clave', null);
        E.datos = null;
        try { window.localStorage.removeItem('dc_datos'); } catch (e) { }
        aviso('La clave no es correcta. Escríbela otra vez.');
      } else if (err === 'Clave incorrecta') {
        clearTimeout(cargar.reintento);
        cargar.reintento = setTimeout(cargar, 60000);
      }
      pintar();
    });
  }


  // ---------- Cola sin conexión ----------
  // Si al escribir no hay conexión, el cambio se guarda en el aparato y se manda solo al volver.
  function leerCola() { try { return JSON.parse(leer('dc_cola') || '[]') || []; } catch (e) { return []; } }
  function guardarCola() { guardar('dc_cola', E.cola.length ? JSON.stringify(E.cola) : null); }
  function encolar(obj) {
    var o = {}, k;
    for (k in obj) if (obj.hasOwnProperty(k) && k !== 'clave') o[k] = obj[k];
    E.cola.push(o);
    guardarCola();
  }
  function pasajero(err) { return /^(Sin conexión|Tarda demasiado|Respuesta no válida|Error \d+)$/.test(err); }
  function escribirPuente(obj, bien, mal) {
    // Dos toques seguidos en lo mismo van uno detrás de otro: si se cruzaran, podría quedar guardado el primero.
    var k = obj.tipo === 'nueva' ? null : obj.hoja + '|' + (obj.fila || obj.fecha);
    if (k && E.ocupado[k]) { E.ocupado[k].push(function () { escribirPuente(obj, bien, mal); }); return; }
    E.marca++;
    if (E.cola.length) { encolar(obj); bien({ ok: true, encolado: true }); return; } // mantiene el orden
    if (k) E.ocupado[k] = [];
    function libre() {
      if (!k) return;
      var l = E.ocupado[k];
      delete E.ocupado[k];
      l.forEach(function (fn) { fn(); });
    }
    llamar(obj, function (r) { E.marca++; bien(r); libre(); }, function (err) {
      E.marca++;
      if (pasajero(err)) {
        // Puede haber llegado aunque no contestara: antes de repetir una fila nueva se mira si ya está en la hoja.
        encolar(obj);
        E.intentoCola = ahoraMs();
        aviso(err === 'Sin conexión' ? 'Sin conexión: se guardará solo al volver' : 'Google tarda: se guardará solo en un momento');
        bien({ ok: true, encolado: true });
        pintar();
      } else if (mal) mal(err);
      libre();
    });
  }
  function yaEnHoja(op, datos) {
    var v = op.valores || {}, si = false;
    (datos[clave(op.hoja)] || []).forEach(function (f) {
      if (op.hoja === 'Compra') si = si || (f.Estado === 'Pendiente' && norm(f.Producto) === norm(v.Producto));
      else if (op.hoja === 'Tareas') si = si || (f.Estado === 'Pendiente' && norm(f.Tarea) === norm(v.Tarea) && f.Para === v.Para);
      else if (op.hoja === 'Calendario') si = si || (f.Estado !== 'Cancelado' && f.Fecha === v.Fecha && norm(f['Título']) === norm(v['Título']) && (f['Hora inicio'] || '') === (v['Hora inicio'] || ''));
    });
    return si;
  }
  function vaciarCola() {
    if (E.vaciando || !E.cola.length || !leer('dc_clave')) return;
    E.vaciando = true;
    E.intentoCola = ahoraMs();
    var op = E.cola[0], copia = {}, k;
    for (k in op) if (op.hasOwnProperty(k) && k !== 'intentos') copia[k] = op[k];
    function hecho() {
      E.vaciando = false;
      E.marca++;
      E.cola.shift();
      guardarCola();
      if (E.cola.length) vaciarCola();
      else { aviso('Cambios guardados'); cargar(); }
    }
    function fallo(err) {
      E.vaciando = false;
      E.marca++;
      if (err === 'Sin conexión' || err === 'Tarda demasiado' || err === 'Clave incorrecta') return; // se reintenta más tarde
      op.intentos = (op.intentos || 0) + 1;
      if (pasajero(err) && op.intentos < 10) { guardarCola(); return; }
      E.cola.shift();
      guardarCola();
      aviso('No se ha podido guardar un cambio: ' + err);
      if (E.cola.length) vaciarCola(); else cargar();
    }
    if (op.tipo !== 'nueva') { llamar(copia, hecho, fallo); return; }
    llamar({ accion: 'leer' }, function (r) { if (yaEnHoja(op, r)) hecho(); else llamar(copia, hecho, fallo); }, fallo);
  }
  // Vuelve a poner en pantalla lo que aún está en la cola (los datos recién leídos todavía no lo tienen).
  function aplicarCola() {
    E.cola.forEach(function (op) {
      var lista = E.datos && (E.datos[clave(op.hoja || '')] || (E.datos[clave(op.hoja || '')] = []));
      if (!lista) return;
      if (op.tipo === 'estado' || op.tipo === 'campo') {
        lista.forEach(function (f) {
          if (f.fila !== op.fila) return;
          if (op.tipo === 'estado') { f.Estado = op.estado; E.recien[op.hoja + f.fila] = ahoraMs(); } else f[op.columna] = op.valor;
        });
      } else if (op.tipo === 'nueva') {
        var t = { fila: null, temporal: true }, k;
        for (k in op.valores) t[k] = op.valores[k];
        lista.push(t);
      } else if (op.tipo === 'dia') {
        var fila = null, c;
        lista.forEach(function (f) { if (f.Fecha === op.fecha && f.Estado !== 'Cancelado') fila = f; });
        if (!fila) { fila = { Fecha: op.fecha, Estado: 'Activo', fila: null, temporal: true }; lista.push(fila); }
        for (c in op.valores) fila[c] = op.valores[c];
      }
    });
  }

  // ---------- Temporizador del modo cocina ----------
  var CTX_AUDIO = null;
  function audio() {
    if (!CTX_AUDIO) { var C = window.AudioContext || window.webkitAudioContext; if (C) { try { CTX_AUDIO = new C(); } catch (e) { } } }
    return CTX_AUDIO;
  }
  // El navegador solo deja sonar si antes se ha tocado la pantalla: se «despierta» el audio al poner el temporizador.
  function desbloquearAudio() {
    var a = audio();
    if (!a) return;
    try {
      var b = a.createBuffer(1, 1, 22050), s = a.createBufferSource();
      s.buffer = b; s.connect(a.destination);
      if (s.start) s.start(0); else s.noteOn(0);
      if (a.resume) a.resume();
    } catch (e) { }
  }
  function pitido() {
    var a = audio();
    if (!a) return;
    try {
      [0, 0.28, 0.56].forEach(function (d) {
        var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + d;
        o.type = 'square'; o.frequency.value = 880;
        o.connect(g); g.connect(a.destination);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        if (o.start) { o.start(t); o.stop(t + 0.24); } else { o.noteOn(t); o.noteOff(t + 0.24); }
      });
    } catch (e) { }
  }
  // «24 min», «1 min 30 seg», «2 h» → segundos. Solo cuentan los de 30 segundos o más. De «16-18 min» se coge el corto: para alargar está «+1 min».
  function duraciones(t) {
    t = String(t).replace(/(\d+)[.,](\d+)\s*(?:horas?|h)\b/gi, function (x, a, b) { return Math.round(parseFloat(a + '.' + b) * 60) + ' min'; })
      .replace(/(\d+)\s*(?:horas?|h)\s+y\s+media\b/gi, '$1 h 30 min').replace(/(\d+)\s*(?:horas?|h)\s+y\s+cuarto\b/gi, '$1 h 15 min').replace(/\bmedia hora\b/gi, '30 min');
    var re = /(\d+)(?:\s*[-–]\s*\d+)?\s*(horas?|h|minutos?|min|segundos?|seg)\b(?:\s*(?:y\s*)?(\d+)\s*(minutos?|min|segundos?|seg)\b)?/gi, m, l = [], vistos = {};
    var uni = function (u) { u = u.toLowerCase(); return u.charAt(0) === 'h' ? 3600 : (u.charAt(0) === 'm' ? 60 : 1); };
    while ((m = re.exec(t))) {
      var s = +m[1] * uni(m[2]) + (m[3] ? +m[3] * uni(m[4]) : 0);
      if (s >= 30 && !vistos[s]) { vistos[s] = true; l.push({ s: s, texto: m[0].replace(/^(\d+)\s*[-–]\s*\d+/, '$1').replace(/\s+/g, ' ') }); }
    }
    return l;
  }
  function mmss(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return (h ? h + ':' + dos(m) : m) + ':' + dos(x);
  }
  function temporizadores(paso) {
    var l = duraciones(paso), h = '';
    if (E.temp && E.temp.fin > ahoraMs()) h += vTemp(true); // en el modo cocina va dentro del paso, sin tapar los botones
    l.forEach(function (d) {
      var enMarcha = E.temp && E.temp.s === d.s && E.temp.p === E.paso + 1;
      if (enMarcha) return;
      h += '<button type="button" class="sec temp-b' + (enMarcha ? ' activo' : '') + '" data-accion="temp" data-s="' + d.s + '" data-t="' + esc(d.texto) + '"' + (enMarcha ? ' disabled' : '') + '>' +
        I.reloj + (enMarcha ? 'En marcha' : 'Temporizador ' + esc(d.texto)) + '</button>';
    });
    return h ? '<div class="temps">' + h + '</div>' : '';
  }
  function guardarTemp() { guardar('dc_temp', E.temp ? JSON.stringify({ fin: E.temp.fin, s: E.temp.s, t: E.temp.t, r: E.temp.r, p: E.temp.p }) : null); }
  function vTemp(enLinea) {
    var x = E.temp, resta = x.fin - ahoraMs();
    if (resta <= 0) {
      return '<div class="modal-fondo temp-fondo" data-accion="nada"><div class="modal temp-modal" role="alertdialog" aria-label="Temporizador terminado">' +
        '<div class="temp-grande">¡Tiempo!</div><p>' + esc(x.t) + (x.r ? ' · ' + esc(x.r) : '') + (x.p ? ' · paso ' + x.p : '') + '</p>' +
        '<div class="temp-acciones"><button type="button" class="sec grande" data-accion="temp-mas">+1 min</button>' +
        '<button type="button" class="principal grande" data-accion="temp-parar">Parar</button></div></div></div>';
    }
    return '<div class="temp-pill' + (enLinea ? ' en-linea' : '') + '" role="timer">' + I.reloj + '<b id="temp-resta">' + mmss(resta) + '</b><span class="temp-que">' + esc(x.t) + (x.p ? ' · paso ' + x.p : '') + '</span>' +
      '<button type="button" class="sec" data-accion="temp-mas">+1 min</button><button type="button" class="sec" data-accion="temp-parar">Quitar</button></div>';
  }
  function segundo() {
    if (!E.temp) return;
    var resta = E.temp.fin - ahoraMs();
    if (resta > 0) { var el = $('temp-resta'); if (el) el.innerHTML = mmss(resta); return; }
    if (!E.temp.sonando) {
      E.temp.sonando = ahoraMs();
      E.ultimoToque = ahoraMs();
      try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) { }
      if (E.vista === 'fotos' || E.vista === 'noche') E.vista = E.recetaFila ? 'cocina' : 'inicio';
      pintar();
    }
    if (ahoraMs() - E.temp.sonando < 3 * 60000) {
      pitido();
      try { if (navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch (e) { }
    }
  }

  function cambiarEstado(hoja, f, nuevo) {
    if (!f || !f.fila) return;
    var antes = f.Estado;
    var a = hoja === 'Compra' ? f.Producto : f.Tarea;
    f.Estado = nuevo;
    E.recien[hoja + f.fila] = ahoraMs();
    E.enVuelo++;
    pintar();
    escribirPuente({ tipo: 'estado', hoja: hoja, fila: f.fila, estado: nuevo, a: a }, function () {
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
    escribirPuente({ tipo: 'nueva', hoja: hoja, valores: valores }, function () {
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
    var lat = num(cfg('Latitud'), null), lon = num(cfg('Longitud'), null);
    if (lat === null || lon === null) return;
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
    var firma = ids.slice(0).sort().join('|');
    if (E.fotoFirma === firma) return; // mira cuáles son, no solo cuántas
    E.fotoFirma = firma;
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
    carroMas: svg('<path d="M3 4h2l2.4 11h11l1.6-6"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/><path d="M15 3v6M12 6h6"/>', 22, 2),
    carroOk: svg('<path d="M3 4h2l2.4 11h11l1.6-6"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/><path d="M12 6l2 2 4-4"/>', 22, 2.2),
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
    casaP: svg('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>', 15, 2.4),
    solP: svg('<circle cx="12" cy="12" r="4"/>' + RAYOS, 15, 2.4),
    banderaP: svg('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', 15, 2.4),
    libreP: svg('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>', 15, 2.4),
    abuelosP: svg('<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20a6 6 0 0 1 12 0M10 20a6 6 0 0 1 12 0"/>', 15, 2.2),
    estrella: svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>', 24, 2),
    archivo: svg('<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>', 20, 2),
    calc: svg('<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8 6.5h8M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01"/>'),
    reloj: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>'),
    cama: svg('<path d="M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 18h18M3 21v-3M21 21v-3M7 10V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3"/>', 26, 1.8)
  };
  // Escribe la hora mientras se teclea: «12» → «12:», «9» → «09:», «12.3» → «12:3».
  function formatoHora(v) {
    v = v.replace(/[.,h ]/g, ':');
    var p = v.split(':');
    if (p.length > 1) {
      var hh = p[0].replace(/\D/g, '').slice(0, 2), mm = p.slice(1).join('').replace(/\D/g, '').slice(0, 2);
      if (!hh) return '';
      return (hh.length === 1 ? '0' + hh : hh) + ':' + mm;
    }
    var d = v.replace(/\D/g, '').slice(0, 4);
    if (d.length === 1 && +d > 2) return '0' + d + ':';
    if (d.length >= 2) return d.slice(0, 2) + ':' + d.slice(2);
    return d;
  }

  function iconoTiempo(nombre, t) { return svg(ICONOS_TIEMPO[nombre] || NUBE, t || 56, 1.6); }

  // ---------- Piezas comunes ----------

  function segs(t) {
    var s = '<span class="segs" aria-hidden="true">';
    TURNOS[t].forEach(function (x) { s += '<i class="' + (x ? 'on' : '') + '"></i>'; });
    return s + '</span>';
  }

  function chipsDia(d) {
    var h = '', t = turnoDe(d), a = abuelosDe(d);
    if (t) h += '<span class="chip chip-turno' + (t === 'Retén' ? ' reten' : '') + '">' + TUR + ' · ' + esc(t) + segs(t) + '</span>';
    var tj = trabajoDe(d);
    if (tj && tj.tipo !== 'Oficina') h += '<span class="chip chip-ofi' + (tj.tipo === 'Festivo' ? ' festivo' : '') + '">' + iconoOfi(tj.tipo) + esc(textoOfi(tj)) + '</span>';
    if (a.vienen) h += '<span class="chip" style="background:' + esc(color(a.vienen)) + ';color:#fff">' + esc(a.vienen) + (teletrabaja(d) ? ' · ½ h más tarde' : '') + '</span>';
    else if (huecoAbuelos(d) && entre(hoy(), d) >= 0) h += '<button type="button" class="chip chip-vienen' + (faltanAbuelos(d) ? ' urge' : '') + '" data-accion="vienen" data-fecha="' + textoFecha(d) + '">' + I.abuelosP + (faltanAbuelos(d) ? 'Faltan abuelos' : '¿Vienen abuelos?') + '</button>';
    if (a.duerme) h += '<button type="button" class="chip chip-duerme" data-accion="duerme" data-fecha="' + textoFecha(d) + '">' + I.lunaP + 'Duerme ' + esc(a.duerme) + '</button>';
    else if (faltaAbuela(d)) h += '<button type="button" class="chip chip-falta" data-accion="duerme" data-fecha="' + textoFecha(d) + '">' + I.lunaP + '¿Quién duerme?</button>';
    return h;
  }

  function filaEvento(e, quitar) {
    return '<div class="ev"><span class="ev-hora">' + esc(e.hora || 'Todo el día') + '</span>' +
      '<i class="punto" style="background:' + esc(color(e.quien)) + '"></i>' +
      '<span class="ev-titulo">' + esc(e.titulo) + (quitar ? '<span class="ev-lugar"> · ' + esc(e.quien) + '</span>' : '') + (e.lugar ? '<span class="ev-lugar"> · ' + esc(e.lugar) + '</span>' : '') + '</span>' +
      (quitar ? '' : '<span class="ev-quien">' + esc(e.quien) + '</span>') +
      (quitar && e.fila ? '<button type="button" class="sec ev-quitar" data-accion="quitar-evento" data-fila="' + e.fila + '">Quitar</button>' : '') + '</div>';
  }

  function bloqueDia(d, vacioTexto) {
    var ev = eventosDe(d), chips = chipsDia(d);
    var h = '<div class="dia"><div class="dia-cab" data-accion="dia" data-fecha="' + textoFecha(d) + '"><span class="dia-nombre">' + esc(nombreDia(d)) + '</span>' + chips + '</div>';
    if (ev.length) ev.forEach(function (e) { h += filaEvento(e); });
    else if (vacioTexto && !chips) h += '<div class="nada">' + vacioTexto + '</div>';
    return h + '</div>';
  }

  function leyenda(solo) {
    var h = '';
    (solo || PERSONAS).forEach(function (p) { h += '<span class="ley"><i class="punto" style="background:' + esc(color(p)) + '"></i>' + esc(p) + '</span>'; });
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
      if (c === 'Otros') c = adivinarCategoria(f.Producto);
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
      (conPara ? '<i class="punto" style="background:' + esc(color(f.Para || OFI)) + '"></i>' + esc(f.Para || '') + ' · ' : '') +
      esc(v.texto) + '</span></span>' +
      (f.Prioridad === 'Alta' && !hecho ? '<span class="etq-alta">Alta</span>' : '') + '</button>';
  }

  function bloqueTiempo(grande) {
    var w = infoTiempo(), ciudad = cfg('Ciudad', '');
    if (!w) return '<div class="tiempo"><div class="t-texto"><b>' + esc(ciudad) + '</b><span>Cargando el tiempo…</span></div></div>';
    var h = '<div class="tiempo"><span class="t-icono">' + iconoTiempo(w.icono, grande ? 56 : 30) + '</span>' +
      '<span class="t-temp">' + w.temp + '°</span><div class="t-texto"><b>' + esc(ciudad) + ' · ' + esc(w.texto) + '</b>' +
      '<span>Mín ' + w.min + '° · Máx ' + w.max + '°' + (w.lluvia !== null ? ' · Lluvia ' + w.lluvia + ' %' : '') + '</span></div>';
    if (grande && w.horas.length) {
      h += '<div class="t-horas">';
      w.horas.forEach(function (x) { h += '<div><span>' + x.h + '</span><b>' + x.t + '°</b></div>'; });
      h += '</div>';
    }
    return h + '</div>';
  }

  function estadoSync() {
    if (E.error === 'Clave incorrecta') return '<span class="sync mal"><i></i>El puente no acepta la clave · datos de las ' + (E.ultimaCarga ? horaTexto(E.ultimaCarga) : '--:--') + ' · reintentando cada minuto (si sigue, cámbiala en Ajustes)</span>';
    if (E.error) return '<span class="sync mal"><i></i>Sin conexión · datos de las ' + (E.ultimaCarga ? horaTexto(E.ultimaCarga) : '--:--') + ' · reintentando' + (E.cola && E.cola.length ? ' · ' + E.cola.length + (E.cola.length === 1 ? ' cambio' : ' cambios') + ' sin enviar' : '') + '</span>';
    if (E.enVuelo) return '<span class="sync"><i class="amarillo"></i>Guardando…</span>';
    if (E.cola && E.cola.length) return '<span class="sync pendiente"><i></i>' + E.cola.length + (E.cola.length === 1 ? ' cambio' : ' cambios') + ' sin enviar: se mandarán solos</span>';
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

  function barra(titulo, sub, derecha, volverA, volverTexto) {
    var marco = modo() === 'marco';
    return '<header class="barra' + (titulo.length > 34 ? ' larga' : '') + '">' + (marco || volverA ? '<button type="button" class="volver" data-ir="' + (volverA || 'inicio') + '">' + I.izq + (volverTexto || 'Inicio') + '</button>' : '') +
      '<div class="barra-t"><h1>' + titulo + '</h1>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' +
      (derecha || '') + (marco ? '<span class="reloj-p js-hora">' + horaTexto() + '</span>' : '') + '</header>';
  }

  function envolver(contenido, activa) {
    if (modo() === 'marco') return '<div class="pantalla">' + contenido + '</div>';
    return '<div class="movil"><div class="movil-cont">' + contenido + '</div>' + tabbar(activa) + '</div>';
  }

  // ---------- Vistas ----------

  function vAlta() {
    return '<div class="alta"><h1>Dashboard Casa</h1><p>Escribe la clave del puente. Solo se pide una vez.</p>' +
      '<label for="alta-clave">Clave</label><input id="alta-clave" type="password" autocomplete="off" autocapitalize="off" spellcheck="false">' +
      '<button type="button" class="principal" data-accion="guardar-alta">Entrar</button></div>';
  }
  function botonesQuien(q) {
    return '<div class="quienes">' + QUIENES.map(function (x) {
      return '<button type="button" class="opcion' + (q === x ? ' activo' : '') + '" data-accion="quien" data-valor="' + esc(x) + '">' + (x === 'Pantalla' ? 'El marco de la cocina' : esc(x)) + '</button>';
    }).join('') + '</div>';
  }
  function vQuien() {
    return '<div class="alta"><h1>Dashboard Casa</h1><p>¿De quién es este aparato? Solo se pregunta una vez.</p>' + botonesQuien('') + '</div>';
  }

  function vInicio() {
    if (modo() === 'movil') return vInicioMovil();
    var n = new Date();
    var cab = '<header class="cab"><div class="cab-reloj"><span class="reloj js-hora">' + horaTexto() + '</span><div><h1>' + mayus(DIAS[n.getDay()]) +
      '</h1><div class="sub">' + n.getDate() + ' de ' + MESES[n.getMonth()] + ' de ' + n.getFullYear() + '</div></div></div>' + bloqueTiempo(true) + '</header>';

    var agenda = '<section class="panel p-agenda"><div class="panel-cab"><h2>Próximos días</h2><button type="button" class="ver" data-ir="calendario">Ver todo' + I.der + '</button></div>' +
      '';
    var con = {}, i;
    for (i = 0; i < 7; i++) eventosDe(sumar(hoy(), i)).forEach(function (e) { con[e.quien] = true; });
    var conEv = PERSONAS.filter(function (p) { return con[p]; });
    agenda += (conEv.length ? '<div class="leyenda">' + leyenda(conEv) + '</div>' : '') + '<div class="dias">';
    for (i = 0; i < 7; i++) agenda += bloqueDia(sumar(hoy(), i), 'Nada apuntado');
    agenda += '</div></section>';

    var pend = compraPendiente().length;
    var compra = '<section class="panel p-compra"><div class="panel-cab"><h2>Compra</h2><span class="cuenta">' + pend + '</span>' +
      '<button type="button" class="ver" data-ir="compra">Ver todo' + I.der + '</button></div><div class="lista">';
    var gc = gruposCompra(compraVisible());
    if (!gc.length) compra += '<div class="nada">No falta nada</div>';
    gc.forEach(function (g) { compra += '<div class="grupo">' + esc(g.nombre) + '</div>'; g.items.forEach(function (f) { compra += itemCompra(f); }); });
    compra += '</div></section>';

    var tl = tareasVisibles();
    var tareas = '<section class="panel p-tareas' + (tl.length ? '' : ' vacia') + '"><div class="panel-cab"><h2>Tareas</h2><span class="cuenta">' +
      filas('tareas').filter(function (f) { return f.Estado === 'Pendiente'; }).length + '</span>' +
      '<button type="button" class="ver" data-ir="tareas">Ver todo' + I.der + '</button></div><div class="lista">';
    tl.forEach(function (f) { tareas += itemTarea(f, true); });
    tareas += '</div></section>';

    return '<div class="pantalla">' + cab + barraAvisos() + '<main class="paneles">' + agenda + '<div class="p-col">' + compra + tareas + '</div></main>' + navMarco('inicio') + '</div>';
  }

  function vInicioMovil() {
    var n = new Date(), w = infoTiempo();
    var h = '<header class="m-cab"><div><div class="sub">' + mayus(DIAS[n.getDay()]) + '</div><h1>' + n.getDate() + ' de ' + MESES[n.getMonth()] + '</h1></div>' +
      '<div class="m-cab-d">' + (w ? '<span class="m-tiempo">' + iconoTiempo(w.icono, 26) + '<b>' + w.temp + '°</b></span>' : '') +
      '<button type="button" class="solo-icono" data-ir="ajustes" aria-label="Ajustes">' + I.rueda + '</button></div></header>';
    h += barraAvisos() + '<section class="tarjeta">' + bloqueDia(hoy(), 'Nada apuntado') + bloqueDia(sumar(hoy(), 1), 'Nada apuntado') + '</section>';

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
      var d = sumar(l, i), a = abuelosDe(d), tjd = trabajoDe(d), falta = !a.vienen && entre(hoy(), d) >= 0 && faltanAbuelos(d);
      var txt = a.vienen ? a.vienen.replace('Abuelos ', '') : (falta ? 'Faltan' : (tjd && tjd.tipo === 'Festivo' ? 'Festivo' : (tjd && tjd.tipo === 'Vacaciones' ? 'Vacac.' : '—')));
      h += '<span class="sem-dia' + (falta ? ' sem-falta' : '') + '" style="' + (a.vienen ? 'background:' + esc(color(a.vienen)) + ';color:#fff' : '') + '"><b>' + DIAS_CORTOS[d.getDay()] + ' ' + d.getDate() +
        '</b><span>' + esc(txt) + '</span></span>';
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
    h += '</select><button type="button" class="principal" data-accion="anadir-compra">' + I.mas + '<span>Añadir</span></button></div><div id="sugerencias" class="sugerencias"></div>';
    var hab = habituales();
    if (hab.length) {
      h += '<div class="habituales"><span class="hab-tit">Habituales</span>';
      hab.forEach(function (x) { h += '<button type="button" class="hab" data-accion="habitual" data-p="' + esc(x.p) + '" data-c="' + esc(x.c) + '">+ ' + esc(x.p) + '</button>'; });
      h += '</div>';
    }
    return h;
  }

  function habituales() {
    var pend = {};
    compraPendiente().forEach(function (f) { pend[norm(f.Producto)] = true; });
    return ((E.datos && E.datos.productos) || []).filter(function (x) { return x.n >= 2 && !pend[norm(x.p)]; }).slice(0, 8);
  }

  function infoProducto(p) {
    var k = norm(p), r = null;
    ((E.datos && E.datos.productos) || []).forEach(function (x) { if (!r && norm(x.p) === k) r = x; });
    return r;
  }

  function diaCierre(f) { return f._cierre ? dia(new Date(f._cierre)) : fecha(f['Comprado el'] || f['Hecha el']); }

  function vCompra() {
    var pend = compraPendiente().length;
    var der = '<button type="button" class="sec' + (E.verComprados ? ' activo' : '') + '" data-accion="ver-comprados">' + (E.verComprados ? 'Ocultar comprados' : 'Ver comprados') + '</button>';
    var h = barra('Compra', pend + ' por comprar · por pasillos', der) + formCompra() + '<div class="rejilla">';
    var g = gruposCompra(E.verComprados ? compraPendiente() : compraVisible());
    if (!g.length) h += '<div class="nada grande">No falta nada. Añade lo que se acabe aquí arriba o díselo a Claude con «casa compra …».</div>';
    g.forEach(function (x) {
      h += '<section class="bloque"><h2>' + esc(x.nombre) + '</h2>';
      x.items.forEach(function (f) { h += itemCompra(f); });
      h += '</section>';
    });
    h += '</div>';
    if (E.verComprados) {
      var comp = filas('compra').filter(function (f) { return f.Estado === 'Comprado'; });
      comp.sort(function (a, b) { return (b._cierre || 0) - (a._cierre || 0); });
      var grupos = {}, orden = [];
      comp.forEach(function (f) {
        var d = diaCierre(f), n = d ? entre(d, hoy()) : 9;
        var et = n === 0 ? 'Comprado hoy' : (n === 1 ? 'Ayer' : (d ? 'El ' + DIAS[d.getDay()] + ' ' + d.getDate() : 'Antes'));
        if (!grupos[et]) { grupos[et] = []; orden.push(et); }
        grupos[et].push(f);
      });
      h += '<div class="comprados"><div class="tit-sec">Comprado en los últimos 3 días · toca uno para volver a la lista</div><div class="rejilla">';
      if (!orden.length) h += '<div class="nada">Nada comprado estos días</div>';
      orden.forEach(function (et) {
        h += '<section class="bloque"><h2>' + esc(et) + '</h2>';
        grupos[et].forEach(function (f) { h += itemCompra(f); });
        h += '</section>';
      });
      h += '</div></div>';
    }
    return envolver(h, 'compra');
  }

  function vTareas() {
    var quien = leer('dc_quien');
    var def = quien === TUR ? TUR : OFI;
    var der = '<button type="button" class="sec' + (E.verHechas ? ' activo' : '') + '" data-accion="ver-hechas">' + (E.verHechas ? 'Ocultar hechas' : 'Ver hechas') + '</button>';
    var h = barra('Tareas', 'Por persona y por fecha límite', der);
    h += '<div class="form"><label class="oculto" for="nueva-tarea">Tarea</label><input id="nueva-tarea" type="text" placeholder="Añadir tarea…" autocomplete="off">' +
      '<label class="oculto" for="nueva-para">Para</label><select id="nueva-para">';
    PARA.forEach(function (p) { h += '<option' + (p === def ? ' selected' : '') + '>' + esc(p) + '</option>'; });
    h += '</select><label class="marca"><input id="nueva-urgente" type="checkbox"> Urgente</label>' +
      '<button type="button" class="principal" data-accion="anadir-tarea">' + I.mas + '<span>Añadir</span></button></div><div class="columnas">';
    var todas = tareasVisibles();
    PARA.forEach(function (p) {
      var l = todas.filter(function (f) { return (PARA.indexOf(f.Para || OFI) >= 0 ? f.Para || OFI : 'Los dos') === p; }); // que ninguna tarea se quede sin columna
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
    var tjc = trabajoDe(d), libre = finde || (tjc && tjc.tipo === 'Festivo');
    var h = '<div class="celda' + (libre ? ' finde' : '') + (esHoy ? ' hoy' : '') + (pasado ? ' pasado' : '') + '" data-accion="dia" data-fecha="' + textoFecha(d) + '"><div class="celda-num"><b>' + d.getDate() + '</b><span>' + esc(etiqueta) + '</span>' +
      (a.vienen ? '<span class="vienen-c" style="background:' + esc(color(a.vienen)) + '">' + esc(a.vienen.replace('Abuelos ', '')) + '</span>' :
        (!pasado && huecoAbuelos(d) ? '<button type="button" class="vienen-hueco' + (faltanAbuelos(d) ? ' urge' : '') + '" data-accion="vienen" data-fecha="' + textoFecha(d) + '">' + (faltanAbuelos(d) ? 'Faltan' : '¿Abuelos?') + '</button>' : '')) + '</div>';
    var tj = trabajoDe(d);
    if (tj && tj.tipo !== 'Oficina') h += '<div class="ofi-c' + (tj.tipo === 'Festivo' ? ' festivo' : '') + '">' + iconoOfi(tj.tipo) + '<span>' + esc(textoOfi(tj)) + '</span></div>';
    if (t) {
      h += '<div class="turno-c"><span>' + TUR + ' · ' + esc(t) + '</span><span class="mtn' + (t === 'Retén' ? ' reten' : '') + '">';
      ['M', 'T', 'N'].forEach(function (l, k) { h += '<i class="' + (TURNOS[t][k] ? 'on' : '') + '">' + l + '</i>'; });
      h += '</span></div>';
    }
    var max = marco ? 3 : 99;
    ev.slice(0, max).forEach(function (e) {
      h += '<div class="ev-c"><i class="punto" style="background:' + esc(color(e.quien)) + '"></i>' + (e.hora ? '<span class="ev-c-h">' + esc(e.hora) + '</span>' : '') +
        '<span class="ev-c-t">' + esc(e.titulo) + (marco ? '' : '<span class="ev-lugar"> · ' + esc(e.quien) + (e.lugar ? ' · ' + esc(e.lugar) : '') + '</span>') + '</span></div>';
    });
    if (ev.length > max) h += '<div class="mas">+' + (ev.length - max) + ' más</div>';
    if (a.duerme) h += '<button type="button" class="duerme" data-accion="duerme" data-fecha="' + textoFecha(d) + '"><span>' + I.lunaP + 'Duerme</span><b>' + esc(a.duerme) + '</b></button>';
    else if (!pasado && faltaAbuela(d)) h += '<button type="button" class="falta" data-accion="duerme" data-fecha="' + textoFecha(d) + '">' + I.lunaP + '¿Quién duerme?</button>';
    return h + '</div>';
  }

  function vCalendario() {
    var l = sumar(lunes(hoy()), 14 * (E.semana || 0)), fin = sumar(l, 13);
    var ocultarPasados = modo() !== 'marco' && !E.semana && !E.conPasados, ini = ocultarPasados ? hoy() : l;
    var sub = 'Del ' + DIAS[ini.getDay()] + ' ' + ini.getDate() + (ini.getMonth() !== fin.getMonth() ? ' de ' + MESES[ini.getMonth()] : '') +
      ' al ' + DIAS[fin.getDay()] + ' ' + fin.getDate() + ' de ' + MESES[fin.getMonth()];
    var botones = '<span class="pasar"><button type="button" class="sec" data-accion="semanas" data-valor="-1">' + I.izq + '<span class="txt">Anteriores</span></button>' +
      (E.semana || E.conPasados ? '<button type="button" class="sec" data-accion="semanas" data-valor="0">Hoy</button>' : '') +
      '<button type="button" class="sec" data-accion="semanas" data-valor="1"><span class="txt">Siguientes</span>' + I.derN + '</button></span>';
    var ley = '<div class="leyenda">' + leyenda() +
      ABUELOS.map(function (x) { return '<span class="ley"><i class="cuadro" style="background:' + esc(color(x)) + '"></i>' + esc(x) + '</span>'; }).join('') +
      '<span class="ley"><i class="cuadro" style="background:#1E3A5F"></i>Duerme en casa</span>' +
      '<span class="ley"><i class="cuadro" style="background:#212121"></i>Turno de ' + TUR + '</span></div>';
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
        if (ocultarPasados && entre(hoy(), sumar(l, j)) < 0) continue; // en el móvil, la semana actual empieza hoy
        h += celdaCal(sumar(l, j));
      }
      h += '</div><div class="pasar-m">' + botones + '</div>';
    }
    return envolver(h, 'calendario');
  }

  // ---------- Recetas: lista con filtros, favoritas y avance guardado ----------
  function recetasFiltradas() {
    var f = E.filtroRec || {}, b = norm(f.buscar || '');
    var l = recetas().filter(function (r) {
      if (f.fav && r.Favorita !== 'Sí') return false;
      if (f.para && r.Para !== f.para && r.Para !== 'Todos') return false;
      if (f.tipo && r.Tipo !== f.tipo) return false;
      if (b && norm(r.Nombre).indexOf(b) < 0) return false;
      return true;
    });
    l.sort(function (a, c) {
      var x = a.Favorita === 'Sí' ? 0 : 1, y = c.Favorita === 'Sí' ? 0 : 1;
      return x !== y ? x - y : String(a.Nombre).localeCompare(String(c.Nombre));
    });
    return l;
  }
  function metaReceta(r) {
    return [r.Tipo, r.Raciones ? r.Raciones + ' raciones' : '', r.Minutos ? r.Minutos + ' min' : ''].filter(function (x) { return x; }).join(' · ');
  }
  function colorPara(p) { return p === CRIAS.join(' y ') ? color('Niñas') : (p === 'Todos' ? color('Todos') : color(TUR)); }
  function listaRecetas() {
    var l = recetasFiltradas(), h = '';
    if (!l.length) return '<div class="nada grande">' + (recetas().length ? 'Ninguna receta con estos filtros.' : 'Todavía no hay recetas. Díselo a Claude con «casa receta …» y aparecerán aquí.') + '</div>';
    l.forEach(function (r) {
      var av = avanceDe(r), fav = r.Favorita === 'Sí';
      h += '<div class="receta"><button type="button" class="receta-abrir" data-accion="receta" data-fila="' + r.fila + '"><b>' + esc(r.Nombre) + '</b>' +
        (r.Para ? '<span class="para"><i class="punto" style="background:' + esc(colorPara(r.Para)) + '"></i>Para ' + esc(r.Para) + '</span>' : '') +
        '<span class="sub">' + esc(metaReceta(r)) + '</span>' +
        (av ? '<span class="seguir">Vas por el paso ' + (av.p + 1) + '</span>' : '') + '</button>' +
        '<button type="button" class="fav-b' + (fav ? ' on' : '') + '" data-accion="fav" data-fila="' + r.fila + '" aria-label="' + (fav ? 'Quitar de favoritas' : 'Marcar como favorita') + '">' + I.estrella + '</button></div>';
    });
    return h;
  }
  function chipFiltro(tipo, valor, texto, activo) {
    return '<button type="button" class="filtro' + (activo ? ' activo' : '') + '" data-accion="filtro-rec" data-tipo="' + tipo + '" data-valor="' + esc(valor) + '">' + texto + '</button>';
  }
  function vRecetas() {
    var todas = recetas(), f = E.filtroRec || (E.filtroRec = {}), tipos = [];
    todas.forEach(function (r) { if (r.Tipo && tipos.indexOf(r.Tipo) < 0) tipos.push(r.Tipo); });
    var h = barra('Recetas', todas.length ? 'Toca una para cocinar' : '', botonCalc()) + '<div class="recetas-cuerpo">';
    if (todas.length) {
      h += '<div class="filtros">' + chipFiltro('todas', '', 'Todas', !f.fav && !f.para && !f.tipo) + chipFiltro('fav', '', '★ Favoritas', !!f.fav);
      PARA_RECETA.forEach(function (p) { h += chipFiltro('para', p, p === 'Todos' ? 'Para todos' : esc(p), f.para === p); });
      if (tipos.length > 1) tipos.forEach(function (t) { h += chipFiltro('tipo', t, esc(t), f.tipo === t); });
      h += '</div>';
      if (todas.length > 8) h += '<input id="buscar-receta" class="buscar" type="search" placeholder="Buscar receta…" autocomplete="off" value="' + esc(f.buscar || '') + '">';
    }
    return envolver(h + '<div class="recetas" id="lista-recetas">' + listaRecetas() + '</div></div>', 'recetas');
  }

  function avancesLeer() { try { return JSON.parse(leer('dc_cocina') || '{}') || {}; } catch (e) { return {}; } }
  function avanceDe(r) {
    var a = avancesLeer()[r.fila];
    return a && a.n === r.Nombre && ahoraMs() - a.t < DOCE_HORAS ? a : null;
  }
  // Cada aparato recuerda 12 horas por qué paso va cada receta, qué ingredientes ha marcado y el peso del reparto.
  function guardarAvance() {
    var r = buscarFila('recetas', E.recetaFila), todos = avancesLeer(), k, marcados = false;
    if (!r) return;
    for (k in todos) if (todos.hasOwnProperty(k) && ahoraMs() - todos[k].t >= DOCE_HORAS) delete todos[k];
    for (k in E.ingredientes) if (E.ingredientes[k]) marcados = true;
    if (!E.paso && !marcados && !E.pesoReparto) delete todos[r.fila];
    else todos[r.fila] = { n: r.Nombre, p: E.paso, i: E.ingredientes, w: E.pesoReparto || '', t: ahoraMs() };
    guardar('dc_cocina', JSON.stringify(todos));
  }
  function borrarAvance(fila) {
    var todos = avancesLeer();
    delete todos[fila];
    guardar('dc_cocina', JSON.stringify(todos));
  }
  function hayAvance() {
    if (E.paso || E.pesoReparto) return true;
    for (var k in E.ingredientes) if (E.ingredientes[k]) return true;
    return false;
  }
  // Quitar un evento desde la vista del día. No se borra de la hoja: queda como Cancelado y se puede deshacer.
  function quitarEvento(fila) {
    var f = buscarFila('calendario', fila);
    if (!f) return;
    var serie = /^(Semanal|Mensual|Anual)$/.test(f.Repetir || '');
    function poner(estado, texto, deshacer) {
      var antes = f.Estado;
      f.Estado = estado;
      E.enVuelo++;
      pintar();
      escribirPuente({ tipo: 'estado', hoja: 'Calendario', fila: f.fila, estado: estado, a: f.Fecha }, function () {
        E.enVuelo--;
        aviso(texto, deshacer);
        cargar();
      }, function (err) {
        E.enVuelo--;
        f.Estado = antes;
        aviso('No se ha guardado: ' + err);
        pintar();
      });
    }
    poner('Cancelado', (f['Título'] || 'Evento') + (serie ? ': quitado con todas sus repeticiones' : ' quitado'), function () { poner('Activo', 'Recuperado'); });
  }
  function favorita(fila) {
    var r = buscarFila('recetas', fila);
    if (!r) return;
    if (!puenteV(4)) { aviso('Para marcar favoritas desde aquí hay que actualizar el puente'); return; }
    var antes = r.Favorita, nuevo = antes === 'Sí' ? 'No' : 'Sí';
    r.Favorita = nuevo;
    E.enVuelo++;
    pintar();
    escribirPuente({ tipo: 'campo', hoja: 'Recetas', fila: r.fila, a: r.Nombre, columna: 'Favorita', valor: nuevo }, function () {
      E.enVuelo--;
      aviso(nuevo === 'Sí' ? 'Añadida a favoritas' : 'Quitada de favoritas');
    }, function (err) {
      E.enVuelo--;
      r.Favorita = antes;
      aviso('No se ha guardado: ' + err);
      pintar();
    });
  }
  function archivarReceta() {
    var r = buscarFila('recetas', E.recetaFila);
    if (!r) return;
    if (!puenteV(4)) { aviso('Para archivar desde aquí hay que actualizar el puente'); return; }
    var estadoR = function (estado, ok) {
      r.Estado = estado;
      E.enVuelo++;
      pintar();
      escribirPuente({ tipo: 'estado', hoja: 'Recetas', fila: r.fila, estado: estado, a: r.Nombre }, function () { E.enVuelo--; ok(); }, function (err) {
        E.enVuelo--;
        r.Estado = estado === 'Archivada' ? 'Activa' : 'Archivada';
        aviso('No se ha guardado: ' + err);
        pintar();
      });
    };
    borrarAvance(r.fila);
    E.vista = 'recetas';
    estadoR('Archivada', function () {
      aviso(r.Nombre + ' archivada', function () { estadoR('Activa', function () { aviso('Recuperada'); }); });
    });
  }

  function vCocina() {
    var r = null;
    filas('recetas').forEach(function (f) { if (f.fila === E.recetaFila) r = f; });
    if (!r) { E.vista = 'recetas'; return vRecetas(); }
    var ings = lineas(r.Ingredientes).map(sinGuion), pasos = lineas(r.Pasos), notas = lineas(r.Notas).map(sinGuion);
    if (E.paso >= pasos.length) E.paso = Math.max(0, pasos.length - 1);
    var meta = (r.Para ? 'Para ' + r.Para + ' · ' : '') + metaReceta(r), fav = r.Favorita === 'Sí';
    var dcha = '<button type="button" class="sec fav-c' + (fav ? ' on' : '') + '" data-accion="fav" data-fila="' + r.fila + '" aria-label="Favorita">' + I.estrella + '</button>' + botonCalc();
    var h = (modo() === 'marco' ? barra(esc(r.Nombre), esc(meta), dcha).replace('data-ir="inicio">' + I.izq + 'Inicio', 'data-ir="recetas">' + I.izq + 'Recetas') : barra(esc(r.Nombre), esc(meta), dcha));
    h += '<div class="cocina"><section class="panel ings"><div class="panel-cab"><h2>Ingredientes</h2><span class="sub">Toca para marcar</span></div><div class="lista">';
    ings.forEach(function (x, i) {
      if (esSeccion(x)) { h += tituloSeccion(x); return; }
      var m = !!E.ingredientes[i], p = partesIng(x), ya = enCompra(p.nombre);
      // Cantidad corta («230 g», «1/2 cucharadita») a la derecha; si es una frase larga, debajo del nombre.
      var larga = p.cant.length > 16;
      h += '<div class="ing-fila"><button type="button" class="item ing' + (m ? ' hecho' : '') + '" data-accion="ing" data-i="' + i + '">' + caja(m) +
        '<span class="item-texto">' + esc(p.nombre) + (larga ? '<span class="ing-largo">' + esc(p.cant) + '</span>' : '') + (p.nota ? '<span class="ing-nota">' + esc(p.nota) + '</span>' : '') + '</span>' +
        (p.cant && !larga ? '<span class="ing-cant">' + esc(p.cant) + '</span>' : '') + '</button>' +
        // En una línea larga («Conejo: tomillo y ajo…») el nombre no es un producto: sin carrito.
        (larga || /^agua( |$)/.test(norm(p.nombre)) ? '<span class="ing-compra-vacio"></span>' : '<button type="button" class="ing-compra' + (ya ? ' en-lista' : '') + '" data-accion="ing-compra" data-i="' + i + '" aria-label="' + (ya ? 'Ya está en la compra' : 'Añadir a la compra') + '">' + (ya ? I.carroOk : I.carroMas) + '</button>') + '</div>';
    });
    if (!ings.length) h += '<div class="nada">Sin ingredientes apuntados</div>';
    if (notas.length) {
      h += '<div class="notas-receta">';
      notas.forEach(function (x) { h += esSeccion(x) ? tituloSeccion(x) : '<p>' + esc(x) + '</p>'; });
      h += '</div>';
    }
    h += '<button type="button" class="sec archivar" data-accion="archivar">' + I.archivo + 'Archivar receta</button>';
    h += '</div></section><section class="panel paso">';
    if (pasos.length) {
      h += '<div class="paso-cab"><span>Paso ' + (E.paso + 1) + ' de ' + pasos.length + '</span>' +
        (hayAvance() ? '<button type="button" class="sec reiniciar" data-accion="reiniciar-receta">Empezar de nuevo</button>' : '') + '</div><div class="barras">';
      for (var i = 0; i < pasos.length; i++) h += '<i class="' + (i <= E.paso ? 'on' : '') + '"></i>';
      var lp = pasos[E.paso].length; // los pasos largos, con letra más pequeña para que quepan sin desplazar
      h += '</div><p class="paso-texto' + (lp > 290 ? ' p3' : lp > 190 ? ' p2' : lp > 130 ? ' p1' : '') + '">' + esc(pasos[E.paso].replace(/^\d+[\.\)]\s*/, '')).replace(/(\d) (%|g\b|min\b|seg\b)/g, '$1&nbsp;$2') + '</p>' + reparto(pasos[E.paso]) + temporizadores(pasos[E.paso]) +
        '<div class="paso-botones"><button type="button" class="sec grande" data-accion="paso-ant"' + (E.paso === 0 ? ' disabled' : '') + '>' + I.izqG + 'Anterior</button>' +
        '<button type="button" class="principal grande" data-accion="paso-sig">' + (E.paso === pasos.length - 1 ? 'Terminado' : 'Siguiente') + I.derG + '</button></div>';
    } else {
      h += '<p class="paso-texto">Esta receta no tiene pasos apuntados.</p>';
    }
    return envolver(h + '</section></div>', 'recetas');
  }

  // ---------- Recetas: secciones, cantidades y reparto por porcentajes ----------
  // El título va en mayúsculas pequeñas, pero lo que está entre paréntesis se respeta («1.050 g», no «1.050 G»).
  function tituloSeccion(x) {
    x = x.replace(/:$/, '');
    return '<div class="grupo">' + esc(x).replace(/\(([^)]*)\)/g, '<span class="grupo-p">($1)</span>') + '</div>';
  }
  // ¿Está ya pendiente en la lista de la compra?
  function enCompra(nombre) {
    var k = norm(mayus(limpiar(nombre))), si = false;
    filas('compra').forEach(function (f) { if (f.Estado === 'Pendiente' && norm(f.Producto) === k) si = true; });
    return si;
  }
  function sinGuion(x) { return x.replace(/^[-•*·]\s*/, ''); }
  // «VERDURAS Y ARROZ (1.050 g)» o «Otros:» son títulos de sección, no ingredientes.
  function esSeccion(x) {
    if (/:$/.test(x)) return true;
    var letras = x.replace(/\([^)]*\)/g, '');
    return /[A-ZÁÉÍÓÚÑ]{3}/.test(letras) && letras === letras.toUpperCase();
  }
  // «Rosada: 140 g (sobre papel)» → nombre «Rosada», cantidad «140 g», nota «sobre papel».
  function partesIng(x) {
    var m = /^([^:]+):\s*(.+)$/.exec(x), r = { nombre: x, cant: '', nota: '' };
    if (!m) return r;
    r.nombre = m[1]; r.cant = m[2];
    var n = /^([^(]*?)\s*\((.*)\)\s*$/.exec(r.cant);
    if (n) { r.cant = n[1]; r.nota = n[2]; }
    return r;
  }
  function porcentajes(t) {
    var re = /(\d+(?:[.,]\d+)?)\s*%/g, m, l = [];
    while ((m = re.exec(t))) if (l.indexOf(m[1]) < 0) l.push(m[1]);
    return l;
  }
  function textoReparto(pcts) {
    var peso = numCalc(E.pesoReparto || '');
    if (!peso) return 'Escribe lo que pesa y te digo cuánto es cada parte';
    return pcts.map(function (p) { return '<span><b>' + p + ' %</b> → ' + fmtCalc(Math.round(peso * numCalc(p) / 100)) + ' g</span>'; }).join('');
  }
  // Si el paso habla de porcentajes, debajo sale un recuadro: escribes el peso y salen los gramos de cada parte.
  function reparto(paso) {
    var pcts = porcentajes(paso);
    if (!pcts.length) return '';
    return '<div class="reparto"><label for="paso-peso">Peso total</label><input id="paso-peso" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(E.pesoReparto || '') + '" data-pcts="' + pcts.join('|') + '"><span class="reparto-g">g</span>' +
      '<div id="reparto-res" class="reparto-res">' + textoReparto(pcts) + '</div></div>';
  }

  // ---------- Calculadora (ventana encima) ----------
  function botonCalc() {
    return '<button type="button" class="sec calc-b" data-accion="abrir-calc" aria-label="Calculadora">' + I.calc + '<span class="calc-txt">Calculadora</span></button>';
  }
  // Acepta «1.050», «1050,5» y también «1050.5» (teclados que solo tienen punto).
  function numCalc(s) {
    s = String(s).replace(/\s/g, '');
    if (s.indexOf(',') >= 0 || /^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    var n = parseFloat(s); return isNaN(n) ? 0 : n;
  }
  function fmtCalc(n) {
    if (!isFinite(n)) return 'Error';
    n = Math.round(n * 10000) / 10000;
    var neg = n < 0, s = String(Math.abs(n));
    if (/e/.test(s)) return (neg ? '-' : '') + s;
    var p = s.split('.'), ent = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '-' : '') + ent + (p[1] ? ',' + p[1] : '');
  }
  function calcNueva() { return { a: null, op: null, x: '0', fresco: true, pendiente: false, ultimo: '' }; }
  function operar(a, op, b) { return op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : (b === 0 ? NaN : a / b); }
  function pulsarCalc(v) {
    var c = E.calc || (E.calc = calcNueva());
    if (c.x === 'Error') { E.calc = c = calcNueva(); }
    if (/^\d$/.test(v)) {
      if (c.fresco) { c.x = '0'; c.fresco = false; }
      var crudo = c.x.replace(/\./g, '');
      if (crudo.replace(/\D/g, '').length >= 12) return;
      crudo = crudo === '0' ? v : crudo + v;
      c.x = conPuntos(crudo); c.pendiente = true;
    } else if (v === ',') {
      if (c.fresco) { c.x = '0'; c.fresco = false; }
      if (c.x.indexOf(',') < 0) c.x += ',';
      c.pendiente = true;
    } else if (v === 'C') {
      E.calc = calcNueva();
    } else if (v === 'borrar') {
      if (!c.fresco) { var s = c.x.replace(/\./g, ''); s = s.length > 1 ? s.slice(0, -1) : '0'; if (s === '-') s = '0'; c.x = conPuntos(s); }
    } else if (v === '%') {
      var b = numCalc(c.x);
      b = (c.op === '+' || c.op === '−') && c.a !== null ? c.a * b / 100 : b / 100;
      c.x = fmtCalc(b); c.fresco = true; c.pendiente = true;
    } else if (v === '=') {
      if (c.op && c.pendiente) {
        c.ultimo = fmtCalc(c.a) + ' ' + c.op + ' ' + c.x + ' =';
        c.x = fmtCalc(operar(c.a, c.op, numCalc(c.x))); c.a = null; c.op = null;
      }
      c.fresco = true; c.pendiente = false;
    } else {
      if (c.op && c.pendiente) { c.a = operar(c.a, c.op, numCalc(c.x)); c.x = fmtCalc(c.a); }
      else if (!c.op) c.a = numCalc(c.x);
      c.op = v; c.fresco = true; c.pendiente = false; c.ultimo = '';
    }
    var c2 = E.calc, ex = $('calc-expr'), px = $('calc-x');
    if (ex) ex.innerHTML = esc(c2.op ? fmtCalc(c2.a) + ' ' + c2.op : c2.ultimo) || '&nbsp;';
    if (px) px.innerHTML = esc(c2.x);
  }
  // La parte entera con puntos de miles: «1050» → «1.050»; respeta la coma decimal.
  function conPuntos(s) {
    var p = s.split(','), ent = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return ent + (p.length > 1 ? ',' + p[1] : '');
  }
  function vCalc() {
    var c = E.calc || (E.calc = calcNueva());
    var teclas = [['C', 'C', 'fn'], ['borrar', '⌫', 'fn'], ['%', '%', 'fn'], ['÷', '÷', 'op'],
      ['7'], ['8'], ['9'], ['×', '×', 'op'], ['4'], ['5'], ['6'], ['−', '−', 'op'], ['1'], ['2'], ['3'], ['+', '+', 'op'], ['0', '0', 'cero'], [',', ','], ['=', '=', 'igual']];
    var h = '<div class="modal-fondo" data-accion="cerrar-calc"><div class="modal calc" data-accion="nada" role="dialog" aria-label="Calculadora">' +
      '<div class="calc-cab"><h2>Calculadora</h2><button type="button" class="sec" data-accion="cerrar-calc">Cerrar</button></div>' +
      '<div class="calc-pantalla"><div id="calc-expr" class="calc-expr">' + (esc(c.op ? fmtCalc(c.a) + ' ' + c.op : c.ultimo) || '&nbsp;') + '</div><div id="calc-x" class="calc-x">' + esc(c.x) + '</div></div><div class="calc-teclas">';
    teclas.forEach(function (t) {
      h += '<button type="button" class="tecla' + (t[2] ? ' t-' + t[2] : '') + '" data-accion="calc" data-valor="' + t[0] + '">' + (t[1] || t[0]) + '</button>';
    });
    return h + '</div></div></div>';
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
        '<span class="l">' + esc(w.texto) + '</span><span class="l">' + esc(cfg('Ciudad', '')) + ' · ' + w.min + '° / ' + w.max + '°</span>' : '') + '</span>';
      return '<button type="button" class="fotos vertical" data-ir="inicio" aria-label="Volver al inicio"><span id="foto" class="foto" style="left:' + lado + 'px;right:' + lado +
        'px;background-image:url(&quot;' + E.fotoActual + '&quot;)"></span>' + izq + der + '</button>';
    }
    var fondo = E.fotoActual ? ' style="background-image:url(&quot;' + E.fotoActual + '&quot;)"' : '';
    return '<button type="button" class="fotos" data-ir="inicio" aria-label="Volver al inicio"><span id="foto" class="foto"' + fondo + '></span>' +
      (E.fotoActual ? '' : '<span class="foto-vacia">' + I.foto + (E.fotoOrden.length ? 'Cargando foto…' : 'La carpeta de fotos está vacía') + '</span>') +
      '<span class="foto-pie"><span class="fp-izq"><span class="reloj js-hora">' + horaTexto() + '</span><span class="fp-col"><b>' + mayus(DIAS[n.getDay()]) + ', ' + n.getDate() + ' de ' + MESES[n.getMonth()] + '</b>' +
      (sig ? '<span><i class="punto" style="background:' + esc(color(sig.quien)) + '"></i>' + esc((sig.hora ? sig.hora + ' · ' : '') + sig.titulo + ' · ' + sig.quien) + '</span>' : '') +
      '</span></span>' + (w ? '<span class="fp-der">' + iconoTiempo(w.icono, 40) + '<span class="fp-col"><b class="t-temp">' + w.temp + '°</b><span>' + esc(cfg('Ciudad', '')) + ' · ' + w.min + '° / ' + w.max + '°</span></span></span>' : '') +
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
    if (t) lineasM.push(TUR + ' ' + TURNO_LARGO[t]);
    if (am.vienen) lineasM.push('Vienen ' + am.vienen);
    ev.slice(0, 3).forEach(function (e) { lineasM.push((e.hora ? e.hora + ' · ' : '') + e.titulo + ' · ' + e.quien); });
    if (!lineasM.length) lineasM.push('Nada apuntado');
    lineasM.forEach(function (x) { h += '<span>' + esc(x) + '</span>'; });
    h += '</span><span class="fp-col der">' + (w ? '<span>' + I.luna + 'Esta noche ' + (madrugada ? w.min : w.minManana) + '° · ' + (madrugada ? 'Hoy ' + w.max : 'Mañana ' + w.maxManana) + '°</span>' : '') +
      '<span class="n-peq">Toca para encender · modo noche de ' + esc(cfg('Modo noche desde', '23:00')) + ' a ' + esc(cfg('Modo noche hasta', '07:00')) + '</span></span></span></button>';
    return h;
  }

  function vAjustes() {
    var q = leer('dc_quien') || 'Pantalla';
    var h = barra('Ajustes', '') + '<div class="ajustes"><div class="lbl">Este aparato es de</div>' + botonesQuien(q);
    var tema = leer('dc_tema') || 'auto';
    h += '<p class="sub">Lo que añadas o taches desde aquí se apunta a nombre de ' + esc(q === 'Pantalla' ? 'la pantalla' : q) + '.</p>' +
      '<div class="lbl">Aspecto</div><div class="quienes">' +
      [['auto', 'Automático'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(function (x) {
        return '<button type="button" class="opcion' + (tema === x[0] ? ' activo' : '') + '" data-accion="tema" data-valor="' + x[0] + '">' + x[1] + '</button>';
      }).join('') + '</div><p class="sub">Automático sigue el modo claro u oscuro del aparato.</p>' +
      '<div class="botones"><button type="button" class="sec" data-accion="recargar">Recargar datos</button>' +
      '<button type="button" class="sec" data-accion="olvidar">Olvidar la clave en este aparato</button></div>' +
      '<p class="sub">Dashboard Casa · versión ' + VERSION + ' · ' + estadoSync() + '</p></div>';
    return envolver(h, 'inicio');
  }

  // ---------- Mejoras v8: día, quién duerme, avisos, añadir sin repetir ----------

  function anadirProducto(nombre, cat) {
    var pr = mayus(limpiar(nombre));
    if (!pr) return;
    var k = norm(pr), ya = null, comprado = null;
    filas('compra').forEach(function (f) {
      if (norm(f.Producto) !== k) return;
      if (f.Estado === 'Pendiente') ya = f;
      else if (f.Estado === 'Comprado' && f.fila) comprado = f;
    });
    if (ya) { aviso(pr + ' ya está en la lista'); return; }
    if (comprado) { cambiarEstado('Compra', comprado, 'Pendiente'); aviso(pr + ' vuelve a la lista'); return; }
    nuevaFila('Compra', { 'Producto': pr, 'Categoría': cat || 'Otros', 'Estado': 'Pendiente' },
      { Producto: pr, 'Categoría': cat || 'Otros', Estado: 'Pendiente' }, pr + ' añadido a la compra');
  }

  // Turno, abuelos o quién duerme de un día (pestañas Turnos y Abuelos), con cambio inmediato en pantalla.
  function escribirDia(hoja, fechaTxt, valores, textoOk) {
    if (!puenteNuevo() || (hoja === 'Trabajo ' + OFI && !puenteV(4))) { aviso('Para cambiar esto desde aquí hay que actualizar el puente'); return; }
    var lista = E.datos[clave(hoja)] || (E.datos[clave(hoja)] = []), fila = null;
    lista.forEach(function (f) { if (f.Fecha === fechaTxt && f.Estado !== 'Cancelado') fila = f; });
    var antes = null, k;
    if (fila) { antes = {}; for (k in valores) antes[k] = fila[k]; }
    else { fila = { Fecha: fechaTxt, Estado: 'Activo', fila: null, temporal: true }; lista.push(fila); }
    for (k in valores) fila[k] = valores[k];
    E.enVuelo++;
    pintar();
    escribirPuente({ tipo: 'dia', hoja: hoja, fecha: fechaTxt, valores: valores }, function () {
      E.enVuelo--;
      aviso(textoOk);
      cargar();
    }, function (err) {
      E.enVuelo--;
      if (antes) { for (k in antes) fila[k] = antes[k]; }
      else { var i = lista.indexOf(fila); if (i >= 0) lista.splice(i, 1); }
      aviso('No se ha guardado: ' + err);
      pintar();
    });
  }

  function avisos() {
    var r = [], h = hoy(), m = sumar(h, 1), tm = turnoDe(m), am = abuelosDe(m), w = E.tiempo && E.tiempo.daily;
    if (new Date().getHours() >= 12 && faltaAbuela(h)) r.push({ t: 'Esta noche falta abuela para dormir', fecha: textoFecha(h), duerme: true });
    if (faltanAbuelos(m)) r.push({ t: 'Mañana faltan abuelos: ' + motivoAbuelos(m), fecha: textoFecha(m), vienen: true });
    if (tm) r.push({ t: 'Mañana ' + TUR + ' tiene turno ' + TURNO_LARGO[tm], turno: tm });
    var tjm = trabajoDe(m), yaDicho = tjm && tjm.tipo === 'Teletrabajo' && am.vienen;
    if (tjm && tjm.tipo === 'Teletrabajo') r.push({ t: 'Mañana ' + OFI + ' teletrabaja' + (am.vienen ? ': ' + am.vienen + ' pueden venir media hora más tarde' : ''), ofi: 'Teletrabajo' });
    else if (tjm && tjm.tipo === 'Vacaciones') r.push({ t: 'Mañana ' + OFI + ' está de vacaciones', ofi: 'Vacaciones' });
    else if (tjm && tjm.tipo === 'Libre') r.push({ t: 'Mañana ' + OFI + ' tiene el día libre', ofi: 'Libre' });
    else if (tjm && tjm.tipo === 'Festivo') r.push({ t: 'Mañana es festivo' + (tjm.nota ? ' (' + tjm.nota + ')' : ''), ofi: 'Festivo' });
    if (faltaAbuela(m)) r.push({ t: 'Mañana por la noche falta abuela', fecha: textoFecha(m), duerme: true });
    for (var i = 2; i <= 3; i++) {
      var d = sumar(h, i), nd = DIAS[d.getDay()] + ' ' + d.getDate();
      if (faltanAbuelos(d)) r.push({ t: 'El ' + nd + ' faltan abuelos', fecha: textoFecha(d), vienen: true });
      if (faltaAbuela(d)) r.push({ t: 'La noche del ' + nd + ' falta abuela', fecha: textoFecha(d), duerme: true });
    }
    if (am.vienen && !yaDicho) r.push({ t: 'Mañana vienen ' + am.vienen, color: color(am.vienen) });
    if (w && w.precipitation_probability_max && w.precipitation_probability_max[1] >= 60) r.push({ t: 'Mañana lluvia (' + w.precipitation_probability_max[1] + ' %)', lluvia: true });
    return r;
  }

  function barraAvisos() {
    var l = avisos();
    if (!l.length) return '';
    var h = '<div class="avisos">';
    l.forEach(function (x) {
      var ico = x.duerme ? I.lunaP : x.vienen ? I.abuelosP : x.ofi ? iconoOfi(x.ofi) : (x.lluvia ? svg(ICONOS_TIEMPO.lluvia, 18) : (x.color ? '<i class="punto" style="background:' + esc(x.color) + '"></i>' : '<i class="punto" style="background:' + (x.turno === 'Retén' ? '#E91E63' : esc(color(TUR))) + '"></i>'));
      if (x.duerme || x.vienen) h += '<button type="button" class="av av-falta" data-accion="' + (x.vienen ? 'vienen' : 'duerme') + '" data-fecha="' + x.fecha + '">' + ico + esc(x.t) + '</button>';
      else h += '<span class="av">' + ico + esc(x.t) + '</span>';
    });
    return h + '</div>';
  }

  function vModal() {
    if (E.modal.tipo === 'vienen') return vModalVienen();
    var d = fecha(E.modal.fecha), a = d ? abuelosDe(d) : { duerme: '' };
    var h = '<div class="modal-fondo" data-accion="cerrar-modal"><div class="modal" data-accion="nada" role="dialog" aria-label="Quién duerme">' +
      '<h2>¿Quién duerme la noche del ' + (d ? DIAS[d.getDay()] + ' ' + d.getDate() : '') + '?</h2><div class="quienes">';
    ABUELAS.map(function (x) { return [x, x]; }).concat([['', 'Nadie']]).forEach(function (x) {
      h += '<button type="button" class="opcion' + (a.duerme === x[0] ? ' activo' : '') + '" data-accion="poner-duerme" data-valor="' + esc(x[0]) + '">' + esc(x[1]) + '</button>';
    });
    return h + '</div><button type="button" class="sec" data-accion="cerrar-modal">Cancelar</button></div></div>';
  }

  function vModalVienen() {
    var d = fecha(E.modal.fecha), a = d ? abuelosDe(d) : { vienen: '' };
    var nota = d ? motivoAbuelos(d) : '';
    if (d && teletrabaja(d)) nota += (nota ? '. ' : '') + OFI + ' teletrabaja: pueden venir media hora más tarde';
    var h = '<div class="modal-fondo" data-accion="cerrar-modal"><div class="modal" data-accion="nada" role="dialog" aria-label="Qué abuelos vienen">' +
      '<h2>¿Qué abuelos vienen el ' + (d ? DIAS[d.getDay()] + ' ' + d.getDate() : '') + '?</h2>' + (nota ? '<p class="nota">' + esc(nota) + '.</p>' : '') + '<div class="quienes">';
    opcionesAbuelos().concat([['', 'Nadie', '']]).forEach(function (x) {
      h += '<button type="button" class="opcion ' + x[2] + (a.vienen === x[0] ? ' activo' : '') + '" data-accion="poner-vienen" data-valor="' + esc(x[0]) + '">' + esc(x[1]) + '</button>';
    });
    return h + '</div><button type="button" class="sec" data-accion="cerrar-modal">Cancelar</button></div></div>';
  }

  function selector(titulo, accionNombre, opciones, actual, nota) {
    var h = '<div class="selector"><h3>' + esc(titulo) + '</h3><div class="quienes">';
    opciones.forEach(function (x) {
      h += '<button type="button" class="opcion' + ((actual || '') === x[0] ? ' activo' : '') + (x[2] ? ' ' + x[2] : '') + '" data-accion="' + accionNombre + '" data-valor="' + esc(x[0]) + '">' + esc(x[1]) + '</button>';
    });
    return h + '</div>' + (nota ? '<p class="nota">' + nota + '</p>' : '') + '</div>';
  }

  function vDia() {
    var d = fecha(E.diaSel) || hoy();
    E.diaSel = textoFecha(d);
    var t = turnoDe(d), a = abuelosDe(d), ev = eventosDe(d), n = entre(hoy(), d);
    var rel = n === 0 ? 'Hoy' : (n === 1 ? 'Mañana' : (n === -1 ? 'Ayer' : ''));
    var h = barra(mayus(DIAS[d.getDay()]) + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()], rel, '', 'calendario', 'Calendario') + '<div class="dia-vista">';
    h += '<section class="panel dia-ev"><div class="panel-cab"><h2>Eventos</h2></div><div class="lista">';
    if (ev.length) ev.forEach(function (e) { h += filaEvento(e, true); });
    else h += '<div class="nada">Nada apuntado</div>';
    h += '</div><div class="form form-ev"><label class="oculto" for="ev-hora">Hora</label><input id="ev-hora" type="text" inputmode="numeric" placeholder="17:30" autocomplete="off">' +
      '<label class="oculto" for="ev-titulo">Qué</label><input id="ev-titulo" type="text" placeholder="Añadir evento…" autocomplete="off">' +
      '<label class="oculto" for="ev-quien">Quién</label><select id="ev-quien">';
    PERSONAS.forEach(function (p) { h += '<option' + (p === 'Todos' ? ' selected' : '') + '>' + esc(p) + '</option>'; });
    h += '</select><button type="button" class="principal" data-accion="anadir-evento">' + I.mas + '<span>Añadir</span></button></div></section>';
    h += '<section class="panel dia-sel">';
    if (!puenteNuevo()) h += '<p class="nota">Para cambiar turnos y abuelos desde aquí hay que actualizar el puente.</p>';
    h += selector('Turno de ' + TUR, 'dia-turno', [['', 'Sin turno'], ['Mañana', 'Mañana'], ['Doblete', 'Doblete'], ['Guardia', 'Guardia'], ['Retén', 'Retén', 'op-reten']], t);
    var tj = trabajoDe(d), notaAb = hacenFaltaAbuelos(d) ? 'Ese día hacen falta abuelos: ' + motivoAbuelos(d) + '.' : '';
    if (teletrabaja(d)) notaAb += (notaAb ? ' ' : '') + OFI + ' teletrabaja: pueden venir media hora más tarde.';
    h += selector('Trabajo de ' + OFI, 'dia-ofi', [['', esFinde(d) ? 'No trabaja' : 'Oficina'], ['Teletrabajo', 'Teletrabajo'], ['Vacaciones', 'Vacaciones'], ['Libre', 'Libre'], ['Festivo', 'Festivo']],
      tj && tj.tipo !== 'Oficina' ? tj.tipo : '', puenteV(4) ? '' : 'Para cambiarlo desde aquí hay que actualizar el puente.');
    h += selector('Abuelos', 'dia-vienen', [['', 'Nadie']].concat(opcionesAbuelos()), a.vienen, notaAb);
    h += selector('Duerme en casa esa noche', 'dia-duerme', [['', 'Nadie']].concat(ABUELAS.map(function (x) { return [x, x]; })), a.duerme,
      faltaAbuela(d) ? 'Esa noche hace falta abuela por la guardia de ' + TUR + '.' : '');
    return envolver(h + '</section></div>', 'calendario');
  }

  function sugerir(campo) {
    var s = $('sugerencias');
    if (!s) return;
    var v = norm(campo.value);
    var info = infoProducto(v), sel = $('nueva-cat');
    if (sel && !E.catTocada) sel.value = categoriaDe(v);
    if (v.length < 2) { s.innerHTML = ''; return; }
    var pend = {};
    compraPendiente().forEach(function (f) { pend[norm(f.Producto)] = true; });
    var l = ((E.datos && E.datos.productos) || []).filter(function (x) {
      var k = norm(x.p);
      return !pend[k] && (k.indexOf(v) === 0 || k.indexOf(' ' + v) >= 0);
    }).slice(0, 5);
    s.innerHTML = l.map(function (x) {
      return '<button type="button" class="hab" data-accion="sugerencia" data-p="' + esc(x.p) + '" data-c="' + esc(x.c) + '">+ ' + esc(x.p) + '</button>';
    }).join('');
  }

  var VISTAS = {
    inicio: vInicio, compra: vCompra, tareas: vTareas, calendario: vCalendario, agenda: vCalendario, abuelos: vCalendario,
    recetas: vRecetas, cocina: vCocina, fotos: vFotos, noche: vNoche, ajustes: vAjustes, dia: vDia
  };

  // ---------- Pintar ----------

  function modo() {
    var w = window.innerWidth || document.documentElement.clientWidth, h = window.innerHeight || document.documentElement.clientHeight;
    return w >= 900 && w >= h ? 'marco' : 'movil';
  }

  var DESPLAZABLES = '.lista, .dias, .rejilla, .columnas .col, .recetas, .dia-sel, .pantalla';
  function leerScroll(app) {
    return [].map.call(app.querySelectorAll(DESPLAZABLES), function (x) { return { c: x.className, y: x.scrollTop }; });
  }
  function ponerScroll(app, sitios) {
    [].forEach.call(app.querySelectorAll(DESPLAZABLES), function (x, i) {
      if (sitios[i] && sitios[i].c === x.className && sitios[i].y) x.scrollTop = sitios[i].y;
    });
  }

  // Lo que se está escribiendo no se pierde si la pantalla se repinta (llegan datos nuevos, se cierra el teclado…).
  var CAMPOS = '#nuevo-producto, #nueva-cat, #nueva-tarea, #nueva-para, #nueva-urgente, #ev-hora, #ev-titulo, #ev-quien';
  function leerCampos(app) {
    var r = {};
    [].forEach.call(app.querySelectorAll(CAMPOS), function (x) { r[x.id] = x.type === 'checkbox' ? x.checked : x.value; });
    return r;
  }
  function ponerCampos(app, v) {
    [].forEach.call(app.querySelectorAll(CAMPOS), function (x) {
      if (!v.hasOwnProperty(x.id)) return;
      if (x.type === 'checkbox') x.checked = v[x.id]; else x.value = v[x.id];
    });
  }

  function pintar() {
    var act = document.activeElement;
    if (act && /^(INPUT|SELECT|TEXTAREA)$/.test(act.tagName) && act.id !== 'alta-clave') { E.pendiente = true; return; }
    E.pendiente = false;
    var app = $('app');
    var oscuro = esOscuro();
    document.body.className = 'modo-' + modo() + ' vista-' + E.vista + (oscuro ? ' oscuro' : '');
    var meta = document.querySelector ? document.querySelector('meta[name=theme-color]') : null;
    if (meta) meta.setAttribute('content', oscuro ? '#141311' : '#F4F2ED');
    if (!leer('dc_clave')) {
      E.html = null;
      if (!$('alta-clave')) app.innerHTML = vAlta();
      return;
    }
    if (!E.datos) {
      E.html = null;
      app.innerHTML = '<div class="cargando">' + (E.error ? 'No se puede leer la hoja: ' + esc(E.error) + '<br><button type="button" class="sec" data-accion="recargar">Reintentar</button>' : 'Cargando…') + '</div>';
      return;
    }
    if (!leer('dc_quien')) {
      if (modo() === 'marco') guardar('dc_quien', 'Pantalla');
      else { E.html = null; app.innerHTML = vQuien(); return; }
    }
    E.diaPintado = claveDia(hoy());
    var h = (VISTAS[E.vista] || vInicio)() + (E.modal && E.vista !== 'fotos' && E.vista !== 'noche' ? vModal() : '') +
      (E.calcAbierta && (E.vista === 'recetas' || E.vista === 'cocina') ? vCalc() : '') + (E.temp && (E.vista !== 'cocina' || E.temp.fin <= ahoraMs()) ? vTemp() : '');
    // Si solo ha cambiado la hora, no se toca la página. Si hay que repintar, cada lista se queda por donde iba.
    var sinHora = h.replace(/(js-hora"[^>]*>)[\d:]+/g, '$1').replace(/<span class="sync[\s\S]*?<\/span>/g, '').replace(/(id="temp-resta">)[\d:]+/, '$1');
    if (sinHora === E.html && app.firstChild && !app.querySelector('.cargando')) {
      actualizarHoras();
      var sy = app.querySelector('.sync');
      if (sy) sy.outerHTML = estadoSync();
    } else {
      var lugar = E.vista + '|' + (E.vista === 'cocina' ? E.recetaFila : E.vista === 'dia' ? E.diaSel : E.vista === 'calendario' ? E.semana + '/' + E.conPasados : '');
      var mismo = lugar === E.lugar, sitios = mismo ? leerScroll(app) : null, escrito = mismo ? leerCampos(app) : null, y = window.pageYOffset || 0;
      app.innerHTML = h;
      E.html = sinHora;
      if (mismo) { ponerScroll(app, sitios); ponerCampos(app, escrito); if (y && window.pageYOffset !== y) window.scrollTo(0, y); }
      E.lugar = lugar;
    }
    if (E.enfocar && $('nuevo-producto')) { E.enfocar = false; try { $('nuevo-producto').focus(); } catch (e) { } }
  }

  function actualizarHoras() {
    var t = horaTexto(), l = document.querySelectorAll ? document.querySelectorAll('.js-hora') : [];
    for (var i = 0; i < l.length; i++) l[i].innerHTML = t;
  }

  function aviso(txt, deshacer) {
    var a = $('aviso');
    if (!a) return;
    E.deshacer = deshacer || null;
    a.innerHTML = '<span>' + esc(txt) + '</span>' + (deshacer ? '<button type="button" class="aviso-b" data-accion="deshacer">Deshacer</button>' : '');
    a.className = 'aviso visible' + (deshacer ? ' con-boton' : '');
    clearTimeout(aviso.t);
    aviso.t = setTimeout(function () { a.className = 'aviso'; E.deshacer = null; }, deshacer ? 6000 : 3500);
  }

  // En el iPhone, tocar un botón no quita el foco del campo, y con el foco puesto la pantalla no se repinta.
  function soltarCampo() {
    var a = document.activeElement;
    if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) { try { a.blur(); } catch (e) { } }
  }
  function ir(v) {
    soltarCampo();
    if (v === 'fotos') { E.fotoCambio = ahoraMs(); if (!E.fotoActual) siguienteFoto(); }
    if (v !== 'noche') E.nocheManual = false;
    if ((v === 'calendario' || v === 'agenda' || v === 'abuelos') && E.vista !== 'calendario' && E.vista !== 'dia') { E.semana = 0; E.conPasados = false; }
    E.modal = null;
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
      if (!c) return;
      if (c.Estado === 'Comprado') cambiarEstado('Compra', c, 'Pendiente');
      else {
        cambiarEstado('Compra', c, 'Comprado');
      }
    } else if (a === 'tarea') {
      var t = buscarFila('tareas', fila);
      if (!t) return;
      if (t.Estado === 'Hecha') cambiarEstado('Tareas', t, 'Pendiente');
      else {
        cambiarEstado('Tareas', t, 'Hecha');
      }
    } else if (a === 'deshacer') {
      var fn = E.deshacer;
      E.deshacer = null;
      $('aviso').className = 'aviso';
      if (fn) fn();
    } else if (a === 'anadir-compra') {
      var inp = $('nuevo-producto'), sel = $('nueva-cat'), p = limpiar(inp && inp.value);
      if (!p) { if (inp) inp.focus(); return; }
      var info = infoProducto(p), cat = E.catTocada && sel ? sel.value : categoriaDe(p);
      inp.value = '';
      inp.blur();
      if (sel) sel.value = 'Otros';
      E.catTocada = false;
      if ($('sugerencias')) $('sugerencias').innerHTML = '';
      anadirProducto(info ? info.p : p, cat);
    } else if (a === 'habitual' || a === 'sugerencia') {
      var campo = $('nuevo-producto');
      if (campo) { campo.value = ''; campo.blur(); }
      if ($('nueva-cat')) $('nueva-cat').value = 'Otros';
      E.catTocada = false;
      if ($('sugerencias')) $('sugerencias').innerHTML = '';
      anadirProducto(el.getAttribute('data-p'), categoriaDe(el.getAttribute('data-p')));
    } else if (a === 'duerme') {
      if (!puenteNuevo()) { aviso('Para apuntarlo desde aquí hay que actualizar el puente'); return; }
      E.modal = { fecha: el.getAttribute('data-fecha') }; pintar();
    } else if (a === 'vienen') {
      if (!puenteNuevo()) { aviso('Para apuntarlo desde aquí hay que actualizar el puente'); return; }
      E.modal = { fecha: el.getAttribute('data-fecha'), tipo: 'vienen' }; pintar();
    } else if (a === 'poner-vienen') {
      var fv = E.modal && E.modal.fecha, vv = el.getAttribute('data-valor');
      E.modal = null;
      if (fv) escribirDia('Abuelos', fv, { 'Vienen': vv }, vv ? 'Vienen ' + vv : 'Sin abuelos ese día');
      else pintar();
    } else if (a === 'poner-duerme') {
      var fd = E.modal && E.modal.fecha, v = el.getAttribute('data-valor');
      E.modal = null;
      if (fd) escribirDia('Abuelos', fd, { 'Duerme': v }, v ? v + ' duerme esa noche' : 'Quitado');
      else pintar();
    } else if (a === 'temp') {
      desbloquearAudio();
      var rT = buscarFila('recetas', E.recetaFila);
      E.temp = { fin: ahoraMs() + (+el.getAttribute('data-s')) * 1000, s: +el.getAttribute('data-s'), t: el.getAttribute('data-t'), r: rT ? rT.Nombre : '', p: E.paso + 1 };
      guardarTemp(); pintar();
    } else if (a === 'temp-mas') {
      desbloquearAudio();
      if (E.temp) { E.temp.fin = Math.max(E.temp.fin, ahoraMs()) + 60000; E.temp.sonando = 0; guardarTemp(); pintar(); }
    } else if (a === 'temp-parar') {
      E.temp = null; guardarTemp(); pintar();
    } else if (a === 'abrir-calc') {
      E.calcAbierta = true; pintar();
    } else if (a === 'cerrar-calc') {
      E.calcAbierta = false; pintar();
    } else if (a === 'calc') {
      pulsarCalc(el.getAttribute('data-valor'));
    } else if (a === 'cerrar-modal') {
      E.modal = null; pintar();
    } else if (a === 'nada') {
      return;
    } else if (a === 'dia') {
      E.diaSel = el.getAttribute('data-fecha'); ir('dia');
    } else if (a === 'dia-turno' || a === 'dia-vienen' || a === 'dia-duerme' || a === 'dia-ofi') {
      var val = el.getAttribute('data-valor');
      if (a === 'dia-ofi') { var dj = fecha(E.diaSel); escribirDia('Trabajo ' + OFI, E.diaSel, { 'Tipo': val }, val ? OFI + ': ' + val.toLowerCase() : (dj && esFinde(dj) ? 'Quitado' : OFI + ': oficina')); return; }
      if (a === 'dia-turno') escribirDia('Turnos', E.diaSel, valoresTurno(E.diaSel, val), val ? 'Turno: ' + val : 'Turno quitado');
      else if (a === 'dia-vienen') escribirDia('Abuelos', E.diaSel, { 'Vienen': val }, val ? 'Vienen ' + val : 'Sin abuelos ese día');
      else escribirDia('Abuelos', E.diaSel, { 'Duerme': val }, val ? val + ' duerme esa noche' : 'Nadie duerme');
    } else if (a === 'anadir-evento') {
      var tit = limpiar($('ev-titulo').value), hora = limpiar($('ev-hora').value), quien2 = $('ev-quien').value;
      if (!tit) { $('ev-titulo').focus(); return; }
      if (/^\d{1,2}:?$/.test(hora)) hora = hora.replace(':', '') + ':00';
      if (hora && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(hora)) { aviso('Escribe la hora como 17:30, o déjala vacía'); return; }
      if (hora.length === 4) hora = '0' + hora;
      $('ev-titulo').value = ''; $('ev-hora').value = ''; $('ev-quien').value = 'Todos'; E.horaPrev = '';
      $('ev-titulo').blur(); $('ev-hora').blur();
      var vals = { 'Fecha': E.diaSel, 'Hora inicio': hora, 'Título': mayus(tit), 'Quién': quien2, 'Repetir': 'No', 'Estado': 'Activo' };
      var temp = {}; for (var kk in vals) temp[kk] = vals[kk];
      nuevaFila('Calendario', vals, temp, 'Evento añadido');
    } else if (a === 'quitar-evento') {
      quitarEvento(fila);
    } else if (a === 'tema') {
      guardar('dc_tema', el.getAttribute('data-valor')); pintar();
    } else if (a === 'anadir-tarea') {
      var it = $('nueva-tarea'), tx = limpiar(it && it.value);
      if (!tx) { if (it) it.focus(); return; }
      var para = $('nueva-para').value, urg = $('nueva-urgente').checked;
      it.value = '';
      $('nueva-urgente').checked = false;
      it.blur();
      nuevaFila('Tareas', { 'Tarea': mayus(tx), 'Para': para, 'Prioridad': urg ? 'Alta' : 'Normal', 'Estado': 'Pendiente' },
        { Tarea: mayus(tx), Para: para, Prioridad: urg ? 'Alta' : 'Normal', Estado: 'Pendiente' }, 'Tarea añadida');
    } else if (a === 'semanas') {
      var paso = +el.getAttribute('data-valor');
      var hayPasados = entre(lunes(hoy()), hoy()) > 0;
      if (paso === 0) { E.semana = 0; E.conPasados = false; }
      // En el móvil, el primer «Anteriores» enseña los días que ya pasaron de esta semana.
      else if (paso === -1 && modo() !== 'marco' && !E.semana && !E.conPasados && hayPasados) E.conPasados = true;
      else { E.semana = (E.semana || 0) + paso; E.conPasados = E.semana === 0 && paso === 1; }
      pintar();
      try { window.scrollTo(0, 0); } catch (e) { }
    } else if (a === 'ver-comprados') {
      E.verComprados = !E.verComprados; pintar();
    } else if (a === 'ver-hechas') {
      E.verHechas = !E.verHechas; pintar();
    } else if (a === 'receta') {
      E.recetaFila = +fila;
      var rAb = buscarFila('recetas', +fila), av = rAb ? avanceDe(rAb) : null;
      E.paso = av ? av.p : 0; E.ingredientes = av ? av.i || {} : {}; E.pesoReparto = av ? av.w || '' : '';
      ir('cocina');
    } else if (a === 'ing-compra') {
      var rC = buscarFila('recetas', E.recetaFila), lC = rC ? lineas(rC.Ingredientes).map(sinGuion) : [], xC = lC[+el.getAttribute('data-i')];
      if (xC) { var nC = partesIng(xC).nombre; anadirProducto(nC, categoriaDe(nC)); }
    } else if (a === 'reiniciar-receta') {
      E.paso = 0; E.ingredientes = {}; E.pesoReparto = ''; borrarAvance(E.recetaFila); pintar();
    } else if (a === 'fav') {
      favorita(+fila);
    } else if (a === 'archivar') {
      archivarReceta();
    } else if (a === 'filtro-rec') {
      var fr = E.filtroRec, ft = el.getAttribute('data-tipo'), fvv = el.getAttribute('data-valor');
      if (ft === 'todas') E.filtroRec = { buscar: fr.buscar };
      else if (ft === 'fav') fr.fav = !fr.fav;
      else fr[ft] = fr[ft] === fvv ? '' : fvv;
      pintar();
    } else if (a === 'ing') {
      var i = el.getAttribute('data-i'); E.ingredientes[i] = !E.ingredientes[i]; guardarAvance(); pintar();
    } else if (a === 'paso-ant') {
      if (E.paso > 0) { E.paso--; guardarAvance(); pintar(); }
    } else if (a === 'paso-sig') {
      var r = buscarFila('recetas', E.recetaFila), n = r ? lineas(r.Pasos).length : 0;
      if (E.paso < n - 1) { E.paso++; guardarAvance(); pintar(); }
      else { borrarAvance(E.recetaFila); aviso('¡Receta terminada!'); ir('recetas'); }
    } else if (a === 'quien') {
      guardar('dc_quien', el.getAttribute('data-valor'));
      pintar();
    } else if (a === 'guardar-alta') {
      var cl = limpiar($('alta-clave').value);
      if (!cl) { aviso('Escribe la clave'); return; }
      guardar('dc_clave', cl);
      E.claveRecien = true;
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
        if (dAc) { if (!/^(LABEL|INPUT|SELECT|TEXTAREA|OPTION)$/.test(ev.target.tagName) && dAc !== 'nada') soltarCampo(); accion(dAc, t); return; }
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
    if (!E.datos || !leer('dc_clave')) return;
    if (E.cola.length && ahoraMs() - (E.intentoCola || 0) > 30000) vaciarCola();
    if (modo() !== 'marco') return;
    var quieto = ahoraMs() - E.ultimoToque;
    if (E.temp && E.temp.sonando && ahoraMs() - E.temp.sonando > 30 * 60000) { E.temp = null; guardarTemp(); pintar(); }
    if (E.temp || (E.vista === 'cocina' && quieto < OLVIDADA) || (E.vista === 'ajustes' && quieto < 10 * 60000)) return;
    var noche = esNoche();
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
    if (p.quien) guardar('dc_quien', p.quien);
    if (p.clave) { guardar('dc_clave', p.clave); E.claveRecien = true; }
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
      if (E.vista === 'cocina' || E.temp || E.cola.length || (act && /^(INPUT|SELECT|TEXTAREA)$/.test(act.tagName))) return;
      window.location.replace(window.location.pathname + '?v=' + encodeURIComponent(v));
    };
    x.send();
  }

  function iniciar() {
    leerHash();
    E.cola = leerCola();
    try { var tg = JSON.parse(leer('dc_temp') || 'null'); if (tg && tg.fin > ahoraMs() - 3 * 60000) E.temp = tg; } catch (e) { }
    // Arranca con los últimos datos guardados en este aparato, por si aún no hay conexión.
    try {
      var guardados = window.localStorage.getItem('dc_datos'), hora = +window.localStorage.getItem('dc_datos_hora');
      if (guardados && leer('dc_clave')) { E.datos = JSON.parse(guardados); leerNombres(); E.ultimaCarga = hora ? new Date(hora) : null; aplicarCola(); prepararFotos(); }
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
      else if (id === 'ev-titulo' || id === 'ev-hora') accion('anadir-evento', ev.target);
    }, false);
    document.addEventListener('input', function (ev) {
      if (ev.target && ev.target.id === 'nuevo-producto') sugerir(ev.target);
      if (ev.target && ev.target.id === 'buscar-receta') {
        E.filtroRec.buscar = ev.target.value;
        var lr = $('lista-recetas');
        if (lr) lr.innerHTML = listaRecetas();
        E.html = null;
      }
      if (ev.target && ev.target.id === 'paso-peso') {
        E.pesoReparto = ev.target.value;
        guardarAvance();
        var res = $('reparto-res');
        if (res) res.innerHTML = textoReparto(ev.target.getAttribute('data-pcts').split('|'));
      }
      if (ev.target && ev.target.id === 'ev-hora') {
        var el = ev.target, v = el.value, borrando = v.length < (E.horaPrev || '').length;
        if (!borrando) { v = formatoHora(v); if (v !== el.value) el.value = v; }
        E.horaPrev = el.value;
      }
    }, false);
    document.addEventListener('change', function (ev) {
      if (ev.target && ev.target.id === 'nueva-cat') E.catTocada = true;
    }, false);
    document.addEventListener('focusout', function () { setTimeout(function () { if (E.pendiente) pintar(); }, 400); }, false);
    try {
      var mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
      if (mq && mq.addListener) mq.addListener(function () { pintar(); });
    } catch (e) { }
    // Atajos del icono de la app: ?ir=compra&anadir=1
    var q = String(window.location.search || '');
    var mIr = /[?&]ir=([a-z]+)/.exec(q);
    if (mIr && VISTAS[mIr[1]]) E.vista = mIr[1];
    if (/[?&]anadir=1/.test(q)) E.enfocar = true;
    document.addEventListener('visibilitychange', function () { if (!document.hidden) cargar(); }, false);
    var ancho = modo();
    window.addEventListener('resize', function () { if (modo() !== ancho) { ancho = modo(); pintar(); } }, false);

    pintar();
    cargar();
    setInterval(tick, 10000);
    setInterval(cargar, CADA_DATOS);
    setInterval(buscarVersion, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) buscarVersion(); }, false);
    window.addEventListener('online', function () { vaciarCola(); cargar(); buscarVersion(); }, false);
    setInterval(segundo, 1000);
    setInterval(function () { if (E.datos) cargarTiempo(); }, CADA_TIEMPO);
  }

  // Copia de la web en el móvil para que abra sin cobertura. El navegador del marco es demasiado antiguo y no lo usa.
  if ('serviceWorker' in navigator && window.Cache && Cache.prototype.addAll) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js')['catch'](function () { }); }, false);
  }

  iniciar();
})();
