// Dashboard Casa - Puente
// Lee y escribe en la hoja "Dashboard Casa - Datos" para la web del marco y los móviles. Versión 5.
// Los nombres de la familia no están aquí: se leen de la pestaña Listas.
// Todas las peticiones llevan la clave guardada en Propiedades del script (CLAVE).

var HOJA_ID = '1Wl00Z3r2i3W08eU_UQOllHnjiGICQYqSEyM13Zag0dU';
var ZONA = 'Europe/Madrid';
var FIJAS = ['Calendario', 'Compra', 'Tareas', 'Recetas', 'Turnos', 'Abuelos']; // y la que empieza por «Trabajo »
var FINALES = ['Comprado', 'Hecha', 'Cancelado', 'Archivada'];
var ESTADOS = ['Pendiente', 'Comprado', 'Hecha', 'Activo', 'Cancelado', 'Activa', 'Archivada'];
var DIAS_FINALES = 3; // días que se siguen enviando lo comprado o hecho (para deshacer)
var DIAS_PASADOS = 35; // días pasados del calendario, turnos y abuelos que se envían (para ver semanas anteriores)
var VERSION_PUENTE = 5;
// Celdas sueltas que la web puede cambiar (pestaña → columna → valores permitidos).
var CAMPOS = { 'Recetas': { 'Favorita': ['Sí', 'No'] } };

// ---------- Pestañas y valores permitidos ----------

function esTrabajo(n) { return /^Trabajo /.test(n); }
function porDia(n) { return n === 'Turnos' || n === 'Abuelos' || esTrabajo(n); } // una fila por fecha
function pestanas(ss) {
  return FIJAS.concat(ss.getSheets().map(function (s) { return s.getName(); }).filter(esTrabajo));
}
// Valores de una columna de Listas, buscada por el principio de su cabecera.
function valoresDe(ss, cabecera) {
  var v = ss.getSheetByName('Listas').getDataRange().getDisplayValues(), c = -1, r = [];
  for (var j = 0; j < v[0].length; j++) if (c < 0 && v[0][j].indexOf(cabecera) === 0) c = j;
  if (c < 0) throw new Error('Falta en Listas: ' + cabecera);
  for (var i = 1; i < v.length; i++) if (v[i][c]) r.push(v[i][c]);
  return r;
}
var COLUMNAS_DIA = { 'Turno': 'Turno', 'Vienen': 'Vienen', 'Duerme': 'Duerme', 'Tipo': 'Trabajo ', 'Notas': null };

// ---------- Entrada ----------

function doGet(e) {
  var p = (e && e.parameter) || {};
  var cb = p.callback;
  try {
    comprobarClave(p.clave);
    if (p.accion === 'foto') return salida(foto(p.id), cb);
    if (p.accion === 'escribir') return salida(escribir(JSON.parse(p.datos), p.quien), cb);
    return salida(leerTodo(), cb);
  } catch (err) {
    return salida({ error: String(err && err.message || err) }, cb);
  }
}

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    comprobarClave(d.clave);
    if (d.accion === 'leer') return salida(leerTodo());
    if (d.accion === 'foto') return salida(foto(d.id));
    return salida(escribir(d, d.quien));
  } catch (err) {
    return salida({ error: String(err && err.message || err) });
  }
}

function salida(obj, cb) {
  var texto = JSON.stringify(obj);
  if (cb && /^[A-Za-z0-9_$.]+$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + texto + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(texto).setMimeType(ContentService.MimeType.JSON);
}

function comprobarClave(clave) {
  var buena = PropertiesService.getScriptProperties().getProperty('CLAVE');
  if (!buena || clave !== buena) throw new Error('Clave incorrecta');
}

// ---------- Lectura ----------

function leerTodo() {
  var ss = SpreadsheetApp.openById(HOJA_ID);
  var hoy = fechaHoy();
  var res = {
    ahora: Utilities.formatDate(new Date(), ZONA, 'dd/MM/yyyy HH:mm'),
    config: leerConfig(ss)
  };
  var hojas = pestanas(ss);
  for (var i = 0; i < hojas.length; i++) res[clavePestana(hojas[i])] = leerPestana(ss, hojas[i], hoy);
  res.fotos = listarFotos(res.config['Carpeta de fotos (ID)']);
  res.productos = productos(ss, hoy);
  res.version = VERSION_PUENTE;
  return res;
}

function clavePestana(n) {
  return n.toLowerCase().replace(/ /g, '_'); // «Trabajo Ana» → trabajo_ana
}

function leerConfig(ss) {
  var v = ss.getSheetByName('Config').getDataRange().getDisplayValues();
  var c = {};
  for (var i = 1; i < v.length; i++) if (v[i][0]) c[v[i][0]] = v[i][1];
  return c;
}

function leerPestana(ss, nombre, hoy) {
  var sh = ss.getSheetByName(nombre);
  if (!sh) return [];
  var rango = sh.getDataRange();
  var v = rango.getDisplayValues(), crudo = rango.getValues();
  var cab = v[0];
  var cCierre = cab.indexOf('Comprado el') >= 0 ? cab.indexOf('Comprado el') : cab.indexOf('Hecha el');
  var filas = [];
  for (var i = 1; i < v.length; i++) {
    if (!v[i][0]) continue;
    var o = { fila: i + 1 };
    for (var j = 0; j < cab.length; j++) if (cab[j]) o[cab[j]] = v[i][j];
    if (cCierre >= 0 && crudo[i][cCierre] instanceof Date) o._cierre = crudo[i][cCierre].getTime();
    if (seEnvia(nombre, o, hoy)) filas.push(o);
  }
  return filas;
}

function seEnvia(nombre, o, hoy) {
  var estado = o['Estado'];
  if (FINALES.indexOf(estado) >= 0 || estado === 'Cancelado') {
    var cierre = o['Comprado el'] || o['Hecha el'];
    if ((nombre === 'Compra' || nombre === 'Tareas') && cierre) {
      var f = leerFecha(cierre);
      return f && (hoy - f) / 86400000 <= DIAS_FINALES;
    }
    return false;
  }
  if (nombre === 'Calendario' || porDia(nombre)) {
    var fin = leerFecha(o['Hasta'] || o['Fecha']);
    if (fin && (hoy - fin) / 86400000 > DIAS_PASADOS) return false;
  }
  return true;
}

function listarFotos(carpetaId) {
  if (!carpetaId) return [];
  var ids = [];
  var it = DriveApp.getFolderById(carpetaId).getFiles();
  while (it.hasNext() && ids.length < 60) {
    var f = it.next();
    if (f.getMimeType().indexOf('image/') === 0) ids.push(f.getId());
  }
  return ids;
}

function foto(id) {
  var carpeta = leerConfig(SpreadsheetApp.openById(HOJA_ID))['Carpeta de fotos (ID)'];
  var archivo = DriveApp.getFileById(id);
  var padres = archivo.getParents();
  var dentro = false;
  while (padres.hasNext()) if (padres.next().getId() === carpeta) dentro = true;
  if (!dentro) throw new Error('Foto fuera de la carpeta');
  var auth = { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true };
  var blob = null;
  try {
    var meta = JSON.parse(UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id + '?fields=thumbnailLink', auth).getContentText());
    if (meta.thumbnailLink) {
      var r = UrlFetchApp.fetch(meta.thumbnailLink.replace(/=s\d+$/, '=s1280'), auth);
      if (r.getResponseCode() === 200) blob = r.getBlob();
    }
  } catch (e) { blob = null; }
  if (!blob) blob = archivo.getBlob();
  return { tipo: blob.getContentType(), datos: Utilities.base64Encode(blob.getBytes()) };
}

// ---------- Escritura ----------

function escribir(d, quien) {
  var ss = SpreadsheetApp.openById(HOJA_ID);
  if (pestanas(ss).indexOf(d.hoja) < 0) throw new Error('Pestaña no permitida');
  if (quien && valoresDe(ss, 'Añadido por').indexOf(quien) < 0) throw new Error('Persona desconocida');
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = ss.getSheetByName(d.hoja);
    var cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var col = function (n) {
      var i = cab.indexOf(n);
      if (i < 0) throw new Error('Falta la columna ' + n);
      return i + 1;
    };

    if (d.tipo === 'estado') {
      var fila = Number(d.fila);
      if (!(fila > 1)) throw new Error('Fila no válida');
      if (ESTADOS.indexOf(d.estado) < 0) throw new Error('Estado no válido');
      if (d.a !== undefined && sh.getRange(fila, 1).getDisplayValue() !== String(d.a)) {
        throw new Error('La fila ha cambiado; vuelve a cargar');
      }
      sh.getRange(fila, col('Estado')).setValue(d.estado);
      var cierre = d.hoja === 'Compra' ? 'Comprado el' : (d.hoja === 'Tareas' ? 'Hecha el' : null);
      if (cierre) sh.getRange(fila, col(cierre)).setValue(FINALES.indexOf(d.estado) >= 0 ? new Date() : ''); // con hora: la web enseña lo tachado 2 horas
      return { ok: true };
    }

    if (d.tipo === 'dia') return escribirDia(ss, sh, cab, col, d, quien);

    if (d.tipo === 'campo') {
      var permitidos = CAMPOS[d.hoja] && CAMPOS[d.hoja][d.columna];
      if (!permitidos) throw new Error('Columna no permitida');
      if (permitidos.indexOf(d.valor) < 0) throw new Error('Valor no válido');
      var fc = Number(d.fila);
      if (!(fc > 1)) throw new Error('Fila no válida');
      if (d.a !== undefined && sh.getRange(fc, 1).getDisplayValue() !== String(d.a)) throw new Error('La fila ha cambiado; vuelve a cargar');
      sh.getRange(fc, col(d.columna)).setValue(d.valor);
      return { ok: true };
    }

    if (d.tipo === 'nueva') {
      var vals = d.valores || {};
      var nueva = primeraVacia(sh);
      vals['Añadido por'] = quien || 'Pantalla';
      vals['Alta'] = textoHoy();
      for (var k in vals) {
        if (vals.hasOwnProperty(k) && vals[k] !== '' && vals[k] !== null) sh.getRange(nueva, col(k)).setValue(vals[k]);
      }
      return { ok: true, fila: nueva };
    }

    throw new Error('Tipo de escritura desconocido');
  } finally {
    lock.releaseLock();
  }
}

// Turno, abuelos o quién duerme de un día: cambia la fila activa de esa fecha o crea una.
function escribirDia(ss, sh, cab, col, d, quien) {
  if (!porDia(d.hoja)) throw new Error('Pestaña no permitida');
  var f = String(d.fecha || '');
  if (!leerFecha(f)) throw new Error('Fecha no válida');
  var vals = d.valores || {};
  for (var k in vals) {
    if (!vals.hasOwnProperty(k)) continue;
    if (!COLUMNAS_DIA.hasOwnProperty(k)) throw new Error('Columna no permitida: ' + k);
    if (COLUMNAS_DIA[k] && vals[k] && valoresDe(ss, COLUMNAS_DIA[k]).indexOf(vals[k]) < 0) throw new Error('Valor no válido: ' + vals[k]);
  }
  var datos = sh.getDataRange().getDisplayValues();
  var cF = cab.indexOf('Fecha'), cE = cab.indexOf('Estado'), fila = 0;
  for (var i = 1; i < datos.length; i++) if (datos[i][cF] === f && datos[i][cE] !== 'Cancelado') fila = i + 1;
  if (!fila) {
    var algo = false;
    for (var a in vals) if (vals.hasOwnProperty(a) && vals[a]) algo = true;
    if (!algo) return { ok: true };
    fila = primeraVacia(sh);
    sh.getRange(fila, col('Fecha')).setValue(f);
    sh.getRange(fila, col('Estado')).setValue('Activo');
    sh.getRange(fila, col('Añadido por')).setValue(quien || 'Pantalla');
    sh.getRange(fila, col('Alta')).setValue(textoHoy());
  }
  for (var c in vals) if (vals.hasOwnProperty(c)) sh.getRange(fila, col(c)).setValue(vals[c] || '');
  var r = sh.getRange(fila, 1, 1, cab.length).getDisplayValues()[0];
  var vacia = d.hoja === 'Turnos' ? !r[cab.indexOf('Turno')] : esTrabajo(d.hoja) ? !r[cab.indexOf('Tipo')] : (!r[cab.indexOf('Vienen')] && !r[cab.indexOf('Duerme')]);
  if (vacia) sh.getRange(fila, col('Estado')).setValue('Cancelado');
  return { ok: true, fila: fila };
}

// Productos comprados alguna vez, con su categoría y cuántas veces se han apuntado en los últimos 60 días.
function productos(ss, hoy) {
  var v = ss.getSheetByName('Compra').getDataRange().getDisplayValues();
  var cab = v[0], cP = cab.indexOf('Producto'), cC = cab.indexOf('Categoría'), cA = cab.indexOf('Alta');
  var mapa = {}, lista = [];
  for (var i = 1; i < v.length; i++) {
    var p = String(v[i][cP] || '').replace(/^\s+|\s+$/g, '');
    if (!p) continue;
    var k = p.toLowerCase();
    if (!mapa[k]) { mapa[k] = { p: p, c: v[i][cC] || 'Otros', n: 0, t: 0 }; lista.push(mapa[k]); }
    var m = mapa[k], alta = leerFecha(v[i][cA]);
    m.p = p;
    if (v[i][cC]) m.c = v[i][cC];
    m.t++;
    if (alta && (hoy - alta) / 86400000 <= 60) m.n++;
  }
  lista.sort(function (a, b) { return (b.n - a.n) || (b.t - a.t); });
  return lista.slice(0, 300);
}

// Primera fila vacía mirando la columna A (nunca appendRow: rompe formato y desplegables).
// Si la pestaña se queda sin filas, añade 200 con el formato y los desplegables de la fila 2.
function primeraVacia(sh) {
  var ultima = sh.getLastRow(), fila = ultima + 1;
  if (ultima < 2) fila = 2;
  else {
    var a = sh.getRange(2, 1, ultima - 1, 1).getDisplayValues();
    for (var i = 0; i < a.length; i++) if (!a[i][0]) { fila = i + 2; break; }
  }
  var max = sh.getMaxRows();
  if (fila > max) {
    sh.insertRowsAfter(max, 200);
    var ancho = sh.getMaxColumns();
    var modelo = sh.getRange(2, 1, 1, ancho), nuevas = sh.getRange(max + 1, 1, 200, ancho);
    modelo.copyTo(nuevas, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    modelo.copyTo(nuevas, SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
    modelo.copyTo(nuevas, SpreadsheetApp.CopyPasteType.PASTE_CONDITIONAL_FORMATTING, false);
  }
  return fila;
}

// ---------- Fechas ----------

function textoHoy() {
  return Utilities.formatDate(new Date(), ZONA, 'dd/MM/yyyy');
}

function fechaHoy() {
  return leerFecha(textoHoy());
}

function leerFecha(t) {
  var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(t || ''));
  return m ? Date.UTC(+m[3], +m[2] - 1, +m[1]) : null;
}

// ---------- Para ejecutar desde el editor ----------

// Crea la clave la primera vez y la muestra en el registro de ejecución.
function crearClave() {
  var props = PropertiesService.getScriptProperties();
  var c = props.getProperty('CLAVE');
  if (!c) {
    c = Utilities.getUuid().replace(/-/g, '').slice(0, 20);
    props.setProperty('CLAVE', c);
  }
  Logger.log('Clave del puente: ' + c);
}

// Comprueba que la lectura funciona y muestra cuántas filas hay en cada pestaña.
function probar() {
  var r = leerTodo();
  var hojas = pestanas(SpreadsheetApp.openById(HOJA_ID));
  for (var i = 0; i < hojas.length; i++) Logger.log(hojas[i] + ': ' + r[clavePestana(hojas[i])].length + ' filas');
  Logger.log('Fotos: ' + r.fotos.length);
}
