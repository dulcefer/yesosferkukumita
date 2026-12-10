// Requiere config.js cargado antes que este archivo (ver index.html).
if (typeof CONFIG === 'undefined') { throw new Error('Falta config.js: debe cargarse antes que app.js.'); }

// ============================================================
// YESOS FER KUKÚMITA — app.js
// JavaScript extraído y organizado desde index.html.
// Incluye:
//   - cargarCatalogo()  : fetch dinámico desde Google Sheets CSV
//   - Drawer lateral
//   - Modales (Producto, QR, Bazar, Uber, Tienda)
//   - Sistema de Favoritos y Carrito
//   - Filtros de productos
//   - Paginación
//   - Compartir (WhatsApp, Facebook, Instagram)
//   - Modo Oscuro, Píldoras, Carruseles, etc.
// ============================================================

// ── Helper: ejecuta fn cuando el DOM esté listo (funciona aunque DOMContentLoaded ya disparó) ──
function _ready(fn) {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', fn);
    } else {
        fn();
    }
}

// ── DATOS DE VIDEOS POR RED SOCIAL ──
// Reemplaza los IDs de YouTube/URLs con los tuyos reales
var _videosRedes = {
    youtube: [
        // Formato: { tipo: 'youtube', id: 'VIDEO_ID', titulo: 'Título' }
        { tipo: 'youtube', id: 'dQw4w9WgXcQ', titulo: 'Video de YouTube 1' },
        { tipo: 'youtube', id: 'dQw4w9WgXcQ', titulo: 'Video de YouTube 2' },
        { tipo: 'youtube', id: 'dQw4w9WgXcQ', titulo: 'Video de YouTube 3' },
        { tipo: 'youtube', id: 'dQw4w9WgXcQ', titulo: 'Video de YouTube 4' },
        { tipo: 'youtube', id: 'dQw4w9WgXcQ', titulo: 'Video de YouTube 5' },
        { tipo: 'youtube', id: 'dQw4w9WgXcQ', titulo: 'Video de YouTube 6' }
    ],
    facebook: [
        // Formato: { tipo: 'facebook', url: 'URL_DEL_VIDEO', titulo: 'Título' }
        // Para videos de Facebook usa la URL completa del video público
        // Ejemplo: { tipo: 'facebook', url: 'https://www.facebook.com/velaskukumita/videos/123456789', titulo: 'Video FB 1' }
    ],
    instagram: [
        // Formato: { tipo: 'instagram', url: 'URL_DEL_REEL', titulo: 'Título' }
        // Ejemplo: { tipo: 'instagram', url: 'https://www.instagram.com/p/CODIGO/', titulo: 'Reel 1' }
    ],
    tiktok: [
        // Formato: { tipo: 'tiktok', url: 'URL_DEL_VIDEO', titulo: 'Título' }
        // Ejemplo: { tipo: 'tiktok', url: 'https://www.tiktok.com/@velaskukumita/video/123456', titulo: 'TikTok 1' }
    ]
};

var _redActiva = null;

function filtrarVideosRed(red) {
    // Si ya está activa la misma red, colapsar
    if (_redActiva === red) {
        _redActiva = null;
        document.getElementById('panelVideosRedes').style.display = 'none';
        _resetBotonesRed();
        detenerTodosLosVideos();
        return;
    }
    _redActiva = red;
    detenerTodosLosVideos();
    _resetBotonesRed();

    // Marcar botón activo con borde más fuerte
    var ids = { youtube:'btnRedYT', facebook:'btnRedFB', instagram:'btnRedIG', tiktok:'btnRedTT' };
    var btn = document.getElementById(ids[red]);
    if (btn) btn.style.boxShadow = '0 0 0 3px rgba(0,0,0,0.18)';

    var videos = (_videosRedes[red] || []).slice(0, 6);
    var grid = document.getElementById('gridVideosRedes');
    grid.innerHTML = '';

    if (videos.length === 0) {
        grid.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:28px; color:#aaa; font-size:0.9rem;">Próximamente agregaremos videos de esta red social. 🎬</div>';
    } else {
        videos.forEach(function(v, i) {
            var celda = document.createElement('div');
            celda.style.cssText = 'border-radius:10px; overflow:hidden; background:#111; position:relative; aspect-ratio:16/9;';

            if (v.tipo === 'youtube') {
                // Thumbnail clicable → carga iframe solo al hacer clic
                celda.innerHTML =
                    '<div class="video-thumb-wrap" data-videoidx="' + i + '" style="width:100%;height:100%;cursor:pointer;position:relative;" onclick="cargarVideoInline(this,' + JSON.stringify(v).replace(/"/g,'&quot;') + ')">' +
                    '<img src="https://img.youtube.com/vi/' + v.id + '/hqdefault.jpg" style="width:100%;height:100%;object-fit:cover;display:block;" loading="lazy">' +
                    '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.28);">' +
                    '<div style="width:52px;height:52px;background:rgba(255,0,0,0.88);border-radius:50%;display:flex;align-items:center;justify-content:center;">' +
                    '<svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg></div></div>' +
                    (v.titulo ? '<div style="position:absolute;bottom:0;left:0;right:0;background:linear-gradient(transparent,rgba(0,0,0,0.7));color:white;font-size:0.7rem;padding:14px 8px 6px;font-weight:600;">' + v.titulo + '</div>' : '') +
                    '</div>';
            } else {
                // Facebook / Instagram / TikTok — placeholder con botón abrir en nueva pestaña
                celda.style.cssText += 'display:flex;flex-direction:column;align-items:center;justify-content:center;background:#1a1a2e;';
                var iconos = { facebook:'🎬', instagram:'🎞️', tiktok:'🎵' };
                celda.innerHTML =
                    '<div style="font-size:2rem;margin-bottom:8px;">' + (iconos[v.tipo]||'▶️') + '</div>' +
                    '<div style="color:#ccc;font-size:0.75rem;text-align:center;padding:0 8px;margin-bottom:10px;">' + (v.titulo || 'Ver video') + '</div>' +
                    '<a href="' + v.url + '" target="_blank" style="background:rgba(255,255,255,0.15);color:white;border:1.5px solid rgba(255,255,255,0.3);border-radius:20px;padding:7px 16px;font-size:0.78rem;font-weight:700;text-decoration:none;font-family:inherit;">Ver video ↗</a>';
            }
            grid.appendChild(celda);
        });
    }

    document.getElementById('panelVideosRedes').style.display = 'block';
}

function cargarVideoInline(wrap, v) {
    // Detener todos los otros iframes activos
    detenerTodosLosVideos();
    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube.com/embed/' + v.id + '?autoplay=1&rel=0';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:none;';
    iframe.setAttribute('allowfullscreen','');
    wrap.parentElement.innerHTML = '';
    wrap.parentElement.appendChild(iframe);
}

function detenerTodosLosVideos() {
    document.querySelectorAll('#gridVideosRedes iframe').forEach(function(f) {
        var src = f.src;
        f.src = '';
        f.src = src.replace('?autoplay=1', '?autoplay=0').replace('&autoplay=1','');
    });
    // Reemplazar iframes activos con el thumbnail otra vez si el panel está visible
    var grid = document.getElementById('gridVideosRedes');
    if (grid && _redActiva) {
        var videos = (_videosRedes[_redActiva] || []).slice(0, 6);
        var iframes = grid.querySelectorAll('iframe');
        iframes.forEach(function(f) {
            var celda = f.parentElement;
            var idx = Array.from(grid.children).indexOf(celda);
            if (idx >= 0 && videos[idx] && videos[idx].tipo === 'youtube') {
                var v = videos[idx];
                celda.innerHTML =
                    '<div class="video-thumb-wrap" style="width:100%;height:100%;cursor:pointer;position:relative;" onclick="cargarVideoInline(this,' + JSON.stringify(v).replace(/"/g,'&quot;') + ')">' +
                    '<img src="https://img.youtube.com/vi/' + v.id + '/hqdefault.jpg" style="width:100%;height:100%;object-fit:cover;display:block;">' +
                    '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.28);">' +
                    '<div style="width:52px;height:52px;background:rgba(255,0,0,0.88);border-radius:50%;display:flex;align-items:center;justify-content:center;">' +
                    '<svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg></div></div>' +
                    (v.titulo ? '<div style="position:absolute;bottom:0;left:0;right:0;background:linear-gradient(transparent,rgba(0,0,0,0.7));color:white;font-size:0.7rem;padding:14px 8px 6px;font-weight:600;">' + v.titulo + '</div>' : '') +
                    '</div>';
            }
        });
    }
}

function _resetBotonesRed() {
    ['btnRedYT','btnRedFB','btnRedIG','btnRedTT'].forEach(function(id){
        var b = document.getElementById(id);
        if (b) b.style.boxShadow = 'none';
    });
}



// ══════════════════════════════════════════════════════════════════════════════
// CATÁLOGO DESDE GOOGLE SHEETS
// ──────────────────────────────────────────────────────────────────────────────
// Los productos se cargan automáticamente desde tu hoja de cálculo pública.
// Para editar productos: abre el link de Google Sheets y modifica las filas.
//
// 🔧 CONFIGURACIÓN — si mueves la hoja, cámbiala en config.js (SHEET_ID):
var SHEET_ID = CONFIG.SHEET_ID;

// 🔧 URL del Cloudflare Worker para compartir en redes sociales (Facebook, etc.)
// Cuando instales el worker, reemplaza esta URL con la que te asigne Cloudflare.
// Ejemplo: 'https://kukumita-og.TU-USUARIO.workers.dev'
// Mientras no lo tengas configurado, deja el valor vacío ('') en config.js y funcionará
// como antes (sin imagen en Facebook).
var OG_WORKER_URL = CONFIG.OG_WORKER_URL;

// 🔧 Hoja de cálculo de Velas Kukúmita — se reutiliza en TRES lugares:
//   1) Botón "Etiquetas" (grid propio)                → Hoja 2 completa
//   2) Zona "Mostrar Más Velas" en la 1ª hoja de Yesos → primeros 3 de la Hoja 1
//   3) Zona "Mostrar Más Etiquetas" en la 1ª hoja      → primeros 3 de la Hoja 2
// Columnas en el mismo formato que la hoja de arriba (A Nombre, B precio,
// C precio mayoreo, D descripción, ... H EtiquetaPrincipal, etc.)
// NOTA: por defecto Google Sheets nombra la segunda pestaña "Hoja 2". Si tu pestaña
// tiene otro nombre, cámbialo aquí exactamente igual (respetando mayúsculas/espacios).
// La Hoja 1 no necesita nombre: se lee automáticamente como pestaña por defecto.
// (Los valores se cambian en config.js)
var SHEET_ID_ETIQUETAS   = CONFIG.SHEET_ID_ETIQUETAS;
var SHEET_NOMBRE_ETIQUETAS = CONFIG.SHEET_NOMBRE_ETIQUETAS;
// ──────────────────────────────────────────────────────────────────────────────
// COLUMNAS ESPERADAS EN LA HOJA (fila 1 = encabezados, datos desde fila 2):
//   A(0):  Nombre
//   B(1):  precio
//   C(2):  precio mayoreo
//   D(3):  Descripcion
//   E(4):  video youtube
//   F(5):  Imagen Polo       (galería imgbb de Yesos Polo Kukúmita — IGNORADA en este sitio)
//   G(6):  Imagen Fer        (galería imgbb de Yesos Fer Kukúmita — usada en este sitio)
//   H(7):  EtiquetaPrincipal
//   I(8):  SubEtiqueta
//   J(9):  EtiquetaEvento
//   K(10): en oferta          (escribe "si" para activar)
//   L(11): mas vendido        (escribe "si" para activar)
//   M(12): Alto
//   N(13): Ancho
//   O(14): SubImagen          (URLs separadas por coma)
//   P(15): youtube img/vid
//   Q(16): existencia         (número de piezas en stock)
// ══════════════════════════════════════════════════════════════════════════════

var listaProductos = [];

// ── Parser de CSV que maneja campos entre comillas con comas internas ──
function parsearCSV(texto) {
    var lineas = [];
    var filaActual = [];
    var campoActual = '';
    var dentroDeComillas = false;

    for (var i = 0; i < texto.length; i++) {
        var c = texto[i];
        if (c === '"') {
            if (dentroDeComillas && texto[i + 1] === '"') {
                campoActual += '"';
                i++;
            } else {
                dentroDeComillas = !dentroDeComillas;
            }
        } else if (c === ',' && !dentroDeComillas) {
            filaActual.push(campoActual.trim());
            campoActual = '';
        } else if ((c === '\n' || c === '\r') && !dentroDeComillas) {
            if (c === '\r' && texto[i + 1] === '\n') i++;
            filaActual.push(campoActual.trim());
            lineas.push(filaActual);
            filaActual = [];
            campoActual = '';
        } else {
            campoActual += c;
        }
    }
    // Última celda — solo se agrega si el texto no terminaba ya en salto de línea
    if (filaActual.length > 0 || campoActual !== '') {
        filaActual.push(campoActual.trim());
        lineas.push(filaActual);
    }
    // Quita únicamente líneas colgantes al final del archivo (por el último \n)
    while (lineas.length > 0) {
        var ultima = lineas[lineas.length - 1];
        if (ultima.every(function(f) { return f === ''; })) {
            lineas.pop();
        } else {
            break;
        }
    }
    return lineas;
}

// ── Texto sobre la imagen: tamaño automático para que quede en UNA sola línea ──
function _ajustarTextoCard(el) {
    var cont = el.parentNode;
    var ancho = cont ? cont.clientWidth : 0;
    if (!ancho) return;
    var clave = ancho + '|' + el.textContent;
    if (el._ajuste === clave) return;
    el._ajuste = clave;
    var base = Math.max(12, Math.min(24, ancho * 0.075)), minimo = base * 0.7;
    el.style.whiteSpace = '';
    el.style.fontSize = base + 'px';
    var sw = el.scrollWidth, cw = el.clientWidth;
    if (sw > cw + 0.5) {
        var tam = Math.max(minimo, Math.floor(base * (cw / sw) * 2) / 2);
        el.style.fontSize = tam + 'px';
        if (el.scrollWidth > el.clientWidth + 0.5) el.style.whiteSpace = 'normal';
    }
}
var _pendAjusteTexto = new Set(), _frameAjusteTexto = 0;
function _programarAjusteTexto(el) {
    _pendAjusteTexto.add(el);
    if (_frameAjusteTexto) return;
    _frameAjusteTexto = requestAnimationFrame(function() {
        _frameAjusteTexto = 0;
        var lista = Array.from(_pendAjusteTexto); _pendAjusteTexto.clear();
        lista.forEach(_ajustarTextoCard);
    });
}
var _roTextoCard = (typeof ResizeObserver === 'function') ? new ResizeObserver(function(entradas) {
    entradas.forEach(function(en) { var t = en.target.querySelector('.texto-sobre-imagen'); if (t && en.target.offsetParent !== null) _programarAjusteTexto(t); });
}) : null;

// ── Miniaturas para el catálogo ──
// Las fotos se guardan en tamaño grande (hasta 1200 px) pero cada tarjeta las muestra en ~160–340 px. En el celular
// el navegador descarta de memoria las fotos grandes que salen de pantalla y las vuelve a decodificar al hacer scroll
// (se ven huecos o «invisibles» un instante). Aquí cada tarjeta pide una versión reducida (WebP, 360 o 640 px de ancho)
// mediante srcset: el atributo src y la propiedad img.src siguen siendo la imagen original, así que el modal, el
// carrito, las mesas y los enlaces para compartir no cambian. Si la miniatura falla, la tarjeta vuelve sola a la original.
// Para desactivarlo: poner USAR_MINIATURAS_CATALOGO en false.
// (Para probar sin miniaturas sin editar nada: abrir la página con ?miniaturas=0 al final de la dirección.)
var USAR_MINIATURAS_CATALOGO = !/[?&]miniaturas=0(&|$)/.test(location.search);
function _miniaturaCatalogo(url, ancho) {
    if (!USAR_MINIATURAS_CATALOGO || !url || !/^https:\/\/i\.ibb\.co\//i.test(url)) return '';
    return 'https://wsrv.nl/?url=' + encodeURIComponent(url) + '&w=' + ancho + '&output=webp&q=80&we';
}
function _aplicarMiniaturaCatalogo(img, url) {
    var chica = _miniaturaCatalogo(url, 360), grande = _miniaturaCatalogo(url, 640);
    if (!chica) return;
    img.srcset = chica + ' 360w, ' + grande + ' 640w';
    img.sizes = '(max-width: 768px) 50vw, 340px';
    // Si la miniatura se queda tardando demasiado (no falla, pero no llega), se usa la imagen original
    if (img.loading !== 'lazy') {
        var t = setTimeout(function() { if (img.hasAttribute('srcset') && !img.complete) _alFallarImagenCatalogo(img); }, 8000);
        img.addEventListener('load', function() { clearTimeout(t); }, { once: true });
    }
}
// Si la miniatura no carga, se quita el srcset y se usa la imagen original; solo si ésta también falla sale el marcador
function _alFallarImagenCatalogo(img) {
    if (img.hasAttribute('srcset')) {
        img.removeAttribute('srcset'); img.removeAttribute('sizes');
        img.src = img.getAttribute('src');
        return true;
    }
    return false;
}

// ── Convierte filas CSV en objetos de producto ──
// colImagen: índice (0-based) de la columna con la URL de imagen principal.
// Por defecto 6 = columna G (Imagen Fer, hoja de Yesos). La hoja de Velas
// Kukúmita usa la columna F (índice 5) para sus imágenes de imgbb, así que
// las llamadas que leen esa hoja pasan colImagen = 5.
function csvAProductos(filas, colImagen, hojaNum) {
    // Sin colImagen → hoja de Yesos (layout nuevo A–K, imágenes en E).
    // Con colImagen numérico → hoja de Velas/Etiquetas (layout anterior de 17 columnas).
    if (typeof colImagen !== 'number') return csvAProductosYesos(filas, hojaNum);
    if (filas.length < 2) return [];
    // Omitir la fila de encabezados (fila 0)
    var productos = [];
    for (var i = 1; i < filas.length; i++) {
        var f = filas[i];
        var get = function(idx) { return (f[idx] || '').trim(); };

        // Saltar filas sin nombre
        if (!get(0)) continue;

        // Nuevo orden de columnas (Google Sheets) — recorrido 1 lugar a la derecha desde G:
        // A=0  nombre
        // B=1  precio
        // C=2  precioMayoreo (antes precioBazar)
        // D=3  descripcion
        // E=4  video youtube
        // F=5  Imagen Polo (galería imgbb de Yesos Polo Kukúmita — IGNORADA aquí)
        // G=6  Imagen Fer (URL principal + extras separadas por coma) — usada en este sitio
        // H=7  EtiquetaPrincipal
        // I=8  SubEtiqueta
        // J=9  EtiquetaEvento
        // K=10 en oferta  (si / vacío)
        // L=11 mas vendido (si / vacío)
        // M=12 Alto
        // N=13 Ancho
        // O=14 SubImagen (URLs o nombres separados por coma)
        // P=15 youtube img/vid
        // Q=16 existencia (número de piezas en stock)

        // Video principal (E=4)
        var videoPrincipal = get(4).replace(/^"+|"+$/g, '').trim();

        // Imágenes: columna configurable vía colImagen (por defecto G=6, Imagen Fer;
        // para la hoja de Velas Kukúmita se usa F=5 — ver llamadas a csvAProductos)
        var _rawImg = get(colImagen).replace(/^"+|"+$/g, '').trim();
        var imagenesExtra = _rawImg
            ? _rawImg.split(',').map(function(s) { return s.trim().replace(/^"+|"+$/g, ''); }).filter(Boolean)
            : [];

        // EtiquetaPrincipal H=7
        var _rawTipos = get(7).replace(/^"+|"+$/g, '').trim();
        var tiposArray = _rawTipos
            ? _rawTipos.split(/[|,]/).map(function(s) { return s.trim().replace(/^"+|"+$/g, '').toLowerCase(); }).filter(Boolean)
            : ['arreglo'];
        var tipoPrincipal = tiposArray[0] || 'arreglo';

        // Oferta y Más Vendido (K=10, L=11)
        var enOferta   = get(10).toLowerCase() === 'si' ? 1 : 0;
        var masVendido = get(11).toLowerCase() === 'si' ? 1 : 0;

        // Existencia (Q=16)
        var existencia = parseInt(get(16).replace(/[^0-9]/g, '')) || 0;

        // YouTube img/vid (P=15)
        function parsearRed(idx) {
            var raw = get(idx).replace(/^"+|"+$/g, '').trim();
            return raw ? raw.split(',').map(function(s){ return s.trim().replace(/^"+|"+$/g, ''); }).filter(Boolean) : [];
        }
        var redYoutube = parsearRed(15);

        productos.push({
            id:           i,
            nombre:       get(0),
            precioNormal: parseFloat(get(1).replace(/[^0-9.]/g, '')) || 0,
            precioBazar:  parseFloat(get(2).replace(/[^0-9.]/g, '')) || 0,
            descripcion:  get(3),
            video:        videoPrincipal,
            imagen:       imagenesExtra[0] || '',
            imagenes:     imagenesExtra,
            forma:        '',
            tipo:         tipoPrincipal,
            tipos:        tiposArray,
            subtags:      get(8) ? get(8).split(',').map(function(s){ return s.trim(); }).filter(Boolean).join('|') : '',
            eventos:      get(9)
                            ? get(9).split(',').map(function(s){ return s.trim().toLowerCase(); }).filter(Boolean).join(' ')
                            : '',
            etiquetas:    tiposArray,
            aditivos:     [],
            oferta:       enOferta,
            masVendido:   masVendido,
            alto:         get(12),
            ancho:        get(13),
            existencia:   existencia,
            redYoutube:   redYoutube,
            redFacebook:  [],
            redInstagram: [],
            redTiktok:    [],
            subImagenes:  (function() {
                // Columna O (índice 14): SubImagen — valores separados por coma
                var rawSub = (f[14] || '').trim().replace(/^"+|"+$/g, '').trim();
                return rawSub
                    ? rawSub.split(',').map(function(s){ return s.trim().replace(/^"+|"+$/g, ''); }).filter(Boolean)
                    : [];
            })()
        });
    }
    return productos;
}

// ── Etiquetas de forma (columna M) ──
// La celda trae texto como "animales, porta velas". Se normaliza a claves sin acentos ni espacios
// ("animales|portavelas") para compararlas con los botones de "Filtrar por Forma" (data-forma).
var _FORMA_VARIANTES = {
    animales:       ['animal', 'animales'],
    personajes:     ['personaje', 'personajes'],
    macetas:        ['maceta', 'macetas'],
    bases:          ['base', 'bases'],
    alhajeros:      ['alhajero', 'alhajeros', 'alajero', 'alajeros', 'joyero', 'joyeros'],
    portavelas:     ['portavela', 'portavelas'],
    portainciensos: ['portaincienso', 'portainciensos']
};
function _normalizarForma(s) {
    return String(s || '').toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[\s_\-]+/g, '');
}
function _formaCanonica(s) {
    var n = _normalizarForma(s);
    for (var k in _FORMA_VARIANTES) {
        if (_FORMA_VARIANTES[k].indexOf(n) !== -1) return k;
    }
    return n;
}
function _formasDesdeCelda(raw) {
    var lista = [];
    String(raw || '').replace(/^"+|"+$/g, '').split(/[|,]/).forEach(function(s) {
        var k = _formaCanonica(s.replace(/^"+|"+$/g, ''));
        if (k && lista.indexOf(k) === -1) lista.push(k);
    });
    return lista.join('|');
}

// ── Layout actual de la hoja de Yesos (A–M) ──
//   A0 Producto | B1 Precio Original | C2 Precio Bazar | D3 Descripcion
//   E4 Imagenes imgbb (URLs separadas por coma) | F5 Video | G6 Etiqueta Principal
//   H7 Etiqueta de evento | I8 Medidas alto/ancho (ej. "12/8" o "12 x 8")
//   J9 existencia | K10 En Oferta ("si") | L11 Más Vendido ("si") | M12 Etiquetas de forma
// hojaNum: número de la pestaña (2-17). Cada producto recibe:
//   fila  = fila real en la pestaña (i + 1)
//   hoja  = número de pestaña
//   id    = hojaNum * 1000 + i  (único en TODO el catálogo; antes el id era solo la fila)
function csvAProductosYesos(filas, hojaNum) {
    if (filas.length < 2) return [];
    var limpiar = function(s) { return (s || '').replace(/^"+|"+$/g, '').trim(); };
    var lista = function(s) {
        s = limpiar(s);
        return s ? s.split(',').map(limpiar).filter(Boolean) : [];
    };
    var productos = [];
    for (var i = 1; i < filas.length; i++) {
        var f = filas[i];
        var get = function(idx) { return (f[idx] || '').trim(); };
        if (!get(0)) continue;

        var imagenes = lista(get(4));
        var tiposArray = get(6)
            ? get(6).split(/[|,]/).map(function(s) { return limpiar(s).toLowerCase(); }).filter(Boolean)
            : ['arreglo'];
        if (!tiposArray.length) tiposArray = ['arreglo'];

        var medidas = limpiar(get(8)).split(/\s*[\/xX×]\s*/);
        var alto  = medidas[0] || '';
        var ancho = medidas[1] || '';

        productos.push({
            id:           hojaNum ? hojaNum * 1000 + i : i,
            fila:         i + 1,
            hoja:         hojaNum || 0,
            nombre:       get(0),
            precioNormal: parseFloat(get(1).replace(/[^0-9.]/g, '')) || 0,
            precioBazar:  parseFloat(get(2).replace(/[^0-9.]/g, '')) || 0,
            descripcion:  get(3),
            video:        limpiar(get(5)),
            imagen:       imagenes[0] || '',
            imagenes:     imagenes,
            forma:        _formasDesdeCelda(get(12)),
            tipo:         tiposArray[0],
            tipos:        tiposArray,
            subtags:      get(13) ? get(13).split(',').map(function(s){ return s.trim(); }).filter(Boolean).join('|') : '',
            textoImagen:  limpiar(get(14)),
            mostrarTextoImagen: get(15).trim().toLowerCase() !== 'no',
            eventos:      get(7)
                            ? get(7).split(',').map(function(s){ return s.trim().toLowerCase(); }).filter(Boolean).join(' ')
                            : '',
            etiquetas:    tiposArray,
            aditivos:     [],
            oferta:       get(10).toLowerCase() === 'si' ? 1 : 0,
            masVendido:   get(11).toLowerCase() === 'si' ? 1 : 0,
            alto:         alto,
            ancho:        ancho,
            existencia:   parseInt(get(9).replace(/[^0-9]/g, '')) || 0,
            redYoutube:   [],
            redFacebook:  [],
            redInstagram: [],
            redTiktok:    [],
            subImagenes:  []
        });
    }
    return productos;
}

// ── Mostrar estado de carga en el grid ──
function mostrarEstadoCarga(mensaje, esError) {
    var grid = document.getElementById('gridProductos');
    if (!grid) return;
    grid.innerHTML =
        '<div style="grid-column:1/-1; text-align:center; padding:60px 20px; color:' +
        (esError ? '#c0392b' : '#8c7565') + ';">' +
        '<div style="font-size:2rem; margin-bottom:12px;">' + (esError ? '⚠️' : '⏳') + '</div>' +
        '<p style="font-size:1rem; font-weight:600;">' + mensaje + '</p>' +
        (esError ? '<p style="font-size:0.85rem; color:#999; margin-top:8px;">Revisa que la hoja esté publicada como CSV en Google Sheets.</p>' : '') +
        '</div>';
}

// ══════════════════════════════════════════════════════════════════════════════
// renderizarCatalogoCompleto()
// Lee listaProductos y genera dinámicamente cada tarjeta .card-dinamica
// ══════════════════════════════════════════════════════════════════════════════
function renderizarCatalogoCompleto() {
    renderizarCatalogoEnGrid('gridProductos', listaProductos);
}

// ── Versión genérica: pinta cualquier lista de productos en cualquier grid ──
function renderizarCatalogoEnGrid(gridId, productos) {
    var grid = document.getElementById(gridId);
    if (!grid) { console.warn('renderizarCatalogoEnGrid: #' + gridId + ' no encontrado'); return; }
    grid.innerHTML = '';

    (productos || []).forEach(function(p) {
        var card = document.createElement('div');
        card.className = 'card-dinamica';

        // ── Data-attributes necesarios para filtros y modal ──
        card.setAttribute('data-num',             String(p.id));
        card.setAttribute('data-idx',             String(p.id));
        card.setAttribute('data-sheet-row',       String(p.fila || (p.id + 1)));
        card.setAttribute('data-hoja',            String(p.hoja || ''));
        card.setAttribute('data-pagina',          String(p._pagina || ''));
        card.setAttribute('data-portada',         p._portada ? '1' : '');
        card.setAttribute('data-forma',           p.forma || '');
        card.setAttribute('data-evento',          p.eventos || '');
        card.setAttribute('data-precio',          String(parseInt(p.precioNormal, 10) || 0));
        card.setAttribute('data-precio-bazar',    String(parseInt(p.precioBazar,  10) || ''));
        card.setAttribute('data-tipo',            p.tipo  || 'arreglo');
        card.setAttribute('data-tipos',           (p.tipos || [p.tipo || 'arreglo']).join('|'));
        card.setAttribute('data-subtags',         p.subtags || '');
        card.setAttribute('data-nombre',          p.nombre);
        card.setAttribute('data-imagenes',        JSON.stringify(p.imagenes || []));
        card.setAttribute('data-descripcion',     p.descripcion || '');
        card.setAttribute('data-alto',             p.alto || '');
        card.setAttribute('data-ancho',            p.ancho || '');
        card.setAttribute('data-video',           p.video || '');
        card.setAttribute('data-oferta',          String(p.oferta || 0));
        card.setAttribute('data-oferta-desc',     p.ofertaDesc || '');
        card.setAttribute('data-oferta-duracion', p.ofertaDuracion || '');
        card.setAttribute('data-mas-vendido',     String(p.masVendido || 0));
        card.setAttribute('data-mas-vendido-imagenes', JSON.stringify(p.masVendidoImagenes || []));
        card.setAttribute('data-sub-imagenes', JSON.stringify(p.subImagenes || []));
        card.setAttribute('data-texto-imagen',    p.textoImagen || '');
        card.setAttribute('data-mostrar-texto-imagen', p.mostrarTextoImagen === false ? '0' : '1');
        card.setAttribute('data-existencia',   String(p.existencia || 0));
        card.setAttribute('data-red-youtube',     JSON.stringify(p.redYoutube   || []));
        card.setAttribute('data-red-facebook',    JSON.stringify(p.redFacebook  || []));
        card.setAttribute('data-red-instagram',   JSON.stringify(p.redInstagram || []));
        card.setAttribute('data-red-tiktok',      JSON.stringify(p.redTiktok    || []));
        card.setAttribute('data-origen-externo',  p._origenExterno || '');
        card.style.cursor = 'pointer';

        // ── Imagen principal ──
        var imgContenedor = document.createElement('div');
        imgContenedor.className = 'img-contenedor-dinamico';
        var img = document.createElement('img');
        img.src = p.imagen;
        img.decoding = 'async';
        _aplicarMiniaturaCatalogo(img, p.imagen);
        img.alt = p.nombre;
        img.style.cssText = 'width:100%; height:100%; object-fit:cover;';
        img.onerror = function() {
            if (_alFallarImagenCatalogo(this)) return;
            if (typeof mostrarPlaceholder === 'function') mostrarPlaceholder(this);
        };
        imgContenedor.appendChild(img);
        card.appendChild(imgContenedor);

        // ── Texto sobre la imagen (arriba al centro; aparte del nombre y de la foto) ──
        // Si el administrador lo ocultó no se ve (solo el administrador lo ve atenuado para poder reactivarlo).
        if (p.textoImagen) {
            var txtImg = document.createElement('div');
            txtImg.className = 'texto-sobre-imagen' + (p.mostrarTextoImagen === false ? ' texto-sobre-imagen-oculto' : '');
            txtImg.textContent = p.textoImagen;
            imgContenedor.appendChild(txtImg);
            if (_roTextoCard) _roTextoCard.observe(imgContenedor);
        }

        // ── Botón favorito (corazón) ──
        var btnLike = document.createElement('button');
        btnLike.className = 'btn-like';
        btnLike.setAttribute('aria-label', 'Me gusta ' + p.nombre);
        btnLike.innerHTML = '🤍';
        btnLike.addEventListener('click', function(e) {
            e.stopPropagation();
            var idx = parseInt(card.getAttribute('data-idx'));
            if (!isNaN(idx)) toggleLike(idx, btnLike);
        });
        imgContenedor.appendChild(btnLike);

        // ── Botón carrito rápido ──
        var btnCartCard = document.createElement('button');
        btnCartCard.className = 'btn-carrito-card';
        btnCartCard.setAttribute('aria-label', 'Agregar al carrito ' + p.nombre);
        btnCartCard.innerHTML = '🛒';
        btnCartCard.addEventListener('click', function(e) {
            e.stopPropagation();
            if (typeof abrirModalCantidad === 'function') abrirModalCantidad(card);
        });
        imgContenedor.appendChild(btnCartCard);

        // ── Badge: número de fila en Google Sheets (esquina superior izquierda) ──
        var badgeFila = document.createElement('span');
        badgeFila.className = 'card-badge-fila';
        var _filaBadge = p.fila || (p.id + 1);
        badgeFila.textContent = (p.hoja ? 'H' + p.hoja + ' ' : '') + '#' + _filaBadge;
        badgeFila.title = (p.hoja ? 'Hoja ' + p.hoja + ' · ' : '') + 'Fila ' + _filaBadge + ' en Google Sheets';
        badgeFila.style.cssText = 'position:absolute; top:6px; left:6px; z-index:2; font-size:10px; font-weight:800; color:#9a8878; background:rgba(245,240,235,0.92); border:1.5px solid #e0d5cc; border-radius:8px; padding:2px 7px; letter-spacing:0.3px; line-height:1.4; pointer-events:none; user-select:none;';
        imgContenedor.appendChild(badgeFila);

        // ── Botón ⚙️ "Configurar producto" (esquina superior izquierda) ──
        // Solo se crea para productos de la hoja principal de Yesos (no para los
        // "prestados" de Velas/Etiquetas). Está oculto por CSS y solo se muestra
        // cuando <body> tiene la clase "es-admin" (correo de administrador).
        if (gridId === 'gridProductos' && !p._origenExterno) {
            var btnConfig = document.createElement('button');
            btnConfig.type = 'button';
            btnConfig.className = 'btn-config-producto';
            btnConfig.setAttribute('aria-label', 'Configurar ' + p.nombre);
            btnConfig.title = 'Configurar producto (administrador)';
            btnConfig.innerHTML = '⚙️';
            btnConfig.addEventListener('click', function(e) {
                e.stopPropagation();
                if (typeof abrirEditorProducto === 'function') abrirEditorProducto(p);
            });
            imgContenedor.appendChild(btnConfig);
        }

        // ── Título ──
        var infoDiv = document.createElement('div');
        infoDiv.style.cssText = 'margin-top:10px; flex-grow:1;';
        var h3 = document.createElement('h3');
        h3.style.cssText = 'font-size:18px; margin:5px 0;';
        h3.textContent = p.nombre;
        infoDiv.appendChild(h3);
        card.appendChild(infoDiv);

        // ── Aditivos ──
        if (p.aditivos && p.aditivos.length > 0) {
            var aditivosWrap = document.createElement('div');
            aditivosWrap.style.cssText = 'font-size:11px; border-top:1px solid #eee; padding-top:6px;';
            var aditivosFlex = document.createElement('div');
            aditivosFlex.style.cssText = 'display:flex; gap:5px; margin-top:3px; justify-content:center;';

            p.aditivos.forEach(function(ad) {
                var rec = document.createElement('div');
                rec.className = 'recuadro-item';
                rec.title = ad.titulo;
                rec.style.cssText = 'width:32px; height:32px; border:1px solid #ccc; border-radius:4px; overflow:hidden;';
                if (ad.link) {
                    rec.style.cursor = 'pointer';
                    rec.addEventListener('click', function(e) {
                        e.stopPropagation();
                        window.location.href = ad.link;
                    });
                }
                var adImg = document.createElement('img');
                adImg.src = ad.imagen;
                adImg.style.cssText = 'width:100%; height:100%; object-fit:cover;';
                rec.appendChild(adImg);
                aditivosFlex.appendChild(rec);
            });

            aditivosWrap.appendChild(aditivosFlex);
            card.appendChild(aditivosWrap);
        }

        // ── Precios ──
        var preciosBloque = document.createElement('div');
        preciosBloque.className = 'card-precios-bloque';

        var precioNormalDiv = document.createElement('div');
        precioNormalDiv.className = 'card-precio-normal';
        precioNormalDiv.innerHTML =
            '<span class="card-precio-etiqueta">Precio</span>' +
            '<span class="card-precio-valor">$' + (p.precioNormal || '') + ' MXN</span>';
        preciosBloque.appendChild(precioNormalDiv);

        if (p.precioBazar) {
            var precioBazarDiv = document.createElement('div');
            precioBazarDiv.className = 'card-precio-mayoreo-bloque visible';
            precioBazarDiv.innerHTML =
                '<span class="card-precio-mayoreo-etiqueta">Precio Mayoreo</span>' +
                '<span class="card-precio-mayoreo-badge">$' + p.precioBazar + ' MXN</span>';
            preciosBloque.appendChild(precioBazarDiv);
        }
        card.appendChild(preciosBloque);

        // ── Abrir modal al hacer clic en la card ──
        card.addEventListener('click', function(e) {
            if (e.target.closest('.btn-like')) return;
            if (e.target.closest('.btn-carrito-card')) return;
            if (e.target.closest('.btn-config-producto')) return;
            if (typeof abrirModalProducto === 'function') {
                abrirModalProducto(card);
            }
        });

        grid.appendChild(card);
    });
    // Sincronizar corazones con favoritos guardados
    if (typeof syncBotonesLike === 'function') syncBotonesLike();
}

// ── Lleva al usuario al filtro "Filtrar por Forma" y activa la categoría indicada ──
function irAFiltroForma(forma) {
    // Asegurar que estamos en el modo "Mostrar Todo" (donde vive el catálogo general)
    if (typeof cambiarModoVelas === 'function') {
        var btnTodo = document.getElementById('btnModoTodosProductos');
        if (btnTodo && !btnTodo.classList.contains('activo')) cambiarModoVelas('mostrar_todo');
    }
    // Abrir el panel de formas si está colapsado
    var panel = document.getElementById('panelFormaCarrusel');
    if (panel && panel.style.display === 'none' && typeof togglePanelFormas === 'function') {
        togglePanelFormas();
    }
    var btnForma = document.querySelector('.btn-forma-carrusel[data-forma="' + forma + '"]');
    if (btnForma && typeof seleccionarFormaCarrusel === 'function') {
        seleccionarFormaCarrusel(btnForma, forma);
    }
    setTimeout(function() {
        var destino = panel || document.getElementById('gridProductos');
        if (destino) destino.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
}

// ── Lleva al usuario a la sección "Etiquetas" del catálogo ──
function irAModoEtiquetas() {
    if (typeof cambiarModoVelas === 'function') cambiarModoVelas('etiquetas');
    setTimeout(function() {
        var destino = document.getElementById('panelEtiquetas') || document.getElementById('gridProductos');
        if (destino) destino.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
}

// ── Lleva al usuario a la sección "Arreglos" del catálogo ──
function irAModoArreglos() {
    if (typeof cambiarModoVelas === 'function') cambiarModoVelas('arreglos');
    setTimeout(function() {
        var destino = document.getElementById('panelArreglos') || document.getElementById('gridProductos');
        if (destino) destino.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
}

// ── Redirige a la página de Velas Kukúmita (negocio hermano) ──
function visitarVelasKukumita() {
    window.open('https://velaskukumita.com', '_blank');
}

// ── Abre (sin togglear) el mini submenú con el logo de Velas Kukúmita y el
// botón para visitar velaskukumita.com. Es el mismo submenú que despliega el
// botón "🪨 También vendemos Velas — presiona aquí para visitar la página",
// reutilizado aquí para la barra "Mostrar Más Velas". ──
function abrirMiniSubmenuVelas() {
    var sub = document.getElementById('submenuYesosKukumita');
    if (!sub) { visitarVelasKukumita(); return; }
    sub.style.display = 'block';
    setTimeout(function() {
        sub.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
}
window.abrirMiniSubmenuVelas = abrirMiniSubmenuVelas;
window.irAFiltroForma      = irAFiltroForma;
window.irAModoEtiquetas    = irAModoEtiquetas;
window.irAModoArreglos     = irAModoArreglos;
window.visitarVelasKukumita = visitarVelasKukumita;

// ══════════════════════════════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════════════════════════════
// OPEN GRAPH DINÁMICO — actualiza meta tags según el producto en la URL
// ══════════════════════════════════════════════════════════════════════════════

function _actualizarMetaOG(titulo, descripcion, imagen, url) {
    function setMeta(id, valor) {
        var el = document.getElementById(id);
        if (el && valor) el.setAttribute('content', valor);
    }
    var urlFinal = url || window.location.href;
    setMeta('og-url',         urlFinal);
    setMeta('og-title',       titulo + ' — Yesos Fer Kukúmita');
    setMeta('og-description', descripcion || 'Descubre este producto en Yesos Fer Kukúmita.');
    setMeta('og-image',       imagen);
    setMeta('tw-title',       titulo + ' — Yesos Fer Kukúmita');
    setMeta('tw-description', descripcion || 'Descubre este producto en Yesos Fer Kukúmita.');
    setMeta('tw-image',       imagen);
    // Actualizar también el <title> de la página
    document.title = titulo + ' — Yesos Fer Kukúmita';
}

function _abrirProductoDesdeURL() {
    var params = new URLSearchParams(window.location.search);
    var nombreParam = params.get('producto');
    if (!nombreParam) return;

    var nombreBuscado = decodeURIComponent(nombreParam).trim().toLowerCase();

    // Buscar la card que coincida con el nombre
    var cardEncontrada = null;
    document.querySelectorAll('.card-dinamica').forEach(function(card) {
        var nombreCard = (card.getAttribute('data-nombre') || '').trim().toLowerCase();
        if (nombreCard === nombreBuscado) cardEncontrada = card;
    });

    if (!cardEncontrada) return;

    // Actualizar meta OG con los datos del producto
    var nombre    = cardEncontrada.getAttribute('data-nombre') || '';
    var desc      = cardEncontrada.getAttribute('data-descripcion') || '';
    var imagenes  = [];
    try { imagenes = JSON.parse(cardEncontrada.getAttribute('data-imagenes') || '[]'); } catch(e) {}
    var imagen    = imagenes[0] || '';
    var urlProd   = window.location.origin + window.location.pathname + '?producto=' + encodeURIComponent(nombre);

    _actualizarMetaOG(nombre, desc, imagen, urlProd);

    // Abrir el modal del producto con un pequeño retraso para que la UI esté lista
    setTimeout(function() {
        if (typeof abrirModalProducto === 'function') abrirModalProducto(cardEncontrada);
    }, 300);
}

// Restaurar meta OG genéricos al cerrar el modal
(function() {
    var _tituloOriginal    = document.title;
    var _ogTitleOriginal   = 'Yesos Fer Kukúmita — Arreglos y Productos Artesanales';
    var _ogDescOriginal    = 'Descubre nuestros hermosos arreglos y productos artesanales de Yesos Fer Kukúmita.';
    var _ogImagenOriginal  = 'https://dulcefer.github.io/yesosferkukumita/imagenes/perfil-yesoskukumita.webp';

    document.addEventListener('modalProductoCerrado', function() {
        document.title = _tituloOriginal;
        function setMeta(id, val) { var el=document.getElementById(id); if(el) el.setAttribute('content',val); }
        setMeta('og-title',       _ogTitleOriginal);
        setMeta('og-description', _ogDescOriginal);
        setMeta('og-image',       _ogImagenOriginal);
        setMeta('tw-title',       _ogTitleOriginal);
        setMeta('tw-description', _ogDescOriginal);
        setMeta('tw-image',       _ogImagenOriginal);
    });
})();

// CARGA DESDE GOOGLE SHEETS (CSV público)
// ──────────────────────────────────────────────────────────────────────────────
// Catálogo de Yesos = una sola pestaña, repartida en páginas de 30 desde la página 2
// (ver PRODUCTOS_POR_PAGINA en config.js).
// La página 1 se arma con los primeros 3 productos de cada página (2, 3, 4…) + 3 de Velas.
// ══════════════════════════════════════════════════════════════════════════════
var PRODUCTOS_POR_PAGINA = CONFIG.PRODUCTOS_POR_PAGINA || 30;
var PORTADA_FILAS = (typeof CONFIG.PORTADA_FILAS === 'number') ? CONFIG.PORTADA_FILAS : 9;
var PORTADA_POR_FILA = CONFIG.PORTADA_PRODUCTOS_POR_FILA || 3;

// Primeros 3 productos de la Hoja 1 de Velas Kukúmita (fila 10 de la página 1).
// Si falla, la página 1 simplemente queda sin esa fila (no rompe el resto del catálogo).
function _cargarVelasPortada() {
    var url = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID_ETIQUETAS + '/gviz/tq?tqx=out:csv';
    return fetch(url)
        .then(function(r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function(texto) {
            return csvAProductos(parsearCSV(texto), 5).slice(0, PORTADA_POR_FILA).map(function(p, i) {
                var clone = Object.assign({}, p);
                clone.id = 1000 + i;            // rango 1000-1999 reservado a estos "prestados"
                clone.fila = p.id + 1;          // fila real en la hoja de Velas
                clone.hoja = 0;
                clone._origenExterno = 'velas';
                clone._pagina = 1;
                return clone;
            });
        })
        .catch(function(err) {
            console.error('No se pudieron cargar los productos de Velas Kukúmita:', err);
            return [];
        });
}

function cargarDesdeGoogleSheets() {
    var csvUrl = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/gviz/tq?tqx=out:csv';

    mostrarEstadoCarga('Cargando catálogo desde Google Sheets…', false);

    var peticionYesos = fetch(csvUrl).then(function(res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
    });

    Promise.all([peticionYesos, _cargarVelasPortada()])
        .then(function(resultado) {
            var filas = parsearCSV(resultado[0]);
            var velas = resultado[1];
            var productos = csvAProductosYesos(filas);

            // ORDEN INVERTIDO: lo más nuevo (las últimas filas de la hoja) se ve primero. La página 2 son los 30 productos
            // de las filas más bajas de Google Sheets (de la última hacia arriba) y los primeros productos de la hoja
            // quedan al final, en la última página. Cada producto conserva su fila real (p.fila) para editar o borrar.
            productos.reverse();

            if (productos.length === 0) {
                mostrarEstadoCarga('La hoja está vacía o no tiene el formato correcto.', true);
                return;
            }

            // ── Reparto en páginas: de PRODUCTOS_POR_PAGINA en PRODUCTOS_POR_PAGINA, desde la página 2 ──
            // (la página 1 es la portada). Una página nueva solo existe si hay productos para ella.
            productos.forEach(function(p, idx) {
                p._pagina = 2 + Math.floor(idx / PRODUCTOS_POR_PAGINA);
            });
            var totalPaginasProductos = 1 + Math.ceil(productos.length / PRODUCTOS_POR_PAGINA); // incluye la portada

            // ── PÁGINA 1: una fila de 3 por cada página 2, 3, 4… (máx. PORTADA_FILAS filas) ──
            // Son COPIAS: cada producto sigue completo en su propia página.
            var portada = [];
            for (var pag = 2; pag <= totalPaginasProductos && (pag - 1) <= PORTADA_FILAS; pag++) {
                productos.filter(function(p) { return p._pagina === pag; })
                    .slice(0, PORTADA_POR_FILA)
                    .forEach(function(p) {
                        var copia = Object.assign({}, p);
                        copia._pagina = 1;
                        copia._portada = true;
                        portada.push(copia);
                    });
            }

            // Orden en el grid: portada (filas de Yesos + fila de Velas) y luego las páginas 2, 3, 4…
            listaProductos = portada.concat(velas, productos);
            renderizarCatalogoCompleto();

            if (typeof syncBotonesLike === 'function') syncBotonesLike();

            // Disparar evento para que otros sistemas (paginación, filtros) se enteren
            document.dispatchEvent(new CustomEvent('catalogoCargado'));

            if (typeof window.refrescarCarruseles === 'function') {
                setTimeout(function() { window.refrescarCarruseles(); }, 50);
            }

            // ── Leer ?producto= de la URL y abrir ese modal automáticamente ──
            _abrirProductoDesdeURL();

            console.group('[Kukumita] Catalogo cargado — ' + productos.length + ' productos de Yesos');
            console.log('Páginas de productos: 2 a ' + totalPaginasProductos + ' (' + PRODUCTOS_POR_PAGINA + ' por página)');
            console.log('Página 1: ' + (portada.length + velas.length) + ' tarjetas (' + portada.length + ' de Yesos + ' + velas.length + ' de Velas)');
            console.groupEnd();
        })
        .catch(function(err) {
            console.error('Error cargando Google Sheets:', err);
            mostrarEstadoCarga(
                'No se pudo cargar el catálogo. ¿La hoja está publicada como CSV?',
                true
            );
        });
}

// Iniciar carga al cargar la página
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', cargarDesdeGoogleSheets);
} else {
    cargarDesdeGoogleSheets();
}

// ══════════════════════════════════════════════════════════════════════════════
// CARGA DE PRODUCTOS PARA EL BOTÓN "ETIQUETAS" — Hoja 2 de un Google Sheets distinto
// ══════════════════════════════════════════════════════════════════════════════
var listaProductosEtiquetas = [];
var _etiquetasCargando = false;
var _etiquetasCargadas = false;

function mostrarEstadoCargaEtiquetas(mensaje, esError) {
    var grid = document.getElementById('gridProductosEtiquetas');
    if (!grid) return;
    grid.innerHTML =
        '<div style="grid-column:1/-1; text-align:center; padding:60px 20px; color:' +
        (esError ? '#c0392b' : '#8c7565') + ';">' +
        '<div style="font-size:2rem; margin-bottom:12px;">' + (esError ? '⚠️' : '⏳') + '</div>' +
        '<p style="font-size:1rem; font-weight:600;">' + mensaje + '</p>' +
        (esError ? '<p style="font-size:0.85rem; color:#999; margin-top:8px;">Revisa que "' + SHEET_NOMBRE_ETIQUETAS + '" sea el nombre correcto de la pestaña y que la hoja esté compartida como "Cualquiera con el enlace puede ver".</p>' : '') +
        '</div>';
}

// Carga (una sola vez, con caché en memoria) los productos de la Hoja 2 del
// Google Sheets de Etiquetas y los pinta en su propio grid.
function cargarProductosEtiquetas(forzar) {
    if (_etiquetasCargando) return;
    if (_etiquetasCargadas && !forzar) {
        renderizarCatalogoEnGrid('gridProductosEtiquetas', listaProductosEtiquetas);
        return;
    }
    _etiquetasCargando = true;
    mostrarEstadoCargaEtiquetas('Cargando productos desde Google Sheets…', false);

    var csvUrl = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID_ETIQUETAS +
        '/gviz/tq?tqx=out:csv&sheet=' + encodeURIComponent(SHEET_NOMBRE_ETIQUETAS);

    fetch(csvUrl)
        .then(function(res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
        })
        .then(function(texto) {
            var filas = parsearCSV(texto);
            var productos = csvAProductos(filas, 5); // columna F: imágenes de la hoja de Velas Kukúmita

            if (productos.length === 0) {
                mostrarEstadoCargaEtiquetas('Esa hoja está vacía o no tiene el formato correcto.', true);
                _etiquetasCargando = false;
                return;
            }

            listaProductosEtiquetas = productos;
            _etiquetasCargadas = true;
            _etiquetasCargando = false;
            renderizarCatalogoEnGrid('gridProductosEtiquetas', listaProductosEtiquetas);

            if (typeof syncBotonesLike === 'function') syncBotonesLike();
            document.dispatchEvent(new CustomEvent('catalogoEtiquetasCargado'));
        })
        .catch(function(err) {
            console.error('Error cargando hoja de Etiquetas:', err);
            _etiquetasCargando = false;
            mostrarEstadoCargaEtiquetas('No se pudo cargar el catálogo de Etiquetas.', true);
        });
}

// (Los productos de Velas de la página 1 ahora se cargan en cargarDesdeGoogleSheets → _cargarVelasPortada.)



// ===== BARRAS DE CATEGORÍA SOBRE CADA FILA (solo página 1, modo "Mostrar Todo") =====
// Aparecen arriba de cada una de las 10 filas de 3 productos que forman los
// primeros 30 productos de la hoja principal de productos (no aplica al grid de "Etiquetas").
// Cada barra funciona como botón de filtro: al presionarla, filtra el catálogo
// exactamente igual que si se hubiera seleccionado esa etiqueta en "Filtrar por".
var CATEGORIAS_BARRAS = [
    { texto: 'Mostrar Más Figuras',        tipo: 'figuras' },
    { texto: 'Mostrar Más Bases',          tipo: 'bases' },
    { texto: 'Mostrar Más Macetas',        tipo: 'macetas' },
    { texto: 'Mostrar Más Porta Velas',    tipo: 'portavelas' },
    { texto: 'Mostrar Más Tazones',        tipo: 'tazones' },
    { texto: 'Mostrar Más Porta Inciensos',tipo: 'portainciensos' },
    { texto: 'Mostrar Más Alajeros',       tipo: 'alajeros' },
    { texto: 'Mostrar Más Arreglos',       tipo: 'arreglo' },
    { texto: 'Mostrar Más Etiquetas',      origenExterno: 'etiquetas-externas' },
    { texto: 'Mostrar Más Velas',          origenExterno: 'velas' }
];

// Grupos de palabras equivalentes usados para reconocer la categoría de cada
// producto a partir de su(s) data-tipos, igual que el sistema de filtros del sitio.
// Se comparan sin acentos, espacios ni mayúsculas para tolerar variaciones de
// escritura en la columna "EtiquetaPrincipal" de Google Sheets.
var _VARIANTES_CATEGORIA_BARRA = {
    figuras:        ['figura', 'figuras', 'animal', 'animales'],
    bases:          ['base', 'bases'],
    macetas:        ['maceta', 'macetas'],
    portavelas:     ['portavela', 'portavelas', 'porta vela', 'porta velas'],
    tazones:        ['tazon', 'tazones', 'tazón', 'tazónes'],
    portainciensos: ['portaincienso', 'portainciensos', 'porta incienso', 'porta inciensos'],
    alajeros:       ['alajero', 'alajeros', 'alhajero', 'alhajeros', 'joyero', 'joyeros'],
    arreglo:        ['arreglo', 'arreglos']
};

// Quita acentos, espacios, guiones y pasa a minúsculas para comparar sin
// importar cómo se haya escrito la etiqueta en la hoja de cálculo.
function _normalizarCategoriaBarra(str) {
    return (str || '').toString().toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[\s_\-]+/g, '');
}

function _cardCoincideConCategoriaBarra(card, cfg) {
    if (cfg.origenExterno) {
        return card.getAttribute('data-origen-externo') === cfg.origenExterno;
    }
    var rawTipos = (card.getAttribute('data-tipos') || card.getAttribute('data-tipo') || '');
    var rawSubtags = (card.getAttribute('data-subtags') || '');
    var candidatos = (rawTipos + '|' + rawSubtags).split(/[|,]/)
        .map(function(s) { return _normalizarCategoriaBarra(s.replace(/^"+|"+$/g, '')); })
        .filter(Boolean);
    var lista = (_VARIANTES_CATEGORIA_BARRA[cfg.tipo] || [cfg.tipo]).map(_normalizarCategoriaBarra);
    return candidatos.some(function(c) {
        return lista.some(function(v) { return c === v || c.indexOf(v) !== -1 || v.indexOf(c) !== -1; });
    });
}

// Índice (0-9) de la barra actualmente usada como filtro, o null si no hay ninguna activa
var _filtroBarraCategoriaActivo = null;

function filtrarPorBarraCategoria(fila) {
    var grid = document.getElementById('gridProductos');
    if (!grid) return;
    var cfg = CATEGORIAS_BARRAS[fila];
    if (!cfg) return;

    if (_filtroBarraCategoriaActivo === fila) {
        // Ya estaba activa esta categoría: se desactiva y vuelve a mostrar todo
        _filtroBarraCategoriaActivo = null;
        grid.querySelectorAll('.card-dinamica').forEach(function(c) { c.classList.remove('oculto'); });
        // Si el estado de historial actual corresponde a este filtro (lo empujamos
        // nosotros al activarlo), lo consumimos para no dejar una entrada "fantasma"
        // que el botón "adelante" del navegador pudiera reabrir.
        if (history.state && history.state.kukumitaFiltroBarra === fila) {
            history.replaceState(null, '');
        }
    } else {
        _filtroBarraCategoriaActivo = fila;
        var coincidencias = 0;
        grid.querySelectorAll('.card-dinamica').forEach(function(c) {
            var coincide = _cardCoincideConCategoriaBarra(c, cfg);
            if (coincide) coincidencias++;
            c.classList.toggle('oculto', !coincide);
        });
        if (coincidencias === 0) {
            console.warn(
                '[Barra de categoría] "' + cfg.texto + '" no encontró productos con la etiqueta "' +
                cfg.tipo + '". Revisa el texto exacto que escribiste en la columna EtiquetaPrincipal ' +
                '(H) de Google Sheets para esos productos.'
            );
        }
        // Empuja un estado de historial para que el botón "atrás" del navegador
        // (o del celular) quite el filtro, igual que hace con los demás modales/paneles.
        history.pushState({ kukumitaFiltroBarra: fila }, '');
    }

    if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();

    var zonaFiltro = document.getElementById('panelTodos');
    (zonaFiltro || grid).scrollIntoView({ behavior: 'smooth', block: 'start' });
}
window.filtrarPorBarraCategoria = filtrarPorBarraCategoria;

function insertarBarrasCategoriaProductos() {
    var grid = document.getElementById('gridProductos');
    if (!grid) return;

    // Quitar barras insertadas previamente (se recalculan en cada render)
    grid.querySelectorAll('.barra-categoria-fila').forEach(function(b) { b.remove(); });

    // Solo debe aparecer en el modo "Mostrar Todo"
    var btnTodosProductos = document.getElementById('btnModoTodosProductos');
    var esModoMostrarTodo = btnTodosProductos && btnTodosProductos.classList.contains('activo');
    if (!esModoMostrarTodo) return;

    // Tampoco deben aparecer si el usuario está buscando algo por texto en el
    // buscador de "Todos los productos" (los resultados ya no respetan el
    // orden de 10 filas de 3 por categoría, así que las barras no aplican).
    var inputBusquedaTodos = document.getElementById('inputBusquedaTodos');
    if (inputBusquedaTodos && inputBusquedaTodos.value.trim()) return;

    // Mientras haya un filtro de barra activo, se muestra una única barra para
    // quitarlo en vez de las 10 (el listado ya no conserva la estructura de
    // 10 filas de 3, así que las barras normales no aplican)
    if (_filtroBarraCategoriaActivo !== null) {
        var primeraCard = grid.querySelector('.card-dinamica');
        var barraQuitar = document.createElement('button');
        barraQuitar.type = 'button';
        barraQuitar.className = 'barra-categoria-fila barra-categoria-fila-quitar';
        barraQuitar.style.cssText = 'grid-column:1/-1; width:100%; height:auto; min-height:0; aspect-ratio:auto; display:block; box-sizing:border-box;';
        barraQuitar.textContent = '✕ Quitar filtro y ver todo';
        barraQuitar.addEventListener('click', function() { filtrarPorBarraCategoria(_filtroBarraCategoriaActivo); });
        if (primeraCard) grid.insertBefore(barraQuitar, primeraCard);
        else grid.appendChild(barraQuitar);
        return;
    }

    // Las 10 barras "Mostrar Más ..." de la página 1 fueron eliminadas.
    // Esta función se conserva (solo limpia barras previas) para no romper
    // las llamadas que se le hacen desde la paginación y los filtros.
}
window.insertarBarrasCategoriaProductos = insertarBarrasCategoriaProductos;



// ===== PAGINACIÓN DEL CATÁLOGO =====
// Dos modos:
//  • ESTRUCTURADO (sin filtros ni búsqueda): cada página es una pestaña de la hoja de
//    cálculo. Página 1 = portada (3 productos de las Hojas 2-10 + 3 de Velas), página N =
//    "Hoja N" completa. Cada tarjeta trae su página en data-pagina.
//  • FILTRADO (hay filtros o búsqueda activos): los resultados se reparten de 30 en 30,
//    como siempre, y las copias de la portada (data-portada="1") se ocultan para no
//    mostrar dos veces el mismo producto.
(function() {
    const POR_PAGINA = 30;
    let paginaActual = 1;
    let tarjetasVisibles = [];
    let modoEstructurado = true;
    let listaPaginas = [];          // números de página disponibles (modo estructurado)

    function esPortada(c) { return c.getAttribute('data-portada') === '1'; }
    function estaOculta(c) {
        return c.classList.contains('oculto') || c.classList.contains('oculto-forma-carrusel');
    }

    function obtenerTodas() {
        return Array.from(document.querySelectorAll('#gridProductos .card-dinamica'));
    }

    // Hay filtro activo si alguna tarjeta REAL (no copia de la portada) está oculta por un filtro
    function hayFiltroActivo() {
        return obtenerTodas().some(function(c) { return !esPortada(c) && estaOculta(c); });
    }

    function tituloPagina(num) {
        if (num === 1) return 'Lo mejor de cada categoría';
        return '';
    }

    function calcularTotalPaginas() {
        return modoEstructurado ? listaPaginas.length : Math.ceil(tarjetasVisibles.length / POR_PAGINA);
    }

    function tarjetasDeLaPagina(num) {
        if (modoEstructurado) {
            return tarjetasVisibles.filter(function(c) { return parseInt(c.getAttribute('data-pagina'), 10) === num; });
        }
        return tarjetasVisibles.slice((num - 1) * POR_PAGINA, num * POR_PAGINA);
    }

    function mostrarPagina(num) {
        if (modoEstructurado && listaPaginas.length && listaPaginas.indexOf(num) === -1) num = listaPaginas[0];
        paginaActual = num;
        // Guardar página en el hash de la URL para que persista al recargar
        var nuevoHash = (window.location.hash || '').replace(/#?pagina=\d+/, '').replace(/^#?&/, '').replace(/^#/, '') || '';
        var hashFinal = (nuevoHash ? nuevoHash + '&' : '') + 'pagina=' + num;
        if (window.history && window.history.replaceState) {
            window.history.replaceState(null, '', '#' + hashFinal);
        }
        // Quita paginacion-oculto a todas
        obtenerTodas().forEach(function(c) { c.classList.remove('paginacion-oculto'); });

        if (modoEstructurado) {
            tarjetasVisibles.forEach(function(card) {
                if (parseInt(card.getAttribute('data-pagina'), 10) !== num) card.classList.add('paginacion-oculto');
            });
        } else {
            // En modo filtrado las copias de la portada no se muestran (ya aparecen en su página real)
            obtenerTodas().forEach(function(c) { if (esPortada(c)) c.classList.add('paginacion-oculto'); });
            var inicio = (num - 1) * POR_PAGINA;
            var fin = inicio + POR_PAGINA;
            tarjetasVisibles.forEach(function(card, i) {
                if (i < inicio || i >= fin) card.classList.add('paginacion-oculto');
            });
        }
        renderControles();
        insertarBarrasCategoriaProductos();
        if (_scrollAlCambiarPagina) {
            var grid = document.getElementById('gridProductos');
            if (grid) {
                grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }
    }

    var _scrollAlCambiarPagina = false;

    function irAPagina(n) {
        _scrollAlCambiarPagina = true; mostrarPagina(n); _scrollAlCambiarPagina = false;
    }

    function renderControles() {
        const total = calcularTotalPaginas();
        const enPagina = tarjetasDeLaPagina(paginaActual).length;
        const hayTarjetas = obtenerTodas().length > 0;
        let infoTexto;
        if (tarjetasVisibles.length === 0) {
            infoTexto = hayTarjetas ? 'Sin resultados para ese filtro' : '';
        } else if (modoEstructurado) {
            var t = tituloPagina(paginaActual);
            infoTexto = 'Página ' + (listaPaginas.indexOf(paginaActual) + 1) + ' de ' + listaPaginas.length + (t ? ' · ' + t : '') + ' · ' + enPagina + ' productos';
        } else {
            infoTexto = "Mostrando " + ((paginaActual-1)*POR_PAGINA+1) + "\u2013" + ((paginaActual-1)*POR_PAGINA+enPagina) + " de " + tarjetasVisibles.length + " productos";
        }

        ['pagInfoArriba', 'pagInfoAbajo'].forEach(function(id) {
            var el = document.getElementById(id);
            if (el) el.textContent = infoTexto;
        });

        // Lista de páginas que se dibujan como botones
        var paginas = modoEstructurado ? listaPaginas.slice() : Array.from({length: total}, function(_, k) { return k + 1; });
        var posActual = paginas.indexOf(paginaActual);

        ['pagControlesArriba', 'pagControlesAbajo'].forEach(function(id) {
            var cont = document.getElementById(id);
            if (!cont) return;
            cont.innerHTML = '';
            if (total <= 1) {
                // Limpiar el hash de página para que no quede sucio al quitar filtros
                if (window.history && window.history.replaceState) {
                    var hashLimpio = (window.location.hash || '').replace(/#?pagina=\d+/, '').replace(/^#?&/, '').replace(/^#/, '');
                    window.history.replaceState(null, '', hashLimpio ? '#' + hashLimpio : window.location.pathname);
                }
                return;
            }

            var btnPrev = document.createElement('button');
            btnPrev.className = 'btn-pag';
            btnPrev.textContent = '\u2190 Anterior';
            btnPrev.disabled = posActual <= 0;
            btnPrev.onclick = function() { irAPagina(paginas[posActual - 1]); };
            cont.appendChild(btnPrev);

            paginas.forEach(function(pg) {
                var btn = document.createElement('button');
                btn.className = 'btn-pag' + (pg === paginaActual ? ' activo' : '');
                btn.textContent = modoEstructurado ? (paginas.indexOf(pg) + 1) : pg;
                var tt = modoEstructurado ? tituloPagina(pg) : '';
                if (tt) btn.title = tt;
                btn.onclick = function() { irAPagina(pg); };
                cont.appendChild(btn);
            });

            var btnNext = document.createElement('button');
            btnNext.className = 'btn-pag';
            btnNext.textContent = 'Siguiente \u2192';
            btnNext.disabled = posActual === -1 || posActual >= paginas.length - 1;
            btnNext.onclick = function() { irAPagina(paginas[posActual + 1]); };
            cont.appendChild(btnNext);
        });
    }

    var _primeraVez = true;

    function actualizarPaginacion() {
        modoEstructurado = !hayFiltroActivo();
        var visibles = obtenerTodas().filter(function(c) { return !estaOculta(c); });
        if (modoEstructurado) {
            tarjetasVisibles = visibles;
            var vistos = {};
            tarjetasVisibles.forEach(function(c) {
                var pg = parseInt(c.getAttribute('data-pagina'), 10);
                if (!isNaN(pg)) vistos[pg] = true;
            });
            listaPaginas = Object.keys(vistos).map(Number).sort(function(x, y) { return x - y; });
            // Tarjetas sin página asignada (no debería pasar): se tratan como página 1
            tarjetasVisibles.forEach(function(c) { if (isNaN(parseInt(c.getAttribute('data-pagina'), 10))) c.setAttribute('data-pagina', '1'); });
            if (!listaPaginas.length && tarjetasVisibles.length) listaPaginas = [1];
        } else {
            tarjetasVisibles = visibles.filter(function(c) { return !esPortada(c); });
            listaPaginas = [];
        }
        var paginaInicial = 1;
        // Solo restaurar la página guardada en el hash durante la carga inicial,
        // no al cambiar filtros (para evitar mostrar páginas desincronizadas).
        if (_primeraVez) {
            var hash = window.location.hash || '';
            var match = hash.match(/pagina=(\d+)/);
            var paginaGuardada = match ? parseInt(match[1]) : 1;
            var valida = modoEstructurado
                ? listaPaginas.indexOf(paginaGuardada) !== -1
                : (paginaGuardada <= Math.ceil(tarjetasVisibles.length / POR_PAGINA));
            paginaInicial = (paginaGuardada > 1 && valida) ? paginaGuardada : 1;
            _primeraVez = false;
        }
        mostrarPagina(paginaInicial);
    }

    // Escuchar el evento de catálogo cargado (Google Sheets) en lugar de usar un timeout fijo
    document.addEventListener('catalogoCargado', function() {
        // Detectar el modo activo antes de que el catálogo cargara
        var btnActivo = document.querySelector('.btn-modo-velas.activo');
        var mapaIDs = {
            'btnModoTodosProductos':  'mostrar_todo',
            'btnModoArreglos':        'arreglos',
            'btnModoPaquetes':        'paquetes',
            'btnModoEtiquetas':       'etiquetas'
        };
        var modoActual = btnActivo ? (mapaIDs[btnActivo.id] || 'mostrar_todo') : 'mostrar_todo';

        if (typeof window.cambiarModoVelas === 'function') {
            // Pasar por mostrar_todo para que la paginacion cuente todas las cards...
            window.cambiarModoVelas('mostrar_todo');
            // ...luego restaurar el modo activo de inmediato para mantener el layout correcto.
            window.cambiarModoVelas(modoActual);
        } else {
            actualizarPaginacion();
        }
    });

    // También respaldo con _ready por si el catálogo ya estaba listo al iniciar
    _ready(function() {
        // Solo dispara si ya hay tarjetas en el grid (catálogo estático o carga muy rápida)
        setTimeout(function() {
            if (document.querySelectorAll('#gridProductos .card-dinamica').length > 0) {
                actualizarPaginacion();
            }
        }, 300);
    });

    window.actualizarPaginacion = actualizarPaginacion;
    window.irAPaginaCatalogo = irAPagina;
})();



        // ===== BANNER: IMÁGENES ALEATORIAS DEL CATÁLOGO =====
        // Se ejecuta después de que el catálogo cargue para tener las cards disponibles
        function _llenarBannerAleatorio() {
            const tarjetasCatalogo = document.querySelectorAll('.card-dinamica');
            const imagenesCatalogo = [];

            tarjetasCatalogo.forEach(card => {
                const numProducto = card.getAttribute('data-num');
                const img = card.querySelector('.img-contenedor-dinamico img');
                if (img && img.src) {
                    imagenesCatalogo.push({ src: img.getAttribute('src'), num: numProducto });
                }
            });

            if (imagenesCatalogo.length === 0) return;

            // Mezcla aleatoria (Fisher-Yates)
            for (let i = imagenesCatalogo.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [imagenesCatalogo[i], imagenesCatalogo[j]] = [imagenesCatalogo[j], imagenesCatalogo[i]];
            }

            // Llena los slots del banner (limpiando primero)
            const slots = document.querySelectorAll('.banner-slot');
            slots.forEach((slot, index) => {
                slot.innerHTML = '';
                const item = imagenesCatalogo[index % imagenesCatalogo.length];
                const img = document.createElement('img');
                img.src = item.src;
                img.alt = 'Producto ' + item.num;

                const num = document.createElement('span');
                num.className = 'banner-num';
                num.textContent = '#' + item.num;

                slot.appendChild(img);
                slot.appendChild(num);
            });
        }
        document.addEventListener('catalogoCargado', _llenarBannerAleatorio);

        const sliderPrecio = document.getElementById('filtroPrecio');
        const txtPrecioMax = document.getElementById('txtPrecioMax');
        // tarjetas se obtiene dinámicamente para incluir las cargadas desde Google Sheets
        let formaActiva = 'todos';
        let eventoActivo = 'todos';
        let precioMaximoActivo = 500;

        function aplicarFiltros() {
            const tarjetas = document.querySelectorAll('.card-dinamica');
            tarjetas.forEach(tarjeta => {
                const fTarjeta = (tarjeta.getAttribute('data-forma') || '').trim().toLowerCase();
                const eTarjeta = (tarjeta.getAttribute('data-evento') || '').trim().toLowerCase();
                const pTarjeta = parseInt(tarjeta.getAttribute('data-precio')) || 0;

                const cumpleForma  = (formaActiva  === 'todos' || fTarjeta === formaActiva);
                const cumpleEvento = (eventoActivo === 'todos' || eTarjeta === eventoActivo);
                const cumplePrecio = (pTarjeta <= precioMaximoActivo);

                tarjeta.classList.toggle('oculto', !(cumpleForma && cumpleEvento && cumplePrecio));
            });

            // Actualizar paginación tras filtrar
            if (typeof window.actualizarPaginacion === 'function') {
                window.actualizarPaginacion();
            }

            // Indicador visual: resaltar encabezados de filtros activos
            var _elFormas = document.querySelector('#filtro-formas');
            if (_elFormas && _elFormas.closest('.filtro-bloque')) {
                var _lbFormas = _elFormas.closest('.filtro-bloque').querySelector('label');
                if (_lbFormas) _lbFormas.style.color = formaActiva !== 'todos' ? '#8c7565' : '';
            }
            var _elEventos = document.querySelector('#filtro-eventos');
            if (_elEventos && _elEventos.closest('.filtro-bloque')) {
                var _lbEventos = _elEventos.closest('.filtro-bloque').querySelector('label');
                if (_lbEventos) _lbEventos.style.color = eventoActivo !== 'todos' ? '#4b6b94' : '';
            }
        }

        // Filtro de FORMA — selección exclusiva dentro del grupo
        document.querySelectorAll('#filtro-formas .btn-filtro').forEach(boton => {
            boton.addEventListener('click', () => {
                document.querySelectorAll('#filtro-formas .btn-filtro').forEach(b => b.classList.remove('activo'));
                boton.classList.add('activo');
                formaActiva = (boton.getAttribute('data-forma') || 'todos').trim().toLowerCase();
                aplicarFiltros();
            });
        });

        // Filtro de EVENTO — selección exclusiva dentro del grupo, independiente del de forma
        document.querySelectorAll('#filtro-eventos .btn-filtro').forEach(boton => {
            boton.addEventListener('click', () => {
                document.querySelectorAll('#filtro-eventos .btn-filtro').forEach(b => b.classList.remove('activo'));
                boton.classList.add('activo');
                eventoActivo = (boton.getAttribute('data-evento') || 'todos').trim().toLowerCase();
                aplicarFiltros();
            });
        });

        if (sliderPrecio) {
            sliderPrecio.addEventListener('input', (e) => {
                precioMaximoActivo = parseInt(e.target.value);
                if (txtPrecioMax) txtPrecioMax.textContent = `$${precioMaximoActivo} MXN`;
                aplicarFiltros();
            });
        }
    


    // ── Helper: convierte data-red-* (JSON array de URLs) a objetos para _videosRedes ──
    function _parsearRedsCard(card, attr, tipo) {
        var raw = card.getAttribute(attr) || '[]';
        var urls;
        try { urls = JSON.parse(raw); } catch(e) { urls = []; }
        return urls.map(function(url, i) {
            url = url.trim();
            if (!url) return null;
            if (tipo === 'youtube') {
                // Extraer ID de YouTube desde URL completa o ID directo
                var ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
                var ytId = ytMatch ? ytMatch[1] : url;
                return { tipo: 'youtube', id: ytId, titulo: 'Video ' + (i+1) };
            }
            return { tipo: tipo, url: url, titulo: tipo.charAt(0).toUpperCase()+tipo.slice(1)+' ' + (i+1) };
        }).filter(Boolean);
    }

    // ===== MODAL DE PRODUCTO (rediseñado) =====
    let galeriaImagenes = [];
    let galeriaVideoPrincipal = '';   // URL/embed del video principal del producto
    let galeriaIndice = 0;

    // ── Video del producto (columna F): botón tipo barra + reproductor ──
    function extraerIdYoutube(texto) {
        var m = String(texto || '').match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^"'\s]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
        return m ? m[1] : '';
    }

    function actualizarBotonVideoProducto() {
        var btn = document.getElementById('mpBtnVideo');
        if (!btn) return;
        // Sin link válido de YouTube → la barra no aparece en absoluto
        btn.style.display = extraerIdYoutube(galeriaVideoPrincipal) ? 'block' : 'none';
    }

    function abrirVideoProducto() {
        var id = extraerIdYoutube(galeriaVideoPrincipal);
        if (!id) return;
        cerrarVideoProducto();
        var ov = document.createElement('div');
        ov.id = 'mpVideoOverlay';
        ov.onclick = function(e) { if (e.target === ov) cerrarVideoProducto(); };
        var caja = document.createElement('div');
        caja.className = 'mp-video-caja';
        var x = document.createElement('button');
        x.type = 'button'; x.className = 'mp-video-cerrar'; x.textContent = '✕';
        x.setAttribute('aria-label', 'Cerrar video');
        x.onclick = cerrarVideoProducto;
        var ifr = document.createElement('iframe');
        ifr.src = 'https://www.youtube.com/embed/' + id + '?rel=0&autoplay=1';
        ifr.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
        ifr.setAttribute('allowfullscreen', '');
        caja.appendChild(x); caja.appendChild(ifr); ov.appendChild(caja);
        document.body.appendChild(ov);
    }

    function cerrarVideoProducto() {
        var ov = document.getElementById('mpVideoOverlay');
        if (ov) ov.remove(); // al quitar el iframe el video se detiene
    }
    window.abrirVideoProducto = abrirVideoProducto;
    window.cerrarVideoProducto = cerrarVideoProducto;
    document.addEventListener('keydown', function(e) { if (e.key === 'Escape') cerrarVideoProducto(); });

    function abrirModalProducto(card) {
        // ── ¿Este producto pertenece al grupo "Velas" (traído de Velas Kukúmita)? ──
        const esGrupoVelas = (card.getAttribute('data-origen-externo') || '') === 'velas';

        // Para productos del grupo "Velas": ocultar Favoritos/Carrito/Compartir y
        // mostrar solo WhatsApp + "Ver Página de Velas" (enlaza a velaskukumita.com).
        const filaFavCarrito = document.getElementById('mpFilaFavCarrito');
        const btnCompartirModal = document.getElementById('mpBtnCompartir');
        const btnVerVelasModal = document.getElementById('mpBtnVerVelas');
        if (filaFavCarrito) filaFavCarrito.style.display = esGrupoVelas ? 'none' : '';
        if (btnCompartirModal) btnCompartirModal.style.display = esGrupoVelas ? 'none' : '';
        if (btnVerVelasModal) btnVerVelasModal.style.display = esGrupoVelas ? '' : 'none';

        const nombre = card.getAttribute('data-nombre') || card.querySelector('h3')?.textContent || 'Producto';
        const descripcion = card.getAttribute('data-descripcion') || '';
        const alto = card.getAttribute('data-alto') || '';
        const ancho = card.getAttribute('data-ancho') || '';
        const existencia = parseInt(card.getAttribute('data-existencia') || '0') || 0;
        const imagenesJSON = card.getAttribute('data-imagenes');
        const precioNum = card.getAttribute('data-precio') || '';
        const precioBazar = card.getAttribute('data-precio-bazar') || '';

        // ── Video principal (si existe, va PRIMERO en la galería) ──
        galeriaVideoPrincipal = (card.getAttribute('data-video') || '').trim();
        actualizarBotonVideoProducto();

        try {
            galeriaImagenes = imagenesJSON ? JSON.parse(imagenesJSON) : [];
        } catch(e) { galeriaImagenes = []; }

        if (galeriaImagenes.length === 0) {
            const imgPrincipal = card.querySelector('.img-contenedor-dinamico img');
            if (imgPrincipal) galeriaImagenes = [imgPrincipal.getAttribute('src')];
        }

        // ── Poblar _videosRedes desde los atributos de la card ──
        try { _videosRedes.youtube   = _parsearRedsCard(card, 'data-red-youtube',   'youtube');   } catch(e) {}
        try { _videosRedes.facebook  = _parsearRedsCard(card, 'data-red-facebook',  'facebook');  } catch(e) {}
        try { _videosRedes.instagram = _parsearRedsCard(card, 'data-red-instagram', 'instagram'); } catch(e) {}
        try { _videosRedes.tiktok    = _parsearRedsCard(card, 'data-red-tiktok',    'tiktok');    } catch(e) {}

        galeriaIndice = 0;
        document.getElementById('modalProdTitulo').textContent = nombre;

        // Fila de precios (Original izquierda / Bazar derecha, misma altura)
        const precioBadge     = document.getElementById('modalPrecioSuperior');
        const precioFila      = document.getElementById('mpPrecioOriginalFila');
        const bazarFila       = document.getElementById('mpPrecioBazarFila');
        const bazarValor      = document.getElementById('mpPrecioBazarValor');
        const filaCompleta    = document.getElementById('mpPrecioFilaCompleta');

        if (precioNum) {
            precioBadge.textContent = '$' + precioNum + ' MXN';
            precioFila.style.display = 'block';
        } else {
            precioFila.style.display = 'none';
        }
        if (precioBazar) {
            bazarValor.textContent = '$' + precioBazar + ' MXN';
            bazarFila.style.display = 'block';
        } else {
            bazarFila.style.display = 'none';
        }
        // Mostrar/ocultar fila contenedora
        if (filaCompleta) filaCompleta.style.display = (precioNum || precioBazar) ? 'flex' : 'none';

        // Tags inline — SUB-ETIQUETAS (oferta/más vendido) + etiquetas de evento
        // La etiqueta PRINCIPAL se inyecta por inyectarEtiquetasModal()
        const tagsInline = document.getElementById('modalTagsInline');
        tagsInline.innerHTML = '';
        tagsInline.style.display = 'none'; // colapsadas por defecto

        // Limpiar también zona etiqueta principal
        const zonaPrincipal = document.getElementById('mpEtiquetaPrincipalZona');
        if (zonaPrincipal) { zonaPrincipal.innerHTML = ''; zonaPrincipal.style.display = 'none'; }

        // Ocultar botón toggle hasta saber si hay sub-etiquetas
        const btnToggleSub = document.getElementById('mpBtnMostrarSubetiquetas');
        if (btnToggleSub) btnToggleSub.style.display = 'none';

        // — Sub-etiquetas (desde data-subtags: cirio, tazón, stich, etc.) —
        const dataForma = card.getAttribute('data-forma') || '';
        const subtags = (card.getAttribute('data-subtags') || '').split('|').map(s => s.trim()).filter(Boolean);
        let haySubetiquetas = false;
        if (subtags.length > 0) {
            haySubetiquetas = true;
            const rowForma = document.createElement('div');
            rowForma.style.cssText = 'display: flex; flex-wrap: wrap; gap: 5px; width: 100%; margin-bottom: 6px;';
            const labelFm = document.createElement('div');
            labelFm.textContent = 'Sub-etiquetas';
            labelFm.style.cssText = 'font-size: 10px; font-weight: 700; color: #705c4f; text-transform: uppercase; letter-spacing: 0.5px; width: 100%; margin-bottom: 4px;';
            rowForma.appendChild(labelFm);
            subtags.forEach(tag => {
                const spanForma = document.createElement('span');
                spanForma.textContent = tag;
                spanForma.style.cssText = 'background: #e8e0d7; color: #705c4f; font-size: 11px; padding: 3px 9px; border-radius: 12px; font-weight: 600;';
                rowForma.appendChild(spanForma);
            });
            tagsInline.appendChild(rowForma);
        }

        // — Etiquetas de Evento —
        const dataEvento = card.getAttribute('data-evento') || '';
        const eventoMap = {
            'bautizo': 'Bautizo', 'primera-comunion': 'Primera Comunión',
            'fin-novenario': 'Fin de Novenario', 'quince-anos': 'Quinceaños',
            'quinceanos': 'Quinceaños', 'quinceanera': 'Quinceañera',
            'boda': 'Boda', 'baby-shower': 'Baby Shower', 'babyshower': 'Baby Shower',
            'aniversario-luctuoso': 'Aniversario Luctuoso', 'aniversario': 'Aniversario',
            'confirmacion': 'Confirmación',
            'despedida-soltera': 'Despedida de Soltera', 'despedida': 'Despedida de Soltera',
            'graduacion': 'Graduación',
            'primera-comunion': 'Primera Comunión', 'comunion': 'Primera Comunión',
            'fin-novenario': 'Fin de Novenario', 'novenario': 'Fin de Novenario',
            // Eventos del formulario "Agregar producto"
            'primera-comunion': 'Primera comunión',
            'bautizo': 'Bautizo',
            'boda': 'Boda',
            'quince-anos': 'Quince años',
            'baby-shower': 'Baby shower',
            'graduacion': 'Graduación',
            'aniversario-luctuoso': 'Aniv. luctuoso',
            'fin-novenario': 'Fin de novenario',
            'despedida-soltera': 'Despedida de soltera',
            'despedida-soltero': 'Despedida de soltero',
            'confirmacion': 'Confirmación',
            'compromiso': 'Compromiso',
            'cumpleanos': 'Cumpleaños',
            'aniversario-de-bodas': 'Aniversario de bodas',
            'revelacion-de-genero': 'Revelación de género',
            'religioso': 'Religioso',
            'posada': 'Posada',
            'navidad': 'Navidad',
            'ano-nuevo': 'Año nuevo',
            'dia-de-las-madres': 'Día de las madres',
            'dia-del-padre': 'Día del padre',
            'dia-de-san-valentin': 'Día de San Valentín',
            'dia-del-nino': 'Día del niño',
            'dia-de-muertos': 'Día de muertos',
            'ordenacion-sacerdotal': 'Ordenación sacerdotal',
            'jubilacion': 'Jubilación',
            'apertura-de-negocio': 'Apertura de negocio',
            'condolencias': 'Condolencias',
            'sin evento': '', 'sin-evento': ''
        };
        // Normalizar: quitar acentos y convertir a minúsculas para comparar
        function _normEvento(s) {
            return s.toLowerCase()
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .replace(/\s+/g, '-');
        }
        // Buscar en el mapa con y sin normalización
        function _lookupEvento(slug) {
            if (eventoMap[slug] !== undefined) return eventoMap[slug];
            var norm = _normEvento(slug);
            if (eventoMap[norm] !== undefined) return eventoMap[norm];
            // Si no está en el mapa, mostrarlo tal como viene (con mayúscula inicial)
            return slug.charAt(0).toUpperCase() + slug.slice(1);
        }
        const eventoSlots = dataEvento.split(/\s+/).filter(e => e && e !== 'sin' && e !== 'evento');
        if (eventoSlots.length > 0) {
            haySubetiquetas = true;
            const labelEv = document.createElement('div');
            labelEv.textContent = 'Etiquetas de Evento';
            labelEv.style.cssText = 'font-size: 10px; font-weight: 700; color: #4b6b94; text-transform: uppercase; letter-spacing: 0.5px; width: 100%; margin-bottom: 4px;';
            tagsInline.appendChild(labelEv);
            const rowEv = document.createElement('div');
            rowEv.style.cssText = 'display: flex; flex-wrap: wrap; gap: 5px; width: 100%;';
            eventoSlots.forEach(slug => {
                const span = document.createElement('span');
                span.textContent = _lookupEvento(slug);
                span.style.cssText = 'background: #e3edf7; color: #4b6b94; font-size: 11px; padding: 3px 9px; border-radius: 12px; font-weight: 600;';
                rowEv.appendChild(span);
            });
            tagsInline.appendChild(rowEv);
        }

        // Mostrar botón toggle solo si hay algo que desplegar
        if (btnToggleSub) btnToggleSub.style.display = haySubetiquetas ? 'inline-block' : 'none';

        // Descripción
        const descTexto = document.getElementById('modalDescripcionTexto');
        const descZona  = document.getElementById('modalDescripcionZona');
        if (descripcion && descripcion !== 'Descripción del producto.') {
            descTexto.textContent = descripcion;
            descZona.style.display = '';
        } else {
            descZona.style.display = 'none';
        }

        // Alto y Ancho
        const dimZona   = document.getElementById('modalDimensionesZona');
        const altoZona  = document.getElementById('modalAltoZona');
        const altoTexto = document.getElementById('modalAltoTexto');
        const anchoZona = document.getElementById('modalAnchoZona');
        const anchoTexto= document.getElementById('modalAnchoTexto');
        if (alto || ancho) {
            if (alto) { altoTexto.textContent = alto; altoZona.style.display = 'block'; }
            else       { altoZona.style.display = 'none'; }
            if (ancho) { anchoTexto.textContent = ancho; anchoZona.style.display = 'block'; }
            else        { anchoZona.style.display = 'none'; }
            dimZona.style.display = 'block';
        } else {
            dimZona.style.display = 'none';
        }

        // ── Stock / Existencia ──
        const existenciaZona  = document.getElementById('modalExistenciaZona');
        const existenciaTexto = document.getElementById('modalExistenciaTexto');
        if (existenciaZona && existenciaTexto) {
            if (existencia > 0) {
                existenciaTexto.textContent = existencia;
                existenciaZona.style.display = 'block';
            } else {
                existenciaZona.style.display = 'none';
            }
        }
        const aditivosScroll = document.getElementById('modalAditivosScroll');
        const aditivosZona   = document.getElementById('modalAditivosZona');
        aditivosScroll.innerHTML = '';

        let subImagenes = [];
        try { subImagenes = JSON.parse(card.getAttribute('data-sub-imagenes') || '[]'); } catch(e) {}

        function _normTexto(s) {
            return (s || '').trim().toLowerCase()
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .replace(/\s+/g, ' ');
        }

        if (subImagenes.length > 0) {
            const urlACard    = {};
            const nombreACard = {};
            document.querySelectorAll('.card-dinamica').forEach(function(c) {
                try {
                    const imgs = JSON.parse(c.getAttribute('data-imagenes') || '[]');
                    imgs.forEach(function(u) { if (u) urlACard[u.trim()] = c; });
                } catch(e) {}
                const n = _normTexto(c.getAttribute('data-nombre') || '');
                if (n) nombreACard[n] = c;
            });

            function buscarCardPorNombre(entrada) {
                const norm = _normTexto(entrada);
                // No buscar coincidencias parciales con cadenas muy cortas (evita falsos positivos con números)
                if (norm.length < 3) return null;
                if (nombreACard[norm]) return nombreACard[norm];
                const claves = Object.keys(nombreACard);
                for (let k = 0; k < claves.length; k++) {
                    if (claves[k].includes(norm) || norm.includes(claves[k])) {
                        return nombreACard[claves[k]];
                    }
                }
                return null;
            }

            function esURL(s) {
                return /^https?:\/\//i.test(s) || /^\//.test(s) || /\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i.test(s);
            }

            console.log('[Aditamentos] SubImagenes de "' + nombre + '":', subImagenes);

            subImagenes.forEach(function(entrada) {
                entrada = (entrada || '').trim();
                if (!entrada) return;

                // Descartar entradas que sean solo números (podrían ser datos de otra columna)
                if (/^\d+$/.test(entrada)) return;
                // Descartar entradas demasiado cortas que no sean URLs
                if (entrada.length < 3 && !/^https?:\/\//i.test(entrada)) return;

                let cardRelacionada = null;
                let srcImagen = '';

                if (esURL(entrada)) {
                    cardRelacionada = urlACard[entrada] || null;
                    srcImagen = entrada;
                } else {
                    cardRelacionada = buscarCardPorNombre(entrada);
                    if (cardRelacionada) {
                        try {
                            const imgs = JSON.parse(cardRelacionada.getAttribute('data-imagenes') || '[]');
                            srcImagen = imgs[0] || '';
                        } catch(e) {}
                    }
                }

                if (!srcImagen && !cardRelacionada) return;

                const nombreRel = cardRelacionada ? (cardRelacionada.getAttribute('data-nombre') || entrada) : entrada;
                const item = document.createElement('div');
                item.style.cssText = 'flex-shrink:0; display:flex; flex-direction:column; align-items:center; gap:6px;' +
                    (cardRelacionada ? ' cursor:pointer;' : '');

                const wrap = document.createElement('div');
                wrap.style.cssText = 'position:relative; width:90px; height:90px; border-radius:12px; overflow:hidden;' +
                    ' border:2px solid #e8ddd5; transition:border-color 0.2s, transform 0.18s, box-shadow 0.18s;' +
                    ' box-shadow:0 2px 8px rgba(0,0,0,0.07);';
                if (cardRelacionada) {
                    wrap.onmouseover = function() { this.style.borderColor='#c9a98a'; this.style.transform='translateY(-3px)'; this.style.boxShadow='0 6px 18px rgba(140,117,101,0.22)'; };
                    wrap.onmouseout  = function() { this.style.borderColor='#e8ddd5'; this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 8px rgba(0,0,0,0.07)'; };
                }

                if (srcImagen) {
                    const imgEl = document.createElement('img');
                    imgEl.src = srcImagen;
                    imgEl.alt = nombreRel;
                    imgEl.style.cssText = 'width:100%; height:100%; object-fit:cover; display:block;';
                    imgEl.onerror = function() {
                        wrap.innerHTML = '<div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f9f5f2;gap:4px;">' +
                            '<span style="font-size:22px;">🕯️</span>' +
                            '<span style="font-size:9px;color:#a89080;text-align:center;padding:0 6px;">' + nombreRel + '</span></div>';
                    };
                    wrap.appendChild(imgEl);
                } else {
                    wrap.innerHTML = '<div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f9f5f2;gap:4px;">' +
                        '<span style="font-size:22px;">🕯️</span>' +
                        '<span style="font-size:9px;color:#a89080;text-align:center;padding:0 6px;">' + nombreRel + '</span></div>';
                }

                if (cardRelacionada) {
                    const lupa = document.createElement('div');
                    lupa.style.cssText = 'position:absolute; bottom:4px; right:4px; width:20px; height:20px;' +
                        ' border-radius:50%; background:rgba(54,42,34,0.55); display:flex; align-items:center;' +
                        ' justify-content:center; font-size:10px; pointer-events:none;';
                    lupa.textContent = '🔍';
                    wrap.appendChild(lupa);
                }

                item.appendChild(wrap);

                const label = document.createElement('span');
                label.textContent = nombreRel;
                label.style.cssText = 'font-size:10px; font-weight:600; color:#8a7a70; text-align:center;' +
                    ' max-width:90px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;';
                item.appendChild(label);

                if (cardRelacionada) {
                    item.addEventListener('click', function() {
                        setTimeout(function() { abrirModalProducto(cardRelacionada); }, 60);
                    });
                }

                aditivosScroll.appendChild(item);
            });
            aditivosZona.style.display = aditivosScroll.children.length > 0 ? '' : 'none';
        } else {
            aditivosZona.style.display = 'none';
        }
        // Botón Favoritos modal
        const mpBtnFav = document.getElementById('mpBtnFavoritos');
        if (mpBtnFav) {
            const cardIdx = parseInt(card.getAttribute('data-idx'));
            mpBtnFav._cardIdx = cardIdx; // para que _syncTodo pueda actualizarlo
            const esFav = esFavorito(card);
            mpBtnFav.classList.toggle('guardado', esFav);
            mpBtnFav.textContent = esFav ? '❤️ En Favoritos' : '❤️ Favoritos';
            mpBtnFav.onclick = () => {
                toggleFavoritoCard(card);
                const ahora = esFavorito(card);
                mpBtnFav.classList.toggle('guardado', ahora);
                mpBtnFav.textContent = ahora ? '❤️ En Favoritos' : '❤️ Favoritos';
                mostrarToast(ahora ? '❤️ Añadido a favoritos' : '💔 Quitado de favoritos');
            };
        }

        // Botón Añadir al carrito modal — abre modal de cantidad
        const mpBtnCarrito = document.getElementById('mpBtnCarrito');
        if (mpBtnCarrito) {
            mpBtnCarrito.onclick = () => {
                abrirModalCantidad(card);
            };
        }

        // Botón WhatsApp
        document.getElementById('mpBtnWhatsapp').onclick = () => {
            const textoPlano = 'Hola, me interesa el producto: ' + nombre + (precioNum ? ' ($' + precioNum + ' MXN)' : '');
            const imagenProducto = (galeriaImagenes && galeriaImagenes[0]) || '';
            compartirConImagenOFallback(textoPlano, imagenProducto, '524431322032');
        };

        // Botón Compartir — actualiza OG y abre submenu
        document.getElementById('mpBtnCompartir').onclick = (e) => {
            e.stopPropagation();
            const url    = window.location.origin + window.location.pathname + '?producto=' + encodeURIComponent(nombre);
            const urlOG  = (typeof _urlOG === 'function') ? _urlOG(url) : url;
            // Actualizar meta OG con este producto antes de compartir
            if (typeof _actualizarMetaOG === 'function') {
                _actualizarMetaOG(nombre, descripcion, galeriaImagenes[0] || '', urlOG);
            }
            abrirSubmenuCompartir(url, nombre, galeriaImagenes[0] || '', esGrupoVelas);
        };

        renderizarGaleria();

        document.getElementById('modalProducto').classList.add('abierto');
        document.body.style.overflow = 'hidden';
        _modalActivo = 'producto';
        setTimeout(() => {
            const caja = document.querySelector('.modal-producto-caja');
            if (caja) caja.scrollTop = 0;
        }, 30);

        // Redirigir scroll del mouse al interior del modal aunque el cursor esté en el overlay
        const _modalEl = document.getElementById('modalProducto');
        function _redirigirScrollModal(e) {
            const caja = _modalEl.querySelector('.modal-producto-caja');
            if (!caja) return;
            // Solo redirigir si el evento viene del overlay (no de dentro de la caja)
            if (!caja.contains(e.target)) {
                e.preventDefault();
                caja.scrollTop += e.deltaY;
            }
        }
        _modalEl._wheelHandler = _redirigirScrollModal;
        _modalEl.addEventListener('wheel', _redirigirScrollModal, { passive: false });

        if (history.state && history.state.modalAbierto) return;
        history.pushState({ modalAbierto: true, kukumitaModal: 'producto' }, '');

        // Inyectar etiquetas principales y de evento
        setTimeout(function() { inyectarEtiquetasModal(card); }, 0);
    }

    function cerrarModalProducto() {
        cerrarVideoProducto();
        const modalEl = document.getElementById('modalProducto');
        modalEl.classList.remove('abierto');
        // Limpiar el handler de scroll redirigido
        if (modalEl._wheelHandler) {
            modalEl.removeEventListener('wheel', modalEl._wheelHandler);
            delete modalEl._wheelHandler;
        }
        document.body.style.overflow = '';
        _modalActivo = null;
        if (history.state && history.state.modalAbierto) {
            history.replaceState(null, '');
        }
        // Restaurar meta OG genéricos
        document.dispatchEvent(new CustomEvent('modalProductoCerrado'));
        // Resetear sub-etiquetas a estado colapsado para el próximo producto
        var tagsInline = document.getElementById('modalTagsInline');
        var btnToggle  = document.getElementById('mpBtnMostrarSubetiquetas');
        if (tagsInline) tagsInline.style.display = 'none';
        if (btnToggle)  btnToggle.textContent = 'Ver sub-etiquetas ▾';
    }

    function renderizarGaleria() {
        const track = document.getElementById('modalGaleriaTrack');
        const dotsContainer = document.getElementById('modalDots');
        track.innerHTML = '';
        dotsContainer.innerHTML = '';

        // Limpiar listener anterior
        track._scrollHandler && track.removeEventListener('scroll', track._scrollHandler);

        // El video del producto ya no es un slide: se abre con la barra "Ver video" (mpBtnVideo)
        const slideOffset = 0;

        galeriaImagenes.forEach((src, i) => {
            const slide = document.createElement('div');
            slide.className = 'modal-galeria-slide';
            const img = document.createElement('img');
            img.src = src;
            img.alt = 'Imagen ' + (i + 1);
            if (i > 1) img.loading = 'lazy'; // con hasta 50 fotos, no se piden todas al abrir el producto
            // Clic en imagen abre zoom
            img.style.cursor = 'zoom-in';
            img.onclick = () => abrirZoomGaleria(i);
            slide.appendChild(img);
            track.appendChild(slide);

            const dot = document.createElement('div');
            const dotIdx = i + slideOffset;
            dot.className = 'modal-dot' + (dotIdx === 0 ? ' activo' : '');
            dot.onclick = () => irASlide(dotIdx);
            dotsContainer.appendChild(dot);
        });

        const totalSlides = galeriaImagenes.length + slideOffset;
        dotsContainer.style.display = totalSlides <= 1 ? 'none' : 'flex';

        actualizarNavegacion();

        track._scrollHandler = () => {
            const nuevoIndice = Math.round(track.scrollLeft / track.offsetWidth);
            if (nuevoIndice !== galeriaIndice) {
                galeriaIndice = nuevoIndice;
                actualizarNavegacion();
            }
        };
        track.addEventListener('scroll', track._scrollHandler, { passive: true });
    }

    function irASlide(indice) {
        const track = document.getElementById('modalGaleriaTrack');
        const _totalSlides = galeriaImagenes.length;
        galeriaIndice = Math.max(0, Math.min(indice, _totalSlides - 1));
        track.scrollTo({ left: galeriaIndice * track.offsetWidth, behavior: 'smooth' });
        actualizarNavegacion();
    }

    function moverGaleria(direccion) {
        irASlide(galeriaIndice + direccion);
    }

    function actualizarNavegacion() {
        const total = galeriaImagenes.length;
        document.getElementById('btnGalPrev').classList.toggle('oculto-nav', galeriaIndice === 0);
        document.getElementById('btnGalNext').classList.toggle('oculto-nav', galeriaIndice >= total - 1);
        document.getElementById('modalContador').textContent = total > 1 ? `${galeriaIndice + 1} / ${total}` : '';
        document.querySelectorAll('.modal-dot').forEach((dot, i) => {
            dot.classList.toggle('activo', i === galeriaIndice);
        });
    }

    // ── ZOOM LIGHTBOX ──────────────────────────────
    let zoomIndice = 0;

    function abrirZoomGaleria(indice) {
        zoomIndice = (indice !== undefined) ? indice : galeriaIndice;
        actualizarZoom();
        document.getElementById('zoomOverlay').classList.add('abierto');
        document.body.style.overflow = 'hidden';
    }

    function cerrarZoomGaleria() {
        document.getElementById('zoomOverlay').classList.remove('abierto');
    }

    function zoomNavegar(dir) {
        zoomIndice = Math.max(0, Math.min(zoomIndice + dir, galeriaImagenes.length - 1));
        actualizarZoom();
    }

    function actualizarZoom() {
        const total = galeriaImagenes.length;
        const img = document.getElementById('zoomImg');
        img.style.opacity = '0.4';
        img.src = galeriaImagenes[zoomIndice] || '';
        img.onload = () => { img.style.opacity = '1'; };
        document.getElementById('zoomContador').textContent = total > 1 ? `${zoomIndice + 1} / ${total}` : '';
        document.getElementById('zoomPrev').classList.toggle('oculto-zoom', zoomIndice === 0);
        document.getElementById('zoomNext').classList.toggle('oculto-zoom', zoomIndice >= total - 1);
    }

    // Teclado para zoom
    document.addEventListener('keydown', function(e) {
        const overlay = document.getElementById('zoomOverlay');
        if (!overlay.classList.contains('abierto')) return;
        if (e.key === 'Escape') cerrarZoomGaleria();
        if (e.key === 'ArrowLeft') zoomNavegar(-1);
        if (e.key === 'ArrowRight') zoomNavegar(1);
    });

    // Cerrar al hacer clic en el fondo del modal de producto
    document.getElementById('modalProducto').addEventListener('click', function(e) {
        if (e.target === this) cerrarModalProducto();
    });

    // ===== PLACEHOLDER PARA IMÁGENES NO ENCONTRADAS =====
    function mostrarPlaceholder(img) {
        const nombre = img.alt || 'Imagen próximamente';
        const contenedor = img.parentElement;
        img.style.display = 'none';
        const ph = document.createElement('div');
        ph.style.cssText = 'width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f5f0eb;color:#8c7565;text-align:center;padding:12px;box-sizing:border-box;';
        ph.innerHTML = `
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#c9b8a8" stroke-width="1.5" style="margin-bottom:8px;">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <path d="m21 15-5-5L5 21"/>
            </svg>
            <span style="font-size:11px;font-weight:700;color:#8c7565;">Imagen próximamente</span>
            <span style="font-size:10px;color:#b09080;margin-top:3px;">${nombre}</span>
        `;
        contenedor.appendChild(ph);
    }

    // ===== POST-PROCESADO DE CARDS (se ejecuta cada vez que el catálogo se renderiza) =====
    function postProcesarCards() {
        // Activar click en imagen de cada card
        document.querySelectorAll('.card-dinamica').forEach(card => {
            const imgContenedor = card.querySelector('.img-contenedor-dinamico');
            if (imgContenedor) {
                imgContenedor.style.cursor = 'pointer';
                // Evitar duplicar listeners usando un flag
                if (!imgContenedor._clickBound) {
                    imgContenedor._clickBound = true;
                    imgContenedor.addEventListener('click', () => abrirModalProducto(card));
                }
            }

            // Hint "Toca para ver detalles" (solo si no existe ya)
            if (!card.querySelector('.card-hint-tap')) {
                const hint = document.createElement('div');
                hint.className = 'card-hint-tap';
                hint.textContent = 'Toca para ver detalles';
                card.appendChild(hint);
            }

            // Sub-etiquetas debajo de la imagen desde data-subtags
            const infoDiv = card.querySelector('.img-contenedor-dinamico');
            if (infoDiv && !card.querySelector('.subtags-row')) {
                const subtags = (card.getAttribute('data-subtags') || '').split('|').map(s => s.trim()).filter(Boolean);
                if (subtags.length > 0) {
                    const tagsRow = document.createElement('div');
                    tagsRow.className = 'subtags-row';
                    tagsRow.style.cssText = 'display: flex; flex-wrap: wrap; gap: 3px; padding: 5px 6px 2px 6px;';
                    subtags.slice(0, 5).forEach(tag => {
                        const t = document.createElement('span');
                        t.textContent = tag;
                        t.style.cssText = 'font-size: 9px; padding: 2px 6px; border-radius: 10px; font-weight: 600; background: #e8e0d7; color: #705c4f;';
                        tagsRow.appendChild(t);
                    });
                    infoDiv.insertAdjacentElement('afterend', tagsRow);
                }
            }
        });

        // Agregar título "Decoraciones y Aditamentos" y completar hasta 3 recuadros
        document.querySelectorAll('.card-dinamica').forEach(card => {
            const primerRecuadro = card.querySelector('.recuadro-item');
            if (primerRecuadro) {
                const contenedorFlex = primerRecuadro.parentElement;
                if (contenedorFlex && !contenedorFlex.previousElementSibling?.classList.contains('titulo-aditivos-card')) {
                    const titulo = document.createElement('div');
                    titulo.className = 'titulo-aditivos-card';
                    titulo.style.cssText = 'font-size: 9px; font-weight: bold; color: #8a7a70; text-transform: uppercase; margin-bottom: 4px; letter-spacing: 0.4px;';
                    titulo.textContent = 'Decoraciones y Aditamentos';
                    contenedorFlex.parentElement.insertBefore(titulo, contenedorFlex);
                }
                const contenedorFlex2 = primerRecuadro.parentElement;
                const recuadrosActuales = contenedorFlex2.querySelectorAll('.recuadro-item').length;
                for (let i = recuadrosActuales; i < 3; i++) {
                    const vacio = document.createElement('div');
                    vacio.className = 'recuadro-item recuadro-vacio';
                    vacio.title = 'Espacio disponible';
                    vacio.style.cssText = 'width: 32px; height: 32px; border: 1px dashed #d4c5b8; border-radius: 4px; overflow: hidden; background: #f9f5f2; display: flex; align-items: center; justify-content: center; cursor: default;';
                    vacio.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#c9b8a8" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
                    contenedorFlex2.appendChild(vacio);
                }
            }
        });

        // Aplicar onerror placeholder a imágenes de producto
        document.querySelectorAll('.img-contenedor-dinamico img').forEach(img => {
            img.onerror = function() { mostrarPlaceholder(this); };
        });
    }

    // Ejecutar post-procesado cuando el catálogo asíncrono cargue
    document.addEventListener('catalogoCargado', postProcesarCards);
    // También ejecutar ahora por si ya hay cards en el DOM
    postProcesarCards();

    // ===== FUNCIÓN PARA REDIRIGIR A PRODUCTO DESDE ZONA DE OFERTAS =====
    function irAProducto(numProducto) {
        const card = document.querySelector(`.card-dinamica[data-num="${numProducto}"]`);
        if (card) {
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => abrirModalProducto(card), 400);
        }
    }

    // ===== INICIALIZAR SLOTS DE OFERTAS Y MÁS VENDIDOS =====
    document.querySelectorAll('.oferta-slot').forEach(slot => {
        const numProducto = slot.getAttribute('data-producto');
        const imagenCustom = slot.getAttribute('data-imagen');
        const placeholder = slot.querySelector('.oferta-placeholder');
        const imgWrap = slot.querySelector('.oferta-img-wrap');
        const infoNombre = slot.querySelector('.oferta-info-nombre');
        const infoPrecio = slot.querySelector('.oferta-info-precio');

        let imagenSrc = imagenCustom;
        let nombreProducto = '';
        let precioProducto = '';
        let cardRef = null;

        // Si hay número de producto, obtener datos del catálogo
        if (numProducto) {
            const card = document.querySelector(`.card-dinamica[data-num="${numProducto}"]`);
            if (card) {
                cardRef = card;
                nombreProducto = card.getAttribute('data-nombre') || '';
                precioProducto = card.getAttribute('data-precio') ? `$${card.getAttribute('data-precio')} MXN` : '';
                if (!imagenSrc) {
                    const imgPrincipal = card.querySelector('.img-contenedor-dinamico img');
                    if (imgPrincipal) imagenSrc = imgPrincipal.getAttribute('src');
                }
            }
        }

        // Mostrar imagen y datos si existe el producto
        if (imagenSrc && numProducto) {
            slot.classList.add('con-producto');
            if (placeholder) placeholder.style.display = 'none';
            if (imgWrap) {
                imgWrap.style.display = 'block';
                const img = document.createElement('img');
                img.src = imagenSrc;
                img.alt = nombreProducto || 'Producto';
                img.style.cssText = 'width:100%;height:100%;object-fit:cover;';
                img.onerror = function() { imgWrap.style.display = 'none'; if (placeholder) placeholder.style.display = 'flex'; };
                imgWrap.appendChild(img);
            }
            if (infoNombre) infoNombre.textContent = nombreProducto;
            if (infoPrecio) infoPrecio.textContent = precioProducto;

            // Abrir modal del producto al hacer clic
            slot.style.cursor = 'pointer';
            slot.addEventListener('click', () => {
                if (cardRef) {
                    cardRef.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    setTimeout(() => abrirModalProducto(cardRef), 300);
                }
            });
        }
    });





    // ===== MODO OSCURO =====
    function toggleModoOscuro() {
        document.body.classList.toggle('modo-oscuro');
        localStorage.setItem('velas-modo-oscuro', document.body.classList.contains('modo-oscuro') ? '1' : '0');
    }
    // Restaurar preferencia guardada
    if (localStorage.getItem('velas-modo-oscuro') === '1') {
        document.body.classList.add('modo-oscuro');
    }

    // ===== CAMBIO DE MODO: ARREGLOS / TODOS LOS PRODUCTOS =====
    function cambiarModoVelas(modo) {
        // Botones
        const btnTodosProductos = document.getElementById('btnModoTodosProductos');
        const btnArreglos       = document.getElementById('btnModoArreglos');
        const btnPaquetes       = document.getElementById('btnModoPaquetes');
        const btnEtiquetas      = document.getElementById('btnModoEtiquetas');

        const panelArr  = document.getElementById('panelArreglos');
        const panelEtiq = document.getElementById('panelEtiquetas');
        const panelTod  = document.getElementById('panelTodos');
        const bloqueArr = document.getElementById('bloqueFiltroPrecioArreglos');
        const bloqueTod = document.getElementById('bloqueFiltroPrecioTodos');
        const gridPrincipal   = document.getElementById('gridProductos');
        const gridEtiquetas   = document.getElementById('gridProductosEtiquetas');

        // Por defecto: grid principal visible, grid de etiquetas oculto.
        // (el bloque "etiquetas" de abajo invierte esto cuando corresponde)
        if (gridPrincipal) gridPrincipal.style.display = '';
        if (gridEtiquetas) gridEtiquetas.style.display = 'none';

        // Desactivar todos los botones y paneles
        [btnTodosProductos, btnArreglos, btnPaquetes, btnEtiquetas]
            .forEach(b => b && b.classList.remove('activo'));
        [panelArr, panelEtiq, panelTod]
            .forEach(p => p && p.classList.remove('visible'));
        if (bloqueArr) bloqueArr.style.display = 'none';
        if (bloqueTod) bloqueTod.style.display = 'none';

        if (modo === 'mostrar_todo') {
            if (btnTodosProductos) btnTodosProductos.classList.add('activo');
            if (panelTod) panelTod.classList.add('visible');
            if (bloqueTod) bloqueTod.style.display = 'block';
            _filtroBarraCategoriaActivo = null;
            aplicarFiltrosUnificados('mostrar_todo');
        } else if (modo === 'arreglos') {
            if (btnArreglos) btnArreglos.classList.add('activo');
            if (bloqueArr) bloqueArr.style.display = 'block';
            if (panelArr) panelArr.classList.add('visible');
            aplicarFiltrosArreglos();
        } else if (modo === 'paquetes') {
            if (btnPaquetes) btnPaquetes.classList.add('activo');
            if (panelTod) panelTod.classList.add('visible');
            if (bloqueTod) bloqueTod.style.display = 'block';
            aplicarFiltrosUnificados('paquetes');
        } else if (modo === 'etiquetas') {
            if (btnEtiquetas) btnEtiquetas.classList.add('activo');
            if (panelEtiq) panelEtiq.classList.add('visible');
            if (gridPrincipal) gridPrincipal.style.display = 'none';
            if (gridEtiquetas) gridEtiquetas.style.display = '';
            cargarProductosEtiquetas();
            aplicarFiltrosUnificados('etiquetas');
        } else {
            // Fallback: mostrar todo
            if (btnTodosProductos) btnTodosProductos.classList.add('activo');
            if (panelTod) panelTod.classList.add('visible');
            if (bloqueTod) bloqueTod.style.display = 'block';
            aplicarFiltrosUnificados('mostrar_todo');
        }
    }

    // Exponer funciones al scope global para que el HTML pueda llamarlas
    window.cambiarModoVelas         = cambiarModoVelas;

    // ===== SISTEMA DE BÚSQUEDA UNIFICADA =====

    // Estado de filtros activos por panel
    const filtrosUnificados = {
        arreglos:     { forma: 'todos', evento: 'todos' },
        todos:        { forma: 'todos', evento: 'todos' },
        mostrar_todo: {},
        etiquetas:    { evento: 'todos' },
        decoraciones: {}
    };

    // ── Utilidades de búsqueda inteligente ──────────────────────────────────
    // Quita acentos y pasa a minúsculas para comparar sin importar tildes ni mayúsculas
    function normalizarTexto(str) {
        return (str || '').toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    }

    // La búsqueda por texto (plurales, sinónimos, errores de dedo) vive en _busquedaCoincide().
    function coincideNombre(nombreCard, query, card) {
        if (!query || !query.trim()) return true;
        return _busquedaCoincide(_datosBusquedaCard(nombreCard, card), query);
    }
    // ────────────────────────────────────────────────────────────────────────

    function filtrarPorNombreUnificado(panel, valor) {
        aplicarFiltrosUnificados(panel);
    }

    function toggleDropdownFiltros(panel) {
        const dropdown = document.getElementById('dropdown' + capitalizar(panel));
        const btnFlecha = document.getElementById('btnFlecha' + capitalizar(panel));
        if (!dropdown) return;
        const abierto = dropdown.classList.toggle('abierto');
        if (btnFlecha) btnFlecha.classList.toggle('abierto', abierto);
        // Cerrar otros dropdowns
        ['arreglos','todos','etiquetas'].forEach(p => {
            if (p !== panel) {
                const dd = document.getElementById('dropdown' + capitalizar(p));
                const bf = document.getElementById('btnFlecha' + capitalizar(p));
                if (dd) dd.classList.remove('abierto');
                if (bf) bf.classList.remove('abierto');
            }
        });
    }

    function capitalizar(str) {
        const map = { arreglos: 'Arreglos', todos: 'Todos', etiquetas: 'Etiquetas', decoraciones: 'Decoraciones' };
        return map[str] || str.charAt(0).toUpperCase() + str.slice(1);
    }

    function toggleGrupoFiltro(grupoId) {
        const grupo = document.getElementById(grupoId);
        if (!grupo) return;
        const header = grupo.previousElementSibling;
        grupo.classList.toggle('abierto');
        if (header) header.classList.toggle('abierto');
    }

    function seleccionarTagFiltro(btn, panel, tipo, valor) {
        // Marcar activo dentro del grupo
        const grupoMap = {
            arreglos:  { forma: 'grupoFormaArreglos',   evento: 'grupoEventoArreglos' },
            todos:     { forma: 'grupoFormaTodos',       evento: 'grupoEventoTodos' },
            etiquetas: { evento: 'grupoEventoEtiquetas' }
        };
        const grupoId = grupoMap[panel]?.[tipo];
        if (grupoId) {
            document.querySelectorAll('#' + grupoId + ' .bbu-tag').forEach(b => b.classList.remove('activo'));
            btn.classList.add('activo');
        }
        // Guardar estado
        if (filtrosUnificados[panel]) filtrosUnificados[panel][tipo] = valor;
        aplicarFiltrosUnificados(panel);
    }

    // ── Helper: comprueba si una card tiene alguno de los tipos indicados ──
    function tieneTipo(card, ...buscar) {
        const rawTipos = (card.getAttribute('data-tipos') || card.getAttribute('data-tipo') || '');
        const tipos = rawTipos.toLowerCase().replace(/^"+|"+$/g, '').split(/[|,]/).map(s => s.trim().replace(/^"+|"+$/g, '')).filter(Boolean);
        const variantes = {
            'producto':        ['producto','productos'],
            'arreglo':         ['arreglo','arreglos'],
            'paquetes':        ['paquete','paquetes'],
            'decoracion':      ['decoracion','decoraciones','aditamento','aditamentos','centro de mesa','centro_de_mesa','centrodemesa'],
            'etiqueta':        ['etiqueta','etiquetas'],
            // Categorías de etiquetaprincipal (col G)
            'figuras':         ['figura','figuras'],
            'bases':           ['base','bases'],
            'macetas':         ['maceta','macetas'],
            'tazones':         ['tazon','tazones','tazón','tazónes'],
            'portavelas':      ['porta vela','porta velas','portavela','portavelas','porta_vela','porta_velas'],
            'portainciensos':  ['porta incienso','porta inciensos','portaincienso','portainciensos','porta_incienso','porta_inciensos'],
            'aditamentos':     ['aditamento','aditamentos'],
            // Alajero (alhajero): admite las variantes/erratas más comunes que se
            // escriben en la columna H (EtiquetaPrincipal) de la hoja de cálculo.
            'alajero':         ['alajero','alajeros','alajro','alajros','aljero','aljeros','ajalero','ajaleros','ajlaero','ajlaeros']
        };
        return buscar.some(function(b) {
            const lista = variantes[b] || [b];
            return tipos.some(function(t) { return lista.includes(t); });
        });
    }

    function aplicarFiltrosUnificados(panel) {
        const inputMap = {
            arreglos:     'inputBusquedaArreglos',
            todos:        'inputBusquedaTodos',
            etiquetas:    'inputBusquedaEtiquetas',
            decoraciones: 'inputBusquedaDecoraciones'
        };
        const inputEl = document.getElementById(inputMap[panel]);
        const textoBusq = (inputEl ? inputEl.value : '').trim().toLowerCase();
        const filtros = filtrosUnificados[panel] || {};
        const formaActiva  = filtros.forma  || 'todos';
        const eventoActivo = filtros.evento || 'todos';

        // Modos que filtran por etiquetaprincipal directamente
        const modosPorEtiqueta = ['paquetes'];

        document.querySelectorAll('.card-dinamica').forEach(card => {
            const formaCard  = (card.dataset.forma  || '').toLowerCase();
            const eventoCard = (card.dataset.evento || '').toLowerCase();
            const nombreCard = (card.getAttribute('data-nombre') || '').toLowerCase();

            const okNombre = coincideNombre(nombreCard, textoBusq, card);
            const okForma  = formaActiva  === 'todos' || formaCard === formaActiva;
            const okEvento = eventoActivo === 'todos' || eventoCard.split(' ').includes(eventoActivo);

            // Si hay texto de búsqueda activo, ignorar el filtro de tipo y buscar en TODOS los productos
            if (textoBusq) {
                card.classList.toggle('oculto', !okNombre);
            } else if (modosPorEtiqueta.includes(panel)) {
                // Filtrar por etiquetaprincipal usando tieneTipo con el nombre del modo
                card.classList.toggle('oculto', !tieneTipo(card, panel));
            } else if (panel === 'decoraciones') {
                card.classList.toggle('oculto', !tieneTipo(card, 'decoracion'));
            } else if (panel === 'etiquetas') {
                // Los productos de este panel vienen de una hoja dedicada (Hoja 2),
                // así que se muestran todos por defecto; solo se filtran por
                // nombre/evento si el usuario usa la búsqueda o los filtros de evento.
                card.classList.toggle('oculto', !(okNombre && okEvento));
            } else if (panel === 'arreglos') {
                // Respetar también el filtro de precio activo en arreglos
                let okPrecio = true;
                if (precioArreglosActivo !== 'todos') {
                    const pAttr = tipoPrecioArreglos === 'bazar'
                        ? String(parseInt(card.getAttribute('data-precio-bazar') || '0', 10))
                        : String(parseInt(card.getAttribute('data-precio') || '0', 10));
                    okPrecio = pAttr === precioArreglosActivo;
                }
                card.classList.toggle('oculto', !(tieneTipo(card, 'arreglo') && okForma && okEvento && okPrecio));
            } else if (panel === 'mostrar_todo') {
                card.classList.toggle('oculto', false); // sin texto: mostrar todo
            } else {
                // panel === 'todos' (Productos): muestra solo los que tienen tipo 'producto'
                card.classList.toggle('oculto', !(tieneTipo(card, 'producto') && okForma && okEvento));
            }
        });

        if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();
    }

    // Cerrar dropdowns al hacer click fuera
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.barra-busqueda-unificada-wrap')) {
            document.querySelectorAll('.bbu-dropdown.abierto').forEach(dd => dd.classList.remove('abierto'));
            document.querySelectorAll('.bbu-btn-flecha.abierto').forEach(bf => bf.classList.remove('abierto'));
        }
    });

    // ===== FILTROS DE ARREGLOS (estilo yesos: Forma / Tamaño / Precio) =====
    let modoFiltroArreglos = 'forma';   // 'forma' | 'tamano'
    let formaArreglosActiva = 'todos';
    let tamanoArreglosActivo = 'todos';
    let tipoPrecioArreglos = 'original'; // 'original' | 'bazar'

    function cambiarModoFiltroArreglos(modo) {
        modoFiltroArreglos = modo;
        document.getElementById('btn-arreglos-modo-forma').classList.toggle('activo', modo === 'forma');
        document.getElementById('btn-arreglos-modo-tamano').classList.toggle('activo', modo === 'tamano');
        document.getElementById('panel-arreglos-forma').style.display = modo === 'forma' ? '' : 'none';
        document.getElementById('panel-arreglos-tamano').style.display = modo === 'tamano' ? '' : 'none';

        if (modo === 'forma') {
            tamanoArreglosActivo = 'todos';
        } else {
            formaArreglosActiva = 'todos';
            document.querySelectorAll('#panel-arreglos-tamano .btn-filtro').forEach(b => b.classList.remove('activo'));
            document.getElementById('btn-arreglos-tam-todos').classList.add('activo');
        }
        aplicarFiltrosArreglos();
    }

    function filtrarFormaArreglos(btn, forma) {
        formaArreglosActiva = forma;
        document.querySelectorAll('#menu-formas-arreglos .btn-filtro').forEach(b => b.classList.remove('activo'));
        btn.classList.add('activo');
        aplicarFiltrosArreglos();
    }

    function filtrarTamanoArreglos(btn, tam) {
        tamanoArreglosActivo = tam;
        document.querySelectorAll('#panel-arreglos-tamano .btn-filtro').forEach(b => b.classList.remove('activo'));
        btn.classList.add('activo');
        aplicarFiltrosArreglos();
    }

    let precioArreglosActivo = 'todos'; // precio exacto seleccionado

    function cambiarTipoPrecioArreglos(tipo) {
        tipoPrecioArreglos = tipo;
        document.getElementById('btn-arreglos-precio-original').classList.toggle('activo', tipo === 'original');
        document.getElementById('btn-arreglos-precio-bazar').classList.toggle('activo', tipo === 'bazar');
        // Resetear selección de precio al cambiar tipo
        precioArreglosActivo = 'todos';
        document.querySelectorAll('#lista-precios-arreglos .btn-precio-velas').forEach(b => b.classList.remove('activo'));
        const btnTodos = document.querySelector('#lista-precios-arreglos .btn-precio-velas');
        if (btnTodos) btnTodos.classList.add('activo');
        aplicarFiltrosArreglos();
    }

    function filtrarPrecioArreglos(btn, precio) {
        precioArreglosActivo = precio;
        document.querySelectorAll('#lista-precios-arreglos .btn-precio-velas').forEach(b => b.classList.remove('activo'));
        btn.classList.add('activo');

        // Si el modo activo es "Mostrar Todo", filtrar por precio sobre TODOS los tipos
        var btnModoActivo = document.querySelector('.btn-modo-velas.activo');
        if (!btnModoActivo || btnModoActivo.id === 'btnModoTodosProductos') {
            aplicarFiltroPrecioSobreTodo(precio, tipoPrecioArreglos);
        } else {
            aplicarFiltrosArreglos();
        }
    }

    // Filtra por precio exacto sobre TODOS los tipos sin restricción de categoría
    function aplicarFiltroPrecioSobreTodo(precio, tipoPrecio) {
        document.querySelectorAll('.card-dinamica').forEach(function(card) {
            if (precio === 'todos') {
                card.classList.remove('oculto');
            } else {
                var precioNormal = String(parseInt(card.getAttribute('data-precio') || '0', 10));
                var precioBazar  = String(parseInt(card.getAttribute('data-precio-bazar') || '0', 10));
                var precioCard   = tipoPrecio === 'bazar'
                    ? (precioBazar !== '0' ? precioBazar : precioNormal)
                    : (precioNormal !== '0' ? precioNormal : precioBazar);
                card.classList.toggle('oculto', precioCard !== String(precio));
            }
        });
        if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();
    }

    function aplicarFiltrosArreglos() {
        document.querySelectorAll('.card-dinamica').forEach(card => {
            let visible = true;

            // Solo mostrar tarjetas que tengan tipo arreglo
            if (!tieneTipo(card, 'arreglo')) {
                card.classList.add('oculto');
                return;
            }

            // Filtro por forma (usa data-forma)
            if (modoFiltroArreglos === 'forma' && formaArreglosActiva !== 'todos') {
                const formaCard = (card.getAttribute('data-forma') || '').toLowerCase();
                visible = formaCard === formaArreglosActiva;
            }

            // Filtro por tamaño (usa data-tamano si existe, si no muestra todo)
            if (modoFiltroArreglos === 'tamano' && tamanoArreglosActivo !== 'todos') {
                const tamCard = (card.getAttribute('data-tamano') || '').toLowerCase();
                visible = tamCard === tamanoArreglosActivo;
            }

            // Filtro por precio exacto según tipo seleccionado — usa data-attributes directamente
            if (precioArreglosActivo !== 'todos') {
                const precioNormalCard = String(parseInt(card.getAttribute('data-precio') || '0', 10));
                const precioBazarCard  = String(parseInt(card.getAttribute('data-precio-bazar') || '0', 10));
                let precioCard;
                if (tipoPrecioArreglos === 'bazar') {
                    precioCard = precioBazarCard !== '0' ? precioBazarCard : precioNormalCard;
                } else {
                    precioCard = precioNormalCard !== '0' ? precioNormalCard : precioBazarCard;
                }
                if (precioCard !== precioArreglosActivo) visible = false;
            }

            card.classList.toggle('oculto', !visible);
        });
        if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();
    }

    // Exponer funciones de filtros al scope global
    window.filtrarPrecioArreglos        = filtrarPrecioArreglos;
    window.aplicarFiltrosArreglos       = aplicarFiltrosArreglos;
    window.cambiarTipoPrecioArreglos    = cambiarTipoPrecioArreglos;
    window.cambiarModoFiltroArreglos    = cambiarModoFiltroArreglos;
    window.filtrarFormaArreglos         = filtrarFormaArreglos;
    window.filtrarTamanoArreglos        = filtrarTamanoArreglos;
    window.aplicarFiltrosUnificados     = aplicarFiltrosUnificados;
    window.filtrarPorNombreUnificado    = filtrarPorNombreUnificado;
    window.toggleDropdownFiltros        = toggleDropdownFiltros;
    window.toggleGrupoFiltro            = toggleGrupoFiltro;
    window.seleccionarTagFiltro         = seleccionarTagFiltro;

    // ===== FILTROS TODOS LOS PRODUCTOS =====
    function actualizarPrecio(val) {
        document.getElementById('txtPrecioMax').textContent = '$' + val + ' MXN';
        aplicarFiltrosTodos();
    }

    function filtrarPorNombreTodos(valor) {
        const btn = document.getElementById('btnLimpiarTodos');
        btn.classList.toggle('visible', valor.trim().length > 0);
        aplicarFiltrosTodos();
    }

    function limpiarBusquedaTodos() {
        document.getElementById('inputBusquedaTodos').value = '';
        document.getElementById('btnLimpiarTodos').classList.remove('visible');
        aplicarFiltrosTodos();
    }

    let tipoPrecioActual = 'original'; // 'original' | 'bazar'

    let precioExactoTodosActivo = 'todos'; // precio exacto seleccionado en panel "todos"

    function filtrarPrecioTodos(btn, precio) {
        precioExactoTodosActivo = precio;
        document.querySelectorAll('#lista-precios-todos .btn-precio-velas').forEach(b => b.classList.remove('activo'));
        btn.classList.add('activo');
        aplicarFiltrosPrecioExactoTodos();
    }

    function aplicarFiltrosPrecioExactoTodos() {
        // Delegar siempre a aplicarFiltrosTodos para que se respeten TODOS los filtros activos
        // (forma, evento, nombre, slider) ademas del precio exacto
        aplicarFiltrosTodos();
    }

    function cambiarTipoPrecio(tipo) {
        tipoPrecioActual = tipo;
        document.getElementById('btn-precio-original').classList.toggle('activo', tipo === 'original');
        document.getElementById('btn-precio-bazar').classList.toggle('activo', tipo === 'bazar');
        // Actualizar etiqueta del slider según tipo
        const label = document.getElementById('labelTipoPrecio');
        if (label) label.textContent = tipo === 'bazar' ? 'Precio Mayoreo Máximo:' : 'Precio Máximo:';
        // Resetear selección de precio exacto al cambiar tipo
        precioExactoTodosActivo = 'todos';
        const btnTd = document.querySelector('#lista-precios-todos .btn-precio-velas');
        document.querySelectorAll('#lista-precios-todos .btn-precio-velas').forEach(b => b.classList.remove('activo'));
        if (btnTd) btnTd.classList.add('activo');
        aplicarFiltrosPrecioExactoTodos();
    }

    function aplicarFiltrosTodos() {
        const formaActiva  = document.querySelector('#filtro-formas .btn-filtro.activo')?.dataset.forma || 'todos';
        const eventoActivo = document.querySelector('#filtro-eventos .btn-filtro.activo')?.dataset.evento || 'todos';
        const _sliderEl = document.getElementById('filtroPrecio');
        const precioMax    = _sliderEl ? parseInt(_sliderEl.value) : 99999;
        const textoBusq    = (document.getElementById('inputBusquedaTodos').value || '').trim().toLowerCase();

        document.querySelectorAll('.card-dinamica').forEach(card => {
            const formaCard  = card.dataset.forma || '';
            const eventoCard = card.dataset.evento || '';
            const nombreCard = (card.getAttribute('data-nombre') || '').toLowerCase();

            // Seleccionar precio segun tipo activo
            let precioCard;
            if (tipoPrecioActual === 'bazar') {
                precioCard = parseInt(card.getAttribute('data-precio-bazar') || card.getAttribute('data-precio') || '0');
            } else {
                precioCard = parseInt(card.getAttribute('data-precio') || '0');
            }

            const okForma   = formaActiva  === 'todos' || formaCard  === formaActiva;
            const okEvento  = eventoActivo === 'todos' || eventoCard.split(' ').includes(eventoActivo);
            const okNombre  = coincideNombre(nombreCard, textoBusq, card);

            // Si hay precio exacto activo (boton $15/$20/etc), tiene prioridad sobre el slider
            let okPrecio;
            if (precioExactoTodosActivo !== 'todos') {
                const precioNormalCard = String(parseInt(card.getAttribute('data-precio') || '0'));
                const precioBazarCard  = String(parseInt(card.getAttribute('data-precio-bazar') || '0'));
                if (tipoPrecioActual === 'bazar') {
                    // En modo mayoreo: primero bazar, si es 0 caer a precio normal
                    okPrecio = precioBazarCard !== '0'
                        ? precioBazarCard === String(precioExactoTodosActivo)
                        : precioNormalCard === String(precioExactoTodosActivo);
                } else {
                    // En modo original: primero precio normal, si es 0 caer a precio bazar
                    okPrecio = precioNormalCard !== '0'
                        ? precioNormalCard === String(precioExactoTodosActivo)
                        : precioBazarCard === String(precioExactoTodosActivo);
                }
            } else {
                okPrecio = precioCard <= precioMax;
            }

            card.classList.toggle('oculto', !(okForma && okEvento && okPrecio && okNombre));
        });
        if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();
    }

    // ===== SCROLL DE BARRA DE PRECIOS =====
    function scrollPrecios(id, px) {
        const el = document.getElementById(id);
        if (el) el.scrollBy({ left: px, behavior: 'smooth' });
    }

    // Inicializar listeners de filtros de botones (forma / evento)
    _ready(function() {
        document.querySelectorAll('#filtro-formas .btn-filtro').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('#filtro-formas .btn-filtro').forEach(b => b.classList.remove('activo'));
                btn.classList.add('activo');
                aplicarFiltrosTodos();
            });
        });
        document.querySelectorAll('#filtro-eventos .btn-filtro').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('#filtro-eventos .btn-filtro').forEach(b => b.classList.remove('activo'));
                btn.classList.add('activo');
                aplicarFiltrosTodos();
            });
        });
    });



// ═══ DRAWER ═══
function abrirDrawer() {
    document.getElementById('drawer').classList.add('activo');
    document.getElementById('drawerOverlay').classList.add('activo');
    actualizarEstadoSesionDrawer();
    if (!document.getElementById('drawerResultados').classList.contains('visible')) {
        mostrarSugerenciasDrawer();
    }
    // Empujar entrada al historial para que el botón "atrás" lo cierre
    history.pushState({ kukumitaModal: 'drawer' }, '');
}
function cerrarDrawer() {
    var drawer = document.getElementById('drawer');
    if (!drawer || !drawer.classList.contains('activo')) return;
    drawer.classList.remove('activo');
    document.getElementById('drawerOverlay').classList.remove('activo');
    // Si el estado actual es el del drawer, regresamos en el historial
    if (history.state && history.state.kukumitaModal === 'drawer') {
        history.replaceState(null, '');
    }
}
function toggleSubpanelDrawer(id) {
    document.getElementById(id).classList.toggle('visible');
    const tog = document.getElementById('toggleOscuroDrawer');
    if (tog) tog.classList.toggle('activo', document.body.classList.contains('modo-oscuro'));
}

// ═══ SESIÓN SIMULADA (conectar con Firebase cuando esté listo) ═══
function estaEnSesion() {
    return localStorage.getItem('velas-sesion-activa') === '1';
}

function actualizarEstadoSesionDrawer() {
    const conSesion = estaEnSesion();
    document.getElementById('drawerZonaSesion').classList.toggle('visible', !conSesion);
    document.getElementById('drawerPerfilBloque').style.display = conSesion ? 'flex' : 'none';
    if (conSesion) {
        const foto = localStorage.getItem('velas-foto-perfil');
        if (foto) document.getElementById('drawerAvatar').src = foto;
        const nombre = localStorage.getItem('velas-nombre-usuario') || 'Mi cuenta';
        document.getElementById('drawerNombreUsuario').textContent = nombre;
    }
}

function cerrarSesion() {
    localStorage.removeItem('velas-sesion-activa');
    localStorage.removeItem('velas-foto-perfil');
    localStorage.removeItem('velas-nombre-usuario');
    cerrarPantallaPerfil();
    actualizarEstadoSesionDrawer();
}

// ═══ PANTALLA PERFIL COMPLETA ═══
function abrirPantallaPerfil() {
    const foto = localStorage.getItem('velas-foto-perfil');
    if (foto) document.getElementById('pantallaAvatar').src = foto;
    document.getElementById('pantallaUsuarioNombre').textContent =
        localStorage.getItem('velas-nombre-usuario') || 'Mi cuenta';
    document.getElementById('pantallaPerfil').classList.add('activo');
    document.body.style.overflow = 'hidden';
    _modalActivo = 'perfil';
    history.pushState({ kukumitaModal: 'perfil' }, '');
}

// ─── SISTEMA CENTRALIZADO DE MODALES CON HISTORIAL ───
// Registra qué modal está abierto para que el botón "atrás" lo cierre
var _modalActivo = null; // nombre del modal activo

function _abrirModalConHistorial(nombre, abrirFn) {
    // Si ya hay un modal abierto, no apilamos otro pushState
    if (!_modalActivo) {
        history.pushState({ kukumitaModal: nombre }, '');
    }
    _modalActivo = nombre;
    document.body.style.overflow = 'hidden';
    abrirFn();
}

function _cerrarModalConHistorial(cerrarFn) {
    _modalActivo = null;
    document.body.style.overflow = '';
    cerrarFn();
    // Si el estado del historial fue empujado por este modal, retrocedemos
    if (history.state && history.state.kukumitaModal) {
        history.replaceState(null, '');
    }
}

// Escucha el botón "atrás" del dispositivo
window.addEventListener('popstate', function(e) {
    // Modal de cantidad — debe revisarse primero
    var modalCantidad = document.getElementById('modalCantidad');
    if (modalCantidad && modalCantidad.classList.contains('abierto')) {
        modalCantidad.classList.remove('abierto');
        document.body.style.overflow = '';
        _modalActivo = null;
        _mcCardActual = null;
        return;
    }
    // Drawer lateral
    var drawer = document.getElementById('drawer');
    if (drawer && drawer.classList.contains('activo')) {
        drawer.classList.remove('activo');
        document.getElementById('drawerOverlay').classList.remove('activo');
        return;
    }
    // Pantalla Perfil
    var pantallaPerfil = document.getElementById('pantallaPerfil');
    if (pantallaPerfil && pantallaPerfil.classList.contains('activo')) {
        pantallaPerfil.classList.remove('activo');
        document.body.style.overflow = '';
        _modalActivo = null;
        return;
    }
    // Pantalla Carrito
    var pantallaCarrito = document.getElementById('pantallaCarrito');
    if (pantallaCarrito && pantallaCarrito.classList.contains('activa')) {
        pantallaCarrito.classList.remove('activa');
        document.body.style.overflow = '';
        _modalActivo = null;
        // Restaurar burbuja al cerrar con botón atrás
        var burbujaBack = document.getElementById('burbujaCarrito');
        if (burbujaBack) { burbujaBack.style.removeProperty('display'); }
        actualizarBurbuja();
        return;
    }
    // Pantalla Favoritos
    var pantallaFavoritos = document.getElementById('pantallaFavoritos');
    if (pantallaFavoritos && pantallaFavoritos.classList.contains('activa')) {
        pantallaFavoritos.classList.remove('activa');
        document.body.style.overflow = '';
        _modalActivo = null;
        return;
    }
    // Modal de producto (ya tenía su propio manejo, lo respetamos)
    var modalProd = document.getElementById('modalProducto');
    if (modalProd && modalProd.classList.contains('abierto')) {
        if (typeof cerrarModalProducto === 'function') {
            cerrarModalProducto();
        } else {
            modalProd.classList.remove('abierto');
            document.body.style.overflow = 'auto';
        }
        _modalActivo = null;
        return;
    }
    // Modal Tienda
    var modalTienda = document.getElementById('modalTienda');
    if (modalTienda && modalTienda.classList.contains('abierto')) {
        modalTienda.classList.remove('abierto');
        document.body.style.overflow = '';
        _modalActivo = null;
        return;
    }
    // Modal Uber
    var modalUber = document.getElementById('modalUber');
    if (modalUber && modalUber.classList.contains('abierto')) {
        modalUber.classList.remove('abierto');
        document.body.style.overflow = '';
        _modalActivo = null;
        return;
    }
    // Modal Bazar
    var modalBazar = document.getElementById('modalBazar');
    if (modalBazar && (modalBazar.style.display === 'flex' || modalBazar.classList.contains('abierto'))) {
        if (typeof cerrarModalBazar === 'function') cerrarModalBazar();
        document.body.style.overflow = '';
        _modalActivo = null;
        return;
    }
    // Modal QR
    var modalQR = document.getElementById('modalQR');
    if (modalQR && modalQR.classList.contains('abierto')) {
        modalQR.classList.remove('abierto');
        _modalActivo = null;
        return;
    }
    // Modal Info Etiqueta
    var modalEtiq = document.getElementById('modalInfoEtiqueta');
    if (modalEtiq && modalEtiq.classList.contains('abierto')) {
        modalEtiq.classList.remove('abierto');
        document.body.style.overflow = '';
        _modalActivo = null;
        return;
    }
    // Filtro de barra de categoría ("Mostrar Más...") activo — el botón "atrás"
    // lo quita igual que el botón "✕ Quitar filtro y ver todo".
    if (_filtroBarraCategoriaActivo !== null) {
        _filtroBarraCategoriaActivo = null;
        var gridFiltroBack = document.getElementById('gridProductos');
        if (gridFiltroBack) {
            gridFiltroBack.querySelectorAll('.card-dinamica').forEach(function(c) { c.classList.remove('oculto'); });
        }
        if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();
        if (typeof insertarBarrasCategoriaProductos === 'function') insertarBarrasCategoriaProductos();
        return;
    }
});

// ─── MODAL UBER ENVÍOS ───
function abrirModalUber() {
    history.pushState({ kukumitaModal: 'uber' }, '');
    _modalActivo = 'uber';
    document.getElementById('modalUber').classList.add('abierto');
    document.body.style.overflow = 'hidden';
}
function cerrarModalUber() {
    document.getElementById('modalUber').classList.remove('abierto');
    document.body.style.overflow = '';
    _modalActivo = null;
    if (history.state && history.state.kukumitaModal === 'uber') {
        history.replaceState(null, '');
    }
}

// ─── MODAL BÚSCANOS EN TIENDA ───
function abrirModalTienda() {
    history.pushState({ kukumitaModal: 'tienda' }, '');
    _modalActivo = 'tienda';
    document.getElementById('modalTienda').classList.add('abierto');
    document.body.style.overflow = 'hidden';
}
function cerrarModalTienda() {
    document.getElementById('modalTienda').classList.remove('abierto');
    document.body.style.overflow = '';
    _modalActivo = null;
    if (history.state && history.state.kukumitaModal === 'tienda') {
        history.replaceState(null, '');
    }
}

// ─── QR MODAL ───
function abrirModalQR() {
    const url = window.location.href;
    document.getElementById('qrUrlTexto').textContent = url;
    document.getElementById('modalQR').classList.add('abierto');
    generarQR(url);
}
function cerrarModalQR() {
    document.getElementById('modalQR').classList.remove('abierto');
}
_ready(function() {
    document.getElementById('modalQR').addEventListener('click', function(e) {
        if (e.target === this) cerrarModalQR();
    });
});

function generarQR(texto) {
    const canvas = document.getElementById('qrCanvas');
    const ctx = canvas.getContext('2d');
    const size = window.innerWidth >= 768 ? 380 : 200;
    canvas.width = size;
    canvas.height = size;

    if (window.QRious) {
        new QRious({ element: canvas, value: texto, size: size, backgroundAlpha: 1, foreground: '#362a22', background: '#fff', level: 'H' });
        return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrious/4.0.2/qrious.min.js';
    script.onload = () => {
        new QRious({ element: canvas, value: texto, size: size, backgroundAlpha: 1, foreground: '#362a22', background: '#fff', level: 'H' });
    };
    script.onerror = () => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(texto);
        img.onload = () => { ctx.fillStyle = '#fff'; ctx.fillRect(0,0,size,size); ctx.drawImage(img, 0, 0, size, size); };
    };
    document.head.appendChild(script);
}

// ─── COPIAR URL ───
async function copiarURL() {
    const url = window.location.href;
    try {
        await navigator.clipboard.writeText(url);
        const btn = document.getElementById('btnCopiarURL');
        const span = btn.querySelector('span');
        const textoOriginal = span ? span.textContent : '';
        if (span) span.textContent = '\u00a1Copiado!'; document.getElementById('btnCopiarTexto').textContent = '\u00a1Copiado!';
        setTimeout(() => { if (span) span.textContent = textoOriginal; document.getElementById('btnCopiarTexto').textContent = 'Copiar URL'; }, 2000);
        mostrarToast('\ud83d\udd17 URL copiada al portapapeles');
    } catch (e) {
        const temp = document.createElement('textarea');
        temp.value = url;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
        mostrarToast('\ud83d\udd17 URL copiada al portapapeles');
    }
}
function cerrarPantallaPerfil() {
    document.getElementById('pantallaPerfil').classList.remove('activo');
    document.body.style.overflow = '';
    _modalActivo = null;
    if (history.state && history.state.kukumitaModal === 'perfil') {
        history.replaceState(null, '');
    }
}

// ═══ FOTO DE PERFIL ═══
function elegirFotoGaleria() {
    document.getElementById('inputFotoPerfil').click();
}
function aplicarFotoPerfil(event) {
    const archivo = event.target.files[0];
    if (!archivo) return;

    // Guardamos la foto solo en este dispositivo (localStorage), sin usar
    // Firebase Storage (requiere plan Blaze, y este proyecto se mantiene en Spark).
    const reader = new FileReader();
    reader.onload = e => {
        const src = e.target.result;
        const avatarDrawer = document.getElementById('drawerAvatar');
        const avatarPantalla = document.getElementById('pantallaAvatar');
        if (avatarDrawer) avatarDrawer.src = src;
        if (avatarPantalla) avatarPantalla.src = src;
        try {
            localStorage.setItem('velas-foto-perfil', src);
            mostrarToast('✅ Foto actualizada en este dispositivo');
        } catch (e2) {
            // La imagen puede ser demasiado grande para localStorage
            console.warn('No se pudo guardar la foto localmente:', e2);
            mostrarToast('⚠️ No se pudo guardar la foto (muy pesada). Intenta con una imagen más pequeña.');
        }
    };
    reader.readAsDataURL(archivo);
}

_ready(function() {
    actualizarEstadoSesionDrawer();
});

// Swipe desde borde izquierdo para abrir
(function() {
    var startX = 0, startY = 0, tocandoBorde = false;
    document.addEventListener('touchstart', function(e) {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        tocandoBorde = startX < 24;
    }, { passive: true });
    document.addEventListener('touchend', function(e) {
        if (!tocandoBorde) return;
        var dx = e.changedTouches[0].clientX - startX;
        var dy = Math.abs(e.changedTouches[0].clientY - startY);
        if (dx > 50 && dy < 60) abrirDrawer();
    }, { passive: true });
})();

// ═══ BÚSQUEDA EN DRAWER ═══
function obtenerProductosDrawer() {
    return Array.from(document.querySelectorAll('#gridProductos .card-dinamica')).map(function(card) {
        return {
            nombre: card.getAttribute('data-nombre') || '',
            precio: card.getAttribute('data-precio') || '',
            img: (card.querySelector('.img-contenedor-dinamico img') || {}).src || '',
            card: card
        };
    });
}
function mostrarSugerenciasDrawer() {
    var prods = obtenerProductosDrawer().slice(0, 3);
    renderizarResultadosDrawer(prods, 'Productos destacados');
}
// ═══════════════════════════════════════════════════════════════════
// BÚSQUEDA TOLERANTE (barra de búsqueda, paneles y menú lateral usan este mismo motor)
// Entiende: plurales y singulares (tazones↔tazon, macetas↔maceta, bases↔base), tildes,
// palabras juntas o separadas (portavelas↔porta velas), sinónimos y errores de dedo
// leves (maseta, tason, alajero). Para agregar sinónimos edita _SINONIMOS_BUSQUEDA
// (escribe cada palabra en singular y sin tildes; los plurales se entienden solos).
// ═══════════════════════════════════════════════════════════════════
var _SINONIMOS_BUSQUEDA = [
    ['tazon', 'tason', 'bowl', 'cuenco'],
    ['maceta', 'macetero', 'macetita'],
    ['alhajero', 'alajero', 'joyero'],
    ['portavela', 'candelero', 'candelabro'],
    ['portaincienso', 'incensario', 'sahumerio'],
    ['virgen', 'virjen', 'birgen', 'birjen', 'virgin'],
    ['flor', 'flores']
];

var _STOPWORDS_BUSQUEDA = {};
('de del la las el los un una unos unas y e o u a en con por para que se es son su sus al lo le les no si')
    .split(' ').forEach(function(w) { _STOPWORDS_BUSQUEDA[w] = 1; });

function _normBusqueda(str) {
    return String(str == null ? '' : str).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// Posibles formas singular/plural de una palabra (ya sin tildes), la original primero.
function _raicesBusqueda(p) {
    var r = [p];
    var add = function(x) { if (x.length >= 3 && r.indexOf(x) === -1) r.push(x); };
    if (p.length > 3) {
        if (/ces$/.test(p)) add(p.slice(0, -3) + 'z');                      // luces → luz
        if (p.length > 5 && /[^aeious]es$/.test(p)) add(p.slice(0, -2));    // tazones → tazon, flores → flor
        if (/s$/.test(p)) add(p.slice(0, -1));                              // macetas → maceta, bases → base
        if (/z$/.test(p)) add(p.slice(0, -1) + 'ces');                      // luz → luces
    }
    return r;
}

var _GRUPOS_BUSQUEDA_IDX = null;
// La palabra, sus singulares/plurales y todo su grupo de sinónimos (con sus singulares/plurales).
function _variantesBusqueda(p) {
    if (!_GRUPOS_BUSQUEDA_IDX) {
        _GRUPOS_BUSQUEDA_IDX = {};
        _SINONIMOS_BUSQUEDA.forEach(function(grupo, i) {
            grupo.forEach(function(m) {
                _raicesBusqueda(_normBusqueda(m)).forEach(function(x) {
                    if (_GRUPOS_BUSQUEDA_IDX[x] === undefined) _GRUPOS_BUSQUEDA_IDX[x] = i;
                });
            });
        });
    }
    var raices = _raicesBusqueda(p), salida = raices.slice();
    raices.forEach(function(r) {
        var g = _GRUPOS_BUSQUEDA_IDX[r];
        if (g === undefined) return;
        _SINONIMOS_BUSQUEDA[g].forEach(function(m) {
            _raicesBusqueda(_normBusqueda(m)).forEach(function(x) { if (salida.indexOf(x) === -1) salida.push(x); });
        });
    });
    return salida;
}

// Distancia de edición (Levenshtein) con corte: devuelve max+1 si ya se pasó de max.
function _distanciaCorta(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
        cur = [i];
        var minFila = i;
        for (j = 1; j <= b.length; j++) {
            var costo = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
            cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + costo);
            if (cur[j] < minFila) minFila = cur[j];
        }
        if (minFila > max) return max + 1;
        prev = cur;
    }
    return prev[b.length];
}

// ── BÚSQUEDA GUIADA POR ETIQUETAS ──────────────────────────────────────────────
// 1) Si la palabra buscada es una ETIQUETA del catálogo (bases, macetas, tazon, figuras, un evento…),
//    solo salen los productos que la tienen como etiqueta (principal, sub-etiqueta, forma o evento)
//    o cuyo nombre EMPIEZA con esa palabra. Así "Maceta con Base" sale en "macetas" y no en "bases".
// 2) Si NO es una etiqueta (elefante, mandala, oso…), se busca por el NOMBRE (y también en las etiquetas).
// Con varias palabras deben cumplirse todas ("maceta elefante" = etiqueta maceta + nombre elefante).
// Las etiquetas válidas se leen de las propias tarjetas del catálogo, así que las nuevas funcionan solas.

// Etiqueta → clave compacta sin tildes ni palabras de relleno ("porta inciensos" → "portainciensos")
function _canonEtiqueta(t) {
    return _normBusqueda(t).split(/[^a-z0-9]+/).filter(function(w) { return w && !_STOPWORDS_BUSQUEDA[w]; }).join('');
}

// Datos de una tarjeta para buscar: nombre + todas sus etiquetas (G, sub-etiquetas, forma M, evento H)
function _datosBusquedaCard(nombre, card) {
    var tags = [];
    if (card) {
        ['data-tipos', 'data-subtags', 'data-forma'].forEach(function(attr) {
            String(card.getAttribute(attr) || '').split(/[|,]/).forEach(function(t) { tags.push(t); });
        });
        tags.push(card.getAttribute('data-tipo') || '');
        String(card.getAttribute('data-evento') || '').split(/\s+/).forEach(function(t) { tags.push(t); });
    }
    return { nombre: nombre || '', etiquetas: tags.filter(function(t) { return String(t).trim(); }) };
}

var _vocabBusqueda = null, _vocabBusquedaN = -1, _terminosBusquedaCache = null;
// Vocabulario de etiquetas del catálogo (con sus singulares/plurales), se actualiza si cambian las tarjetas
function _vocabEtiquetas() {
    var vivas = document.getElementsByClassName('card-dinamica');
    if (_vocabBusqueda && _vocabBusquedaN === vivas.length) return _vocabBusqueda;
    var v = {};
    for (var i = 0; i < vivas.length; i++) {
        _datosBusquedaCard('', vivas[i]).etiquetas.forEach(function(t) {
            var c = _canonEtiqueta(t);
            if (c.length >= 3) _raicesBusqueda(c).forEach(function(r) { v[r] = 1; });
        });
    }
    _vocabBusqueda = v; _vocabBusquedaN = vivas.length; _terminosBusquedaCache = null;
    return v;
}
document.addEventListener('catalogoCargado', function() { _vocabBusqueda = null; _terminosBusquedaCache = null; });

// ¿La palabra (o palabras pegadas) es una etiqueta del catálogo? Devuelve sus variantes, o null.
// Tolera sinónimos (joyero → alajeros) y errores de dedo (maseta → macetas).
function _resolverTermino(term, vocab, permitirDedo) {
    var vars = _variantesBusqueda(term);
    if (vars.some(function(x) { return vocab[x]; })) return vars;
    if (permitirDedo && term.length >= 5) {
        var claves = Object.keys(vocab).filter(function(k) { return k.length >= 4; });
        var cands = _raicesBusqueda(term).filter(function(c) { return c.length >= 5; });
        for (var c = 0; c < cands.length; c++) {
            var max = cands[c].length >= 8 ? 2 : 1;
            for (var k = 0; k < claves.length; k++) {
                if (_distanciaCorta(cands[c], claves[k], max) <= max) return _variantesBusqueda(claves[k]);
            }
        }
    }
    return null;
}

// Divide la búsqueda en términos: etiquetas (también de 2-3 palabras pegadas: "porta velas") y palabras de nombre
function _terminosDeBusqueda(palabras) {
    var vocab = _vocabEtiquetas(), clave = palabras.join(' ');
    if (_terminosBusquedaCache && _terminosBusquedaCache.clave === clave && _terminosBusquedaCache.vocab === vocab) {
        return _terminosBusquedaCache.terminos;
    }
    var terminos = [], i = 0;
    while (i < palabras.length) {
        var hecho = false;
        for (var len = Math.min(3, palabras.length - i); len >= 1 && !hecho; len--) {
            var term = palabras.slice(i, i + len).join('');
            var vars = _resolverTermino(term, vocab, len === 1); // varias palabras pegadas: solo coincidencia exacta
            if (vars) { terminos.push({ cat: true, vars: vars, multi: len > 1 }); i += len; hecho = true; }
        }
        if (!hecho) { terminos.push({ cat: false, palabra: palabras[i], vars: _variantesBusqueda(palabras[i]) }); i++; }
    }
    _terminosBusquedaCache = { clave: clave, vocab: vocab, terminos: terminos };
    return terminos;
}

function _primeraPalabraNombre(nombre) {
    var m = _normBusqueda(nombre).match(/[a-z0-9]+/);
    return m ? m[0] : '';
}

// Término-etiqueta: ¿el producto lo tiene como etiqueta, o su nombre EMPIEZA con esa palabra?
function _cardTieneCategoria(datos, t) {
    var i;
    for (i = 0; i < datos.etiquetas.length; i++) {
        var rs = _raicesBusqueda(_canonEtiqueta(datos.etiquetas[i]));
        if (rs.some(function(r) { return t.vars.indexOf(r) !== -1; })) return true;
    }
    var pw = _primeraPalabraNombre(datos.nombre);
    if (pw && _raicesBusqueda(pw).some(function(r) { return t.vars.indexOf(r) !== -1; })) return true;
    // Frase o palabra compuesta ("porta velas" / "portavelas"): vale si el nombre la contiene completa
    var comp = _normBusqueda(datos.nombre).replace(/[^a-z0-9]/g, '');
    return t.vars.some(function(v) { return v.length >= (t.multi ? 6 : 8) && comp.indexOf(v) !== -1; });
}

// ¿Cumple el producto con TODOS los términos de la búsqueda?
function _busquedaCoincide(datos, query) {
    var palabras = _normBusqueda(query).split(/\s+/).filter(function(p) { return p.length >= 2 && !_STOPWORDS_BUSQUEDA[p]; });
    if (!palabras.length) return true; // vacío o solo palabras de relleno → mostrar todo
    var terminos = _terminosDeBusqueda(palabras);
    var texto = null, compacto = '', tokens = null;
    return terminos.every(function(t) {
        if (t.cat) return _cardTieneCategoria(datos, t);
        if (texto === null) {
            texto = _normBusqueda(datos.nombre + ' ' + datos.etiquetas.join(' '));
            compacto = texto.replace(/[^a-z0-9]/g, '');   // "porta velas" → "portavelas"
        }
        if (tokens === null) tokens = texto.split(/[^a-z0-9]+/).filter(Boolean);
        for (var i = 0; i < t.vars.length; i++) {
            // La palabra buscada debe ser el INICIO de alguna palabra del producto: "oso" no coincide con "religioso"
            for (var w = 0; w < tokens.length; w++) { if (tokens[w].indexOf(t.vars[i]) === 0) return true; }
            if (t.vars[i].length >= 8 && compacto.indexOf(t.vars[i]) !== -1) return true; // palabras compuestas
        }
        if (t.palabra.length < 5) return false; // palabras cortas: solo coincidencia exacta
        // Errores de dedo: 1 letra de diferencia (2 si la palabra es larga)
        var candidatas = _raicesBusqueda(t.palabra).filter(function(c) { return c.length >= 5; });
        for (var c = 0; c < candidatas.length; c++) {
            var max = candidatas[c].length >= 8 ? 2 : 1;
            for (var k = 0; k < tokens.length; k++) {
                if (tokens[k].length < 4) continue;
                var rt = _raicesBusqueda(tokens[k]);
                for (var r = 0; r < rt.length; r++) {
                    if (_distanciaCorta(candidatas[c], rt[r], max) <= max) return true;
                }
            }
        }
        return false;
    });
}

function _normDrawer(str) {
    return (str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function _coincideDrawer(nombre, query, card) {
    return _busquedaCoincide(_datosBusquedaCard(nombre, card), query);
}

function ejecutarBusquedaDrawer() {
    var rawQuery = document.getElementById('drawerInputBusqueda').value.trim();
    var query    = rawQuery.toLowerCase();
    if (!query) { mostrarSugerenciasDrawer(); return; }

    // Mostrar TODOS los resultados en el catálogo principal:
    // 1. Cerrar drawer
    cerrarDrawer();
    // 2. Cambiar a modo "mostrar todo" para que no haya filtro de tipo
    if (typeof window.cambiarModoVelas === 'function') window.cambiarModoVelas('mostrar_todo');
    // 3. Filtrar todas las cards por query (con acento y sinónimos)
    var cards = document.querySelectorAll('#gridProductos .card-dinamica');
    var total = 0;
    cards.forEach(function(card) {
        var nombre = card.getAttribute('data-nombre') || '';
        var match  = _coincideDrawer(nombre, query, card);
        card.classList.toggle('oculto', !match);
        card.classList.remove('paginacion-oculto');
        if (match) total++;
    });
    // 4. Repaginar
    if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();
    // 5. Scroll al catálogo
    var grid = document.getElementById('gridProductos');
    if (grid) setTimeout(function(){ grid.scrollIntoView({ behavior:'smooth', block:'start' }); }, 100);
    // 6. Toast informativo
    if (typeof mostrarToast === 'function') {
        mostrarToast(total > 0
            ? '🔍 ' + total + ' resultado' + (total !== 1 ? 's' : '') + ' para "' + rawQuery + '"'
            : '😕 Sin resultados para "' + rawQuery + '"');
    }
}
function renderizarResultadosDrawer(lista, titulo) {
    var cont = document.getElementById('drawerResultados');
    var listaEl = document.getElementById('drawerListaResultados');
    var sinRes = document.getElementById('drawerSinResultados');
    var tituloEl = document.getElementById('drawerRecTitulo');
    cont.classList.add('visible');
    tituloEl.textContent = titulo;
    listaEl.innerHTML = '';
    sinRes.style.display = 'none';
    if (lista.length === 0) { sinRes.style.display = 'block'; return; }
    lista.slice(0, 4).forEach(function(p) {
        var item = document.createElement('div');
        item.className = 'drawer-rec-item';
        item.innerHTML = '<img class="drawer-rec-img" src="' + p.img + '" alt="' + p.nombre + '" onerror="this.style.background=\'#eee\'">'
            + '<div class="drawer-rec-info"><p class="drawer-rec-nombre">' + p.nombre + '</p>'
            + '<p class="drawer-rec-precio">$' + p.precio + ' MXN</p></div>'
            + '<span style="color:#bbb;">›</span>';
        item.onclick = function() {
            cerrarDrawer();
            p.card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(function() {
                var btn = p.card.querySelector('button');
                if (btn) btn.click();
            }, 400);
        };
        listaEl.appendChild(item);
    });
}





// ═══════════════════════════════════════════
//  FIREBASE CONFIGURACIÓN
// ═══════════════════════════════════════════
// Los datos del proyecto Firebase están en config.js (CONFIG.FIREBASE)
const firebaseConfig = CONFIG.FIREBASE;

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const providerGoogle = new firebase.auth.GoogleAuthProvider();

// Analytics (opcional — no rompe el sitio si el navegador bloquea el script)
try {
    if (firebase.analytics) {
        firebase.analytics();
    }
} catch (e) {
    console.warn('Firebase Analytics no se pudo inicializar:', e);
}

// ─── TOAST ───
var _toastTimer = null;
function mostrarToast(msg, duracionMs) {
    const t = document.getElementById('toastNotif');
    t.textContent = msg;
    t.classList.add('visible');
    clearTimeout(_toastTimer); // un aviso nuevo no debe ser cerrado por el temporizador del anterior
    // Avisos normales: 2.8 s. Errores/advertencias o mensajes largos: de 25 a 90 s según el largo (toca el aviso para cerrarlo).
    var largo = String(msg || '').length;
    var esLargo = /[❌⚠]/.test(String(msg)) || largo > 90;
    var ms = duracionMs || (esLargo ? Math.min(90000, Math.max(25000, largo * 250)) : 2800);
    t.onclick = function () { clearTimeout(_toastTimer); t.classList.remove('visible'); };
    _toastTimer = setTimeout(() => t.classList.remove('visible'), ms);
}

// ─── MODAL GOOGLE ───
function abrirModalGoogle() {
    document.getElementById('modalGoogleAuth').classList.add('abierto');
}
function cerrarModalGoogle() {
    document.getElementById('modalGoogleAuth').classList.remove('abierto');
}

// ─── INICIAR SESIÓN CON GOOGLE ───
async function iniciarSesionGoogle() {
    try {
        const result = await auth.signInWithPopup(providerGoogle);
        cerrarModalGoogle();
        cerrarDrawer();
    } catch (e) {
        console.error('[Auth Error]', e.code, e.message);

        // Popup bloqueado o cerrado por el usuario → intentar con redirect
        if (
            e.code === 'auth/popup-blocked' ||
            e.code === 'auth/popup-closed-by-user' ||
            e.code === 'auth/cancelled-popup-request'
        ) {
            try {
                mostrarToast('⏳ Redirigiendo para iniciar sesión…');
                await auth.signInWithRedirect(providerGoogle);
                // La página se recargará; el resultado se maneja en getRedirectResult abajo
            } catch (e2) {
                console.error('[Redirect fallback error]', e2.code, e2.message);
                mostrarToast('No se pudo iniciar sesión. Intenta de nuevo.');
            }
            return;
        }

        // Dominio no autorizado en Firebase Console
        if (e.code === 'auth/unauthorized-domain') {
            mostrarToast('❌ Dominio no autorizado. Avisa al administrador.');
            console.warn('Agrega este dominio en Firebase Console → Authentication → Settings → Authorized domains:', window.location.hostname);
            return;
        }

        // Proveedor Google no habilitado
        if (e.code === 'auth/operation-not-allowed') {
            mostrarToast('❌ Inicio con Google no habilitado. Avisa al administrador.');
            console.warn('Habilita el proveedor Google en Firebase Console → Authentication → Sign-in method.');
            return;
        }

        // Red o configuración de Firebase incorrecta
        if (e.code === 'auth/network-request-failed') {
            mostrarToast('Sin conexión. Revisa tu internet e intenta de nuevo.');
            return;
        }

        // Cualquier otro error: mostrar código para facilitar el diagnóstico
        mostrarToast('Error al iniciar sesión (' + (e.code || 'desconocido') + ')');
    }
}

// ─── MANEJAR RESULTADO DE REDIRECT (para móvil / Safari) ───
auth.getRedirectResult().then(result => {
    if (result && result.user) {
        cerrarModalGoogle();
        if (typeof cerrarDrawer === 'function') cerrarDrawer();
    }
}).catch(e => {
    if (e.code && e.code !== 'auth/no-auth-event') {
        console.error('[Redirect result error]', e.code, e.message);
        mostrarToast('Error al completar el inicio de sesión (' + e.code + ')');
    }
});

// ─── CERRAR SESIÓN (override del anterior) ───
function cerrarSesion() {
    auth.signOut().then(() => {
        cerrarPantallaPerfil();
        mostrarToast('Sesión cerrada');
    });
}

// ─── ESCUCHAR CAMBIOS DE SESIÓN ───
auth.onAuthStateChanged(user => {
    if (user) {
        // Guardar datos en localStorage como cache visual
        localStorage.setItem('velas-sesion-activa', '1');
        if (user.photoURL) localStorage.setItem('velas-foto-perfil', user.photoURL);
        localStorage.setItem('velas-nombre-usuario', user.displayName || 'Mi cuenta');
        localStorage.setItem('velas-email-usuario', user.email || '');
        localStorage.setItem('velas-proveedor', user.providerData[0]?.providerId || '');
    } else {
        localStorage.removeItem('velas-sesion-activa');
        localStorage.removeItem('velas-foto-perfil');
        localStorage.removeItem('velas-nombre-usuario');
        localStorage.removeItem('velas-email-usuario');
        localStorage.removeItem('velas-proveedor');
    }
    actualizarEstadoSesionDrawer();
    actualizarPantallaPerfil();
    actualizarBotonAgregarProducto(); // también muestra/oculta los botones ⚙️ de cada producto
});

// ─── ACTUALIZAR PANTALLA PERFIL CON DATOS REALES ───
function actualizarPantallaPerfil() {
    const user = auth.currentUser;
    if (!user) return;

    const foto = user.photoURL || '';
    const nombre = user.displayName || 'Mi cuenta';
    const email = user.email || '';
    const esGoogle = user.providerData.some(p => p.providerId === 'google.com');

    const avatarEl = document.getElementById('pantallaAvatar');
    const nombreEl = document.getElementById('pantallaUsuarioNombre');
    const subNombre = document.getElementById('subNombreActual');
    const subContrasena = document.getElementById('subContrasenaInfo');
    const btnContrasena = document.getElementById('btnContrasena');

    if (avatarEl && foto) avatarEl.src = foto;
    if (nombreEl) nombreEl.textContent = nombre;
    if (subNombre) subNombre.textContent = nombre + (email ? '  ·  ' + email : '');

    if (esGoogle) {
        if (subContrasena) subContrasena.textContent = 'Cuenta Google — sin contraseña local';
        if (btnContrasena) {
            btnContrasena.querySelector('div').innerHTML =
                'Contraseña <span class="op-sub">Cuenta Google — sin contraseña local</span>';
            btnContrasena.style.opacity = '0.5';
            btnContrasena.style.cursor = 'default';
            btnContrasena.onclick = () => mostrarToast('Tu cuenta usa Google. No necesitas contraseña.');
        }
    } else {
        if (btnContrasena) btnContrasena.onclick = gestionarContrasena;
    }

    actualizarBotonAgregarProducto();
}

// ══════════════════════════════════════════════════════════════
// ADMIN — BOTÓN OCULTO "AGREGAR PRODUCTO"
// Solo visible para las cuentas de correo autorizadas abajo, y solo
// si Firebase confirma que el correo de esa cuenta está verificado.
// ══════════════════════════════════════════════════════════════

// Lista de correos con permiso de administrador.
// (La lista está en config.js; recuerda mantenerla igual que CORREOS_ADMIN en Code.gs)
var CORREOS_ADMIN = CONFIG.CORREOS_ADMIN;

// URL de despliegue del Apps Script: se cambia en config.js (APPS_SCRIPT_URL).
var APPS_SCRIPT_URL_PRODUCTOS = CONFIG.APPS_SCRIPT_URL;

var _imagenProductoSeleccionada = null; // dataURL en base64 de la imagen elegida
var _quitarImagenPrincipal = false;     // el admin marcó "Eliminar imagen actual" (solo al configurar un producto)

// Revisa si el usuario actual es administrador. Esta comprobación es solo
// para MOSTRAR U OCULTAR el botón — la verificación real y obligatoria
// vuelve a hacerse del lado del servidor (Apps Script) antes de escribir
// nada en la hoja, así que no se puede saltar editando el JavaScript.
function esCorreoAdmin(user) {
    if (!user || !user.email) return false;
    if (user.emailVerified === false) return false; // debe estar verificado
    return CORREOS_ADMIN.indexOf(user.email.toLowerCase()) !== -1;
}

function actualizarBotonAgregarProducto() {
    var user = auth.currentUser;
    var admin = esCorreoAdmin(user);
    // Clase que hace visibles los botones ⚙️ "Configurar producto" de cada tarjeta
    document.body.classList.toggle('es-admin', admin);
    if (!admin) { cerrarSubmenuAgregarProducto(); if (typeof cerrarMoverProducto === 'function') cerrarMoverProducto(); if (typeof cerrarEliminarProducto === 'function') cerrarEliminarProducto(); }
    var btn = document.getElementById('btnAgregarProducto');
    if (btn) btn.style.display = admin ? 'flex' : 'none';
}

function abrirSubmenuAgregarProducto() {
    var user = auth.currentUser;
    if (!esCorreoAdmin(user)) return; // por si acaso
    var cuenta = document.getElementById('sapCuenta');
    if (cuenta) cuenta.textContent = user.email;
    var estado = document.getElementById('sapEstadoConexion');
    if (estado) {
        var ok = APPS_SCRIPT_URL_PRODUCTOS && APPS_SCRIPT_URL_PRODUCTOS.indexOf('PEGA_AQUI') === -1;
        estado.textContent = ok ? '✅ Apps Script configurado' : '⚠️ Falta la URL del Apps Script';
    }
    _aplicarModoFormulario();
    document.getElementById('submenuAgregarProducto').classList.add('abierto');
    cargarEtiquetasPrincipalesPersonalizadas();
    document.body.style.overflow = 'hidden';
}

function cerrarSubmenuAgregarProducto() {
    var sub = document.getElementById('submenuAgregarProducto');
    if (!sub || !sub.classList.contains('abierto')) return;
    sub.classList.remove('abierto');
    // La pantalla de perfil sigue abierta debajo: mantener el scroll de fondo bloqueado
    var perfil = document.getElementById('pantallaPerfil');
    if (!(perfil && perfil.classList.contains('activo'))) document.body.style.overflow = '';
    // Si se estaba configurando un producto, el formulario vuelve limpio al modo "Agregar"
    if (_edicionProducto) {
        _edicionProducto = null;
        limpiarFormularioProducto();
        _aplicarModoFormulario();
    }
}

// ──────────────────────────────────────────────────────────────
// CONFIGURAR PRODUCTO (botón ⚙️ de cada tarjeta, solo administradores)
// Reutiliza el mismo formulario de "Agregar producto", pero precargado con
// los datos del producto; al guardar se ACTUALIZA su fila en la hoja.
// ──────────────────────────────────────────────────────────────
var _edicionProducto = null; // { fila, nombre, imagenes } mientras el formulario está en modo edición

// Nombre con el que se guarda la imagen en imgbb: el del producto escrito en el formulario
// (sin acentos, en minúsculas y con guiones). sufijo opcional: '2' (foto extra), 'polo', etc.
// Si el nombre está vacío se usa "producto".
function _nombreArchivoProducto(sufijo, nombreForzado) {
    var el = document.getElementById('inputNombreProducto');
    var base = String(nombreForzado !== undefined ? nombreForzado : ((el && el.value) || '')).trim().toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
    if (!base) base = 'producto';
    return base + (sufijo ? '-' + sufijo : '');
}

function _aplicarModoFormulario() {
    var editando = !!_edicionProducto;
    var set = function(id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; };
    set('sapTitulo', editando ? 'Configurar producto' : 'Agregar producto');
    set('sapDestino', editando ? 'Hoja 1 · fila ' + (_edicionProducto ? _edicionProducto.fila : '') : 'Hoja 1 · columnas A–M');
    var bloqueFila = document.getElementById('sapFilaDestinoBloque');
    if (bloqueFila) bloqueFila.style.display = editando ? 'none' : '';
    // El botón "Eliminar producto" solo existe al configurar un producto (no al agregar uno nuevo)
    var btnEliminar = document.getElementById('btnEliminarProducto');
    if (btnEliminar) btnEliminar.style.display = editando ? '' : 'none';
    var btn = document.getElementById('btnGuardarProducto');
    if (btn && !btn.dataset.guardando) btn.textContent = editando ? 'Guardar cambios' : ((window.SubidaMasiva && window.SubidaMasiva.activo()) ? window.SubidaMasiva.textoBtn() : 'Guardar');
    var bloque = document.getElementById('sapImagenActual');
    if (bloque) {
        bloque.style.display = editando ? 'flex' : 'none';
        var img = document.getElementById('sapImagenActualImg');
        if (img) img.src = (editando && _edicionProducto.imagenes[0]) || '';
        // Sin imagen principal no hay nada que eliminar: se oculta todo el bloque
        if (editando && !_edicionProducto.imagenes[0]) bloque.style.display = 'none';
    }
    _pintarQuitarImagenActual();
    if (typeof _renderExtrasProducto === 'function') _renderExtrasProducto();
    if (typeof _actualizarBloqueImgbb === 'function') _actualizarBloqueImgbb();
}

// "🗑️ Eliminar imagen actual": marca (o desmarca) que la imagen principal se quite al guardar.
// Las imágenes extra de la galería se conservan; la siguiente pasa a ser la principal.
function alternarQuitarImagenActual() {
    if (!_edicionProducto || !_edicionProducto.imagenes[0]) return;
    _quitarImagenPrincipal = !_quitarImagenPrincipal;
    _pintarQuitarImagenActual();
    if (typeof _renderExtrasProducto === 'function') _renderExtrasProducto();
}

function _pintarQuitarImagenActual() {
    var img = document.getElementById('sapImagenActualImg');
    var btn = document.getElementById('btnQuitarImagenActual');
    var nota = document.getElementById('sapImagenActualNota');
    var marcada = !!(_quitarImagenPrincipal && _edicionProducto);
    if (img) { img.style.opacity = marcada ? '0.35' : ''; img.style.filter = marcada ? 'grayscale(1)' : ''; }
    if (btn) btn.textContent = marcada ? '↩️ Conservar imagen actual' : '🗑️ Eliminar imagen actual';
    if (nota) nota.textContent = marcada
        ? 'Se eliminará al presionar "Guardar cambios".'
        : 'Imagen actual.';
}

function _marcarChipProducto(btn, activo) {
    btn.classList.toggle('activo', !!activo);
    btn.setAttribute('aria-pressed', activo ? 'true' : 'false');
}

function _fijarToggleProducto(id, activo) {
    var b = document.getElementById(id);
    if (!b) return;
    _marcarChipProducto(b, activo);
    var t = b.querySelector('.sap-toggle-estado');
    if (t) t.textContent = activo ? 'Sí' : 'No';
}

function abrirEditorProducto(p) {
    var user = auth.currentUser;
    if (!esCorreoAdmin(user) || !p) return; // por si acaso; el servidor vuelve a verificar

    limpiarFormularioProducto();
    _edicionProducto = { fila: p.fila || (p.id + 1), hoja: p.hoja || 0, nombre: p.nombre, imagenes: (p.imagenes || []).slice(),
                         precioOriginal: p.precioNormal, imagenPrincipal: p.imagen || (p.imagenes || [])[0] || '',
                         tipos: (p.tipos || []).map(function(t) { return String(t).trim().toLowerCase(); }),
                         eventos: String(p.eventos || '').split(/\s+/).filter(Boolean),
                         formas: String(p.forma || '').split('|').filter(Boolean) };

    var poner = function(id, v) { var el = document.getElementById(id); if (el) el.value = (v == null ? '' : v); };
    poner('inputNombreProducto', p.nombre);
    poner('inputPrecioOriginal', p.precioNormal || p.precioNormal === 0 ? p.precioNormal : '');
    poner('inputPrecioBazar', p.precioBazar || '');
    poner('inputDescripcionProducto', p.descripcion);
    poner('inputAltoProducto', p.alto);
    poner('inputAnchoProducto', p.ancho);
    poner('inputVideoProducto', p.video);
    poner('inputExistenciaProducto', p.existencia || '');
    poner('inputTextoImagenProducto', p.textoImagen || '');
    var _bTxt = document.getElementById('btnMostrarTextoImagenProducto');
    if (_bTxt && _bTxt.classList.contains('activo') === (p.mostrarTextoImagen === false)) alternarToggleProducto(_bTxt);
    _subEtiquetasProducto = [];
    String(p.subtags || '').split('|').forEach(function(t) {
        t = _normalizarSubEtiqueta(t);
        if (t && _subEtiquetasProducto.indexOf(t) === -1 && _subEtiquetasProducto.length < MAX_SUBETIQUETAS) _subEtiquetasProducto.push(t);
    });
    _renderSubEtiquetas();
    _llenarSugerenciasSubEtiquetas();

    // Etiqueta principal (acepta también el singular, ej. "arreglo" → "arreglos")
    var tipos = (p.tipos || []).map(function(t) { return String(t).trim().toLowerCase(); });
    // Etiquetas de evento (p.eventos viene como slugs separados por espacio)
    var eventos = String(p.eventos || '').split(/\s+/).filter(Boolean);
    // "Religioso" ahora es etiqueta principal: si el producto lo traía como evento, se precarga ahí
    // para que al guardar no se pierda.
    var eraReligiosoEvento = eventos.indexOf('religioso') !== -1;
    _pintarEtiquetasPersonalizadas(_leerCacheEtiquetasPersonalizadas());
    _pintarExtrasDesdeCache();
    // Si el producto trae un evento/forma que no tiene botón (p. ej. una etiqueta nueva que este
    // dispositivo aún no conoce), se crea el botón para que guardar no la borre.
    eventos.forEach(function(v) { if (v !== 'religioso' && !_buscarChipExtra('evento', v)) _asegurarChipExtra('evento', v, _nombreDesdeValor(v)); });
    String(p.forma || '').split('|').filter(Boolean).forEach(function(k) { if (!_buscarChipExtra('forma', k)) _asegurarChipExtra('forma', k, _nombreDesdeValor(k)); });
    document.querySelectorAll('#chipsEtiquetaPrincipal .sap-chip, #chipsTemaPrincipal .sap-chip').forEach(function(b) {
        var v = b.getAttribute('data-valor');
        _marcarChipProducto(b, tipos.indexOf(v) !== -1 || tipos.indexOf(v.replace(/s$/, '')) !== -1 || (v === 'religioso' && eraReligiosoEvento));
    });
    document.querySelectorAll('#chipsEtiquetaEvento .sap-chip').forEach(function(b) {
        _marcarChipProducto(b, eventos.indexOf(b.getAttribute('data-valor')) !== -1);
    });
    // Etiquetas de forma (p.forma viene como claves separadas por |, ej. "animales|portavelas")
    var formasProd = String(p.forma || '').split('|').filter(Boolean);
    document.querySelectorAll('#chipsEtiquetaForma .sap-chip, #chipsTemaForma .sap-chip').forEach(function(b) {
        _marcarChipProducto(b, formasProd.indexOf(_formaCanonica(b.getAttribute('data-valor'))) !== -1);
    });
    _fijarToggleProducto('btnEnOfertaProducto', !!p.oferta);
    _fijarToggleProducto('btnMasVendidoProducto', !!p.masVendido);

    _sincronizarPlegables();
    _actualizarTodosRecortes(false);
    abrirSubmenuAgregarProducto();
    validarFormularioProducto();
}
window.abrirEditorProducto = abrirEditorProducto;

// ──────────────────────────────────────────────────────────────
// FILA EN LA HOJA (solo administradores)
//  • Al agregar: campo opcional "Fila en la hoja".
//  • En el modal del producto: el número "# N" abre el diálogo para mover el
//    producto a otra fila; si esa fila está ocupada, ambos se intercambian.
// La fila 1 son los encabezados, así que el destino mínimo es la 2.
// ──────────────────────────────────────────────────────────────
var FILA_MIN_DESTINO = 2;
var FILA_MAX_DESTINO = 1000;      // igual que FILA_MAX en Code.gs
var FILA_RESERVADA_INI = 0;       // ya no hay filas reservadas (la portada se arma sola); 0 = desactivado
var FILA_RESERVADA_FIN_ = 0;      // igual que en Code.gs

// Devuelve un texto de error si la fila no se puede usar, o '' si está bien.
function _errorFilaDestino(n) {
    if (!isFinite(n) || Math.floor(n) !== n) return 'Escribe un número de fila entero.';
    if (n < FILA_MIN_DESTINO) return 'La fila 1 son los encabezados. Elige la fila 2 o una mayor.';
    if (n > FILA_MAX_DESTINO) return 'La fila máxima permitida es la ' + FILA_MAX_DESTINO + '.';
    if (n >= FILA_RESERVADA_INI && n <= FILA_RESERVADA_FIN_) {
        return 'Las filas ' + FILA_RESERVADA_INI + ' a ' + FILA_RESERVADA_FIN_ + ' están reservadas (Etiquetas y Velas). Elige otra.';
    }
    return '';
}

// Botones − / + del campo de fila. Vacío = "última fila disponible".
function _ajustarCampoFila(id, delta, alCambiar) {
    var el = document.getElementById(id);
    if (!el) return;
    var actual = parseInt(el.value, 10);
    if (isNaN(actual)) {
        if (delta > 0) el.value = String(FILA_MIN_DESTINO);
    } else {
        var nuevo = actual + delta;
        el.value = nuevo < FILA_MIN_DESTINO ? '' : String(Math.min(FILA_MAX_DESTINO, nuevo));
    }
    if (alCambiar) alCambiar();
}
function ajustarFilaDestinoProducto(delta) { _ajustarCampoFila('inputFilaDestinoProducto', delta); }
function ajustarFilaMover(delta) { _ajustarCampoFila('inputMoverFila', delta, actualizarAvisoMover); }

var _moverProducto = null; // { fila, nombre } del producto abierto en el modal

function abrirMoverProducto(card) {
    var user = auth.currentUser;
    if (!esCorreoAdmin(user) || !card) return; // por si acaso; el servidor vuelve a verificar
    var fila = parseInt(card.getAttribute('data-sheet-row'), 10);
    if (!fila) return;
    _moverProducto = { fila: fila, hoja: parseInt(card.getAttribute('data-hoja'), 10) || 0, nombre: card.getAttribute('data-nombre') || '' };
    var info = document.getElementById('mmpProducto');
    if (info) info.textContent = '«' + _moverProducto.nombre + '» está en la ' + (_moverProducto.hoja ? 'Hoja ' + _moverProducto.hoja + ', ' : '') + 'fila ' + fila + '.';
    var input = document.getElementById('inputMoverFila');
    if (input) input.value = '';
    actualizarAvisoMover();
    document.getElementById('modalMoverProducto').classList.add('abierto');
    if (input) setTimeout(function() { input.focus(); }, 50);
}

function cerrarMoverProducto() {
    var m = document.getElementById('modalMoverProducto');
    if (m) m.classList.remove('abierto');
    _moverProducto = null;
}

// Explica en vivo qué va a pasar con la fila escrita y habilita/deshabilita "Mover"
function actualizarAvisoMover() {
    var aviso = document.getElementById('mmpAviso');
    var btn = document.getElementById('btnConfirmarMover');
    if (!aviso || !_moverProducto) return;
    var texto = _campoProducto('inputMoverFila');
    var msg = '', error = false;
    if (texto === '') {
        msg = 'Sin fila elegida: el producto pasará a la última fila disponible de la hoja.';
    } else {
        var n = Number(texto);
        var err = _errorFilaDestino(n);
        if (err) { msg = err; error = true; }
        else if (n === _moverProducto.fila) { msg = 'El producto ya está en esa fila.'; error = true; }
        else {
            var ocupante = (listaProductos || []).filter(function(p) { return !p._portada && !p._origenExterno && (p.hoja || 0) === (_moverProducto.hoja || 0) && (p.fila || (p.id + 1)) === n; })[0];
            msg = ocupante
                ? 'La fila ' + n + ' está ocupada por «' + ocupante.nombre + '»: se intercambiarán (ese producto pasará a la fila ' + _moverProducto.fila + ').'
                : 'La fila ' + n + ' está libre: el producto se moverá ahí y la fila ' + _moverProducto.fila + ' quedará vacía.';
        }
    }
    aviso.textContent = msg;
    aviso.classList.toggle('error', error);
    if (btn) btn.disabled = error;
}

async function confirmarMoverProducto() {
    var user = auth.currentUser;
    if (!esCorreoAdmin(user)) { mostrarToast('No tienes permisos de administrador.'); return; }
    if (!_moverProducto) return;
    var texto = _campoProducto('inputMoverFila');
    if (texto !== '') {
        var err = _errorFilaDestino(Number(texto));
        if (err) { mostrarToast(err); return; }
        if (Number(texto) === _moverProducto.fila) { mostrarToast('El producto ya está en esa fila.'); return; }
    }
    if (!APPS_SCRIPT_URL_PRODUCTOS || APPS_SCRIPT_URL_PRODUCTOS.indexOf('PEGA_AQUI') !== -1) {
        mostrarToast('Falta configurar la URL del Apps Script.');
        return;
    }
    var btn = document.getElementById('btnConfirmarMover');
    if (btn) { btn.disabled = true; btn.textContent = 'Moviendo...'; }
    try {
        var idToken = await user.getIdToken();
        var respuesta = await fetch(APPS_SCRIPT_URL_PRODUCTOS, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
                idToken: idToken,
                accion: 'mover',
                hoja: _moverProducto.hoja,
                fila: _moverProducto.fila,
                nombreOriginal: _moverProducto.nombre, // el servidor comprueba que la fila siga siendo este producto
                filaDestino: texto
            })
        });
        var r = await respuesta.json();
        if (r.ok) {
            mostrarToast(r.intercambio
                ? '✅ Intercambiados: fila ' + r.filaOrigen + ' ↔ fila ' + r.filaDestino + '. Recarga la página en unos segundos.'
                : '✅ Producto movido a la fila ' + r.filaDestino + '. Recarga la página en unos segundos.');
            cerrarMoverProducto();
            if (typeof cerrarModalProducto === 'function') cerrarModalProducto();
        } else {
            mostrarToast('❌ ' + (r.error || 'No se pudo mover el producto.'));
        }
    } catch (e) {
        mostrarToast('❌ Error de conexión al mover el producto.');
    } finally {
        if (btn) { btn.textContent = 'Mover'; }
        actualizarAvisoMover();
    }
}

// ──────────────────────────────────────────────────────────────
// ELIMINAR PRODUCTO (botón 🗑️ dentro de ⚙️ Configurar producto, solo administradores)
// Borra la fila del producto en Google Sheets y los productos de abajo suben una
// fila para llenar el hueco (las filas reservadas 26-31 no se mueven; lo resuelve Code.gs).
// ──────────────────────────────────────────────────────────────
var _eliminarProducto = null; // { fila, nombre } del producto que se está por eliminar

function abrirEliminarProducto() {
    var user = auth.currentUser;
    if (!esCorreoAdmin(user) || !_edicionProducto) return; // por si acaso; el servidor vuelve a verificar
    var fila = _edicionProducto.fila;
    if (fila >= FILA_RESERVADA_INI && fila <= FILA_RESERVADA_FIN_) {
        mostrarToast('Ese producto está en una fila reservada y no se puede eliminar desde aquí.');
        return;
    }
    _eliminarProducto = { fila: fila, hoja: _edicionProducto.hoja || 0, nombre: _edicionProducto.nombre };
    var info = document.getElementById('mepProducto');
    if (info) info.textContent = '¿Seguro que quieres eliminar «' + _eliminarProducto.nombre + '» (fila ' + fila + ')?';
    var btn = document.getElementById('btnConfirmarEliminar');
    if (btn) { btn.disabled = false; btn.textContent = 'Eliminar'; }
    document.getElementById('modalEliminarProducto').classList.add('abierto');
}

function cerrarEliminarProducto() {
    var m = document.getElementById('modalEliminarProducto');
    if (m) m.classList.remove('abierto');
    _eliminarProducto = null;
}

async function confirmarEliminarProducto() {
    var user = auth.currentUser;
    if (!esCorreoAdmin(user)) { mostrarToast('No tienes permisos de administrador.'); return; }
    if (!_eliminarProducto) return;
    if (!APPS_SCRIPT_URL_PRODUCTOS || APPS_SCRIPT_URL_PRODUCTOS.indexOf('PEGA_AQUI') !== -1) {
        mostrarToast('Falta configurar la URL del Apps Script.');
        return;
    }
    var btn = document.getElementById('btnConfirmarEliminar');
    var restaurarBtn = function() { if (btn) { btn.disabled = false; btn.textContent = 'Eliminar'; } };
    if (btn) { btn.disabled = true; btn.textContent = 'Eliminando...'; }

    // 1) Petición al servidor (aquí sí puede haber un error de conexión real)
    var r = null;
    try {
        var idToken = await user.getIdToken(true); // token recién renovado: evita "sesión expirada"
        var respuesta = await fetch(APPS_SCRIPT_URL_PRODUCTOS, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // evita preflight CORS con Apps Script
            body: JSON.stringify({
                idToken: idToken,
                accion: 'eliminar',
                hoja: _eliminarProducto.hoja,
                fila: _eliminarProducto.fila,
                nombreOriginal: _eliminarProducto.nombre // el servidor comprueba que la fila siga siendo este producto
            })
        });
        var textoResp = await respuesta.text();
        try {
            r = JSON.parse(textoResp);
        } catch (eJson) {
            console.error('[eliminar] La respuesta no es JSON (HTTP ' + respuesta.status + '):', textoResp.slice(0, 600));
            mostrarToast('❌ El servidor respondió algo inesperado. Revisa que Apps Script tenga la última versión implementada.');
            restaurarBtn();
            return;
        }
    } catch (e) {
        console.error('[eliminar] Falló la conexión o la sesión:', e);
        mostrarToast('❌ Error de conexión al eliminar el producto' + (e && e.message ? ' (' + e.message + ')' : '.'));
        restaurarBtn();
        return;
    }

    // 2) Resultado
    if (!r.ok) {
        mostrarToast('❌ ' + (r.error || 'No se pudo eliminar el producto.'));
        restaurarBtn();
        return;
    }
    mostrarToast('✅ «' + r.nombre + '» eliminado. Los productos de abajo subieron una fila. Recarga la página en unos segundos.');

    // 3) Limpieza de la pantalla: si algo falla aquí NO es un error de conexión (el producto ya se borró)
    try {
        cerrarEliminarProducto();
        cerrarSubmenuAgregarProducto();
        if (typeof cerrarModalProducto === 'function') cerrarModalProducto();
    } catch (e2) {
        console.error('[eliminar] El producto se eliminó, pero falló al cerrar la pantalla:', e2);
    }
}

// Compatibilidad con llamadas anteriores
function toggleFormularioAgregarProducto() { cerrarSubmenuAgregarProducto(); }

// ── Link directo de imgbb como imagen principal (alternativa a elegir un archivo) ──
// Acepta el link directo, o el código HTML/BBCode/Markdown de imgbb: de ahí saca solo el link.
var _RE_IMGBB_DIRECTO = /https:\/\/i\.ibb\.co\/[^\s,"'<>\[\]()]+/i;

function _extraerUrlImgbb(texto) {
    var m = String(texto || '').match(_RE_IMGBB_DIRECTO);
    return m ? m[0] : '';
}

function _estadoUrlImagen(txt, error) {
    var e = document.getElementById('sapUrlImagenEstado');
    if (!e) return;
    e.textContent = txt || '';
    e.classList.toggle('error', !!error);
}

function alCambiarUrlImagen() {
    var input = document.getElementById('inputUrlImagenProducto');
    var prev = document.getElementById('previewUrlImagenProducto');
    if (!input) return;
    var crudo = input.value.trim();

    if (crudo === '') {
        _estadoUrlImagen('');
        if (prev) { prev.style.display = 'none'; prev.removeAttribute('src'); }
        _renderExtrasProducto();
        validarFormularioProducto();
        return;
    }

    var url = _extraerUrlImgbb(crudo);
    if (!url) {
        if (prev) { prev.style.display = 'none'; prev.removeAttribute('src'); }
        var esPagina = /^https?:\/\/(www\.)?ibb\.co\//i.test(crudo);
        _estadoUrlImagen(esPagina
            ? 'Ese es el link de la página. En imgbb copia el "Enlace directo" (https://i.ibb.co/...).'
            : 'El link debe ser de imgbb y empezar con https://i.ibb.co/', true);
        _renderExtrasProducto();
        return;
    }

    // Si pegó código embed, se deja solo el link limpio
    if (url !== crudo) input.value = url;

    // El link reemplaza cualquier foto elegida del dispositivo (para que no se suban las dos)
    if (_principalElegida || _imagenProductoSeleccionada) {
        _imagenProductoSeleccionada = null;
        _principalElegida = false;
        var pf = document.getElementById('previewImagenProducto');
        if (pf) { pf.style.display = 'none'; pf.src = ''; }
    }

    _estadoUrlImagen('Cargando vista previa…');
    if (prev) {
        prev.onload = function() { _estadoUrlImagen('✔ Imagen lista. Se usará este link como imagen principal.'); };
        prev.onerror = function() { prev.style.display = 'none'; _estadoUrlImagen('No se pudo cargar la imagen. Revisa que el link sea correcto.', true); };
        prev.src = url;
        prev.style.display = 'block';
    }
    _renderExtrasProducto();
    validarFormularioProducto();
}

// ── Link de imgbb para POLO (la imagen ya trae su fondo; se manda tal cual, sin editor) ──
function _estadoUrlImagenPolo(txt, error) {
    var e = document.getElementById('sapUrlImagenPoloEstado');
    if (!e) return;
    e.textContent = txt || '';
    e.classList.toggle('error', !!error);
}

function alCambiarUrlImagenPolo() {
    var input = document.getElementById('inputUrlImagenPoloProducto');
    if (!input) return;
    var crudo = input.value.trim();
    if (crudo === '') { _estadoUrlImagenPolo(''); return; }
    var url = _extraerUrlImgbb(crudo);
    if (!url) {
        var esPagina = /^https?:\/\/(www\.)?ibb\.co\//i.test(crudo);
        _estadoUrlImagenPolo(esPagina
            ? 'Ese es el link de la página. En imgbb copia el "Enlace directo" (https://i.ibb.co/...).'
            : 'El link debe ser de imgbb y empezar con https://i.ibb.co/', true);
        return;
    }
    if (url !== crudo) input.value = url; // si pegó código embed, queda solo el link limpio
    _estadoUrlImagenPolo('✔ Se usará este link como imagen de Polo.');
}

// Limpia el campo de link (al elegir un archivo, o al reiniciar el formulario)
function _limpiarUrlImagen() {
    var input = document.getElementById('inputUrlImagenProducto');
    if (input) input.value = '';
    var prev = document.getElementById('previewUrlImagenProducto');
    if (prev) { prev.style.display = 'none'; prev.removeAttribute('src'); }
    _estadoUrlImagen('');
}

// ──────────────────────────────────────────────────────────────
// ETIQUETAS PRINCIPALES NUEVAS (botón "➕ Crear etiqueta principal")
// Se guardan en la pestaña "EtiquetasPrincipales" de la hoja (vía Apps Script) y se
// recuerdan en este dispositivo para que el formulario las muestre al instante.
// ──────────────────────────────────────────────────────────────
var _CLAVE_ETIQ_PERSONALIZADAS = 'yesos-etiquetas-principales';

// Mismas reglas que el servidor: minúsculas, sin acentos ni símbolos, máx. 30
function _normalizarEtiquetaPrincipal(txt) {
    var t = String(txt == null ? '' : txt).toLowerCase();
    try { t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
    t = t.replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();
    return t.substring(0, 30).trim();
}

function _leerCacheEtiquetasPersonalizadas() {
    try {
        var l = JSON.parse(localStorage.getItem(_CLAVE_ETIQ_PERSONALIZADAS) || '[]');
        return Array.isArray(l) ? l.filter(function(s) { return typeof s === 'string' && s; }) : [];
    } catch (e) { return []; }
}

function _guardarCacheEtiquetasPersonalizadas(lista) {
    try { localStorage.setItem(_CLAVE_ETIQ_PERSONALIZADAS, JSON.stringify(lista)); } catch (e) {}
}

function _textoChipPrincipal(valor) {
    return '🏷️ ' + valor.charAt(0).toUpperCase() + valor.slice(1);
}

function _buscarChipPrincipal(valor) {
    var encontrado = null;
    document.querySelectorAll('#chipsEtiquetaPrincipal .sap-chip').forEach(function(b) {
        if (b.getAttribute('data-valor') === valor) encontrado = b;
    });
    return encontrado;
}

// Crea el botón de la etiqueta si no existe. Devuelve { btn, nuevo }.
function _asegurarChipPrincipal(valor) {
    var cont = document.getElementById('chipsEtiquetaPrincipal');
    if (!cont) return null;
    var existente = _buscarChipPrincipal(valor);
    if (existente) return { btn: existente, nuevo: false };
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sap-chip sap-chip-personalizada';
    b.setAttribute('data-valor', valor);
    b.setAttribute('aria-pressed', 'false');
    b.textContent = _textoChipPrincipal(valor);
    b.onclick = function() { alternarEtiquetaPrincipal(b); };
    cont.appendChild(b);
    return { btn: b, nuevo: true };
}

// Muestra en el formulario las etiquetas nuevas. Si se está configurando un producto que ya
// la traía, la deja marcada.
function _pintarEtiquetasPersonalizadas(lista) {
    lista.forEach(function(v) {
        var r = _asegurarChipPrincipal(v);
        if (r && r.nuevo && _edicionProducto && (_edicionProducto.tipos || []).indexOf(v) !== -1) {
            _marcarChipProducto(r.btn, true);
        }
    });
    validarFormularioProducto();
}

// Al abrir el formulario: primero lo guardado en este dispositivo, luego se sincroniza con la hoja
async function cargarEtiquetasPrincipalesPersonalizadas() {
    _pintarEtiquetasPersonalizadas(_leerCacheEtiquetasPersonalizadas());
    var user = auth.currentUser;
    if (!user || !APPS_SCRIPT_URL_PRODUCTOS || APPS_SCRIPT_URL_PRODUCTOS.indexOf('PEGA_AQUI') !== -1) return;
    try {
        var idToken = await user.getIdToken();
        var r = await _postAppsScript({ idToken: idToken, accion: 'listarEtiquetas' });
        if (r && r.ok) { _sincronizarExtras('evento', r.eventos); _sincronizarExtras('forma', r.formas); }
        if (r && r.ok && Array.isArray(r.etiquetas)) {
            // Si alguien borró una etiqueta en la hoja, se quita su botón (salvo que esté marcada)
            document.querySelectorAll('#chipsEtiquetaPrincipal .sap-chip-personalizada').forEach(function(b) {
                if (r.etiquetas.indexOf(b.getAttribute('data-valor')) === -1 && !b.classList.contains('activo')) b.remove();
            });
            _guardarCacheEtiquetasPersonalizadas(r.etiquetas);
            _pintarEtiquetasPersonalizadas(r.etiquetas);
        }
    } catch (e) {
        console.warn('[etiquetas principales] No se pudo sincronizar con la hoja:', e);
    }
}

function _estadoNuevaEtiqueta(txt, error) {
    var e = document.getElementById('sapNuevaEtiquetaEstado');
    if (!e) return;
    e.textContent = txt || '';
    e.classList.toggle('error', !!error);
}

function abrirCrearEtiquetaPrincipal() {
    var panel = document.getElementById('sapNuevaEtiquetaPanel');
    var input = document.getElementById('inputNuevaEtiquetaPrincipal');
    if (!panel) return;
    var abrir = panel.style.display === 'none';
    panel.style.display = abrir ? 'flex' : 'none';
    _estadoNuevaEtiqueta('');
    if (abrir && input) setTimeout(function() { input.focus(); }, 50);
}

async function crearEtiquetaPrincipal() {
    var user = auth.currentUser;
    if (!esCorreoAdmin(user)) { mostrarToast('No tienes permisos de administrador.'); return; }
    var input = document.getElementById('inputNuevaEtiquetaPrincipal');
    var btn = document.getElementById('btnCrearEtiquetaPrincipal');
    var valor = _normalizarEtiquetaPrincipal(input ? input.value : '');
    if (valor.length < 2) {
        _estadoNuevaEtiqueta('Escribe un nombre de al menos 2 letras o números.', true);
        return;
    }

    // Si ya existe un botón con ese nombre (o su singular/plural), solo se marca
    var ya = _buscarChipPrincipal(valor) || _buscarChipPrincipal(valor + 's') || (/s$/.test(valor) ? _buscarChipPrincipal(valor.replace(/s$/, '')) : null);
    if (ya) {
        _marcarChipProducto(ya, true);
        validarFormularioProducto();
        if (input) input.value = '';
        _estadoNuevaEtiqueta('Esa etiqueta ya existía: se marcó para este producto.');
        return;
    }

    if (!APPS_SCRIPT_URL_PRODUCTOS || APPS_SCRIPT_URL_PRODUCTOS.indexOf('PEGA_AQUI') !== -1) {
        _estadoNuevaEtiqueta('Falta configurar la URL del Apps Script.', true);
        return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Creando…'; }
    _estadoNuevaEtiqueta('Guardando etiqueta…');
    try {
        var idToken = await user.getIdToken();
        var resp = await fetch(APPS_SCRIPT_URL_PRODUCTOS, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ idToken: idToken, accion: 'crearEtiqueta', etiqueta: valor })
        });
        var r = await resp.json();
        if (!r || !r.ok) {
            var msg = (r && r.error) || 'No se pudo crear la etiqueta.';
            // El Apps Script viejo no conoce esta acción y contesta como si faltara el nombre del producto
            if (/falta el nombre del producto/i.test(msg)) msg = 'Falta actualizar el Apps Script (Code.gs) con la versión nueva.';
            _estadoNuevaEtiqueta(msg, true);
            return;
        }
        var creada = _asegurarChipPrincipal(r.valor || valor);
        if (creada) _marcarChipProducto(creada.btn, true);
        var cache = _leerCacheEtiquetasPersonalizadas();
        if (cache.indexOf(r.valor || valor) === -1) { cache.push(r.valor || valor); _guardarCacheEtiquetasPersonalizadas(cache); }
        validarFormularioProducto();
        if (input) input.value = '';
        _estadoNuevaEtiqueta('');
        var panel = document.getElementById('sapNuevaEtiquetaPanel');
        if (panel) panel.style.display = 'none';
        mostrarToast('✅ Etiqueta "' + (r.valor || valor) + '" ' + (r.yaExistia ? 'ya existía; se marcó.' : 'creada y marcada.'));
    } catch (err) {
        console.error('[crear etiqueta principal]', err);
        _estadoNuevaEtiqueta('Error de conexión. Intenta de nuevo.', true);
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = '✔ Crear'; }
    }
}

// ──────────────────────────────────────────────────────────────
// ETIQUETAS NUEVAS DE EVENTO Y DE FORMA (botones "➕ Crear etiqueta de evento / de forma")
// Se guardan en las pestañas "EventosPersonalizados" y "FormasPersonalizadas" de la hoja (vía
// Apps Script) y se recuerdan en este dispositivo. Además, la página pública crea sola el botón
// de filtro de cada evento/forma que algún producto use (ver _construirFiltrosDinamicos).
// ──────────────────────────────────────────────────────────────
var _TIPOS_ETIQUETA_EXTRA = {
    evento: {
        contenedor: 'chipsEtiquetaEvento', clave: 'yesos-eventos-personalizados', accion: 'crearEvento',
        emoji: '🎉', propProducto: 'eventos',
        panel: 'sapNuevoEventoPanel', input: 'inputNuevoEvento', btn: 'btnCrearEvento', estado: 'sapNuevoEventoEstado',
        normalizar: function(t) { return _slugEvento(t); },
        igual: function(a, b) { return _slugEvento(a) === _slugEvento(b); },
        alternar: function(b) { alternarEtiquetaEvento(b); }
    },
    forma: {
        contenedor: 'chipsEtiquetaForma', clave: 'yesos-formas-personalizadas', accion: 'crearForma',
        emoji: '🧩', propProducto: 'formas',
        panel: 'sapNuevaFormaPanel', input: 'inputNuevaForma', btn: 'btnCrearForma', estado: 'sapNuevaFormaEstado',
        normalizar: function(t) { return _normalizarEtiquetaPrincipal(t); },
        igual: function(a, b) { return _formaCanonica(a) === _formaCanonica(b); },
        alternar: function(b) { alternarEtiquetaForma(b); }
    }
};

// Evento → slug ("Día del Maestro" → "dia-del-maestro"); mismas reglas que el servidor
function _slugEvento(txt) {
    var t = String(txt == null ? '' : txt).toLowerCase();
    try { t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
    return t.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').substring(0, 40).replace(/-+$/, '');
}

// Nombre para mostrar: letras (con acentos), números, espacios y guiones; máx. 30
function _nombreVisibleEtiqueta(txt) {
    var t = String(txt == null ? '' : txt).replace(/[^A-Za-z0-9\u00C0-\u00FF\s-]/g, ' ').replace(/\s+/g, ' ').trim();
    return t.replace(/^[-\s]+/, '').substring(0, 30).trim();
}

function _nombreDesdeValor(v) {
    var t = String(v || '').replace(/-/g, ' ').trim();
    return t.charAt(0).toUpperCase() + t.slice(1);
}

function _leerCacheExtra(tipo) {
    try {
        var l = JSON.parse(localStorage.getItem(_TIPOS_ETIQUETA_EXTRA[tipo].clave) || '[]');
        return Array.isArray(l) ? l.filter(function(x) { return x && typeof x.valor === 'string' && x.valor; }) : [];
    } catch (e) { return []; }
}

function _guardarCacheExtra(tipo, lista) {
    try { localStorage.setItem(_TIPOS_ETIQUETA_EXTRA[tipo].clave, JSON.stringify(lista)); } catch (e) {}
}

function _buscarChipExtra(tipo, valor) {
    var cfg = _TIPOS_ETIQUETA_EXTRA[tipo], encontrado = null;
    document.querySelectorAll('#' + cfg.contenedor + ' .sap-chip').forEach(function(b) {
        if (!encontrado && cfg.igual(b.getAttribute('data-valor'), valor)) encontrado = b;
    });
    return encontrado;
}

// Crea el botón si no existe. Devuelve { btn, nuevo }.
function _asegurarChipExtra(tipo, valor, nombre) {
    var cfg = _TIPOS_ETIQUETA_EXTRA[tipo];
    var cont = document.getElementById(cfg.contenedor);
    if (!cont) return null;
    var existente = _buscarChipExtra(tipo, valor);
    if (existente) return { btn: existente, nuevo: false };
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sap-chip sap-chip-personalizada';
    b.setAttribute('data-valor', valor);
    b.setAttribute('aria-pressed', 'false');
    b.textContent = cfg.emoji + ' ' + (nombre || _nombreDesdeValor(valor));
    b.onclick = function() { cfg.alternar(b); };
    cont.appendChild(b);
    return { btn: b, nuevo: true };
}

// Pinta en el formulario las etiquetas nuevas; si se está configurando un producto que ya las traía, las marca.
function _pintarExtras(tipo, lista) {
    var cfg = _TIPOS_ETIQUETA_EXTRA[tipo];
    (lista || []).forEach(function(x) {
        var r = _asegurarChipExtra(tipo, x.valor, x.nombre);
        if (r && r.nuevo && _edicionProducto) {
            var delProducto = (_edicionProducto[cfg.propProducto] || []);
            if (delProducto.some(function(v) { return cfg.igual(v, x.valor); })) _marcarChipProducto(r.btn, true);
        }
    });
}

function _pintarExtrasDesdeCache() {
    _pintarExtras('evento', _leerCacheExtra('evento'));
    _pintarExtras('forma', _leerCacheExtra('forma'));
}

// Sincroniza con lo que dice la hoja: quita botones de etiquetas borradas (si no están marcadas)
function _sincronizarExtras(tipo, listaServidor) {
    if (!Array.isArray(listaServidor)) return;
    var cfg = _TIPOS_ETIQUETA_EXTRA[tipo];
    document.querySelectorAll('#' + cfg.contenedor + ' .sap-chip-personalizada').forEach(function(b) {
        var sigue = listaServidor.some(function(x) { return cfg.igual(x.valor, b.getAttribute('data-valor')); });
        if (!sigue && !b.classList.contains('activo')) b.remove();
    });
    _guardarCacheExtra(tipo, listaServidor);
    _pintarExtras(tipo, listaServidor);
}

function _estadoExtra(tipo, txt, error) {
    var e = document.getElementById(_TIPOS_ETIQUETA_EXTRA[tipo].estado);
    if (!e) return;
    e.textContent = txt || '';
    e.classList.toggle('error', !!error);
}

function abrirCrearEtiquetaExtra(tipo) {
    var cfg = _TIPOS_ETIQUETA_EXTRA[tipo];
    var panel = document.getElementById(cfg.panel);
    var input = document.getElementById(cfg.input);
    if (!panel) return;
    var abrir = panel.style.display === 'none';
    panel.style.display = abrir ? 'flex' : 'none';
    _estadoExtra(tipo, '');
    if (abrir && input) setTimeout(function() { input.focus(); }, 50);
}

async function crearEtiquetaExtra(tipo) {
    var cfg = _TIPOS_ETIQUETA_EXTRA[tipo];
    var user = auth.currentUser;
    if (!esCorreoAdmin(user)) { mostrarToast('No tienes permisos de administrador.'); return; }
    var input = document.getElementById(cfg.input);
    var btn = document.getElementById(cfg.btn);
    var nombre = _nombreVisibleEtiqueta(input ? input.value : '');
    if (cfg.normalizar(nombre).length < 2) {
        _estadoExtra(tipo, 'Escribe un nombre de al menos 2 letras o números.', true);
        return;
    }

    // Si ya hay un botón equivalente (mismo slug / misma forma sin importar espacios), solo se marca
    var ya = _buscarChipExtra(tipo, cfg.normalizar(nombre)) || (tipo === 'forma' && /s$/.test(nombre.toLowerCase()) ? _buscarChipExtra(tipo, cfg.normalizar(nombre).replace(/s$/, '')) : null);
    if (ya) {
        _marcarChipProducto(ya, true);
        if (input) input.value = '';
        _estadoExtra(tipo, 'Esa etiqueta ya existía: se marcó para este producto.');
        return;
    }

    if (!APPS_SCRIPT_URL_PRODUCTOS || APPS_SCRIPT_URL_PRODUCTOS.indexOf('PEGA_AQUI') !== -1) {
        _estadoExtra(tipo, 'Falta configurar la URL del Apps Script.', true);
        return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Creando…'; }
    _estadoExtra(tipo, 'Guardando etiqueta…');
    try {
        var idToken = await user.getIdToken();
        var r = await _postAppsScript({ idToken: idToken, accion: cfg.accion, nombre: nombre });
        if (!r || !r.ok) {
            var msg = (r && r.error) || 'No se pudo crear la etiqueta.';
            // El Apps Script viejo no conoce estas acciones y contesta como si faltara el nombre del producto
            if (/falta el nombre del producto/i.test(msg)) msg = 'Falta actualizar el Apps Script (Code.gs) con la versión nueva.';
            _estadoExtra(tipo, msg, true);
            return;
        }
        var valor = r.valor || cfg.normalizar(nombre);
        var visible = r.nombre || nombre;
        var creada = _asegurarChipExtra(tipo, valor, visible);
        if (creada) _marcarChipProducto(creada.btn, true);
        var cache = _leerCacheExtra(tipo);
        if (!cache.some(function(x) { return cfg.igual(x.valor, valor); })) { cache.push({ valor: valor, nombre: visible }); _guardarCacheExtra(tipo, cache); }
        if (input) input.value = '';
        _estadoExtra(tipo, '');
        var panel = document.getElementById(cfg.panel);
        if (panel) panel.style.display = 'none';
        mostrarToast('✅ Etiqueta "' + visible + '" ' + (r.yaExistia ? 'ya existía; se marcó.' : 'creada y marcada.'));
    } catch (err) {
        console.error('[crear etiqueta ' + tipo + ']', err);
        _estadoExtra(tipo, (err && err.message) || 'Error de conexión. Intenta de nuevo.', true);
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = '✔ Crear'; }
    }
}

function elegirImagenProducto() {
    var input = document.getElementById('inputImagenProducto');
    if (!input) return;
    // Sin principal: se pueden elegir varias (la 1ª es la principal). Con principal: solo UNA, la nueva principal.
    input.multiple = !_hayImagenPrincipal();
    input.click();
}

// ¿El producto ya tiene (o ya se eligió) una imagen principal?
function _hayImagenPrincipal() {
    if (_principalElegida) return true;
    if (_extraerUrlImgbb(_campoProducto('inputUrlImagenProducto'))) return true;
    return !!(_edicionProducto && _edicionProducto.imagenes && _edicionProducto.imagenes[0] && !_quitarImagenPrincipal);
}

// Con imagen principal el primer botón pasa a "Elegir otra imagen principal"
function _pintarBotonImagenPrincipal() {
    var t = document.getElementById('sapBtnImagenTitulo');
    var sub = document.getElementById('sapBtnImagenSub');
    if (!t) return;
    var hay = _hayImagenPrincipal();
    t.textContent = hay ? 'Elegir otra imagen principal' : 'Agregar imagen';
    if (sub) sub.textContent = hay
        ? 'Reemplaza la principal; las fotos adicionales se conservan'
        : 'Se convierte a WebP y se sube a ImgBB';
}

function _campoProducto(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : '';
}

// Etiquetas principales elegidas (columna G). Opciones permitidas: las del HTML.
function alternarEtiquetaPrincipal(btn) {
    var activo = btn.classList.toggle('activo');
    btn.setAttribute('aria-pressed', activo ? 'true' : 'false');
    validarFormularioProducto();
}

function obtenerEtiquetasPrincipales() {
    var lista = [];
    document.querySelectorAll('#chipsEtiquetaPrincipal .sap-chip.activo, #chipsTemaPrincipal .sap-chip.activo').forEach(function(b) {
        lista.push(b.getAttribute('data-valor'));
    });
    return lista;
}

// Etiquetas de evento elegidas (columna H). Se guardan como slug: "baby-shower", "primera-comunion"…
function alternarEtiquetaEvento(btn) {
    var activo = btn.classList.toggle('activo');
    btn.setAttribute('aria-pressed', activo ? 'true' : 'false');
}

function obtenerEtiquetasEvento() {
    var lista = [];
    document.querySelectorAll('#chipsEtiquetaEvento .sap-chip.activo').forEach(function(b) {
        lista.push(b.getAttribute('data-valor'));
    });
    return lista;
}

// Etiquetas de forma elegidas (columna M). Se guardan como texto: "animales", "porta velas"…
function alternarEtiquetaForma(btn) {
    var activo = btn.classList.toggle('activo');
    btn.setAttribute('aria-pressed', activo ? 'true' : 'false');
}

function obtenerEtiquetasForma() {
    var lista = [];
    document.querySelectorAll('#chipsEtiquetaForma .sap-chip.activo, #chipsTemaForma .sap-chip.activo').forEach(function(b) {
        lista.push(b.getAttribute('data-valor'));
    });
    return lista;
}

// Botón Sí/No de En Oferta (columna K) y Más Vendido (columna L)
function alternarToggleProducto(btn) {
    var activo = btn.classList.toggle('activo');
    btn.setAttribute('aria-pressed', activo ? 'true' : 'false');
    var t = btn.querySelector('.sap-toggle-estado');
    if (t) t.textContent = activo ? 'Sí' : 'No';
}

function _toggleProductoActivo(id) {
    var b = document.getElementById(id);
    return !!(b && b.classList.contains('activo'));
}

// Botones − / + de la existencia (columna J)
function ajustarExistenciaProducto(delta) {
    var el = document.getElementById('inputExistenciaProducto');
    if (!el) return;
    var actual = parseInt(el.value, 10);
    if (isNaN(actual)) actual = 0;
    var nuevo = Math.min(100000, Math.max(0, actual + delta));
    el.value = (nuevo === 0 && delta < 0) ? '' : String(nuevo);
}

// Botones − / + de las medidas (columna I: alto/ancho)
function ajustarMedidaProducto(idInput, delta) {
    var el = document.getElementById(idInput);
    if (!el) return;
    var actual = parseFloat(el.value);
    if (isNaN(actual)) actual = 0;
    var nuevo = Math.min(1000, Math.max(0, Math.round((actual + delta) * 100) / 100));
    el.value = (nuevo === 0 && delta < 0) ? '' : String(nuevo);
}

// Habilita "Guardar" solo si hay nombre, precio original y al menos una etiqueta principal
// ── Bloques plegables (links de imgbb, YouTube): se abren solos si traen contenido ──
function _sincronizarPlegables() {
    document.querySelectorAll('#submenuAgregarProducto details.sap-plegable').forEach(function(d) {
        var lleno = false;
        d.querySelectorAll('input').forEach(function(i) { if (i.value.trim() !== '') lleno = true; });
        d.open = lleno;
    });
}
function _abrirPlegable(id) { var d = document.getElementById(id); if (d) d.open = true; }

// ── Zonas de etiquetas: solo se ve la mitad; botón para desplegar el resto ──
// Ya no se recortan: cada zona vive dentro de un botón desplegable (Tipo / Ocasión) y se ve completa al abrirlo
var _IDS_CHIPS_RECORTE = [];
function _colsChips() {
    return (window.matchMedia && window.matchMedia('(max-width: 420px)').matches) ? 2 : 3;
}
function _actualizarRecorteChips(id) {
    var cont = document.getElementById(id);
    if (!cont) return;
    var chips = cont.querySelectorAll('.sap-chip');
    var cols = _colsChips();
    var filas = Math.ceil(chips.length / cols);
    var limite = Math.max(1, Math.ceil(filas / 2)) * cols;
    var hayMas = chips.length > limite;
    var expandido = cont.getAttribute('data-expandido') === '1';
    var ocultas = 0;
    chips.forEach(function(c, i) {
        // Las etiquetas marcadas siempre se ven (para no perder de vista lo elegido)
        var ocultar = hayMas && !expandido && i >= limite && !c.classList.contains('activo');
        c.classList.toggle('sap-chip-oculto', ocultar);
        if (ocultar) ocultas++;
    });
    var btn = document.getElementById(id + 'Mas');
    if (btn) {
        btn.style.display = hayMas ? '' : 'none';
        btn.textContent = expandido ? '▲ Mostrar menos' : '▼ Mostrar todas (' + ocultas + ' más)';
    }
}
function alternarRecorteChips(id) {
    var cont = document.getElementById(id);
    if (!cont) return;
    cont.setAttribute('data-expandido', cont.getAttribute('data-expandido') === '1' ? '0' : '1');
    _actualizarRecorteChips(id);
}
function _actualizarTodosRecortes(colapsar) {
    _IDS_CHIPS_RECORTE.forEach(function(id) {
        var c = document.getElementById(id);
        if (c && colapsar) c.setAttribute('data-expandido', '0');
        _actualizarRecorteChips(id);
    });
}
(function _iniciarRecorteChips() {
    function iniciar() {
        _IDS_CHIPS_RECORTE.forEach(function(id) {
            var c = document.getElementById(id);
            if (!c || c._recorteObs) return;
            if (window.MutationObserver) {
                c._recorteObs = new MutationObserver(function() { _actualizarRecorteChips(id); });
                c._recorteObs.observe(c, { childList: true });
            }
        });
        window.addEventListener('resize', function() { _actualizarTodosRecortes(false); });
        _actualizarTodosRecortes(true);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
})();

// ── Aviso de productos con el mismo nombre (evita publicar duplicados) ──
// Mientras escribes el nombre, debajo del campo aparecen las fotos de los productos del catálogo que ya se llaman igual
// (y, con borde punteado, los que empiezan con lo escrito). Solo lee las tarjetas ya cargadas; no cambia nada.
var _MAX_DUPLICADOS = 80;
var _temporizadorDuplicados = null;

function _normalizarNombreDuplicado(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
}

function _asegurarCajaDuplicados() {
    var caja = document.getElementById('sapDuplicados');
    if (caja) return caja;
    var input = document.getElementById('inputNombreProducto');
    if (!input) return null;
    caja = document.createElement('div');
    caja.id = 'sapDuplicados';
    caja.className = 'sap-dup';
    caja.hidden = true;
    caja.innerHTML =
        '<p class="sap-dup-titulo" id="sapDupTitulo"></p>' +
        '<div class="sap-dup-fila">' +
            '<button type="button" class="sap-dup-flecha" id="sapDupIzq" aria-label="Ver anteriores" hidden>‹</button>' +
            '<div class="sap-dup-tira" id="sapDupTira"></div>' +
            '<button type="button" class="sap-dup-flecha" id="sapDupDer" aria-label="Ver más productos">›</button>' +
        '</div>';
    input.insertAdjacentElement('afterend', caja);
    var tira = caja.querySelector('#sapDupTira');
    function paso() { return Math.max(120, Math.round(tira.clientWidth * 0.8)); }
    caja.querySelector('#sapDupIzq').addEventListener('click', function() { tira.scrollBy({ left: -paso(), behavior: 'smooth' }); });
    caja.querySelector('#sapDupDer').addEventListener('click', function() { tira.scrollBy({ left: paso(), behavior: 'smooth' }); });
    tira.addEventListener('scroll', _actualizarFlechasDuplicados, { passive: true });
    return caja;
}

function _actualizarFlechasDuplicados() {
    var tira = document.getElementById('sapDupTira');
    var izq = document.getElementById('sapDupIzq'), der = document.getElementById('sapDupDer');
    if (!tira || !izq || !der) return;
    izq.hidden = tira.scrollLeft < 4;
    der.hidden = tira.scrollLeft + tira.clientWidth >= tira.scrollWidth - 4;
}

function _primeraImagenDeCard(card) {
    try {
        var imgs = JSON.parse(card.getAttribute('data-imagenes') || '[]');
        if (Array.isArray(imgs) && imgs[0]) return String(imgs[0]).trim();
    } catch (e) {}
    var im = card.querySelector('img');
    return im ? (im.getAttribute('src') || '') : '';
}

function _ampliarDuplicado(url, texto) {
    var v = document.createElement('div');
    v.className = 'sap-dup-visor';
    var im = document.createElement('img'); im.src = url; im.alt = texto;
    var p = document.createElement('p'); p.textContent = texto;
    v.appendChild(im); v.appendChild(p);
    v.addEventListener('click', function() { v.remove(); });
    document.body.appendChild(v);
}

function _actualizarDuplicados() {
    var caja = _asegurarCajaDuplicados();
    if (!caja) return;
    var escrito = _normalizarNombreDuplicado(_campoProducto('inputNombreProducto'));
    var tira = document.getElementById('sapDupTira'), titulo = document.getElementById('sapDupTitulo');
    tira.textContent = '';
    if (escrito.length < 2) { caja.hidden = true; return; }

    var propia = _edicionProducto ? String(_edicionProducto.fila) : null;   // al configurar un producto, él mismo no cuenta
    var iguales = [], parecidos = [];
    document.querySelectorAll('#gridProductos .card-dinamica').forEach(function(card) {
        // Sin los de Velas ni las copias de la portada (cada producto cuenta una sola vez)
        if (card.getAttribute('data-origen-externo') || card.getAttribute('data-portada') === '1') return;
        var fila = card.getAttribute('data-sheet-row');
        if (propia !== null && fila === propia) return;
        var n = _normalizarNombreDuplicado(card.getAttribute('data-nombre'));
        if (!n) return;
        if (n === escrito) iguales.push(card);
        else if (escrito.length >= 3 && n.indexOf(escrito) === 0) parecidos.push(card);
    });

    caja.hidden = false;
    caja.classList.toggle('libre', iguales.length === 0 && parecidos.length === 0);
    if (!iguales.length && !parecidos.length) {
        titulo.textContent = '✅ No hay productos con este nombre.';
        tira.parentNode.hidden = true;
        return;
    }
    tira.parentNode.hidden = false;
    var partes = [];
    if (iguales.length) partes.push(iguales.length + (iguales.length === 1 ? ' producto con el mismo nombre' : ' productos con el mismo nombre'));
    if (parecidos.length) partes.push(parecidos.length + (parecidos.length === 1 ? ' nombre parecido' : ' nombres parecidos') + ' (borde punteado)');
    titulo.textContent = '⚠️ Ya hay ' + partes.join(' y ') + '. Revisa que no sea un duplicado:';

    iguales.concat(parecidos).slice(0, _MAX_DUPLICADOS).forEach(function(card) {
        var url = _primeraImagenDeCard(card);
        var nombre = card.getAttribute('data-nombre') || '';
        var fila = card.getAttribute('data-sheet-row');
        var precio = card.getAttribute('data-precio') || '';
        var texto = nombre + (fila ? ' · fila ' + fila : '') + (precio && precio !== '0' ? ' · $' + precio : '');
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'sap-dup-item' + (_normalizarNombreDuplicado(nombre) === escrito ? '' : ' parecido');
        b.title = texto;
        b.setAttribute('aria-label', 'Ver ' + texto);
        if (url) {
            var im = document.createElement('img');
            im.src = url; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
            b.appendChild(im);
        } else {
            b.textContent = '🖼️';
        }
        if (fila) { var f = document.createElement('span'); f.textContent = fila; b.appendChild(f); }
        b.addEventListener('click', function() { if (url) _ampliarDuplicado(url, texto); });
        tira.appendChild(b);
    });
    tira.scrollLeft = 0;
    setTimeout(_actualizarFlechasDuplicados, 0);
}

(function _engancharDuplicados() {
    function iniciar() {
        var input = document.getElementById('inputNombreProducto');
        if (!input) return;
        input.addEventListener('input', function() {
            clearTimeout(_temporizadorDuplicados);
            _temporizadorDuplicados = setTimeout(_actualizarDuplicados, 150);
        });
        // Al abrir el formulario el catálogo ya puede estar cargado: se revisa de nuevo
        var sub = document.getElementById('submenuAgregarProducto');
        if (sub && window.MutationObserver) new MutationObserver(function() { if (sub.classList.contains('abierto')) _actualizarDuplicados(); })
            .observe(sub, { attributes: true, attributeFilter: ['class'] });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();

// ── Palabras clave (columna N) ──
var _subEtiquetasProducto = [];          // palabras clave elegidas, en minúsculas y sin repetir
var MAX_SUBETIQUETAS = 15;

function _normalizarSubEtiqueta(t) {
    return String(t || '').replace(/[|,]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().substring(0, 30);
}

// Sugerencias: las palabras clave que ya usan los productos cargados en el catálogo
function _llenarSugerenciasSubEtiquetas() {
    var dl = document.getElementById('listaSubEtiquetas');
    if (!dl) return;
    var vistas = {}, lista = [];
    document.querySelectorAll('[data-subtags]').forEach(function(el) {
        (el.getAttribute('data-subtags') || '').split('|').forEach(function(t) {
            t = _normalizarSubEtiqueta(t);
            if (t && !vistas[t]) { vistas[t] = true; lista.push(t); }
        });
    });
    lista.sort();
    dl.innerHTML = '';
    lista.forEach(function(t) { var o = document.createElement('option'); o.value = t; dl.appendChild(o); });
}

function _renderSubEtiquetas() {
    var cont = document.getElementById('sapSubEtiquetasLista');
    if (!cont) return;
    cont.innerHTML = '';
    _subEtiquetasProducto.forEach(function(t, i) {
        var chip = document.createElement('span');
        chip.className = 'sap-subtag';
        var txt = document.createElement('span');
        txt.textContent = t;
        var x = document.createElement('button');
        x.type = 'button';
        x.setAttribute('aria-label', 'Quitar ' + t);
        x.textContent = '✕';
        x.addEventListener('click', function() {
            _subEtiquetasProducto.splice(i, 1);
            _renderSubEtiquetas();
        });
        chip.appendChild(txt); chip.appendChild(x);
        cont.appendChild(chip);
    });
    if (typeof _contarAcordeonEtiquetas === 'function') _contarAcordeonEtiquetas();
}

// Agrega lo escrito en el campo. Acepta varias separadas por coma ("cirio, tazón").
function agregarSubEtiquetaProducto() {
    var input = document.getElementById('inputSubEtiqueta');
    if (!input) return;
    var llena = false;
    String(input.value || '').split(',').forEach(function(crudo) {
        var t = _normalizarSubEtiqueta(crudo);
        if (!t || _subEtiquetasProducto.indexOf(t) !== -1) return;
        if (_subEtiquetasProducto.length >= MAX_SUBETIQUETAS) { llena = true; return; }
        _subEtiquetasProducto.push(t);
    });
    if (llena) mostrarToast('Máximo ' + MAX_SUBETIQUETAS + ' palabras clave por producto.');
    input.value = '';
    input._ultimoTexto = '';
    _renderSubEtiquetas();
}

(function engancharCampoSubEtiqueta() {
    function iniciar() {
        var input = document.getElementById('inputSubEtiqueta');
        if (!input) return;
        input.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') { e.preventDefault(); agregarSubEtiquetaProducto(); }
        });
        // Al elegir una sugerencia de la lista o escribir una coma, se agrega sola
        input.addEventListener('input', function() {
            var v = input.value;
            if (v.indexOf(',') !== -1) { agregarSubEtiquetaProducto(); return; }
            if (_subEtiquetasProducto.length < MAX_SUBETIQUETAS && v.trim() &&
                Array.prototype.some.call(document.querySelectorAll('#listaSubEtiquetas option'), function(o) { return o.value === v; }) &&
                (!input._ultimoTexto || v.length - input._ultimoTexto.length > 1)) {
                agregarSubEtiquetaProducto();
            }
            input._ultimoTexto = v;
        });
        var sub = document.getElementById('submenuAgregarProducto');
        if (sub && window.MutationObserver) {
            new MutationObserver(function() { if (sub.classList.contains('abierto')) _llenarSugerenciasSubEtiquetas(); })
                .observe(sub, { attributes: true, attributeFilter: ['class'] });
        }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();

// ── Texto sobre la imagen (columnas O y P de la hoja) ──
// El campo arranca vacío; el botón «Mostrar texto en el catálogo» lo oculta o lo muestra sin borrar el texto.
function _textoSobreImagenProducto() {
    var el = document.getElementById('inputTextoImagenProducto');
    return String((el && el.value) || '').replace(/[\r\n\t]+/g, ' ').trim();
}
function _restablecerTextoImagenProducto() {
    var el = document.getElementById('inputTextoImagenProducto');
    if (el) el.value = '';
    var b = document.getElementById('btnMostrarTextoImagenProducto');
    if (b && !b.classList.contains('activo')) alternarToggleProducto(b);
}

// ── Botones desplegables de etiquetas (Tipo / Tema / Ocasión): solo UNA zona abierta a la vez ──
var _ACORDEON_ETIQUETAS = {
    tipo:   { btn: 'btnAcTipo',   panel: 'panelAcTipo',   chips: ['chipsEtiquetaPrincipal', 'chipsEtiquetaForma'] },
    tema:   { btn: 'btnAcTema',   panel: 'panelAcTema',   chips: ['chipsTemaPrincipal', 'chipsTemaForma', 'sapSubEtiquetasLista'] },
    evento: { btn: 'btnAcEvento', panel: 'panelAcEvento', chips: ['chipsEtiquetaEvento'] }
};

// cual = 'tipo' | 'tema' | 'evento' abre esa zona y pliega las demás; null pliega todas
function _mostrarAcordeonEtiquetas(cual) {
    Object.keys(_ACORDEON_ETIQUETAS).forEach(function(k) {
        var z = _ACORDEON_ETIQUETAS[k], b = document.getElementById(z.btn), p = document.getElementById(z.panel);
        if (!b || !p) return;
        p.hidden = (k !== cual);
        p.style.display = (k !== cual) ? 'none' : '';
        b.setAttribute('aria-expanded', k === cual ? 'true' : 'false');
    });
}

function alternarAcordeonEtiquetas(cual) {
    var z = _ACORDEON_ETIQUETAS[cual], b = z && document.getElementById(z.btn);
    if (!b) return;
    _mostrarAcordeonEtiquetas(b.getAttribute('aria-expanded') === 'true' ? null : cual);
}

// Cuántas etiquetas hay marcadas en cada zona; el Tipo pide al menos una etiqueta principal
function _contarAcordeonEtiquetas() {
    var nTemaChips = document.querySelectorAll('#chipsTemaPrincipal .sap-chip.activo, #chipsTemaForma .sap-chip.activo').length;
    var nTipoChips = document.querySelectorAll('#chipsEtiquetaPrincipal .sap-chip.activo, #chipsEtiquetaForma .sap-chip.activo').length;
    var n = {
        tipo: nTipoChips,
        tema: nTemaChips + _subEtiquetasProducto.length,
        evento: obtenerEtiquetasEvento().length
    };
    var faltaTipo = obtenerEtiquetasPrincipales().length === 0;
    Object.keys(_ACORDEON_ETIQUETAS).forEach(function(k) {
        var bt = document.getElementById(_ACORDEON_ETIQUETAS[k].btn), c = bt && bt.querySelector('.sap-ac-cuenta');
        if (!c) return;
        var falta = (k === 'tipo' && faltaTipo);
        c.hidden = (n[k] === 0 && !falta);
        c.textContent = falta ? 'Requerido' : String(n[k]);
        c.classList.toggle('falta', falta);
    });
}

(function _engancharAcordeonEtiquetas() {
    function iniciar() {
        var sub = document.getElementById('submenuAgregarProducto');
        if (!sub) return;
        if (window.MutationObserver) {
            var mo = new MutationObserver(function() { _contarAcordeonEtiquetas(); });
            Object.keys(_ACORDEON_ETIQUETAS).forEach(function(k) {
                _ACORDEON_ETIQUETAS[k].chips.forEach(function(id) {
                    var g = document.getElementById(id);
                    if (g) mo.observe(g, { attributes: true, attributeFilter: ['class'], subtree: true, childList: true });
                });
            });
            // Cada vez que se abre el formulario empieza con las zonas plegadas y los contadores al día
            new MutationObserver(function() { if (sub.classList.contains('abierto')) { _mostrarAcordeonEtiquetas(null); _contarAcordeonEtiquetas(); } })
                .observe(sub, { attributes: true, attributeFilter: ['class'] });
        }
        _mostrarAcordeonEtiquetas(null); _contarAcordeonEtiquetas();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();

function validarFormularioProducto() {
    var ok = _campoProducto('inputNombreProducto') !== '' && _campoProducto('inputPrecioOriginal') !== ''
             && obtenerEtiquetasPrincipales().length > 0;
    var btn = document.getElementById('btnGuardarProducto');
    if (btn) btn.disabled = !ok;
}

function limpiarFormularioProducto() {
    ['inputNombreProducto', 'inputPrecioOriginal', 'inputPrecioBazar',
     'inputDescripcionProducto', 'inputUrlImagenProducto', 'inputUrlImagenPoloProducto', 'inputImagenProducto',
     'inputAltoProducto', 'inputAnchoProducto', 'inputExistenciaProducto', 'inputVideoProducto', 'inputFilaDestinoProducto', 'inputSubEtiqueta'].forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.value = '';
    });
    _restablecerTextoImagenProducto();
    _subEtiquetasProducto = [];
    _renderSubEtiquetas();
    _imagenProductoSeleccionada = null;
    _quitarImagenPrincipal = false;
    _limpiarUrlImagen();
    _estadoUrlImagenPolo('');
    _fijarPublicarEnPolo(false); // por defecto: solo Fer
    var preview = document.getElementById('previewImagenProducto');
    if (preview) { preview.style.display = 'none'; preview.src = ''; }
    _imagenesExtraProducto = [];
    _principalElegida = false;
    _estadoExtrasProducto('');
    _renderExtrasProducto();
    document.querySelectorAll('#chipsEtiquetaPrincipal .sap-chip, #chipsEtiquetaEvento .sap-chip, #chipsEtiquetaForma .sap-chip, #chipsTemaPrincipal .sap-chip, #chipsTemaForma .sap-chip').forEach(function(b) {
        b.classList.remove('activo'); b.setAttribute('aria-pressed', 'false');
    });
    ['btnEnOfertaProducto', 'btnMasVendidoProducto'].forEach(function(id) {
        var b = document.getElementById(id);
        if (!b) return;
        b.classList.remove('activo'); b.setAttribute('aria-pressed', 'false');
        var t = b.querySelector('.sap-toggle-estado'); if (t) t.textContent = 'No';
    });
    _sincronizarPlegables();
    _actualizarTodosRecortes(true);
    validarFormularioProducto();
}

// ──────────────────────────────────────────────────────────────
// VARIAS IMÁGENES POR PRODUCTO (máx. 50)
// • La 1ª foto elegida es la principal: pasa por el editor de imagen (fondo rosa, textos).
// • Las demás se suben tal cual (reducidas) y se ven en la galería del producto.
// ──────────────────────────────────────────────────────────────
var MAX_IMAGENES_PRODUCTO = 50;
var _imagenesExtraProducto = [];   // [{ dataUrl, miniatura }] en el orden en que se subirán
var _principalElegida = false;     // ya se eligió una foto principal en esta sesión del formulario
var _procesandoFotosProducto = false;

// Imágenes que tendría el producto al guardar (las actuales si se está editando + las nuevas)
function _totalImagenesProducto() {
    var base = _edicionProducto ? _edicionProducto.imagenes.length : 0;
    // Si se marcó eliminar la principal (y no hay foto nueva que la reemplace), deja de contar
    if (_quitarImagenPrincipal && base > 0 && !_principalElegida && _campoProducto('inputUrlImagenProducto') === '') base--;
    // Una foto principal nueva reemplaza a la actual; si no había ninguna, suma una
    if (base === 0 && (_principalElegida || _campoProducto('inputUrlImagenProducto') !== '')) base = 1;
    return base + _imagenesExtraProducto.length;
}

function _renderExtrasProducto() {
    _pintarBotonImagenPrincipal();
    var lista = document.getElementById('sapExtrasLista');
    if (lista) {
        lista.innerHTML = '';
        _imagenesExtraProducto.forEach(function(it, i) {
            var caja = document.createElement('div');
            caja.className = 'sap-extra';
            var img = document.createElement('img');
            img.src = it.miniatura;
            img.alt = 'Foto ' + (i + 2);
            var num = document.createElement('span');
            num.textContent = String(i + 2);
            var quitar = document.createElement('button');
            quitar.type = 'button';
            quitar.setAttribute('aria-label', 'Quitar foto ' + (i + 2));
            quitar.textContent = '✕';
            quitar.addEventListener('click', function() {
                _imagenesExtraProducto.splice(i, 1);
                _renderExtrasProducto();
            });
            caja.appendChild(img); caja.appendChild(num); caja.appendChild(quitar);
            lista.appendChild(caja);
        });
        lista.style.display = _imagenesExtraProducto.length ? 'flex' : 'none';
    }
    var total = _totalImagenesProducto();
    var cont = document.getElementById('sapExtrasContador');
    if (cont) cont.textContent = total + ' / ' + MAX_IMAGENES_PRODUCTO + ' imágenes en el producto' +
        (_imagenesExtraProducto.length ? ' (' + _imagenesExtraProducto.length + ' adicionales por subir)' : '');
    var btn = document.getElementById('btnAgregarExtras');
    if (btn) btn.disabled = total >= MAX_IMAGENES_PRODUCTO;
}

function _estadoExtrasProducto(t) {
    var e = document.getElementById('sapExtrasEstado');
    if (e) e.textContent = t || '';
}

// Lee un archivo y lo reduce (JPG). Devuelve { full, mini }; mini solo si se pide maxMini.
function _leerImagenProducto(archivo, maxLado, calidad, maxMini) {
    return new Promise(function(resolve, reject) {
        var lector = new FileReader();
        lector.onerror = function() { reject(new Error('lectura')); };
        lector.onload = function(e) {
            var img = new Image();
            img.onload = function() {
                var reducir = function(lado, cal) {
                    var escala = Math.min(1, lado / Math.max(img.width, img.height));
                    var canvas = document.createElement('canvas');
                    canvas.width  = Math.round(img.width * escala);
                    canvas.height = Math.round(img.height * escala);
                    var ctx = canvas.getContext('2d');
                    ctx.fillStyle = '#fff';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    return canvas.toDataURL('image/jpeg', cal);
                };
                resolve({ full: reducir(maxLado, calidad), mini: maxMini ? reducir(maxMini, 0.7) : '' });
            };
            img.onerror = function() { reject(new Error('imagen')); };
            img.src = e.target.result;
        };
        lector.readAsDataURL(archivo);
    });
}

// Procesa (una por una, para no saturar la memoria del celular) las fotos adicionales
async function _procesarExtrasProducto(archivos) {
    _procesandoFotosProducto = true;
    var omitidas = 0;
    try {
        for (var i = 0; i < archivos.length; i++) {
            _estadoExtrasProducto('⏳ Preparando fotos… ' + (i + 1) + '/' + archivos.length);
            try {
                var r = await _leerImagenProducto(archivos[i], 1200, 0.85, 160);
                _imagenesExtraProducto.push({ dataUrl: r.full, miniatura: r.mini });
            } catch (e) { omitidas++; }
            _renderExtrasProducto();
        }
    } finally {
        _procesandoFotosProducto = false;
        _estadoExtrasProducto(omitidas ? '⚠️ ' + omitidas + ' foto(s) no se pudieron leer y se omitieron.' : '');
    }
}

// Selector principal: la 1ª foto es la principal; las demás quedan como adicionales
async function previsualizarImagenProducto(event) {
    var input = event.target;
    var archivos = Array.prototype.slice.call(input.files || []);
    if (!archivos.length) return;
    if (_procesandoFotosProducto) { mostrarToast('Espera a que termine de preparar las fotos.'); input.value = ''; return; }

    // Si ya había principal, este botón solo define OTRA principal: se usa 1 foto y las adicionales se conservan.
    // Si no había, la selección nueva reemplaza a la anterior (principal + adicionales).
    var reemplazando = _hayImagenPrincipal();
    var principalAntes = _principalElegida;
    var urlAntes = _campoProducto('inputUrlImagenProducto');
    _limpiarUrlImagen(); // el archivo elegido sustituye al link pegado
    if (!reemplazando) _imagenesExtraProducto = [];
    _principalElegida = true;

    var base = _edicionProducto ? _edicionProducto.imagenes.length : 0;
    var cupoExtras = Math.max(0, MAX_IMAGENES_PRODUCTO - Math.max(base, 1));
    var extras = reemplazando ? [] : archivos.slice(1);
    if (extras.length > cupoExtras) {
        extras = extras.slice(0, cupoExtras);
        mostrarToast('Máximo ' + MAX_IMAGENES_PRODUCTO + ' imágenes por producto: solo se tomaron ' + (extras.length + 1) + '.');
    }

    // 1ª foto: se reduce (máx. 1200 px, JPG) y se usa tal cual
    try {
        var principal = await _leerImagenProducto(archivos[0], 1200, 0.9, 0);
        _imagenProductoSeleccionada = principal.full;
        var preview = document.getElementById('previewImagenProducto');
        if (preview) { preview.src = principal.full; preview.style.display = 'block'; }
    } catch (e) {
        _principalElegida = principalAntes; // si falla, se queda la principal que ya había
        if (urlAntes) { var iu = document.getElementById('inputUrlImagenProducto'); if (iu) { iu.value = urlAntes; alCambiarUrlImagen(); } }
        mostrarToast('No se pudo leer esa imagen.');
    }
    _renderExtrasProducto();

    // Las demás fotos
    if (extras.length) await _procesarExtrasProducto(extras);
    input.value = '';
}

function elegirImagenesExtraProducto() {
    var input = document.getElementById('inputImagenesExtraProducto');
    if (input) input.click();
}

// "➕ Agregar más fotos": se suman a las adicionales sin tocar la principal
async function agregarImagenesExtraProducto(event) {
    var input = event.target;
    var archivos = Array.prototype.slice.call(input.files || []);
    if (!archivos.length) return;
    if (_procesandoFotosProducto) { mostrarToast('Espera a que termine de preparar las fotos.'); input.value = ''; return; }
    var cupo = MAX_IMAGENES_PRODUCTO - _totalImagenesProducto();
    if (cupo <= 0) {
        mostrarToast('Ya tiene el máximo de ' + MAX_IMAGENES_PRODUCTO + ' imágenes.');
        input.value = '';
        return;
    }
    if (archivos.length > cupo) {
        archivos = archivos.slice(0, cupo);
        mostrarToast('Máximo ' + MAX_IMAGENES_PRODUCTO + ' imágenes por producto: solo se agregaron ' + cupo + '.');
    }
    await _procesarExtrasProducto(archivos);
    input.value = '';
}

// Envía una petición POST al Apps Script y devuelve el JSON ya interpretado.
// Distingue: (a) no hubo conexión con el servidor, (b) el servidor respondió algo que no es JSON
// (p. ej. página de Google por implementación vieja / acceso mal configurado), (c) respuesta normal.
async function _postAppsScript(cuerpo) {
    var respuesta;
    try {
        respuesta = await fetch(APPS_SCRIPT_URL_PRODUCTOS, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // evita preflight CORS con Apps Script
            body: JSON.stringify(cuerpo)
        });
    } catch (e) {
        console.error('[apps script] No hubo respuesta (red, CORS o implementación sin acceso público):', e);
        var errRed = new Error('No se pudo contactar al servidor. Revisa tu internet y que el Apps Script esté implementado con acceso "Cualquier usuario".');
        errRed.reintentable = true;
        throw errRed;
    }
    var texto = await respuesta.text();
    try {
        return JSON.parse(texto);
    } catch (eJson) {
        console.error('[apps script] La respuesta no es JSON (HTTP ' + respuesta.status + '):', texto.slice(0, 600));
        var errJson = new Error('El servidor respondió algo inesperado (HTTP ' + respuesta.status + '). Revisa que Apps Script tenga la última versión implementada.');
        errJson.reintentable = respuesta.status >= 500;
        throw errJson;
    }
}

// Sube las fotos adicionales a imgbb (vía Apps Script), de UNA en una (varias a la vez hacían que imgbb
// respondiera "forbidden"), y devuelve sus links EN ORDEN
async function _subirImagenesExtraProducto(idToken, progreso, tambienPolo, itemsForzados, nombreForzado) {
    var items = (itemsForzados || _imagenesExtraProducto).slice();
    var urls = new Array(items.length);
    var urlsPolo = new Array(items.length).fill(''); // copias en el imgbb de Polo (independientes de las de Fer)
    var errorPolo = '';
    var siguiente = 0, hechas = 0, abortado = false;

    function subirUna(i) {
        var intento = 0;
        function probar() {
            return _postAppsScript({
                idToken: idToken,
                accion: 'subirImagen',
                tambienPolo: !!tambienPolo,
                imagenBase64: items[i].dataUrl,
                nombreArchivo: _nombreArchivoProducto(String(i + 2), nombreForzado) + '.jpg'
            }).then(function(j) {
                if (j && j.ok && j.url) {
                    if (tambienPolo) { urlsPolo[i] = j.urlPolo || ''; if (j.errorPolo) errorPolo = j.errorPolo; }
                    return j.url;
                }
                var e = new Error((j && j.error) || 'imgbb no aceptó la foto.');
                e.reintentable = false; // el servidor respondió con un motivo claro: reintentar no ayuda
                throw e;
            }).catch(function(e) {
                intento++;
                if (e && e.reintentable && intento < 2) return probar(); // un reintento solo si fue fallo de red / 5xx
                throw new Error('Foto ' + (i + 2) + ': ' + (e && e.message ? e.message : 'error desconocido.'));
            });
        }
        return probar();
    }

    async function trabajador() {
        try {
            while (!abortado && siguiente < items.length) {
                var i = siguiente++;
                urls[i] = await subirUna(i);
                hechas++;
                if (progreso) progreso(hechas, items.length);
            }
        } catch (e) { abortado = true; throw e; }
    }

    var SUBIDAS_SIMULTANEAS = 1; // súbelo con cuidado: más de una a la vez puede hacer que imgbb bloquee
    var hilos = [];
    for (var h = 0; h < SUBIDAS_SIMULTANEAS; h++) hilos.push(trabajador());
    await Promise.all(hilos);
    urls.polo = urlsPolo; urls.errorPolo = errorPolo;
    return urls;
}


// La imagen azul de Polo solo se usa al AGREGAR un producto nuevo (al editar no se envía a Polo)
function _actualizarBloqueImgbb() {
    var editando = !!_edicionProducto;
    ['btnPublicarEnPolo'].forEach(function(id) {
        var el = document.getElementById(id); if (el) el.style.display = editando ? 'none' : '';
    });
    // Sin la opción "Publicar también en Yesos Polo" (o al editar) se ocultan todas las partes de Polo (clase sap-solo-polo)
    var raiz = document.getElementById('submenuAgregarProducto');
    if (raiz) raiz.classList.toggle('sap-sin-polo', editando || !_publicarEnPolo);
}

// Opción aparte: por defecto un producto nuevo se publica SOLO en Yesos Fer. Si se activa, también se publica en
// Yesos Polo (segundo imgbb + producto nuevo en la hoja de Polo vía Apps Script), como antes.
var _publicarEnPolo = false;
function _fijarPublicarEnPolo(valor) {
    _publicarEnPolo = !!valor;
    var btn = document.getElementById('btnPublicarEnPolo');
    if (btn) {
        btn.classList.toggle('activo', _publicarEnPolo);
        btn.setAttribute('aria-pressed', _publicarEnPolo ? 'true' : 'false');
        var t = btn.querySelector('.sap-toggle-estado'); if (t) t.textContent = _publicarEnPolo ? 'Sí' : 'No';
    }
    _actualizarBloqueImgbb();
}
function alternarPublicarEnPolo() { _fijarPublicarEnPolo(!_publicarEnPolo); }

async function guardarProductoAdmin() {
    agregarSubEtiquetaProducto();   // si dejó una palabra clave escrita sin presionar «Agregar», no se pierde
    var user = auth.currentUser;
    if (!esCorreoAdmin(user)) {
        mostrarToast('No tienes permisos de administrador.');
        return;
    }
    var nombre = _campoProducto('inputNombreProducto');
    var precioOriginal = _campoProducto('inputPrecioOriginal');
    if (!nombre || precioOriginal === '' || isNaN(Number(precioOriginal))) {
        mostrarToast('Escribe el nombre y el precio original.');
        return;
    }
    if (_procesandoFotosProducto) {
        mostrarToast('Espera a que termine de preparar las fotos.');
        return;
    }
    var etiquetas = obtenerEtiquetasPrincipales();
    if (!etiquetas.length) {
        mostrarToast('Elige al menos una etiqueta principal.');
        return;
    }
    var precioBazar = _campoProducto('inputPrecioBazar');
    if (precioBazar !== '' && isNaN(Number(precioBazar))) {
        mostrarToast('El precio de mayoreo no es válido.');
        return;
    }
    var alto = _campoProducto('inputAltoProducto'), ancho = _campoProducto('inputAnchoProducto');
    if ((alto !== '' && (isNaN(Number(alto)) || Number(alto) < 0)) || (ancho !== '' && (isNaN(Number(ancho)) || Number(ancho) < 0))) {
        mostrarToast('Las medidas no son válidas.');
        return;
    }
    var urlImagen = _campoProducto('inputUrlImagenProducto');
    if (urlImagen !== '') {
        urlImagen = _extraerUrlImgbb(urlImagen);
        if (!urlImagen) {
            mostrarToast('El link de la imagen debe ser de imgbb (https://i.ibb.co/...).');
            return;
        }
    }
    var video = _campoProducto('inputVideoProducto');
    if (video !== '' && !/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^"'\s]*&)?v=|embed\/|shorts\/|live\/))[\w-]{11}/.test(video)) {
        mostrarToast('El video debe ser un link de YouTube.');
        return;
    }
    var existencia = _campoProducto('inputExistenciaProducto');
    if (existencia !== '' && (isNaN(Number(existencia)) || Number(existencia) < 0)) {
        mostrarToast('La existencia no es válida.');
        return;
    }
    var filaDestino = '';
    if (!_edicionProducto) {
        filaDestino = _campoProducto('inputFilaDestinoProducto');
        if (filaDestino !== '') {
            var errFila = _errorFilaDestino(Number(filaDestino));
            if (errFila) { mostrarToast(errFila); return; }
        }
    }
    if (!APPS_SCRIPT_URL_PRODUCTOS || APPS_SCRIPT_URL_PRODUCTOS.indexOf('PEGA_AQUI') !== -1) {
        mostrarToast('Falta configurar la URL del Apps Script.');
        return;
    }

    // ── Modo lote con COLA: el producto no se publica ahora; se guarda en la cola y se publica por tandas (admin/subida-masiva.js) ──
    if (!_edicionProducto && window.SubidaMasiva && window.SubidaMasiva.activo() && window.SubidaMasiva.modoCola()) {
        var poloC = !!_publicarEnPolo;
        var textoLinkPoloC = _campoProducto('inputUrlImagenPoloProducto');
        var linkPoloC = _extraerUrlImgbb(textoLinkPoloC);
        if (poloC && textoLinkPoloC !== '' && !linkPoloC) {
            _abrirPlegable('sapPlegableLinks');
            mostrarToast('El link de la imagen de Polo debe ser de imgbb (https://i.ibb.co/...).');
            return;
        }
        var imagenPoloC = poloC ? (window.SubidaMasiva.imagenPolo() || '') : '';
        var datosC = {
            nombre: nombre,
            nombreArchivo: _nombreArchivoProducto('') + '.jpg',
            precioOriginal: Number(precioOriginal),
            publicarPolo: poloC,
            imagenPolo: imagenPoloC,
            linkPolo: poloC ? linkPoloC : '',
            extras: _imagenesExtraProducto.slice(),
            etiquetasMesa: etiquetas.concat(obtenerEtiquetasForma()),
            cuerpo: {
                accion: 'agregar',
                filaDestino: filaDestino,
                nombre: nombre,
                precioOriginal: precioOriginal,
                precioBazar: precioBazar,
                descripcion: _campoProducto('inputDescripcionProducto'),
                etiquetas: etiquetas,
                eventos: obtenerEtiquetasEvento(),
                formas: obtenerEtiquetasForma(),
                alto: alto,
                ancho: ancho,
                video: video,
                existencia: existencia,
                enOferta: _toggleProductoActivo('btnEnOfertaProducto'),
                masVendido: _toggleProductoActivo('btnMasVendidoProducto'),
                textoImagen: _textoSobreImagenProducto(),
                mostrarTextoImagen: _toggleProductoActivo('btnMostrarTextoImagenProducto'),
                subEtiquetas: _subEtiquetasProducto.slice(),
                imagenUrl: urlImagen,
                imagenBase64: _imagenProductoSeleccionada || '',
                quitarImagenPrincipal: false
            }
        };
        await window.SubidaMasiva.encolar(datosC);
        return;
    }

    var btnGuardar = document.getElementById('btnGuardarProducto');
    var editando = !!_edicionProducto;
    if (btnGuardar) { btnGuardar.disabled = true; btnGuardar.dataset.guardando = '1'; btnGuardar.textContent = 'Guardando...'; }

    try {
        // El idToken prueba, del lado del servidor, quién es realmente el usuario
        var idToken = await user.getIdToken();

        // Producto NUEVO: también se crea en Yesos Polo (con el link de imgbb de Polo pegado a mano o la imagen del lote de Polo).
        var publicarPolo = !editando && _publicarEnPolo; // opción "Publicar también en Yesos Polo"
        // Lote de productos: la imagen ya viene lista (fondo y texto): Polo recibe la imagen de SU lote (o la de Fer si no hay lote de Polo) y la sube a su imgbb
        var imagenPolo = (publicarPolo && window.SubidaMasiva && window.SubidaMasiva.activo()) ? (window.SubidaMasiva.imagenPolo() || '') : '';
        var motivoSinPolo = ''; // por qué NO se pudo preparar la versión de Polo (se muestra en el aviso)
        var linkFerListo = '';
        var linkPoloPegado = _extraerUrlImgbb(_campoProducto('inputUrlImagenPoloProducto'));
        if (publicarPolo && _campoProducto('inputUrlImagenPoloProducto') !== '' && !linkPoloPegado) {
            _abrirPlegable('sapPlegableLinks');
            mostrarToast('El link de la imagen de Polo debe ser de imgbb (https://i.ibb.co/...).');
            return;
        }
        var linkPoloListo = !publicarPolo ? '' : linkPoloPegado;
        // Polo solo recibe el link de imgbb pegado a mano (o la imagen del lote de Polo).
        if (publicarPolo && !linkPoloListo) {
            motivoSinPolo = 'no pegaste el link de imgbb de Polo. Este producto quedó guardado solo en Fer.';
        }
        var enviarAPolo = publicarPolo && (!!imagenPolo || !!linkPoloListo);

        // Fotos adicionales: primero se suben a imgbb (una petición por foto); el guardado solo recibe los links
        var imagenesExtraUrls = [];
        if (_imagenesExtraProducto.length) {
            try {
                imagenesExtraUrls = await _subirImagenesExtraProducto(idToken, function(n, total) {
                    if (btnGuardar) btnGuardar.textContent = 'Subiendo fotos ' + n + '/' + total + '…';
                }, enviarAPolo);
            } catch (errSub) {
                mostrarToast('❌ ' + (errSub && errSub.message ? errSub.message : 'No se pudieron subir las fotos adicionales.') + ' No se guardó el producto.');
                return;
            }
            if (btnGuardar) btnGuardar.textContent = 'Guardando...';
        }

        var resultado = await _postAppsScript({
                idToken: idToken,
                accion: editando ? 'editar' : 'agregar',
                fila: editando ? _edicionProducto.fila : undefined,
                nombreOriginal: editando ? _edicionProducto.nombre : undefined, // el servidor comprueba que la fila siga siendo este producto
                filaDestino: editando ? undefined : filaDestino,
                nombre: nombre,
                precioOriginal: precioOriginal,
                precioBazar: precioBazar,
                descripcion: _campoProducto('inputDescripcionProducto'),
                etiquetas: etiquetas,
                eventos: obtenerEtiquetasEvento(),
                formas: obtenerEtiquetasForma(),
                alto: alto,
                ancho: ancho,
                video: video,
                existencia: existencia,
                enOferta: _toggleProductoActivo('btnEnOfertaProducto'),
                masVendido: _toggleProductoActivo('btnMasVendidoProducto'),
                textoImagen: _textoSobreImagenProducto(),
                mostrarTextoImagen: _toggleProductoActivo('btnMostrarTextoImagenProducto'),
                subEtiquetas: _subEtiquetasProducto.slice(),
                imagenUrl: linkFerListo || urlImagen,
                imagenBase64: linkFerListo ? '' : (_imagenProductoSeleccionada || ''),
                quitarImagenPrincipal: editando && _quitarImagenPrincipal,
                imagenesExtra: imagenesExtraUrls,
                polo: enviarAPolo ? { imagenBase64: linkPoloListo ? '' : imagenPolo, imagenUrl: linkPoloListo, imagenesExtra: (imagenesExtraUrls.polo || []).filter(Boolean) } : undefined,
                nombreArchivo: _nombreArchivoProducto('') + '.jpg'
            });

        if (resultado.ok) {
            // Mesa (mesa-admin.js): el producto nuevo se pone solo en la mesa que le toca; al editar se mantiene su vínculo
            // y, si cambió el precio original, se mueve a la mesa que corresponde.
            var avisoMesa = '';
            try {
                if (editando && typeof window.mesaProductoEditado === 'function') {
                    avisoMesa = await window.mesaProductoEditado({
                        nombreAntes: _edicionProducto.nombre, imagenAntes: _edicionProducto.imagenPrincipal || '',
                        nombre: nombre, imagenNueva: resultado.url || linkFerListo || urlImagen || _edicionProducto.imagenPrincipal || '',
                        precioAntes: _edicionProducto.precioOriginal, precioNuevo: Number(precioOriginal),
                        etiquetas: etiquetas.concat(obtenerEtiquetasForma())
                    }) || '';
                } else if (!editando && typeof window.mesaAgregarProductoNuevo === 'function') {
                    avisoMesa = await window.mesaAgregarProductoNuevo({
                        nombre: nombre, precioOriginal: Number(precioOriginal),
                        etiquetas: etiquetas.concat(obtenerEtiquetasForma()),
                        imagenUrl: resultado.url || linkFerListo || urlImagen || ''
                    }) || '';
                }
            } catch (eMesa) { console.warn('[mesa] producto', eMesa); }
            if (editando) {
                mostrarToast('✅ Producto actualizado (fila ' + resultado.fila + '). Recarga la página en unos segundos para ver los cambios.' + avisoMesa, avisoMesa ? 8000 : undefined);
            } else {
                var notaPolo = '';
                if (resultado.polo && resultado.polo.ok) {
                    notaPolo = ' También se agregó en Polo (fila ' + resultado.polo.fila + ').' +
                        (imagenesExtraUrls.errorPolo ? ' ⚠️ Alguna foto extra no se copió a Polo.' : '');
                } else if (resultado.polo) {
                    notaPolo = ' ⚠️ En Polo NO se pudo agregar: ' + (resultado.polo.error || 'error desconocido') + ' (en Fer sí quedó guardado).';
                } else if (publicarPolo) {
                    notaPolo = ' ⚠️ NO se agregó en Polo: ' + (motivoSinPolo || 'no se pudo preparar la imagen azul.');
                }
                mostrarToast((resultado.reubicado
                    ? '✅ La fila ' + resultado.filaPedida + ' estaba ocupada; el producto se agregó en la fila ' + resultado.fila + '.'
                    : '✅ Producto agregado en la fila ' + resultado.fila + ' de la hoja.') + notaPolo + avisoMesa, avisoMesa ? 8000 : undefined);
            }
            // Lote de productos: pasa solo a la siguiente imagen y deja el formulario abierto (ver admin/subida-masiva.js)
            if (!editando && window.SubidaMasiva && window.SubidaMasiva.activo()) {
                await window.SubidaMasiva.alGuardar({ poloFallo: !!publicarPolo && !(resultado.polo && resultado.polo.ok) });
            } else {
                limpiarFormularioProducto();
                cerrarSubmenuAgregarProducto(); // también sale del modo edición
            }
        } else {
            mostrarToast('❌ ' + (resultado.error || 'No se pudo guardar el producto.'));
        }
    } catch (err) {
        console.error('[guardar producto]', err);
        mostrarToast('❌ Error al guardar: ' + (err && err.message ? err.message : 'conexión'));
    } finally {
        if (btnGuardar) { delete btnGuardar.dataset.guardando; _aplicarModoFormulario(); validarFormularioProducto(); }
    }
}

// ¿El Apps Script publicado ya tiene los reintentos seguros (claveUnica + agregarSoloPolo)? Se comprueba una vez leyendo su versión (link /exec).
// Si NO lo tiene, nunca se manda «agregarSoloPolo» (un script viejo lo trataría como producto nuevo y duplicaría la fila de Fer).
var _scriptReintentosOk = null;
async function _scriptSoportaReintentos() {
    if (_scriptReintentosOk !== null) return _scriptReintentosOk;
    try {
        var r = await fetch(APPS_SCRIPT_URL_PRODUCTOS, { method: 'GET' });
        var t = await r.text();
        _scriptReintentosOk = t.indexOf('cola-reintentos') !== -1;
    } catch (e) { return false; }   // sin respuesta: no se guarda el resultado, se vuelve a comprobar la próxima vez
    return _scriptReintentosOk;
}
function _nuevaClaveProducto() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID().replace(/[^A-Za-z0-9]/g, ''); } catch (e) { }
    return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

// Publica UN producto que estaba en la cola del lote (lo llama admin/subida-masiva.js, de uno en uno).
// Es REPETIBLE sin duplicar: d.estado recuerda qué ya quedó hecho (Fer guardado, fotos extra subidas, Polo guardado).
//   · Si falló antes de guardar en Fer → lanza Error (Fer NO quedó guardado) y se puede volver a llamar.
//   · Si Fer quedó guardado pero Polo falló → devuelve poloFallo:true; al volver a llamar solo se reintenta Polo (agregarSoloPolo).
// Devuelve { fila, poloFallo, errorPolo, aviso }.
async function _publicarProductoEncolado(d) {
    var user = auth.currentUser;
    if (!esCorreoAdmin(user)) throw new Error('No tienes permisos de administrador (¿se cerró la sesión?).');
    var st = d.estado || (d.estado = { claveUnica: _nuevaClaveProducto() });
    var idToken = await user.getIdToken();
    var enviarAPolo = !!d.publicarPolo && (!!d.imagenPolo || !!d.linkPolo);
    var poloEnEstaVuelta = false;

    if (!st.ferHecho) {
        if (d.extras && d.extras.length && !st.extrasUrls) {
            st.extrasUrls = await _subirImagenesExtraProducto(idToken, null, enviarAPolo, d.extras, d.nombre);
        }
        var extrasUrls = st.extrasUrls || [];
        var resultado = await _postAppsScript(Object.assign({}, d.cuerpo, {
            idToken: idToken,
            claveUnica: st.claveUnica,
            imagenesExtra: extrasUrls,
            polo: enviarAPolo ? { imagenBase64: d.linkPolo ? '' : d.imagenPolo, imagenUrl: d.linkPolo || '', imagenesExtra: (extrasUrls.polo || []).filter(Boolean) } : undefined,
            nombreArchivo: d.nombreArchivo
        }));
        if (!resultado || !resultado.ok) throw new Error((resultado && resultado.error) || 'No se pudo guardar el producto en Fer.');
        st.ferHecho = true; st.fila = resultado.fila; st.urlFer = resultado.url || '';
        if (enviarAPolo) {
            poloEnEstaVuelta = true;
            st.poloOk = !!(resultado.polo && resultado.polo.ok);
            st.errorPolo = st.poloOk ? '' : ((resultado.polo && resultado.polo.error) || 'Polo no respondió.');
        }
        try {
            if (typeof window.mesaAgregarProductoNuevo === 'function') {
                st.aviso = await window.mesaAgregarProductoNuevo({
                    nombre: d.nombre, precioOriginal: d.precioOriginal,
                    etiquetas: d.etiquetasMesa, imagenUrl: st.urlFer || d.cuerpo.imagenUrl || ''
                }) || '';
            }
        } catch (eMesa) { console.warn('[mesa] producto', eMesa); }
    }

    // Fer ya está guardado y falta Polo: reintento SOLO de Polo (no vuelve a crear el producto en Fer)
    if (enviarAPolo && !st.poloOk && !poloEnEstaVuelta) {
        if (!(await _scriptSoportaReintentos())) {
            st.errorPolo = 'Para reintentar solo Polo hay que pegar el nuevo codigo.gs de Fer en Apps Script y volver a implementarlo.';
        } else {
            var extrasP = st.extrasUrls || [];
            var rp = await _postAppsScript(Object.assign({}, d.cuerpo, {
                idToken: idToken,
                accion: 'agregarSoloPolo',
                claveUnica: st.claveUnica,
                imagenBase64: '', imagenUrl: '',
                polo: { imagenBase64: d.linkPolo ? '' : d.imagenPolo, imagenUrl: d.linkPolo || '', imagenesExtra: (extrasP.polo || []).filter(Boolean) },
                nombreArchivo: d.nombreArchivo
            }));
            if (rp && rp.ok && rp.polo && rp.polo.ok) { st.poloOk = true; st.errorPolo = ''; }
            else st.errorPolo = (rp && rp.polo && rp.polo.error) || (rp && rp.error) || 'Polo no respondió.';
        }
    }
    return { fila: st.fila, poloFallo: enviarAPolo && !st.poloOk, errorPolo: st.errorPolo || '', aviso: st.aviso || '' };
}

// ─── CAMBIAR NOMBRE DE USUARIO ───
function cambiarNombreUsuario() {
    var panel = document.getElementById('panelEditarNombre');
    if (!panel) return;
    var abierto = panel.classList.toggle('abierto');
    if (abierto) {
        var user = auth.currentUser;
        var input = document.getElementById('inputNuevoNombre');
        if (input && user) input.value = user.displayName || '';
        if (input) setTimeout(function(){ input.focus(); input.select(); }, 50);
    }
}

async function guardarNuevoNombre() {
    const user = auth.currentUser;
    if (!user) return;
    const input = document.getElementById('inputNuevoNombre');
    const nuevoNombre = input ? input.value.trim() : '';
    if (!nuevoNombre) { mostrarToast('Escribe un nombre válido'); return; }
    try {
        await user.updateProfile({ displayName: nuevoNombre });
        localStorage.setItem('velas-nombre-usuario', nuevoNombre);
        document.getElementById('pantallaUsuarioNombre').textContent = nuevoNombre;
        document.getElementById('drawerNombreUsuario').textContent = nuevoNombre;
        const subNombre = document.getElementById('subNombreActual');
        if (subNombre) subNombre.textContent = nuevoNombre + '  ·  ' + (user.email || '');
        document.getElementById('panelEditarNombre').classList.remove('abierto');
        mostrarToast('✅ Nombre actualizado');
    } catch (e) {
        mostrarToast('Error al actualizar el nombre');
    }
}

// ─── GESTIONAR CONTRASEÑA ───
async function gestionarContrasena() {
    const user = auth.currentUser;
    if (!user) return;
    const esGoogle = user.providerData.some(p => p.providerId === 'google.com');
    if (esGoogle) {
        mostrarToast('Tu cuenta usa Google. No necesitas contraseña.');
        return;
    }
    // Enviar email de restablecimiento
    const confirmado = confirm('¿Enviar un correo para restablecer tu contraseña a ' + user.email + '?');
    if (!confirmado) return;
    try {
        await auth.sendPasswordResetEmail(user.email);
        mostrarToast('📧 Correo enviado a ' + user.email);
    } catch (e) {
        mostrarToast('Error al enviar el correo');
    }
}

// ─── FOTO DE PERFIL (override) — solo local, sin Firebase Storage ───
// Nota: el proyecto se mantiene en el plan Spark de Firebase, que no da acceso
// a Cloud Storage. La foto de perfil se guarda únicamente en este dispositivo
// (localStorage), no se sincroniza entre dispositivos ni se sube a la nube.
function aplicarFotoPerfil(event) {
    const archivo = event.target.files[0];
    if (!archivo) return;

    const reader = new FileReader();
    reader.onload = e => {
        const src = e.target.result;
        const avatarDrawer = document.getElementById('drawerAvatar');
        const avatarPantalla = document.getElementById('pantallaAvatar');
        if (avatarDrawer) avatarDrawer.src = src;
        if (avatarPantalla) avatarPantalla.src = src;
        try {
            localStorage.setItem('velas-foto-perfil', src);
            mostrarToast('✅ Foto actualizada en este dispositivo');
        } catch (e2) {
            console.warn('No se pudo guardar la foto localmente:', e2);
            mostrarToast('⚠️ No se pudo guardar la foto (muy pesada). Intenta con una imagen más pequeña.');
        }
    };
    reader.readAsDataURL(archivo);
}

// ─── ABRIR PANTALLA PERFIL (override con datos reales) ───
function abrirPantallaPerfil() {
    actualizarPantallaPerfil();
    // Fallback si Firebase aún no tiene usuario pero hay sesión guardada
    const foto = (auth.currentUser?.photoURL) || localStorage.getItem('velas-foto-perfil');
    const nombre = (auth.currentUser?.displayName) || localStorage.getItem('velas-nombre-usuario') || 'Mi cuenta';
    const avatarEl = document.getElementById('pantallaAvatar');
    const nombreEl = document.getElementById('pantallaUsuarioNombre');
    if (avatarEl && foto) avatarEl.src = foto;
    if (nombreEl) nombreEl.textContent = nombre;
    document.getElementById('pantallaPerfil').classList.add('activo');
    document.body.style.overflow = 'hidden';
    _modalActivo = 'perfil';
    history.pushState({ kukumitaModal: 'perfil' }, '');
}



// ═══ ETIQUETA "VELA" EN TODAS LAS CARDS ═══
document.querySelectorAll('.card-dinamica').forEach(function(card) {
    card.setAttribute('data-tags', 'vela');
    const tagDivs = Array.from(card.querySelectorAll('div[style*="display: flex"][style*="gap: 5px"]')).filter(function(div) {
        return div.querySelectorAll('span[style*="background"]').length > 0 
            && div.querySelectorAll('.recuadro-item').length === 0;
    });
    tagDivs.forEach(function(div) { div.style.display = 'none'; });
});

// ═══ BÚSQUEDA EN DRAWER: wrapper legacy (ya no necesita caso especial, todo va al catálogo) ═══
// Se conserva por compatibilidad pero la función ejecutarBusquedaDrawer ya maneja todo.



// ===== PÍLDORAS (BIOGRAFÍA / OFERTAS / MÁS VENDIDOS) =====
var _pillBtns   = { biografia:'pillBiografia', productos:'pillProductos', ofertas:'pillProductos', masvendidos:'pillProductos' };
var _pillPanels = { biografia:'panelPillBiografia', productos:null, ofertas:'panelPillOfertas', masvendidos:'panelPillMasVendidos' };

function activarPill(cual) {
    // «Biografía» ya no existe como pestaña (se quitó la barra Biografía/Catálogo): cualquier valor guardado antes se trata como el catálogo
    if (cual === 'biografia') cual = 'productos';
    // Desactivar todos
    Object.values(_pillBtns).forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.classList.remove('activo');
    });
    // FIX: filtrar nulls para evitar getElementById(null) que rompe el script
    Object.values(_pillPanels).filter(Boolean).forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.classList.remove('activo');
    });

    // Activar el seleccionado
    var btnEl = document.getElementById(_pillBtns[cual]);
    if (btnEl) btnEl.classList.add('activo');
    var panelId = _pillPanels[cual];
    var panelEl = panelId ? document.getElementById(panelId) : null;
    if (panelEl) panelEl.classList.add('activo');

    // El catálogo SIEMPRE se ve. Ofertas y Más Vendidos abren su carrusel arriba del catálogo (no lo reemplazan).
    var catalogo = document.getElementById('zona-catalogo');
    if (catalogo) catalogo.style.display = 'block';

    if (cual === 'productos') {
        // Sin scroll automático al mostrar el panel de productos
    }
}

// Botones «Ofertas» y «Más Vendidos»: abren su carrusel arriba del catálogo y se desplaza hasta él; tocar el mismo botón otra vez lo cierra.
function togglePanelPill(cual) {
    var panel = document.getElementById(_pillPanels[cual]);
    var abierto = !!(panel && panel.classList.contains('activo'));
    activarPill(abierto ? 'productos' : cual);
    if (!abierto && panel) setTimeout(function() { panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
}


// ===== PREFERENCIA DE PÁGINA DE INICIO =====
function setPaginaInicio(cual) {
    localStorage.setItem('kukumita-inicio', cual);
    _actualizarBotonesInicio(cual);
    activarPill(cual);
}

function _actualizarBotonesInicio(cual) {
    var btnProd = document.getElementById('btnInicioProductos');
    var btnBio  = document.getElementById('btnInicioBiografia');
    if (!btnProd || !btnBio) return;
    if (cual === 'productos') {
        btnProd.style.background = '#8c7565';
        btnProd.style.color      = 'white';
        btnProd.style.borderColor= '#8c7565';
        btnBio.style.background  = '';
        btnBio.style.color       = '';
        btnBio.style.borderColor = '';
    } else {
        btnBio.style.background  = '#8c7565';
        btnBio.style.color       = 'white';
        btnBio.style.borderColor = '#8c7565';
        btnProd.style.background = '';
        btnProd.style.color      = '';
        btnProd.style.borderColor= '';
    }
}

// Aplicar preferencia guardada (o productos por defecto)
(function() {
    var pref = localStorage.getItem('kukumita-inicio') || 'productos';
    _ready(function() {
        activarPill(pref, true); // true = carga inicial de la página: nunca debe scrollear solo
        _actualizarBotonesInicio(pref);
    });
})();

// ===== FAVORITOS =====
// Los IDs se guardan como enteros. listaProductos es la fuente de verdad.
var favoritos = (JSON.parse(localStorage.getItem('kukumita-favoritos') || '[]')).map(Number);

function _guardarFavoritos() {
    localStorage.setItem('kukumita-favoritos', JSON.stringify(favoritos));
}

function esFavorito(card) {
    if (!card) return false;
    var idx = parseInt(card.getAttribute('data-idx'));
    return !isNaN(idx) && favoritos.indexOf(idx) !== -1;
}

function _syncTodo(idx, esFav) {
    // 1. Botón exterior en la tarjeta del catálogo
    var card = document.querySelector('[data-idx="' + idx + '"]');
    if (card) {
        var like = card.querySelector('.btn-like');
        if (like) { like.textContent = esFav ? '❤️' : '🤍'; like.classList.toggle('liked', esFav); }
    }
    // 2. Botón dentro del modal si el modal está mostrando este producto
    var mpBtnFav = document.getElementById('mpBtnFavoritos');
    if (mpBtnFav && mpBtnFav._cardIdx === idx) {
        mpBtnFav.classList.toggle('guardado', esFav);
        mpBtnFav.textContent = esFav ? '❤️ En Favoritos' : '❤️ Favoritos';
    }
    // 3. Panel de favoritos si está abierto
    var panel = document.getElementById('pantallaFavoritos');
    if (panel && panel.classList.contains('activa')) renderizarFavoritos();
}

// ── Modal de login requerido para favoritos ──
function _mostrarModalLoginFavoritos() {
    // Si ya existe el modal, solo mostrarlo
    var m = document.getElementById('modalLoginFavoritos');
    if (!m) {
        m = document.createElement('div');
        m.id = 'modalLoginFavoritos';
        m.style.cssText = 'position:fixed;inset:0;z-index:9800;background:rgba(0,0,0,0.6);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;';
        m.innerHTML = [
            '<div style="background:#fff;border-radius:20px;max-width:340px;width:100%;padding:32px 24px 24px;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,0.25);position:relative;">',
            '<div style="font-size:2.8rem;margin-bottom:10px;">❤️</div>',
            '<h3 style="margin:0 0 8px;font-size:1.15rem;font-weight:800;color:#362a22;">Inicia sesión para guardar favoritos</h3>',
            '<p style="font-size:0.88rem;color:#8c7565;margin:0 0 22px;line-height:1.6;">Para guardar productos en tu lista de favoritos necesitas tener una cuenta.</p>',
            '<button onclick="cerrarDrawer();document.getElementById(\'modalLoginFavoritos\').remove();iniciarSesionGoogle();" ',
            'style="width:100%;background:linear-gradient(135deg,#f5a623,#e8921a);color:#fff;border:none;border-radius:999px;padding:13px 20px;font-size:0.95rem;font-weight:800;cursor:pointer;font-family:inherit;margin-bottom:10px;transition:opacity .2s;" ',
            'onmouseover="this.style.opacity=\'0.88\'" onmouseout="this.style.opacity=\'1\'">',
            '🔑 Iniciar sesión / Registrarse</button>',
            '<button onclick="document.getElementById(\'modalLoginFavoritos\').remove()" ',
            'style="width:100%;background:transparent;color:#8c7565;border:2px solid #e8ddd5;border-radius:999px;padding:11px 20px;font-size:0.88rem;font-weight:700;cursor:pointer;font-family:inherit;transition:border-color .2s;" ',
            'onmouseover="this.style.borderColor=\'#8c7565\'" onmouseout="this.style.borderColor=\'#e8ddd5\'">',
            'Continuar sin cuenta</button>',
            '</div>'
        ].join('');
        // Cerrar al hacer clic en el fondo
        m.addEventListener('click', function(e){ if(e.target===m) m.remove(); });
        document.body.appendChild(m);
    } else {
        m.style.display = 'flex';
    }
}

function toggleFavoritoCard(card) {
    if (!estaEnSesion()) { _mostrarModalLoginFavoritos(); return; }
    var idx = card ? parseInt(card.getAttribute('data-idx')) : NaN;
    if (isNaN(idx)) return;
    var pos = favoritos.indexOf(idx);
    var esFav;
    if (pos === -1) { favoritos.push(idx); esFav = true; }
    else { favoritos.splice(pos, 1); esFav = false; }
    _guardarFavoritos();
    _syncTodo(idx, esFav);
}

function toggleLike(productoIdx, btn) {
    if (!estaEnSesion()) { _mostrarModalLoginFavoritos(); return; }
    var idx = parseInt(productoIdx);
    if (isNaN(idx)) return;
    var pos = favoritos.indexOf(idx);
    var esFav;
    if (pos === -1) { favoritos.push(idx); esFav = true; }
    else { favoritos.splice(pos, 1); esFav = false; }
    _guardarFavoritos();
    _syncTodo(idx, esFav);
}

function abrirPantallaFavoritos() {
    var overlay = document.getElementById('drawerOverlay');
    var drawer = document.getElementById('drawer') || document.getElementById('drawerLateral');
    if (overlay) overlay.style.display = 'none';
    if (drawer) drawer.classList.remove('abierto');
    renderizarFavoritos();
    document.getElementById('pantallaFavoritos').classList.add('activa');
    document.body.style.overflow = 'hidden';
    _modalActivo = 'favoritos';
    // Siempre empujar una entrada propia al historial
    history.pushState({ kukumitaModal: 'favoritos' }, '');
}

function cerrarFavoritos() {
    var pantalla = document.getElementById('pantallaFavoritos');
    if (!pantalla || !pantalla.classList.contains('activa')) return;
    pantalla.classList.remove('activa');
    document.body.style.overflow = '';
    _modalActivo = null;
    if (history.state && history.state.kukumitaModal === 'favoritos') {
        history.replaceState(null, '');
    }
}

function renderizarFavoritos() {
    var grid = document.getElementById('favGrid');
    var vacio = document.getElementById('favVacio');
    if (!grid) return;
    grid.innerHTML = '';
    if (favoritos.length === 0) {
        vacio.style.display = 'block';
        grid.style.display = 'none';
        return;
    }
    vacio.style.display = 'none';
    grid.style.display = 'grid';
    favoritos.forEach(function(idxProd) {
        // Buscar en listaProductos primero (fuente de verdad, siempre disponible)
        var prod = (typeof listaProductos !== 'undefined')
            ? listaProductos.find(function(p) { return p.id === idxProd; })
            : null;
        // Si no está en lista, intenta desde el DOM como fallback
        var card = document.querySelector('[data-idx="' + idxProd + '"]');

        var nombre = prod ? prod.nombre : (card ? (card.querySelector('h3') || {}).textContent : 'Producto');
        var precio = prod ? ('$' + (prod.precioBazar || prod.precioNormal || '') + ' MXN') : '';
        var imgSrc = prod ? (prod.imagen || (prod.imagenes && prod.imagenes[0]) || '') :
                    (card ? ((card.querySelector('img') || {}).src || '') : '');

        var div = document.createElement('div');
        div.className = 'fav-card';
        div.innerHTML =
            '<button class="btn-quitar-fav" onclick="quitarFavorito(' + idxProd + ')">✕</button>' +
            (imgSrc ? '<img class="fav-card-img" src="' + imgSrc + '" alt="' + (nombre||'') + '">' :
                      '<div class="fav-card-img" style="background:#f0eae4;display:flex;align-items:center;justify-content:center;font-size:2rem;">🕯️</div>') +
            '<div class="fav-card-info">' +
            '<div class="fav-card-nombre">' + (nombre || 'Producto') + '</div>' +
            '<div class="fav-card-precio">' + precio + '</div>' +
            '</div>';
        div.onclick = function(e) {
            if (e.target.classList.contains('btn-quitar-fav')) return;
            cerrarFavoritos();
            setTimeout(function() {
                var c = document.querySelector('[data-idx="' + idxProd + '"]');
                if (c) c.scrollIntoView({ behavior:'smooth', block:'center' });
            }, 200);
        };
        grid.appendChild(div);
    });
}

function quitarFavorito(idxProd) {
    var idx = parseInt(idxProd);
    var pos = favoritos.indexOf(idx);
    if (pos !== -1) favoritos.splice(pos, 1);
    _guardarFavoritos();
    _syncTodo(idx, false);
    renderizarFavoritos();
}

// Sincronizar botones like al terminar de renderizar el catálogo
function syncBotonesLike() {
    var tarjetas = document.querySelectorAll('[data-idx]');
    tarjetas.forEach(function(card) {
        var idx = parseInt(card.getAttribute('data-idx'));
        if (isNaN(idx)) return;
        var esFav = favoritos.indexOf(idx) !== -1;
        var like = card.querySelector('.btn-like');
        if (like) { like.textContent = esFav ? '❤️' : '🤍'; like.classList.toggle('liked', esFav); }
    });
}
_ready(syncBotonesLike);



function abrirModalBazar() {
    var modal = document.getElementById('modalBazar');
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    if (typeof window._actualizarContadorBazar === 'function') window._actualizarContadorBazar();
}
function cerrarModalBazar() {
    var modal = document.getElementById('modalBazar');
    modal.style.display = 'none';
    document.body.style.overflow = '';
}
// Cierra al hacer clic en el fondo oscuro
document.getElementById('modalBazar').addEventListener('click', function(e) {
    if (e.target === this) cerrarModalBazar();
});
// Responsive: centrado en escritorio
(function() {
    var style = document.createElement('style');
    style.textContent = '@media (min-width:600px) { #modalBazar { align-items:center !important; padding:16px !important; } #modalBazar > div { border-radius:16px !important; height:auto !important; max-height:92vh !important; } }';
    document.head.appendChild(style);
})();



(function() {
    // ── AQUÍ AÑADES TUS LINKS DE FACEBOOK ──
    // Pega el link directo de cada imagen copiada desde Facebook
    var imagenesGaleriaFB = [
        // Ejemplo de estructura (reemplaza con tus URLs reales de Facebook):
        // "https://scontent.xx.fbcdn.net/v/t1.0-0/...",
        // "https://scontent.xx.fbcdn.net/v/t1.0-0/...",
    ];

    var POR_PAGINA = 12;
    var paginaActual = 1;

    function totalPaginas() {
        return Math.max(1, Math.ceil(imagenesGaleriaFB.length / POR_PAGINA));
    }

    function renderizarGaleriaFB() {
        var grid = document.getElementById('galeria-facebook-grid');
        var pagNav = document.getElementById('galeria-facebook-paginacion');
        if (!grid || !pagNav) return;

        grid.innerHTML = '';
        pagNav.innerHTML = '';

        var inicio = (paginaActual - 1) * POR_PAGINA;
        var fin = Math.min(inicio + POR_PAGINA, imagenesGaleriaFB.length);
        var imagenesPagina = imagenesGaleriaFB.slice(inicio, fin);

        if (imagenesGaleriaFB.length === 0) {
            // Mostrar slots vacíos de ejemplo cuando no hay imágenes
            for (var i = 0; i < 3; i++) {
                var slot = document.createElement('div');
                slot.style.cssText = 'aspect-ratio:1/1; border-radius:8px; overflow:hidden; background:#f5f0eb; border:1px dashed #d4c5b8; display:flex; flex-direction:column; align-items:center; justify-content:center; color:#b09080; font-size:0.75rem; text-align:center; padding:12px; box-sizing:border-box;';
                slot.innerHTML = '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#c9b8a8" stroke-width="1.5" style="margin-bottom:8px;"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg><span>Imagen de<br>Facebook<br>próximamente</span>';
                grid.appendChild(slot);
            }
        } else {
            imagenesPagina.forEach(function(src) {
                var card = document.createElement('div');
                card.style.cssText = 'aspect-ratio:1/1; border-radius:8px; overflow:hidden; background:#f5f0eb; border:1px solid #e8ddd5; cursor:zoom-in; position:relative;';
                var img = document.createElement('img');
                img.src = src;
                img.loading = 'lazy';
                img.referrerpolicy = 'no-referrer';
                img.crossorigin = 'anonymous';
                img.style.cssText = 'width:100%; height:100%; object-fit:cover; display:block; transition:transform 0.25s;';
                img.onerror = function() {
                    card.innerHTML = '<div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f5f0eb;color:#b09080;font-size:0.72rem;text-align:center;padding:10px;box-sizing:border-box;"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#c9b8a8" stroke-width="1.5" style="margin-bottom:6px;"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg><span>No se pudo<br>cargar</span></div>';
                };
                card.addEventListener('mouseenter', function() { img.style.transform = 'scale(1.04)'; });
                card.addEventListener('mouseleave', function() { img.style.transform = 'scale(1)'; });
                // Lightbox simple al tocar la imagen
                card.addEventListener('click', function() { abrirLightboxFB(src); });
                card.appendChild(img);
                grid.appendChild(card);
            });
        }

        // Paginación — solo si hay más de una página
        if (totalPaginas() > 1) {
            // Botón anterior
            var btnPrev = document.createElement('button');
            btnPrev.textContent = '‹ Anterior';
            btnPrev.disabled = paginaActual === 1;
            btnPrev.style.cssText = 'padding:8px 18px; border-radius:999px; border:2px solid #d4c5b8; background:' + (paginaActual === 1 ? '#f0eae4' : '#fff') + '; color:' + (paginaActual === 1 ? '#bbb' : '#5c4d43') + '; font-size:0.88rem; font-weight:700; cursor:' + (paginaActual === 1 ? 'default' : 'pointer') + '; transition:all 0.2s; font-family:inherit;';
            btnPrev.onclick = function() {
                if (paginaActual > 1) { paginaActual--; renderizarGaleriaFB(); }
            };
            pagNav.appendChild(btnPrev);

            // Números de página
            for (var p = 1; p <= totalPaginas(); p++) {
                (function(num) {
                    var btnNum = document.createElement('button');
                    btnNum.textContent = num;
                    var esActivo = num === paginaActual;
                    btnNum.style.cssText = 'width:36px; height:36px; border-radius:50%; border:2px solid ' + (esActivo ? '#8c7565' : '#d4c5b8') + '; background:' + (esActivo ? '#8c7565' : '#fff') + '; color:' + (esActivo ? '#fff' : '#5c4d43') + '; font-size:0.88rem; font-weight:700; cursor:pointer; transition:all 0.2s; font-family:inherit;';
                    btnNum.onclick = function() {
                        paginaActual = num;
                        renderizarGaleriaFB();
                    };
                    pagNav.appendChild(btnNum);
                })(p);
            }

            // Botón siguiente
            var btnNext = document.createElement('button');
            btnNext.textContent = 'Siguiente ›';
            btnNext.disabled = paginaActual === totalPaginas();
            btnNext.style.cssText = 'padding:8px 18px; border-radius:999px; border:2px solid #d4c5b8; background:' + (paginaActual === totalPaginas() ? '#f0eae4' : '#fff') + '; color:' + (paginaActual === totalPaginas() ? '#bbb' : '#5c4d43') + '; font-size:0.88rem; font-weight:700; cursor:' + (paginaActual === totalPaginas() ? 'default' : 'pointer') + '; transition:all 0.2s; font-family:inherit;';
            btnNext.onclick = function() {
                if (paginaActual < totalPaginas()) { paginaActual++; renderizarGaleriaFB(); }
            };
            pagNav.appendChild(btnNext);
        }
    }

    // ── LIGHTBOX SIMPLE ──
    function abrirLightboxFB(src) {
        var lb = document.getElementById('lightboxFB');
        if (!lb) {
            lb = document.createElement('div');
            lb.id = 'lightboxFB';
            lb.style.cssText = 'display:none; position:fixed; inset:0; z-index:99999; background:rgba(0,0,0,0.88); align-items:center; justify-content:center; padding:16px; box-sizing:border-box;';
            lb.innerHTML = '<img id="lightboxFBImg" src="" referrerpolicy="no-referrer" crossorigin="anonymous" style="max-width:100%; max-height:92vh; border-radius:10px; object-fit:contain; box-shadow:0 8px 40px rgba(0,0,0,0.6);"><button onclick="document.getElementById(\'lightboxFB\').style.display=\'none\'; document.body.style.overflow=\'\';" style="position:fixed; top:14px; right:14px; width:38px; height:38px; border-radius:50%; background:rgba(255,255,255,0.18); color:white; border:none; font-size:22px; cursor:pointer; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(4px);">✕</button>';
            lb.addEventListener('click', function(e) { if (e.target === lb) { lb.style.display = 'none'; document.body.style.overflow = ''; } });
            document.body.appendChild(lb);
        }
        document.getElementById('lightboxFBImg').src = src;
        lb.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }

    // Exponer función para agregar imágenes desde fuera si se necesita
    window.agregarImagenFB = function(url) {
        imagenesGaleriaFB.push(url);
        renderizarGaleriaFB();
    };
    window.establecerImagenesFB = function(arr) {
        imagenesGaleriaFB = arr;
        paginaActual = 1;
        renderizarGaleriaFB();
    };

    // Inicializar al cargar
    document.addEventListener('DOMContentLoaded', function() {
        renderizarGaleriaFB();
    });
    // Si el DOM ya cargó
    if (document.readyState !== 'loading') renderizarGaleriaFB();
})();



// ═══════════════════════════════════════════════════════════════════
//  SISTEMA DE ETIQUETAS PRINCIPALES + SUB-ETIQUETAS + CARRUSELES
// ═══════════════════════════════════════════════════════════════════

// Tipos → clase CSS y texto
var TIPO_INFO = {
    producto:     { cls: 'producto',   label: '📦 Producto' },
    productos:    { cls: 'producto',   label: '📦 Producto' },
    arreglo:      { cls: 'arreglo',    label: '🕯️ Arreglo' },
    arreglos:     { cls: 'arreglo',    label: '🕯️ Arreglo' },
    aditamento:   { cls: 'aditamento', label: '✨ Aditamento' },
    aditamentos:  { cls: 'aditamento', label: '✨ Aditamento' },
    decoracion:   { cls: 'decoracion', label: '🎀 Decoración' },
    decoraciones: { cls: 'decoracion', label: '🎀 Decoración' },
    etiqueta:        { cls: 'etiqueta',      label: '🏷️ Etiqueta' },
    etiquetas:       { cls: 'etiqueta',      label: '🏷️ Etiqueta' },
    'centro de mesa':{ cls: 'centro-mesa',   label: '🌸 Centro de Mesa' },
    'centro_de_mesa':{ cls: 'centro-mesa',   label: '🌸 Centro de Mesa' },
    centrodemesa:    { cls: 'centro-mesa',   label: '🌸 Centro de Mesa' },
    paquete:         { cls: 'paquete',       label: '🎁 Paquete' },
    paquetes:        { cls: 'paquete',       label: '🎁 Paquete' },
    figura:          { cls: 'figuras',       label: '🗿 Figuras' },
    figuras:         { cls: 'figuras',       label: '🗿 Figuras' },
    religioso:       { cls: 'religioso',     label: '⛪ Religioso' }
};

// ── Inyectar etiqueta principal (sobre el título) y sub-etiquetas (sobre evento) ──
// ── Toggle sub-etiquetas en el modal de producto ──────────────────────────────
function toggleSubetiquetasModal() {
    var zona = document.getElementById('modalTagsInline');
    var btn  = document.getElementById('mpBtnMostrarSubetiquetas');
    if (!zona || !btn) return;
    var abierto = zona.style.display !== 'none';
    zona.style.display = abierto ? 'none' : 'block';
    btn.textContent = abierto ? 'Ver sub-etiquetas ▾' : 'Ocultar sub-etiquetas ▴';
}

function inyectarEtiquetasModal(card) {
    // 1. ETIQUETAS PRINCIPALES — lee data-tipos (puede haber varias separadas por |)
    var zonaPrincipal = document.getElementById('mpEtiquetaPrincipalZona');
    if (zonaPrincipal) {
        zonaPrincipal.innerHTML = '';
        var rawTipos = (card.getAttribute('data-tipos') || card.getAttribute('data-tipo') || '');
        var tipos = rawTipos.toLowerCase()
            .replace(/^"+|"+$/g, '')
            .split('|')
            .map(function(s) { return s.trim().replace(/^"+|"+$/g, ''); })
            .filter(Boolean);

        var hayEtiqueta = false;
        tipos.forEach(function(tipo) {
            // Etiqueta principal creada desde el formulario: no está en TIPO_INFO, se muestra genérica
            var info = TIPO_INFO[tipo] || { cls: 'personalizada', label: _textoChipPrincipal(tipo) };
            if (info) {
                var ePrincipal = document.createElement('span');
                ePrincipal.className = 'mp-etiqueta-principal ' + info.cls;
                ePrincipal.textContent = info.label;
                zonaPrincipal.appendChild(ePrincipal);
                hayEtiqueta = true;
            }
        });
        if (hayEtiqueta) {
            zonaPrincipal.style.display = 'flex';
            zonaPrincipal.style.flexWrap = 'wrap';
            zonaPrincipal.style.gap = '6px';
        } else {
            zonaPrincipal.style.display = 'none';
        }
    }

    // ── Badge número de fila en Google Sheets (esquina derecha, misma altura) ──
    var filaSheets = card.getAttribute('data-sheet-row') || '';
    var badge = document.getElementById('mpSheetRowBadge');
    if (badge) {
        // Para administradores (y solo en productos de la hoja principal) el número es un
        // botón que abre el diálogo de mover / intercambiar de fila.
        var puedeMover = !!filaSheets && esCorreoAdmin(auth.currentUser)
            && !card.getAttribute('data-origen-externo') && !!card.closest('#gridProductos');
        badge.classList.toggle('badge-fila-admin', puedeMover);
        badge.onclick = puedeMover ? function(e) { e.stopPropagation(); abrirMoverProducto(card); } : null;
        badge.style.cursor = puedeMover ? 'pointer' : 'default';
        if (filaSheets) {
            var _hojaBadge = card.getAttribute('data-hoja');
            badge.textContent = (_hojaBadge ? 'Hoja ' + _hojaBadge + ' · ' : '') + '# ' + filaSheets + (puedeMover ? ' ↕' : '');
            badge.title = puedeMover ? 'Fila ' + filaSheets + ' — toca para moverla o intercambiarla' : 'Fila ' + filaSheets + ' en Google Sheets';
            badge.style.display = 'inline-block';
        } else {
            badge.style.display = 'none';
        }
    }

    // ── Botón ⚙️ "Configurar producto" dentro del modal (solo administradores) ──
    // Abre el mismo formulario que la tuerca de la tarjeta. Solo en productos de la
    // hoja principal; el servidor vuelve a verificar el permiso al guardar.
    var btnConfigModal = document.getElementById('mpBtnConfig');
    if (btnConfigModal) {
        var prodConfig = null;
        if (filaSheets && esCorreoAdmin(auth.currentUser)
            && !card.getAttribute('data-origen-externo') && !!card.closest('#gridProductos')) {
            var idConfig = parseInt(card.getAttribute('data-idx'), 10);
            prodConfig = listaProductos.find(function(x) { return x.id === idConfig && !x._origenExterno; }) || null;
        }
        btnConfigModal.style.display = prodConfig ? 'flex' : 'none';
        btnConfigModal.onclick = prodConfig ? function(e) {
            e.stopPropagation();
            // Se cierra el modal primero para no dejar el scroll de fondo desbloqueado
            if (typeof cerrarModalProducto === 'function') cerrarModalProducto();
            abrirEditorProducto(prodConfig);
        } : null;
    }

    // 2. SUB-ETIQUETAS (Oferta / Más vendido) — se PREPENDEN al inicio de modalTagsInline
    var tagsInline = document.getElementById('modalTagsInline');
    if (!tagsInline) return;

    var ofertaActiva = card.getAttribute('data-oferta') === '1';
    var mvActivo     = card.getAttribute('data-mas-vendido') === '1';

    if (ofertaActiva || mvActivo) {
        var rowSub = document.createElement('div');
        rowSub.style.cssText = 'display:flex; flex-wrap:wrap; gap:6px; width:100%; margin-bottom:8px;';

        if (ofertaActiva) {
            var eOferta = document.createElement('span');
            eOferta.className = 'mp-sub-etiqueta oferta';
            eOferta.innerHTML = '🏷️ Oferta activa';
            eOferta.title = 'Ver info de la oferta';
            eOferta.onclick = (function(c){ return function(e){ e.stopPropagation(); abrirModalInfoEtiqueta(c, 'oferta'); }; })(card);
            rowSub.appendChild(eOferta);
        }
        if (mvActivo) {
            var eMV = document.createElement('span');
            eMV.className = 'mp-sub-etiqueta masvendido';
            eMV.innerHTML = '🏆 Más vendido';
            eMV.title = 'Ver imágenes de pedidos';
            eMV.onclick = (function(c){ return function(e){ e.stopPropagation(); abrirModalInfoEtiqueta(c, 'masvendido'); }; })(card);
            rowSub.appendChild(eMV);
        }

        // Insertar antes del primer hijo (encima de las etiquetas de evento)
        tagsInline.insertBefore(rowSub, tagsInline.firstChild);
    }
}

// ── Modal de info de etiqueta ─────────────────────────────────────
function abrirModalInfoEtiqueta(card, tipo) {
    var cuerpo = document.getElementById('modalEtiquetaCuerpo');
    var titulo = document.getElementById('modalEtiquetaTitulo');
    cuerpo.innerHTML = '';

    if (tipo === 'oferta') {
        titulo.textContent = '🏷️ Información de Oferta';
        var desc = card.getAttribute('data-oferta-desc') || '';
        var dur  = card.getAttribute('data-oferta-duracion') || '';
        var nombre = card.getAttribute('data-nombre') || 'Producto';

        var badgeEl = document.createElement('div');
        badgeEl.style.cssText = 'display:inline-block; background:#e8f5e9; color:#2e7d32; font-size:0.78rem; font-weight:700; padding:4px 12px; border-radius:20px; margin-bottom:8px;';
        badgeEl.textContent = '✅ Oferta activa';
        cuerpo.appendChild(badgeEl);

        var h3 = document.createElement('h3');
        h3.style.cssText = 'font-size:1.1rem; font-weight:800; color:#362a22; margin:0 0 6px;';
        h3.textContent = nombre;
        cuerpo.appendChild(h3);

        if (desc) {
            var descEl = document.createElement('p');
            descEl.style.cssText = 'font-size:0.9rem; color:#5c4d43; line-height:1.7; margin:0 0 10px; background:#fdf6f0; border-left:3px solid #8c7565; padding:10px 12px; border-radius:0 8px 8px 0;';
            descEl.textContent = desc;
            cuerpo.appendChild(descEl);
        }
        if (dur) {
            var durEl = document.createElement('div');
            durEl.style.cssText = 'display:flex; align-items:center; gap:8px; background:#f5f0eb; border-radius:8px; padding:10px 14px; font-size:0.88rem; color:#5c4d43; font-weight:600;';
            durEl.innerHTML = '🗓️ <span>Duración: <strong>' + dur + '</strong></span>';
            cuerpo.appendChild(durEl);
        }
        if (!desc && !dur) {
            var sinInfo = document.createElement('p');
            sinInfo.style.cssText = 'font-size:0.9rem; color:#999; text-align:center; padding:20px 0;';
            sinInfo.textContent = 'Este producto está en oferta especial. Contáctanos para más detalles.';
            cuerpo.appendChild(sinInfo);
        }

    } else if (tipo === 'masvendido') {
        titulo.textContent = '🏆 Pedidos Destacados';
        var nombre = card.getAttribute('data-nombre') || 'Producto';

        var h3 = document.createElement('h3');
        h3.style.cssText = 'font-size:1.1rem; font-weight:800; color:#362a22; margin:0 0 4px;';
        h3.textContent = nombre;
        cuerpo.appendChild(h3);

        var subtitulo = document.createElement('p');
        subtitulo.style.cssText = 'font-size:0.82rem; color:#8c7565; margin:0 0 12px;';
        subtitulo.textContent = '¡Mira qué hermosos lucen los pedidos de este producto!';
        cuerpo.appendChild(subtitulo);

        var imagenesRaw = card.getAttribute('data-mas-vendido-imagenes') || '[]';
        var imagenes = [];
        try { imagenes = JSON.parse(imagenesRaw); } catch(e) { imagenes = []; }

        if (imagenes.length > 0) {
            var galeria = document.createElement('div');
            galeria.className = 'modal-mv-galeria';
            imagenes.forEach(function(src) {
                var img = document.createElement('img');
                img.className = 'modal-mv-img';
                img.src = src;
                img.loading = 'lazy';
                img.onerror = function() { this.style.display = 'none'; };
                img.onclick = function() { abrirLightboxMV(src); };
                galeria.appendChild(img);
            });
            cuerpo.appendChild(galeria);
        } else {
            var sinImg = document.createElement('p');
            sinImg.style.cssText = 'font-size:0.9rem; color:#999; text-align:center; padding:20px 0;';
            sinImg.textContent = 'Las imágenes de pedidos de este producto estarán disponibles próximamente.';
            cuerpo.appendChild(sinImg);
        }
    }

    document.getElementById('modalInfoEtiqueta').classList.add('abierto');
    document.body.style.overflow = 'hidden';
}

function cerrarModalInfoEtiqueta() {
    document.getElementById('modalInfoEtiqueta').classList.remove('abierto');
    document.body.style.overflow = '';
}
document.getElementById('modalInfoEtiqueta').addEventListener('click', function(e) {
    if (e.target === this) cerrarModalInfoEtiqueta();
});

// Lightbox rápido para imágenes de más vendidos
function abrirLightboxMV(src) {
    var lb = document.getElementById('lightboxFB');
    if (!lb) {
        lb = document.createElement('div');
        lb.id = 'lightboxFB';
        lb.style.cssText = 'display:none; position:fixed; inset:0; z-index:99999; background:rgba(0,0,0,0.88); align-items:center; justify-content:center; padding:16px; box-sizing:border-box;';
        lb.innerHTML = '<img id="lightboxFBImg" src="" style="max-width:100%; max-height:92vh; border-radius:10px; object-fit:contain; box-shadow:0 8px 40px rgba(0,0,0,0.6);"><button onclick="document.getElementById(\'lightboxFB\').style.display=\'none\'; document.body.style.overflow=\'\';" style="position:fixed; top:14px; right:14px; width:38px; height:38px; border-radius:50%; background:rgba(255,255,255,0.18); color:white; border:none; font-size:22px; cursor:pointer; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(4px);">✕</button>';
        lb.addEventListener('click', function(e) { if (e.target === lb) { lb.style.display = 'none'; document.body.style.overflow = ''; } });
        document.body.appendChild(lb);
    }
    document.getElementById('lightboxFBImg').src = src;
    lb.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

// ── Carruseles de Ofertas y Más Vendidos ─────────────────────────
function construirCarrusel(tipo) {
    // tipo: 'ofertas' | 'masvendidos'
    var dataAttr = tipo === 'ofertas' ? 'data-oferta' : 'data-mas-vendido';
    var trackId  = tipo + '-carousel-track';
    var vacioId  = tipo + '-vacio';
    var contadorId = tipo + '-contador';
    var btnPrevId  = tipo + '-btn-prev';
    var btnNextId  = tipo + '-btn-next';

    var track   = document.getElementById(trackId);
    var vacioel = document.getElementById(vacioId);
    var contadorEl = document.getElementById(contadorId);
    if (!track) return;

    // Recoger productos activos
    var cards = Array.from(document.querySelectorAll('.card-dinamica'))
        .filter(function(c) { return c.getAttribute(dataAttr) === '1'; });

    track.innerHTML = '';

    if (cards.length === 0) {
        track.style.display = 'none';
        if (vacioel) vacioel.style.display = 'block';
        if (contadorEl) contadorEl.textContent = '';
        document.getElementById(btnPrevId).style.display = 'none';
        document.getElementById(btnNextId).style.display = 'none';
        return;
    }

    track.style.display = 'flex';
    if (vacioel) vacioel.style.display = 'none';
    if (contadorEl) contadorEl.textContent = cards.length + (cards.length === 1 ? ' producto' : ' productos');

    // Mostrar flechas si hay más de 3
    var mostrarFlechas = cards.length > 3;
    var btnPrev = document.getElementById(btnPrevId);
    var btnNext = document.getElementById(btnNextId);
    if (btnPrev) { btnPrev.style.display = mostrarFlechas ? 'flex' : 'none'; }
    if (btnNext) { btnNext.style.display = mostrarFlechas ? 'flex' : 'none'; }

    cards.forEach(function(card) {
        var nombre = card.getAttribute('data-nombre') || '';
        var precio = card.getAttribute('data-precio') || '';
        var precioBazar = card.getAttribute('data-precio-bazar') || '';
        var imgEl = card.querySelector('.img-contenedor-dinamico img');
        var imgSrc = imgEl ? imgEl.getAttribute('src') : '';

        var precioMostrar = precioBazar || precio;
        var esOferta = tipo === 'ofertas';

        var cardEl = document.createElement('div');
        cardEl.className = 'carrusel-card';
        cardEl.innerHTML =
            '<img class="carrusel-card-img" src="' + imgSrc + '" alt="' + nombre + '" loading="lazy" onerror="this.style.background=\'#f5f0eb\'; this.style.height=\'120px\';">' +
            '<div class="carrusel-card-info">' +
                '<div class="carrusel-card-badge' + (esOferta ? '' : ' mv') + '">' + (esOferta ? '🏷️ Oferta' : '🏆 Top') + '</div>' +
                '<div class="carrusel-card-nombre" title="' + nombre + '">' + nombre + '</div>' +
                '<div class="carrusel-card-precio">' + (precioMostrar ? '$' + precioMostrar + ' MXN' : '') + '</div>' +
            '</div>';

        // Al hacer click abre el modal de producto
        cardEl.onclick = (function(c){ return function() { abrirModalProducto(c); }; })(card);
        track.appendChild(cardEl);
    });
}

// Navegar carrusel por scroll programático
function scrollCarrusel(tipo, direccion) {
    var track = document.getElementById(tipo + '-carousel-track');
    if (!track) return;
    var anchoCard = 174; // 160px + 14px gap
    track.scrollBy({ left: direccion * anchoCard * 3, behavior: 'smooth' });
}

// Actualizar flechas según posición de scroll
function actualizarFlechasCarrusel(tipo) {
    var track = document.getElementById(tipo + '-carousel-track');
    var btnPrev = document.getElementById(tipo + '-btn-prev');
    var btnNext = document.getElementById(tipo + '-btn-next');
    if (!track || !btnPrev || !btnNext) return;
    var cards = track.querySelectorAll('.carrusel-card').length;
    if (cards <= 3) return; // flechas ya ocultas
    // En los extremos del scroll, se puede seguir scrollando hacia el lado opuesto (comportamiento circular simulado via el mismo scroll nativo)
    // Simplemente siempre mostrar ambas flechas cuando hay >3
    btnPrev.style.display = 'flex';
    btnNext.style.display = 'flex';
}

// ── Patch abrirModalProducto — YA NO NECESARIO ──
// inyectarEtiquetasModal(card) ahora se llama directamente
// al final de abrirModalProducto con setTimeout(..., 0).

// ── Inicializar al cargar ─────────────────────────────────────────
// ── Carruseles se construyen DESPUÉS de que el catálogo cargue ──
document.addEventListener('catalogoCargado', function() {
    construirCarrusel('ofertas');
    construirCarrusel('masvendidos');
});

// Escuchar scroll en tracks (solo necesita DOM, no catálogo)
document.addEventListener('DOMContentLoaded', function() {
    ['ofertas', 'masvendidos'].forEach(function(tipo) {
        var track = document.getElementById(tipo + '-carousel-track');
        if (track) {
            track.addEventListener('scroll', function() { actualizarFlechasCarrusel(tipo); }, { passive: true });
        }
    });
});

// Exponer para poder refrescar desde fuera
window.refrescarCarruseles = function() {
    construirCarrusel('ofertas');
    construirCarrusel('masvendidos');
};



// ══════════════════════════════════════════════
// SISTEMA DE CARRITO YESOS FER KUKÚMITA
// ══════════════════════════════════════════════
var carrito = (function() {
    try { var g = localStorage.getItem('kukumita-carrito'); return g ? JSON.parse(g) : []; }
    catch(e) { return []; }
})();
function _guardarCarrito() {
    try { localStorage.setItem('kukumita-carrito', JSON.stringify(carrito)); } catch(e) {}
}
var _mcCardActual = null;
var _mcCantidadActual = 1;
var _CARRITO_MAX_PRODUCTOS = 20;
var _CARRITO_MAX_PIEZAS = 99;

// ── ANTI-SPAM para cotización ──
var _cotizacionUltimoEnvio = 0;
var _cotizacionCooldown = 30000; // 30 segundos entre envíos

// ── Modal de Cantidad ──
function abrirModalCantidad(card) {
    _mcCardActual = card;
    _mcCantidadActual = 1;
    var nombre = card.getAttribute('data-nombre')
        || (card.querySelector('.nombre-vela, .card-nombre, h3, .producto-nombre') || {}).textContent
        || 'Producto';
    nombre = nombre.trim();
    var precioNum = card.getAttribute('data-precio') || '';
    var precioBazar = card.getAttribute('data-precio-bazar') || '';
    var imagenes = [];
    try { imagenes = JSON.parse(card.getAttribute('data-imagenes') || '[]'); } catch(e) {}
    var imgEl = card.querySelector('.img-contenedor-dinamico img, img');
    var imgSrc = imagenes[0] || (imgEl ? (imgEl.getAttribute('src') || imgEl.src) : '') || '';

    document.getElementById('mcNombreProducto').textContent = nombre;
    if (imgSrc) document.getElementById('mcImgProducto').src = imgSrc;
    document.getElementById('mcNumCantidad').textContent = '1';

    var precioMostrar = precioBazar || precioNum;
    if (precioMostrar) {
        document.getElementById('mcPrecioProducto').textContent = '$' + precioMostrar + ' MXN por pieza';
    } else {
        document.getElementById('mcPrecioProducto').textContent = '';
    }

    actualizarBotonesMC();
    document.getElementById('modalCantidad').classList.add('abierto');
    document.body.style.overflow = 'hidden';
    history.pushState({ kukumitaModal: 'cantidad' }, '');
    _modalActivo = 'cantidad';
}

function cerrarModalCantidad() {
    document.getElementById('modalCantidad').classList.remove('abierto');
    document.body.style.overflow = '';
    _modalActivo = null;
    _mcCardActual = null;
    if (history.state && history.state.kukumitaModal === 'cantidad') {
        history.replaceState(null, '');
    }
}

function cambiarCantidadMC(delta) {
    _mcCantidadActual = Math.max(1, Math.min(_CARRITO_MAX_PIEZAS, _mcCantidadActual + delta));
    document.getElementById('mcNumCantidad').textContent = _mcCantidadActual;
    actualizarBotonesMC();
}

function actualizarBotonesMC() {
    document.getElementById('mcBtnMenos').disabled = _mcCantidadActual <= 1;
    document.getElementById('mcBtnMas').disabled = _mcCantidadActual >= _CARRITO_MAX_PIEZAS;
}

function confirmarAgregarCarrito() {
    if (!_mcCardActual) return;
    var card = _mcCardActual;
    var nombre = card.getAttribute('data-nombre') || card.querySelector('h3')?.textContent || 'Producto';
    var precioNum = card.getAttribute('data-precio') || '';
    var precioBazar = card.getAttribute('data-precio-bazar') || '';
    var imagenes = [];
    try { imagenes = JSON.parse(card.getAttribute('data-imagenes') || '[]'); } catch(e) {}
    var imgSrc = imagenes[0] || (card.querySelector('.img-contenedor-dinamico img')?.getAttribute('src')) || '';
    var precioFinal = parseFloat(precioBazar || precioNum) || 0;

    // Verificar si ya está en el carrito
    var existente = carrito.find(function(i){ return i.nombre === nombre; });
    if (existente) {
        existente.cantidad = Math.min(_CARRITO_MAX_PIEZAS, existente.cantidad + _mcCantidadActual);
        mostrarToast('🛒 Cantidad actualizada en el carrito');
    } else {
        // Verificar límite de 20 productos diferentes
        if (carrito.length >= _CARRITO_MAX_PRODUCTOS) {
            mostrarToast('⚠️ Límite de 20 productos alcanzado');
            cerrarModalCantidad();
            return;
        }
        carrito.push({ nombre: nombre, precio: precioFinal, img: imgSrc, cantidad: _mcCantidadActual });
        mostrarToast('✅ ' + nombre + ' añadido al carrito');
    }

    actualizarBurbuja();
    _guardarCarrito();
    cerrarModalCantidad();
}

// ── Burbuja flotante ──
function actualizarBurbuja() {
    var total = carrito.length;
    var burbuja = document.getElementById('burbujaCarrito');
    var badge = document.getElementById('burbujaBadge');
    if (!burbuja || !badge) return;

    // Badge: muestra el número solo cuando hay productos
    if (total > 0) {
        badge.textContent = total;
        badge.style.display = 'flex';
        badge.style.animation = 'none';
        badge.offsetWidth; // reflow para reiniciar animación
        badge.style.animation = 'badge-pop 0.35s cubic-bezier(.34,1.56,.64,1) both';
    } else {
        badge.style.display = 'none';
    }
    // La burbuja SIEMPRE es visible (nunca se oculta aquí)
    burbuja.style.removeProperty('display');
    burbuja.classList.add('visible');
}

// ── Pantalla de carrito ──
function abrirPantallaCarrito() {
    // Cerrar drawer sin usar cerrarDrawer() para evitar conflicto de history.back()
    var drawer = document.getElementById('drawer');
    var overlay = document.getElementById('drawerOverlay');
    if (drawer && drawer.classList.contains('activo')) {
        drawer.classList.remove('activo');
        if (overlay) overlay.classList.remove('activo');
        // Limpiar el estado del drawer del historial para que no interfiera
        if (history.state && history.state.kukumitaModal === 'drawer') {
            history.replaceState(null, '');
        }
    }
    // Limpiar cualquier estado de modal anterior que pudiera haber quedado colgado
    _modalActivo = null;
    try { renderizarCarrito(); } catch(e) { console.error('[Kukumita] Error en renderizarCarrito:', e); }
    var pantalla = document.getElementById('pantallaCarrito');
    if (!pantalla) return;
    // Si ya estaba abierta no hacer doble pushState
    if (pantalla.classList.contains('activa')) return;
    pantalla.classList.add('activa');
    document.body.style.overflow = 'hidden';
    _modalActivo = 'carrito';
    // Ocultar burbuja mientras el carrito está abierto
    var burbuja = document.getElementById('burbujaCarrito');
    if (burbuja) burbuja.style.display = 'none';
    history.pushState({ kukumitaModal: 'carrito' }, '');
}

function cerrarPantallaCarrito() {
    var pantalla = document.getElementById('pantallaCarrito');
    if (!pantalla || !pantalla.classList.contains('activa')) return;
    pantalla.classList.remove('activa');
    document.body.style.overflow = '';
    _modalActivo = null;
    var burbuja = document.getElementById('burbujaCarrito');
    if (burbuja) { burbuja.style.removeProperty('display'); }
    actualizarBurbuja();
    if (history.state && history.state.kukumitaModal === 'carrito') {
        history.replaceState(null, '');
    }
}

// ── Calcula el total de descuento de los cupones aplicados sobre el carrito ──
function calcularDescuentoCupones(carritoItems) {
    var total = 0;
    _cuponesAplicados.forEach(function(c) {
        var precioBase = 0;
        if (c.productoIdx !== undefined && carritoItems[c.productoIdx]) {
            precioBase = carritoItems[c.productoIdx].precio || 0;
        } else if (carritoItems.length > 0) {
            precioBase = carritoItems[0].precio || 0;
        }
        if (c.tipo === 'porcentaje') {
            total += precioBase * (c.descuento / 100);
        } else {
            total += Math.min(c.descuento, precioBase);
        }
    });
    return total;
}

function renderizarCarrito() {
    var grid = document.getElementById('cartGrid');
    var vacio = document.getElementById('cartVacio');
    var totalZona = document.getElementById('cartTotalZona');
    var ctaZona = document.getElementById('cartCtaZona');
    var limiteMsg = document.getElementById('cartLimiteMsg');
    grid.innerHTML = '';

    if (carrito.length === 0) {
        vacio.style.display = 'block';
        totalZona.style.display = 'none';
        ctaZona.style.display = 'none';
        limiteMsg.classList.remove('visible');
        return;
    }

    vacio.style.display = 'none';
    totalZona.style.display = 'block';
    ctaZona.style.display = 'block';

    // Mostrar/ocultar mensaje de límite
    limiteMsg.classList.toggle('visible', carrito.length >= _CARRITO_MAX_PRODUCTOS);

    var total = 0;
    carrito.forEach(function(item, idx) {
        total += item.precio * item.cantidad;
        var div = document.createElement('div');
        div.className = 'cart-card';

        var imgHtml = item.img
            ? '<img class="cart-card-img" src="' + item.img + '" alt="' + item.nombre + '" onerror="this.style.background=\'#f0eae4\'; this.src=\'\';">'
            : '<div class="cart-card-img" style="background:#f0eae4; display:flex; align-items:center; justify-content:center; font-size:2rem;">🕯️</div>';

        var subtotal = item.precio ? '$' + (item.precio * item.cantidad).toFixed(0) + ' MXN' : '';

        div.innerHTML =
            '<button class="btn-quitar-cart" onclick="quitarDelCarrito(' + idx + ')">✕</button>' +
            imgHtml +
            '<div class="cart-card-info">' +
            '<div class="cart-card-nombre">' + item.nombre + '</div>' +
            (item.precio ? '<div class="cart-card-precio">$' + item.precio + ' MXN c/u</div>' : '') +
            // Controles de cantidad editables
            '<div style="display:flex; align-items:center; gap:6px; margin-top:6px;">' +
            '<button onclick="cambiarCantidadCarrito(' + idx + ',-1)" style="width:26px;height:26px;border-radius:50%;background:#8c7565;color:white;border:none;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center;line-height:1;flex-shrink:0;" ' + (item.cantidad <= 1 ? 'disabled style="width:26px;height:26px;border-radius:50%;background:#d9cfc8;color:white;border:none;font-size:16px;cursor:default;display:flex;align-items:center;justify-content:center;line-height:1;flex-shrink:0;"' : '') + '>−</button>' +
            '<span style="font-size:14px;font-weight:800;color:#362a22;min-width:22px;text-align:center;" id="cartQty_' + idx + '">' + item.cantidad + '</span>' +
            '<button onclick="cambiarCantidadCarrito(' + idx + ',1)" style="width:26px;height:26px;border-radius:50%;background:#8c7565;color:white;border:none;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center;line-height:1;flex-shrink:0;" ' + (item.cantidad >= _CARRITO_MAX_PIEZAS ? 'disabled style="width:26px;height:26px;border-radius:50%;background:#d9cfc8;color:white;border:none;font-size:16px;cursor:default;display:flex;align-items:center;justify-content:center;line-height:1;flex-shrink:0;"' : '') + '>+</button>' +
            '</div>' +
            (item.precio ? '<div style="font-size:0.8rem; color:#2e7d32; font-weight:700; margin-top:4px;" id="cartSub_' + idx + '">Subtotal: ' + subtotal + '</div>' : '') +
            '</div>';
        grid.appendChild(div);
    });

    // ── Cupones y total — delegado a _renderizarZonaCupones() ──
    _renderizarZonaCupones();

    // ── Poblar selector de producto para cupón ──
    var selectorZona = document.getElementById('cartCuponSelectorZona');
    var selectEl     = document.getElementById('cartCuponProductoSelect');
    if (selectorZona) selectorZona.style.display = (_cuponesAplicados.length > 0 && carrito.length > 0) ? 'block' : 'none';
    if (selectEl) {
        selectEl.innerHTML = '<option value="">— Elige un producto —</option>';
        carrito.forEach(function(item, idx) {
            var opt = document.createElement('option');
            opt.value = idx;
            var precioUnidad = item.precio ? '$' + item.precio + ' MXN' : 'Sin precio';
            opt.textContent = item.nombre + ' (' + item.cantidad + ' pza' + (item.cantidad !== 1 ? 's' : '') + ' · ' + precioUnidad + ' c/u)';
            selectEl.appendChild(opt);
        });
        var yaAsignado = _cuponesAplicados.find(function(c) { return c.productoIdx !== undefined; });
        if (yaAsignado) selectEl.value = yaAsignado.productoIdx;
        selectEl.onchange = function() { asignarCuponAProducto(parseInt(this.value)); };
    }

    // ── Total con descuento ──
    var descuentoTotal = calcularDescuentoCupones(carrito);
    var hayDescuento   = descuentoTotal > 0;
    var displayTotal   = Math.max(0, total - descuentoTotal);
    document.getElementById('cartTotalValor').textContent = displayTotal > 0 ? '$' + displayTotal.toFixed(0) + ' MXN' : 'Precio por cotizar';
    if (hayDescuento) document.getElementById('cartTotalValor').title = 'Precio original: $' + total.toFixed(0) + ' MXN';
}

function quitarDelCarrito(idx) {
    carrito.splice(idx, 1);
    _guardarCarrito();
    actualizarBurbuja();
    renderizarCarrito();
}

function cambiarCantidadCarrito(idx, delta) {
    if (!carrito[idx]) return;
    var nueva = Math.max(1, Math.min(_CARRITO_MAX_PIEZAS, carrito[idx].cantidad + delta));
    carrito[idx].cantidad = nueva;
    _guardarCarrito();
    renderizarCarrito();
}

// ── Botón pedir cotización con link compartible + anti-spam ──
function pedirCotizacionWA() {
    if (carrito.length === 0) { mostrarToast('Tu carrito está vacío'); return; }

    var ahora = Date.now();
    if (ahora - _cotizacionUltimoEnvio < _cotizacionCooldown) {
        var segsRestantes = Math.ceil((_cotizacionCooldown - (ahora - _cotizacionUltimoEnvio)) / 1000);
        mostrarToast('⏳ Espera ' + segsRestantes + ' segundos antes de volver a enviar');
        return;
    }
    _cotizacionUltimoEnvio = ahora;

    // Construir el link compartible con los productos del carrito
    var baseUrl = window.location.origin + window.location.pathname;
    var params = carrito.map(function(item) {
        return 'p=' + encodeURIComponent(item.nombre) + '&q=' + item.cantidad + '&pr=' + item.precio;
    }).join('&');
    var linkCarrito = baseUrl + '?' + params + '#carrito';

    // Calcular total
    var total = carrito.reduce(function(sum, i){ return sum + i.precio * i.cantidad; }, 0);

    // Construir mensaje
    var lineas = ['Hola, me gustaría pedir una cotización de los siguientes productos de Yesos Fer Kukúmita:\n'];
    carrito.forEach(function(item, i) {
        lineas.push((i+1) + '. *' + item.nombre + '*');
        lineas.push('   Cantidad: ' + item.cantidad + ' piezas');
        if (item.precio) lineas.push('   Precio unitario: $' + item.precio + ' MXN');
        if (item.precio) lineas.push('   Subtotal: $' + (item.precio * item.cantidad).toFixed(0) + ' MXN');
    });
    if (total > 0) lineas.push('\n*Total estimado: $' + total.toFixed(0) + ' MXN*');
    lineas.push('\n🔗 Ver mi selección: ' + linkCarrito);

    var mensaje = lineas.join('\n');
    var btn = document.getElementById('btnPedirCotizacion');
    btn.disabled = true;
    btn.textContent = '⏳ Enviando...';
    setTimeout(function() {
        window.open('https://wa.me/524431322032?text=' + encodeURIComponent(mensaje), '_blank');
        btn.disabled = false;
        btn.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg> Pedir Cotización por WhatsApp';
    }, 800);
}

// ══════════════════════════════════════════════════════════════════════
// SISTEMA DE CUPONES YESOS FER KUKÚMITA v2
// - Cupones activos + cupones usados (historial)
// - Persistencia en Firestore por usuario Google
// - Modal de detalle al tocar un cupón
// - Visibles en el carrito aunque esté vacío
// ══════════════════════════════════════════════════════════════════════

var _cuponesAplicados = []; // [{codigo, descuento, descripcion, tipo, origen, fechaObtenido}]
var _cuponesUsados    = []; // [{codigo, descuento, descripcion, tipo, origen, fechaObtenido, fechaUsado}]

// Catálogo de cupones válidos (lado cliente)
var _catalogoCupones = {
    'ZONA15':        { descuento: 15, tipo: 'porcentaje', descripcion: '15% de descuento en 1 pieza', origen: 'Zona Interactiva — Biografía', icono: '🎉' },
    'BIENVENIDA10':  { descuento: 10, tipo: 'porcentaje', descripcion: '10% de descuento en 1 pieza', origen: 'Bienvenida',                   icono: '🎁' }
};

// ── Fingerprint ligero para anti-abuso en dispositivo ──
function _generarFingerprint() {
    var nav = window.navigator;
    var parts = [nav.language||'', nav.platform||'', window.screen.width+'x'+window.screen.height,
                 String(nav.hardwareConcurrency||0), Intl.DateTimeFormat().resolvedOptions().timeZone||''];
    var str = parts.join('|'), hash = 0;
    for (var i = 0; i < str.length; i++) { hash = ((hash << 5) - hash) + str.charCodeAt(i); hash |= 0; }
    return 'fp_' + Math.abs(hash).toString(36);
}
function _getStorageKey(codigo)    { return 'kuku_cupon_'  + codigo.toUpperCase() + '_' + _generarFingerprint(); }
function _getStorageKeyUsado(cod)  { return 'kuku_usado_'  + cod.toUpperCase()    + '_' + _generarFingerprint(); }

function _cuponYaUsado(codigo) {
    try { var raw = localStorage.getItem(_getStorageKey(codigo)); if (!raw) return false; var d = JSON.parse(raw); return !!(d.ts && d.fp); } catch(e) { return false; }
}
function _marcarCuponUsado(codigo) {
    try { localStorage.setItem(_getStorageKey(codigo), JSON.stringify({ codigo: codigo.toUpperCase(), fp: _generarFingerprint(), ts: Date.now(), ua: (navigator.userAgent||'').substring(0,80) })); } catch(e) {}
}
function _cuponEnCarritoActual(codigo) {
    return _cuponesAplicados.some(function(c) { return c.codigo === codigo.toUpperCase(); });
}

// ── Cargar historial de usados desde localStorage ──
function _cargarHistorialUsados() {
    try {
        var raw = localStorage.getItem('kuku_cupones_usados');
        if (raw) _cuponesUsados = JSON.parse(raw);
    } catch(e) {}
}
function _guardarHistorialUsados() {
    try { localStorage.setItem('kuku_cupones_usados', JSON.stringify(_cuponesUsados)); } catch(e) {}
}
function _moverCuponAUsados(codigo) {
    var idx = _cuponesAplicados.findIndex(function(c){ return c.codigo === codigo; });
    if (idx !== -1) {
        var c = _cuponesAplicados.splice(idx, 1)[0];
        c.fechaUsado = new Date().toLocaleDateString('es-MX', { year:'numeric', month:'long', day:'numeric' });
        _cuponesUsados.unshift(c);
        _guardarHistorialUsados();
    }
}

// Inicializar historial al arrancar
_ready(function() { _cargarHistorialUsados(); });

// ── Modal de detalle de cupón ──
(function() {
    var _modal = null;
    function _crearModal() {
        if (_modal) return;
        _modal = document.createElement('div');
        _modal.id = 'modalDetalleCupon';
        _modal.style.cssText = 'display:none;position:fixed;inset:0;z-index:20000;background:rgba(0,0,0,0.55);backdrop-filter:blur(3px);align-items:center;justify-content:center;padding:20px;';
        _modal.innerHTML =
            '<div style="background:#fff;border-radius:20px;max-width:380px;width:100%;padding:28px 24px;box-shadow:0 16px 48px rgba(0,0,0,0.22);position:relative;animation:submenuFadeIn 0.2s ease;">' +
            '<button onclick="cerrarDetalleCupon()" style="position:absolute;top:14px;right:14px;background:#f5ede8;border:none;border-radius:50%;width:32px;height:32px;font-size:16px;cursor:pointer;color:#8c7565;">✕</button>' +
            '<div id="detalleCuponContenido"></div>' +
            '</div>';
        _modal.addEventListener('click', function(e){ if(e.target===_modal) cerrarDetalleCupon(); });
        document.body.appendChild(_modal);
    }
    window.abrirDetalleCupon = function(codigo, esUsado) {
        _crearModal();
        var lista = esUsado ? _cuponesUsados : _cuponesAplicados;
        var c = lista.find(function(x){ return x.codigo === codigo; });
        if (!c) return;
        var def = _catalogoCupones[c.codigo] || {};
        var icono = def.icono || '🎟️';
        var colorFondo = esUsado ? '#f5f5f5' : 'linear-gradient(135deg,#fdf3e7,#fae8d0)';
        var colorBorde = esUsado ? '#ddd'    : '#e8c89a';
        var html =
            '<div style="text-align:center;margin-bottom:20px;">' +
            '<div style="font-size:3rem;margin-bottom:8px;">' + icono + '</div>' +
            '<h3 style="font-size:1.3rem;font-weight:900;color:#362a22;margin:0 0 4px;letter-spacing:1px;">' + c.codigo + '</h3>' +
            '<span style="font-size:0.78rem;font-weight:700;color:' + (esUsado?'#999':'#8c7565') + ';text-transform:uppercase;letter-spacing:0.8px;">' +
            (esUsado ? '✅ Cupón utilizado' : '✨ Cupón activo') + '</span>' +
            '</div>' +
            '<div style="background:' + colorFondo + ';border:2px solid ' + colorBorde + ';border-radius:14px;padding:16px 18px;margin-bottom:16px;">' +
            '<p style="font-size:1.1rem;font-weight:900;color:#362a22;margin:0 0 6px;text-align:center;">' +
            c.descuento + (c.tipo==='porcentaje'?'% de descuento':' MXN de descuento') + ' en 1 pieza' +
            '</p>' +
            '<p style="font-size:0.82rem;color:#8c7565;margin:0;text-align:center;">' + (c.descripcion||'') + '</p>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:8px;">' +
            '<div style="display:flex;gap:10px;align-items:flex-start;">' +
            '<span style="font-size:1rem;flex-shrink:0;">📍</span>' +
            '<div><p style="font-size:0.78rem;font-weight:700;color:#aaa;margin:0 0 2px;text-transform:uppercase;letter-spacing:0.6px;">Dónde lo obtuviste</p>' +
            '<p style="font-size:0.88rem;color:#5c4d43;margin:0;font-weight:600;">' + (c.origen || def.origen || 'Desconocido') + '</p></div>' +
            '</div>' +
            (c.fechaObtenido ? '<div style="display:flex;gap:10px;align-items:flex-start;"><span style="font-size:1rem;flex-shrink:0;">📅</span><div><p style="font-size:0.78rem;font-weight:700;color:#aaa;margin:0 0 2px;text-transform:uppercase;letter-spacing:0.6px;">Fecha obtenido</p><p style="font-size:0.88rem;color:#5c4d43;margin:0;font-weight:600;">' + c.fechaObtenido + '</p></div></div>' : '') +
            (esUsado && c.fechaUsado ? '<div style="display:flex;gap:10px;align-items:flex-start;"><span style="font-size:1rem;flex-shrink:0;">🗓️</span><div><p style="font-size:0.78rem;font-weight:700;color:#aaa;margin:0 0 2px;text-transform:uppercase;letter-spacing:0.6px;">Fecha utilizado</p><p style="font-size:0.88rem;color:#5c4d43;margin:0;font-weight:600;">' + c.fechaUsado + '</p></div></div>' : '') +
            '</div>';
        if (!esUsado) {
            html += '<button onclick="cerrarDetalleCupon()" style="width:100%;margin-top:20px;background:linear-gradient(135deg,#8c7565,#5c4d43);color:white;border:none;border-radius:999px;padding:13px;font-size:0.95rem;font-weight:800;cursor:pointer;font-family:inherit;">Entendido ✓</button>';
        } else {
            html += '<div style="margin-top:18px;text-align:center;padding:10px 14px;background:#f9f5f2;border-radius:10px;"><p style="font-size:0.8rem;color:#9a8878;margin:0;font-style:italic;">Este cupón ya fue utilizado, pero lo guardamos como recuerdo 🕯️</p></div>' +
                    '<button onclick="cerrarDetalleCupon()" style="width:100%;margin-top:14px;background:#e8ddd5;color:#5c4d43;border:none;border-radius:999px;padding:13px;font-size:0.95rem;font-weight:800;cursor:pointer;font-family:inherit;">Cerrar</button>';
        }
        document.getElementById('detalleCuponContenido').innerHTML = html;
        _modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    };
    window.cerrarDetalleCupon = function() {
        if (_modal) _modal.style.display = 'none';
        document.body.style.overflow = '';
    };
})();

// ── Reclamar cupón de la Zona Interactiva ──
function reclamarCuponZonaInteractiva() {
    var codigo = 'ZONA15';
    var btnEl  = document.getElementById('btnReclamarCupon15');

    if (_cuponEnCarritoActual(codigo)) { mostrarToast('🎟️ El cupón ZONA15 ya está en tu carrito'); return; }
    if (_cuponYaUsado(codigo)) { _bloquearBtnCupon15(); mostrarToast('⚠️ Este cupón ya fue reclamado anteriormente'); return; }

    var cupDef = _catalogoCupones[codigo];
    var fechaHoy = new Date().toLocaleDateString('es-MX', { year:'numeric', month:'long', day:'numeric' });
    _cuponesAplicados.push({
        codigo:        codigo,
        descuento:     cupDef.descuento,
        descripcion:   cupDef.descripcion,
        tipo:          cupDef.tipo,
        origen:        cupDef.origen,
        fechaObtenido: fechaHoy
    });
    _marcarCuponUsado(codigo);

    // Guardar en Firestore si hay sesión
    _guardarCuponFirestore(codigo, cupDef, fechaHoy);

    if (btnEl) {
        btnEl.disabled = true;
        btnEl.style.background = 'linear-gradient(135deg,#4caf50,#2e7d32)';
        btnEl.style.boxShadow   = '0 4px 16px rgba(46,125,50,0.4)';
        btnEl.innerHTML = '✅ Cupón guardado en tu carrito';
    }
    mostrarToast('🎉 ¡Cupón del 15% añadido! Ábrelo en el carrito.');
    renderizarCarrito();
}

function _bloquearBtnCupon15() {
    var btnEl    = document.getElementById('btnReclamarCupon15');
    var estadoEl = document.getElementById('zonaCupon15Estado');
    if (btnEl) {
        btnEl.disabled = true;
        btnEl.style.background = 'linear-gradient(135deg,#bbb,#999)';
        btnEl.style.boxShadow  = 'none';
        btnEl.style.cursor     = 'default';
        btnEl.innerHTML        = '⛔ Ya has utilizado este cupón';
    }
    if (estadoEl && !estadoEl.querySelector('.msg-cupon-usado')) {
        var msg = document.createElement('p');
        msg.className = 'msg-cupon-usado';
        msg.style.cssText = 'font-size:0.78rem;color:#9a8878;margin-top:10px;font-style:italic;';
        msg.textContent   = 'Este cupón ya fue reclamado desde este dispositivo.';
        estadoEl.appendChild(msg);
    }
}

// Al cargar la página, revisar si el cupón ya fue usado y bloquear botón
_ready(function() {
    if (_cuponYaUsado('ZONA15')) {
        setTimeout(_bloquearBtnCupon15, 400);
    }
});

// ── Aplicar cupón manual (por código) ──
function aplicarCuponManual() {
    var inputEl = document.getElementById('inputCuponManual');
    if (!inputEl) return;
    var codigo  = (inputEl.value || '').trim().toUpperCase();
    if (!codigo) { mostrarToast('Escribe un código de cupón'); return; }

    var def = _catalogoCupones[codigo];
    if (!def) { mostrarToast('❌ Código no válido o no reconocido'); return; }
    if (_cuponEnCarritoActual(codigo)) { mostrarToast('🎟️ Ese cupón ya está aplicado'); return; }
    if (_cuponYaUsado(codigo)) { mostrarToast('⚠️ Este cupón ya fue usado anteriormente'); return; }

    var fechaHoy = new Date().toLocaleDateString('es-MX', { year:'numeric', month:'long', day:'numeric' });
    _cuponesAplicados.push({
        codigo:        codigo,
        descuento:     def.descuento,
        descripcion:   def.descripcion,
        tipo:          def.tipo,
        origen:        def.origen || 'Código manual',
        fechaObtenido: fechaHoy
    });
    _marcarCuponUsado(codigo);
    _guardarCuponFirestore(codigo, def, fechaHoy);
    inputEl.value = '';
    mostrarToast('✅ Cupón ' + codigo + ' aplicado');
    renderizarCarrito();
}

function quitarCupon(codigo) {
    _cuponesAplicados = _cuponesAplicados.filter(function(c) { return c.codigo !== codigo; });
    renderizarCarrito();
}

// ── Renderizar cupones en el carrito (activos + historial usados) ──
// Este bloque reemplaza la lógica de renderizarCarrito relacionada con cupones.
// Se llama desde renderizarCarrito() al final del bloque de cupones.
function _renderizarZonaCupones() {
    var cuponesZona  = document.getElementById('cartCuponesZona');
    var cuponesLista = document.getElementById('cartCuponesLista');
    var cuponDesc    = document.getElementById('cartCuponDesc');
    if (!cuponesZona || !cuponesLista) return;

    // Mostrar la zona si hay cupones activos O si hay historial de usados
    var hayAlgo = _cuponesAplicados.length > 0 || _cuponesUsados.length > 0;
    cuponesZona.style.display = hayAlgo ? 'block' : 'none';

    cuponesLista.innerHTML = '';

    // ── Cupones activos ──
    if (_cuponesAplicados.length === 0) {
        var p = document.createElement('p');
        p.style.cssText = 'font-size:0.8rem;color:#b09080;margin:0 0 8px;';
        p.textContent   = 'No tienes cupones activos.';
        cuponesLista.appendChild(p);
    } else {
        _cuponesAplicados.forEach(function(c) {
            var productoInfo = c.productoIdx !== undefined && carrito[c.productoIdx]
                ? ('→ aplica a 1 pieza de "' + carrito[c.productoIdx].nombre + '"')
                : (c.productoIdx === undefined ? '→ selecciona un producto abajo' : '→ producto eliminado');
            var el = document.createElement('div');
            el.style.cssText = 'display:flex;align-items:flex-start;justify-content:space-between;background:#fff;border:1.5px solid #e8c89a;border-radius:10px;padding:8px 12px;gap:8px;cursor:pointer;transition:border-color 0.2s;';
            el.onmouseover = function(){ this.style.borderColor='#c9a98a'; };
            el.onmouseout  = function(){ this.style.borderColor='#e8c89a'; };
            el.innerHTML =
                '<div style="flex:1;min-width:0;" onclick="abrirDetalleCupon(\'' + c.codigo + '\',false)">' +
                '<span style="font-size:0.85rem;font-weight:800;color:#362a22;">🎟️ ' + c.codigo + '</span>' +
                '<span style="font-size:0.75rem;color:#8c7565;display:block;margin-top:1px;">' + c.descripcion + ' — ' + c.descuento + (c.tipo==='porcentaje'?'%':' MXN') + '</span>' +
                '<span style="font-size:0.72rem;color:#a07850;display:block;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + productoInfo + '</span>' +
                '<span style="font-size:0.68rem;color:#c9a98a;display:block;margin-top:2px;">Toca para ver detalles →</span>' +
                '</div>' +
                '<button onclick="event.stopPropagation();quitarCupon(\'' + c.codigo + '\')" style="background:#f5e8e0;border:none;border-radius:50%;width:26px;height:26px;min-width:26px;font-size:12px;cursor:pointer;color:#8c7565;display:flex;align-items:center;justify-content:center;margin-top:2px;flex-shrink:0;">✕</button>';
            cuponesLista.appendChild(el);
        });
    }

    // ── Historial de cupones usados ──
    if (_cuponesUsados.length > 0) {
        var sep = document.createElement('div');
        sep.style.cssText = 'margin:12px 0 8px;display:flex;align-items:center;gap:8px;';
        sep.innerHTML = '<div style="flex:1;height:1px;background:#e8ddd5;"></div>' +
            '<span style="font-size:0.72rem;font-weight:700;color:#bbb;text-transform:uppercase;letter-spacing:0.7px;white-space:nowrap;">Cupones utilizados</span>' +
            '<div style="flex:1;height:1px;background:#e8ddd5;"></div>';
        cuponesLista.appendChild(sep);

        _cuponesUsados.forEach(function(c) {
            var el = document.createElement('div');
            el.style.cssText = 'display:flex;align-items:center;justify-content:space-between;background:#fafafa;border:1.5px solid #eee;border-radius:10px;padding:8px 12px;gap:8px;cursor:pointer;opacity:0.72;transition:opacity 0.2s;';
            el.onmouseover = function(){ this.style.opacity='1'; };
            el.onmouseout  = function(){ this.style.opacity='0.72'; };
            el.onclick = function(){ abrirDetalleCupon(c.codigo, true); };
            el.innerHTML =
                '<div style="flex:1;min-width:0;">' +
                '<span style="font-size:0.83rem;font-weight:800;color:#999;">✅ ' + c.codigo + '</span>' +
                '<span style="font-size:0.72rem;color:#bbb;display:block;margin-top:1px;">' + c.descripcion + '</span>' +
                '<span style="font-size:0.68rem;color:#c9a98a;display:block;margin-top:2px;">Toca para ver detalles →</span>' +
                '</div>';
            cuponesLista.appendChild(el);
        });
    }

    // Descuento total
    var descuentoTotal = calcularDescuentoCupones(carrito);
    if (cuponDesc) cuponDesc.textContent = descuentoTotal > 0 ? ('Ahorro: $' + descuentoTotal.toFixed(0) + ' MXN') : '';
}

function asignarCuponAProducto(idx) {
    if (isNaN(idx) || idx < 0 || idx >= carrito.length) return;
    // Asignar a todos los cupones sin producto (o reasignar todos si ya tienen)
    _cuponesAplicados.forEach(function(c) {
        c.productoIdx = idx;
    });
    var preview = document.getElementById('cartCuponSelectorPreview');
    if (preview && carrito[idx]) {
        var item = carrito[idx];
        var precioBase = item.precio || 0;
        var cupon = _cuponesAplicados[0];
        var ahorro = cupon
            ? (cupon.tipo === 'porcentaje'
                ? (precioBase * cupon.descuento / 100).toFixed(0)
                : Math.min(cupon.descuento, precioBase).toFixed(0))
            : 0;
        preview.style.display = 'block';
        preview.textContent = '✅ Descuento de $' + ahorro + ' MXN aplicado a 1 pieza de "' + item.nombre + '"';
    }
    renderizarCarrito();
}

// ══════════════════════════════════════════════════════════════════════
// SUBMENÚS DE IMAGEN Y TÍTULO
// ══════════════════════════════════════════════════════════════════════

// Animación CSS para submenús
(function() {
    var style = document.createElement('style');
    style.textContent = '@keyframes submenuFadeIn { from { opacity:0; transform:translateX(-50%) translateY(-8px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }';
    document.head.appendChild(style);
})();

function toggleSubmenuPerfil(tipo) {
    var ids = { imagen: 'submenuImagen', titulo: 'submenuTitulo' };
    var otroIds = { imagen: 'submenuTitulo', titulo: 'submenuImagen' };
    var el = document.getElementById(ids[tipo]);
    var otro = document.getElementById(otroIds[tipo]);
    if (!el) return;
    // Cerrar el otro
    if (otro) otro.style.display = 'none';
    el.style.display = (el.style.display === 'none' || el.style.display === '') ? 'block' : 'none';
}

function cerrarSubmenus() {
    ['submenuImagen', 'submenuTitulo'].forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
}

// Cerrar submenús al hacer clic fuera
document.addEventListener('click', function(e) {
    if (!e.target.closest('#imgPerfilBtn') &&
        !e.target.closest('#submenuImagen') &&
        !e.target.closest('#tituloVelasKukumita') &&
        !e.target.closest('#submenuTitulo')) {
        cerrarSubmenus();
    }
});

function irAZonaInteractiva() {
    // Activa el panel de Biografía y lleva a su inicio (el cupón se descubre explorando)
    if (typeof activarPill === 'function') activarPill('biografia');
    setTimeout(function() {
        var panel = document.getElementById('panelPillBiografia');
        if (panel) {
            panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, 120);
}

// Cerrar modal de cantidad al hacer clic en el fondo
_ready(function() {
    var _mc = document.getElementById('modalCantidad');
    if (_mc) _mc.addEventListener('click', function(e) { if (e.target === this) cerrarModalCantidad(); });
    actualizarBurbuja();
});

// ══════════════════════════════════════════════════════
// LÓGICA DEL SUBMENU DE COMPARTIR
// ══════════════════════════════════════════════════════
var _scUrlActual = '';
var _scNombreActual = '';
var _scImagenActual = '';

function abrirSubmenuCompartir(url, nombre, imagen, esVelas) {
    _scUrlActual = url;
    _scNombreActual = nombre || 'Producto';
    _scImagenActual = imagen || '';
    var linkEl = document.getElementById('scLinkTexto');
    if (linkEl) linkEl.textContent = url;

    // ── Productos del grupo "Velas": ocultar las opciones normales de
    //    compartir y mostrar únicamente el botón hacia Velas Kukúmita. ──
    var zonaLink  = document.querySelector('#submenuCompartir .sc-link-zona');
    var separador = document.querySelector('#submenuCompartir .sc-separador');
    var redes     = document.querySelector('#submenuCompartir .sc-redes');
    var zonaVelas = document.getElementById('scVelasZona');
    var mostrarSoloVelas = !!esVelas;

    if (zonaLink)  zonaLink.style.display  = mostrarSoloVelas ? 'none' : '';
    if (separador) separador.style.display = mostrarSoloVelas ? 'none' : '';
    if (redes)     redes.style.display     = mostrarSoloVelas ? 'none' : '';
    if (zonaVelas) zonaVelas.style.display = mostrarSoloVelas ? 'flex' : 'none';

    document.getElementById('submenuCompartir').classList.add('abierto');
    document.body.style.overflow = 'hidden';
}

function cerrarSubmenuCompartir() {
    document.getElementById('submenuCompartir').classList.remove('abierto');
    document.body.style.overflow = '';
}

function copiarLinkProducto() {
    // Usar la URL del Worker (si está configurado) para que al pegar en Facebook
    // se muestre la imagen del producto en lugar de la imagen genérica del sitio.
    var urlACopiar = (typeof _urlOG === 'function') ? _urlOG(_scUrlActual) : _scUrlActual;
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(urlACopiar).then(function() {
            mostrarToast('✅ ¡Link copiado al portapapeles!');
        }).catch(function() {
            _copiarFallback(urlACopiar);
        });
    } else {
        _copiarFallback(urlACopiar);
    }
}

function _copiarFallback(texto) {
    var ta = document.createElement('textarea');
    ta.value = texto;
    ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); mostrarToast('✅ ¡Link copiado!'); } catch(e) {}
    document.body.removeChild(ta);
}

// ── Helper: devuelve la URL del Cloudflare Worker si está configurado,
//    o la URL normal de la página en caso contrario.
//    El worker sirve las meta tags OG correctas para que Facebook
//    muestre la imagen del producto al pegar el link.
function _urlOG(urlPaginaReal) {
    if (!OG_WORKER_URL || !OG_WORKER_URL.trim()) return urlPaginaReal;
    try {
        var urlObj = new URL(urlPaginaReal);
        var producto = urlObj.searchParams.get('producto');
        if (!producto && urlObj.hash) {
            var m = urlObj.hash.match(/[?&]producto=([^&]+)/);
            if (m) producto = decodeURIComponent(m[1]);
        }
        if (!producto) return urlPaginaReal;
        return OG_WORKER_URL.replace(/\/$/, '') + '/?producto=' + encodeURIComponent(producto);
    } catch(e) {
        return urlPaginaReal;
    }
}

// ── Intenta compartir TEXTO + IMAGEN real usando el menú nativo del celular
//    (Web Share API). Si no es posible (computadora, navegador sin soporte,
//    el usuario cancela, etc.), cae automáticamente al método clásico de
//    abrir un chat de WhatsApp con el número indicado (solo texto).
//    numeroWhatsApp: opcional, ej. '524431322032'. Si se omite, usa wa.me/?text=
async function compartirConImagenOFallback(textoPlano, imagenUrl, numeroWhatsApp) {
    const abrirWaMeFallback = () => {
        const texto = encodeURIComponent(textoPlano);
        const base = numeroWhatsApp ? ('https://wa.me/' + numeroWhatsApp) : 'https://wa.me/';
        window.open(base + '?text=' + texto, '_blank');
    };

    // Solo intentamos Web Share con archivo si: hay navigator.share,
    // hay navigator.canShare, y tenemos una URL de imagen.
    const puedeIntentarShare = !!(navigator.share && navigator.canShare && imagenUrl);

    if (!puedeIntentarShare) {
        abrirWaMeFallback();
        return;
    }

    try {
        // Descargar la imagen y convertirla en un File para poder adjuntarla.
        const respuesta = await fetch(imagenUrl, { mode: 'cors' });
        if (!respuesta.ok) throw new Error('No se pudo descargar la imagen');
        const blob = await respuesta.blob();
        const extension = (imagenUrl.split('.').pop() || 'jpg').split(/[?#]/)[0].toLowerCase();
        const tipoMime = blob.type || ('image/' + (extension === 'jpg' ? 'jpeg' : extension));
        const archivo = new File([blob], 'producto.' + extension, { type: tipoMime });

        const dataParaCompartir = { text: textoPlano, files: [archivo] };

        if (!navigator.canShare(dataParaCompartir)) {
            // Este navegador no soporta compartir archivos de este tipo.
            abrirWaMeFallback();
            return;
        }

        await navigator.share(dataParaCompartir);
        // Si el usuario cancela el menú nativo, navigator.share lanza un
        // AbortError, lo cual cae al catch — y AHÍ decidimos no forzar el
        // fallback, porque cancelar fue una decisión consciente del usuario.
    } catch (err) {
        if (err && err.name === 'AbortError') {
            // El usuario cerró el menú de compartir a propósito. No hacemos nada más.
            return;
        }
        // Cualquier otro error (CORS al descargar la imagen, navegador raro, etc.)
        // recurrimos al método clásico para no dejar al usuario sin poder enviar el mensaje.
        abrirWaMeFallback();
    }
}

function compartirEnWhatsApp() {
    // Usamos la URL del Worker (si está configurado) para que, en caso de
    // recurrir al método clásico (computadora o sin soporte), WhatsApp
    // lea las meta tags OG y muestre la imagen del producto en la vista previa.
    var urlParaWhatsApp = _urlOG(_scUrlActual);
    var textoPlano = '🕯️ Mira este producto de Yesos Fer Kukúmita: ' + _scNombreActual + '\n' + urlParaWhatsApp;
    // En celular, intenta adjuntar la imagen real vía el menú nativo de compartir.
    // Si no es posible, cae automáticamente a wa.me con el texto (incluye el link,
    // que sigue mostrando la imagen como vista previa del link).
    compartirConImagenOFallback(textoPlano, _scImagenActual, null);
}

function compartirEnFacebook() {
    // Usamos la URL del worker (si está configurado) para que Facebook
    // lea las meta tags OG y muestre la imagen del producto.
    var urlParaFB = encodeURIComponent(_urlOG(_scUrlActual));
    window.open('https://www.facebook.com/sharer/sharer.php?u=' + urlParaFB, '_blank', 'width=600,height=400');
}

function compartirEnInstagram() {
    // Instagram no tiene share URL directa, copiamos el link
    copiarLinkProducto();
    mostrarToast('📸 Link copiado — pégalo en tu historia de Instagram');
}

// Cerrar al hacer clic en el fondo
_ready(function() {
    var _sc = document.getElementById('submenuCompartir');
    if (_sc) _sc.addEventListener('click', function(e) { if (e.target === this) cerrarSubmenuCompartir(); });
});

// ══════════════════════════════════════════════════════════════════════
// FIRESTORE — cupones y favoritos vinculados al usuario Google
// Reglas necesarias en Firebase Console (Firestore Rules):
//
//   rules_version = '2';
//   service cloud.firestore {
//     match /databases/{database}/documents {
//       match /productos/{document} {
//         allow read: if true;
//         allow write: if false;
//       }
//       // Cada usuario solo lee y escribe su propio perfil
//       match /usuarios/{userId}/{document=**} {
//         allow read, write: if request.auth != null && request.auth.uid == userId;
//       }
//     }
//   }
//
// ══════════════════════════════════════════════════════════════════════

var _db = null;

_ready(function() {
    try {
        if (typeof firebase !== 'undefined' && firebase.firestore) {
            _db = firebase.firestore();
        }
    } catch(e) { console.warn('Firestore no disponible:', e); }
});

function _guardarCuponFirestore(codigo, cupDef, fechaObtenido) {
    if (!_db) return;
    try {
        var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
        if (!user) return;
        _db.collection('usuarios').doc(user.uid)
           .collection('cupones').doc(codigo.toUpperCase())
           .set({
               codigo:        codigo.toUpperCase(),
               descuento:     cupDef.descuento,
               tipo:          cupDef.tipo,
               descripcion:   cupDef.descripcion,
               origen:        cupDef.origen || 'desconocido',
               fechaObtenido: fechaObtenido || new Date().toISOString(),
               usado:         false
           }, { merge: true });
    } catch(e) { console.warn('Error guardando cupón:', e); }
}

function _cargarCuponesFirestore(uid) {
    if (!_db || !uid) return;
    _db.collection('usuarios').doc(uid).collection('cupones').get()
       .then(function(snap) {
           snap.forEach(function(doc) {
               var d = doc.data();
               if (d.usado) {
                   // Agregar al historial de usados si no está ya
                   var yaEsta = _cuponesUsados.some(function(c){ return c.codigo === d.codigo; });
                   if (!yaEsta) {
                       _cuponesUsados.push({
                           codigo:        d.codigo,
                           descuento:     d.descuento,
                           tipo:          d.tipo,
                           descripcion:   d.descripcion,
                           origen:        d.origen,
                           fechaObtenido: d.fechaObtenido,
                           fechaUsado:    d.usadoEn || ''
                       });
                       _guardarHistorialUsados();
                   }
               } else {
                   // Agregar a activos si no está ya
                   var yaEstaA = _cuponesAplicados.some(function(c){ return c.codigo === d.codigo; });
                   if (!yaEstaA) {
                       _cuponesAplicados.push({
                           codigo:        d.codigo,
                           descuento:     d.descuento,
                           tipo:          d.tipo,
                           descripcion:   d.descripcion,
                           origen:        d.origen,
                           fechaObtenido: d.fechaObtenido
                       });
                   }
               }
           });
           renderizarCarrito();
       })
       .catch(function(e){ console.warn('Error cargando cupones Firestore:', e); });
}

function _cargarFavoritosFirestore(uid) {
    if (!_db || !uid) return;
    _db.collection('usuarios').doc(uid).get().then(function(doc) {
        if (doc.exists) {
            var d = doc.data();
            if (d.favoritos && Array.isArray(d.favoritos)) {
                var localFavs = [];
                try { localFavs = JSON.parse(localStorage.getItem('velas-favoritos') || '[]'); } catch(e) {}
                var merged = Array.from(new Set(localFavs.concat(d.favoritos)));
                localStorage.setItem('velas-favoritos', JSON.stringify(merged));
                if (typeof syncBotonesLike === 'function') syncBotonesLike();
            }
        }
    }).catch(function(){});
}

// Hook al onAuthStateChanged existente: cargar datos cuando el usuario inicia sesión
(function() {
    _ready(function() {
        var _intentos = 0;
        var _esperar = setInterval(function() {
            _intentos++;
            if (typeof auth !== 'undefined' && auth.onAuthStateChanged) {
                clearInterval(_esperar);
                auth.onAuthStateChanged(function(user) {
                    if (user) {
                        setTimeout(function() {
                            _cargarCuponesFirestore(user.uid);
                            _cargarFavoritosFirestore(user.uid);
                        }, 600);
                    }
                });
            }
            if (_intentos > 40) clearInterval(_esperar);
        }, 250);
    });
})();


// ══════════════════════════════════════════════════════════════════════
// WHATSAPP CARRITO — incluir cupones en el mensaje
// ══════════════════════════════════════════════════════════════════════
(function() {
    var _origWA = window.pedirCotizacionWA;
    window.pedirCotizacionWA = function() {
        if (carrito.length === 0) { mostrarToast('Tu carrito está vacío'); return; }

        var ahora = Date.now();
        if (typeof _cotizacionUltimoEnvio !== 'undefined' && typeof _cotizacionCooldown !== 'undefined') {
            if (ahora - _cotizacionUltimoEnvio < _cotizacionCooldown) {
                var segs = Math.ceil((_cotizacionCooldown - (ahora - _cotizacionUltimoEnvio)) / 1000);
                mostrarToast('⏳ Espera ' + segs + ' segundos antes de volver a enviar');
                return;
            }
            _cotizacionUltimoEnvio = ahora;
        }

        var baseUrl     = window.location.origin + window.location.pathname;
        var params      = carrito.map(function(i){ return 'p='+encodeURIComponent(i.nombre)+'&q='+i.cantidad+'&pr='+i.precio; }).join('&');
        var linkCarrito = baseUrl + '?' + params + '#carrito';
        var total       = carrito.reduce(function(s,i){ return s+(i.precio||0)*i.cantidad; }, 0);
        var descuento   = (typeof calcularDescuentoCupones==='function') ? calcularDescuentoCupones(carrito) : 0;

        var lineas = ['Hola, me gustaría pedir una cotización de los siguientes productos de Yesos Fer Kukúmita:\n'];
        carrito.forEach(function(item, i) {
            lineas.push((i+1)+'. *'+item.nombre+'*');
            lineas.push('   Cantidad: '+item.cantidad+' piezas');
            if (item.precio) lineas.push('   Precio unitario: $'+item.precio+' MXN');
            if (item.precio) lineas.push('   Subtotal: $'+(item.precio*item.cantidad).toFixed(0)+' MXN');
        });
        if (total > 0) lineas.push('\n*Total estimado: $'+total.toFixed(0)+' MXN*');

        if (_cuponesAplicados && _cuponesAplicados.length > 0) {
            lineas.push('\n🎟️ *Cupones aplicados:*');
            _cuponesAplicados.forEach(function(c) {
                var prod = (c.productoIdx!==undefined && carrito[c.productoIdx]) ? ' (en "'+carrito[c.productoIdx].nombre+'")' : '';
                lineas.push('   • '+c.codigo+' — '+c.descuento+(c.tipo==='porcentaje'?'%':' MXN')+prod);
            });
            if (descuento > 0) lineas.push('   _Ahorro: $'+descuento.toFixed(0)+' MXN_');
            var conDesc = Math.max(0, total - descuento);
            if (conDesc > 0) lineas.push('*Total con descuento: $'+conDesc.toFixed(0)+' MXN*');
        }
        lineas.push('\n🔗 Ver mi selección: '+linkCarrito);

        var mensaje = lineas.join('\n');
        var btn = document.getElementById('btnPedirCotizacion');
        if (btn) { btn.disabled=true; btn.textContent='⏳ Enviando...'; }
        setTimeout(function() {
            window.open('https://wa.me/524431322032?text='+encodeURIComponent(mensaje), '_blank');
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg> Pedir Cotización por WhatsApp';
            }
        }, 800);
    };
})();

// ══════════════════════════════════════════════════════════════════
// FILTRO RÁPIDO POR EVENTO (carrusel "Busca por Evento")
// ══════════════════════════════════════════════════════════════════
(function() {
    // Normaliza slugs: quita acentos, espacios→guion, todo minúsculas
    function _normSlug(s) {
        return (s || '').toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, '-')
            .replace(/[^a-z0-9-]/g, '');
    }

    window.filtrarPorEventoCarrusel = function(btnPulsado, evento) {
        // Marcar botón activo
        document.querySelectorAll('.btn-evento-carrusel').forEach(function(b) {
            b.classList.remove('activo-evento');
        });
        btnPulsado.classList.add('activo-evento');

        // Activar modo "Mostrar Todo" para que todas las cards sean candidatas
        if (typeof window.cambiarModoVelas === 'function') {
            window.cambiarModoVelas('mostrar_todo');
        }

        if (evento === 'todos') {
            // Sin filtro de evento adicional — el modo mostrar_todo ya muestra todo
            return;
        }

        // Pequeño retardo para que cambiarModoVelas termine de mostrar las cards
        setTimeout(function() {
            var slugFiltro = _normSlug(evento);
            var cards = document.querySelectorAll('#gridProductos .card-dinamica');
            var hay = false;
            cards.forEach(function(card) {
                var dataEvento = (card.getAttribute('data-evento') || '').toLowerCase();
                // data-evento puede ser multi-valor separado por espacios
                var slugs = dataEvento.split(/\s+/).map(_normSlug).filter(Boolean);
                var coincide = slugs.includes(slugFiltro);
                card.classList.toggle('oculto', !coincide);
                card.classList.remove('paginacion-oculto');
                if (coincide) hay = true;
            });

            // Actualizar paginación
            if (typeof window.actualizarPaginacion === 'function') {
                window.actualizarPaginacion();
            }
        }, 60);
    };

    // Ocultar/mostrar gradientes y botones según posición del scroll
    window.actualizarGradienteEvento = function(el) {
        var gradR = document.getElementById('eventoScrollGradient');
        var gradL = document.getElementById('eventoScrollGradientL');
        var btnPrev = document.getElementById('btnEventoPrev');
        var btnNext = document.getElementById('btnEventoNext');
        var maxScroll = el.scrollWidth - el.clientWidth;
        var atEnd   = el.scrollLeft >= maxScroll - 8;
        var atStart = el.scrollLeft <= 8;
        if (gradR) gradR.style.opacity  = atEnd   ? '0' : '1';
        if (gradL) gradL.style.opacity  = atStart ? '0' : '1';
        if (btnPrev) btnPrev.style.opacity = atStart ? '0.35' : '1';
        if (btnNext) btnNext.style.opacity = atEnd   ? '0.35' : '1';
    };

    window.scrollEventos = function(dir) {
        var el = document.getElementById('eventoCarrusel');
        if (!el) return;
        el.scrollBy({ left: dir * 220, behavior: 'smooth' });
    };

    // Limpiar filtro de evento cuando el usuario cambia de tab manualmente
    _ready(function() {
        document.querySelectorAll('.btn-modo-velas').forEach(function(btn) {
            btn.addEventListener('click', function() {
                document.querySelectorAll('.btn-evento-carrusel').forEach(function(b) {
                    b.classList.remove('activo-evento');
                });
            });
        });
    });
})();

// ══════════════════════════════════════════════════════════════════
(function() {
    var _modoGuardado = null;
    var _precioExactoGuardado = null;
    var _precioArreglosGuardado = null;

    window.busquedaGlobal = function(valor) {
        var query = (valor || '').trim().toLowerCase();
        var btnLimpiar  = document.getElementById('btnLimpiarGlobal');
        var infoEl      = document.getElementById('resultadosGlobalInfo');
        if (btnLimpiar) btnLimpiar.style.display = query ? 'block' : 'none';

        if (!query) {
            limpiarBusquedaGlobal();
            return;
        }

        // Marcar modo búsqueda global activo
        document.body.classList.add('busqueda-global-activa');

        // Mostrar TODAS las cards que coincidan con el nombre, sin importar tipo ni precio
        var cards = document.querySelectorAll('#gridProductos .card-dinamica');
        var total = 0;
        cards.forEach(function(card) {
            var nombre = (card.getAttribute('data-nombre') || '');
            var match  = coincideNombre(nombre, query, card);
            card.classList.toggle('oculto', !match);
            card.classList.remove('paginacion-oculto');
            if (match) total++;
        });

        // Info de resultados
        if (infoEl) {
            infoEl.style.display = 'block';
            infoEl.textContent = total > 0
                ? total + ' resultado' + (total !== 1 ? 's' : '') + ' para "' + valor.trim() + '"'
                : 'Sin resultados para "' + valor.trim() + '"';
        }

        // Actualizar paginación con resultados globales
        if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();
    };

    window.limpiarBusquedaGlobal = function() {
        var input    = document.getElementById('inputBusquedaGlobal');
        var btnLimpiar = document.getElementById('btnLimpiarGlobal');
        var infoEl   = document.getElementById('resultadosGlobalInfo');
        if (input) input.value = '';
        if (btnLimpiar) btnLimpiar.style.display = 'none';
        if (infoEl) infoEl.style.display = 'none';
        document.body.classList.remove('busqueda-global-activa');

        // Restaurar el modo activo actual para que sus filtros vuelvan a aplicar
        var btnActivo = document.querySelector('.btn-modo-velas.activo');
        if (btnActivo) {
            var modos = {
                'btnModoTodosProductos':  'mostrar_todo',
                'btnModoArreglos':        'arreglos',
                'btnModoPaquetes':        'paquetes',
                'btnModoEtiquetas':       'etiquetas'
            };
            var modo = modos[btnActivo.id] || 'mostrar_todo';
            if (typeof window.cambiarModoVelas === 'function') window.cambiarModoVelas(modo);
        } else {
            // Fallback: mostrar todo
            if (typeof window.cambiarModoVelas === 'function') window.cambiarModoVelas('mostrar_todo');
        }
    };

    // Limpiar búsqueda global cuando el usuario cambia de tab
    _ready(function() {
        var tabBtns = document.querySelectorAll('.btn-modo-velas');
        tabBtns.forEach(function(btn) {
            btn.addEventListener('click', function() {
                var input = document.getElementById('inputBusquedaGlobal');
                if (input && input.value.trim()) {
                    input.value = '';
                    document.getElementById('btnLimpiarGlobal').style.display = 'none';
                    var infoEl = document.getElementById('resultadosGlobalInfo');
                    if (infoEl) infoEl.style.display = 'none';
                    document.body.classList.remove('busqueda-global-activa');
                }
            });
        });

        // Enter en la barra también ejecuta búsqueda
        var input = document.getElementById('inputBusquedaGlobal');
        if (input) {
            input.addEventListener('keydown', function(e) {
                if (e.key === 'Escape') limpiarBusquedaGlobal();
            });
        }
    });
})();

// ══════════════════════════════════════════════════════════════════
// FILTROS DINÁMICOS: botones de "Busca por Evento" y "Filtrar por Forma" para las
// etiquetas NUEVAS. Se crea un botón por cada evento/forma que algún producto use y que
// no tenga ya botón fijo. El nombre bonito sale de las pestañas "EventosPersonalizados" y
// "FormasPersonalizadas" (públicas por gviz); si no se pueden leer, se deduce del valor.
// ══════════════════════════════════════════════════════════════════
var _nombresExtraPromesa = null;

function _leerNombresExtra() {
    if (_nombresExtraPromesa) return _nombresExtraPromesa;
    var leer = function(pestana) {
        var url = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/gviz/tq?tqx=out:csv&sheet=' + encodeURIComponent(pestana);
        return fetch(url).then(function(r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
            .then(function(t) {
                var filas = parsearCSV(t), mapa = {};
                // Si la pestaña no existe, gviz devuelve la primera hoja: se ignora si no trae el encabezado esperado
                if (!filas.length || String(filas[0][0] || '').trim().toLowerCase() !== 'valor') return mapa;
                for (var i = 1; i < filas.length; i++) {
                    var v = String(filas[i][0] || '').trim().toLowerCase(), n = String(filas[i][1] || '').trim();
                    if (v && n) mapa[v] = n;
                }
                return mapa;
            }).catch(function() { return {}; });
    };
    _nombresExtraPromesa = Promise.all([leer('EventosPersonalizados'), leer('FormasPersonalizadas')])
        .then(function(m) { return { eventos: m[0], formas: m[1] }; });
    return _nombresExtraPromesa;
}

function _construirFiltrosDinamicos() {
    var contEvento = document.getElementById('eventoCarrusel');
    var panelForma = document.getElementById('panelFormaCarrusel');
    var contForma = panelForma ? panelForma.querySelector('.btn-forma-carrusel') : null;
    contForma = contForma ? contForma.parentNode : null;
    if (!contEvento && !contForma) return;

    var eventosUsados = [], formasUsadas = [];
    (listaProductos || []).forEach(function(p) {
        String(p.eventos || '').split(/\s+/).forEach(function(v) {
            v = _slugEvento(v);
            if (v && v !== 'religioso' && eventosUsados.indexOf(v) === -1) eventosUsados.push(v);
        });
        String(p.forma || '').split('|').forEach(function(k) {
            if (k && formasUsadas.indexOf(k) === -1) formasUsadas.push(k);
        });
    });

    _leerNombresExtra().then(function(nombres) {
        if (contEvento) {
            contEvento.querySelectorAll('.btn-filtro-dinamico').forEach(function(b) { b.remove(); });
            var fijosEv = [];
            contEvento.querySelectorAll('[data-evento]').forEach(function(b) { fijosEv.push(_slugEvento(b.getAttribute('data-evento'))); });
            eventosUsados.forEach(function(slug) {
                if (fijosEv.indexOf(slug) !== -1) return;
                var b = document.createElement('button');
                b.className = 'btn-evento-carrusel btn-filtro-dinamico';
                b.setAttribute('data-evento', slug);
                b.textContent = '🎉 ' + (nombres.eventos[slug] || _nombreDesdeValor(slug));
                b.onclick = function() { filtrarPorEventoCarrusel(b, slug); };
                contEvento.appendChild(b);
            });
            if (typeof actualizarGradienteEvento === 'function') actualizarGradienteEvento(contEvento);
        }
        if (contForma) {
            contForma.querySelectorAll('.btn-filtro-dinamico').forEach(function(b) { b.remove(); });
            var fijasFo = [];
            contForma.querySelectorAll('[data-forma]').forEach(function(b) { fijasFo.push(b.getAttribute('data-forma')); });
            // nombres.formas viene indexado por el valor guardado ("porta jabones"); se busca por clave canónica
            var nombrePorClave = {};
            Object.keys(nombres.formas).forEach(function(v) { nombrePorClave[_formaCanonica(v)] = nombres.formas[v]; });
            formasUsadas.forEach(function(clave) {
                if (fijasFo.indexOf(clave) !== -1) return;
                var b = document.createElement('button');
                b.className = 'btn-evento-carrusel btn-forma-carrusel btn-filtro-dinamico';
                b.setAttribute('data-forma', clave);
                b.textContent = '🧩 ' + (nombrePorClave[clave] || _nombreDesdeValor(clave));
                b.onclick = function() { seleccionarFormaCarrusel(b, clave); };
                contForma.appendChild(b);
            });
        }
    });
}
document.addEventListener('catalogoCargado', _construirFiltrosDinamicos);

// ══════════════════════════════════════════════════════════════════
// PANEL BUSCA POR EVENTO — colapsar / expandir
// ══════════════════════════════════════════════════════════════════
window.togglePanelEventos = function() {
    var panel = document.getElementById('panelEventoCarrusel');
    var icono = document.getElementById('iconToggleEventos');
    if (!panel) return;
    var visible = panel.style.display !== 'none';
    panel.style.display = visible ? 'none' : 'block';
    if (icono) icono.textContent = visible ? '▼' : '▲';
};

window.togglePanelFormas = function() {
    var panel = document.getElementById('panelFormaCarrusel');
    var icono = document.getElementById('iconToggleFormas');
    if (!panel) return;
    var visible = panel.style.display !== 'none';
    panel.style.display = visible ? 'none' : 'block';
    if (icono) icono.textContent = visible ? '▼' : '▲';
};

// Filtro de forma global usando las Etiquetas de forma (data-forma, columna M)
var formaCarruselActiva = 'todos';

window.seleccionarFormaCarrusel = function(btn, forma) {
    formaCarruselActiva = forma;
    // Marcar activo
    document.querySelectorAll('.btn-forma-carrusel').forEach(function(b) {
        b.classList.remove('activo-evento');
        b.style.background = '';
        b.style.color = '';
        b.style.borderColor = '';
    });
    btn.classList.add('activo-evento');
    if (forma === 'todos') {
        btn.style.background = '#1a1a1a';
        btn.style.color = '#fff';
        btn.style.borderColor = '#1a1a1a';
    }
    // Aplicar filtro a todas las cards visibles
    aplicarFiltroFormaCarrusel();
};

function aplicarFiltroFormaCarrusel() {
    document.querySelectorAll('.card-dinamica').forEach(function(card) {
        if (formaCarruselActiva === 'todos') {
            card.classList.remove('oculto-forma-carrusel');
        } else {
            // data-forma trae las formas del producto separadas por | (columna M)
            var coincide = (card.getAttribute('data-forma') || '').split('|').indexOf(formaCarruselActiva) !== -1;
            card.classList.toggle('oculto-forma-carrusel', !coincide);
        }
    });
    // Limpiar hash de página para que actualizarPaginacion arranque siempre desde la 1
    if (window.history && window.history.replaceState) {
        var hashLimpio = (window.location.hash || '').replace(/#?pagina=\d+/, '').replace(/^#?&/, '').replace(/^#/, '');
        window.history.replaceState(null, '', hashLimpio ? '#' + hashLimpio : window.location.pathname);
    }
    if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();
}



// ══════════════════════════════════════════════════════════════════
// _reordenarBuscadorArreglos eliminada — el orden se mantiene directamente en cambiarModoVelas.

// ══════════════════════════════════════════════════════════════════
// AVISO DE PRIVACIDAD Y COOKIES
// ══════════════════════════════════════════════════════════════════

var _COOKIE_KEY = 'yesosfer-cookies-aceptadas';

/**
 * Inicializa la barra de cookies al cargar la página.
 * Si el usuario ya aceptó antes, la oculta de inmediato sin animación.
 */
function _initBarraCookies() {
    var barra = document.getElementById('barraCookies');
    if (!barra) return;
    if (localStorage.getItem(_COOKIE_KEY) === '1') {
        barra.classList.add('oculta');
    }
    // Desplaza hacia abajo el botón del drawer para que no quede tapado
    _ajustarOffsetDrawer();
}

/**
 * El usuario presionó "Aceptar" — guarda en localStorage y oculta la barra.
 */
function aceptarCookies() {
    localStorage.setItem(_COOKIE_KEY, '1');
    var barra = document.getElementById('barraCookies');
    if (barra) barra.classList.add('oculta');
}

/**
 * Abre la pantalla de aviso de privacidad (desliza desde la derecha).
 */
function abrirPantallaPrivacidad() {
    var pantalla = document.getElementById('pantallaPrivacidad');
    if (!pantalla) return;
    // Mostrar primero (quita el display:none), luego en el siguiente frame agregar la clase
    // para que la transición CSS se ejecute correctamente
    pantalla.style.display = 'flex';
    requestAnimationFrame(function() {
        requestAnimationFrame(function() {
            pantalla.classList.add('abierta');
        });
    });
    history.pushState({ kukumitaModal: 'privacidad' }, '');
}

/**
 * Cierra la pantalla de aviso de privacidad.
 */
function cerrarPantallaPrivacidad() {
    var pantalla = document.getElementById('pantallaPrivacidad');
    if (!pantalla) return;
    pantalla.classList.remove('abierta');
    // Esperar a que termine la transición (280ms) antes de volver a ocultar
    setTimeout(function() {
        if (!pantalla.classList.contains('abierta')) {
            pantalla.style.display = 'none';
        }
    }, 300);
}

/**
 * Ajusta el top del btn-abrir-drawer para que no quede debajo de la barra de cookies
 * cuando esta está visible. En móvil la barra mide ~38px, en desktop ~32px.
 */
function _ajustarOffsetDrawer() {
    var barra   = document.getElementById('barraCookies');
    var btnMenu = document.querySelector('.btn-abrir-drawer');
    if (!barra || !btnMenu) return;
    if (barra.classList.contains('oculta')) {
        btnMenu.style.top = '';   // valor CSS por defecto
    } else {
        var altoBarra = barra.offsetHeight || 38;
        btnMenu.style.top = (altoBarra + 8) + 'px';
    }
}

// Conectar cierre con el botón Atrás del navegador/móvil
(function _patchPopstatePrivacidad() {
    var _popOriginal = window.onpopstate;
    window.addEventListener('popstate', function(e) {
        // Si la pantalla de privacidad está abierta, cerrarla primero
        var pantalla = document.getElementById('pantallaPrivacidad');
        if (pantalla && pantalla.classList.contains('abierta')) {
            pantalla.classList.remove('abierta');
            setTimeout(function() {
                if (!pantalla.classList.contains('abierta')) {
                    pantalla.style.display = 'none';
                }
            }, 300);
        }
    });
})();

// Inicializar barra de cookies cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', _initBarraCookies);


// ══════════════════════════════════════════════════════════════════
// CATÁLOGO COMO EN VELAS: botón «Buscar productos», panel «Filtros de productos» y búsqueda con retardo
// ══════════════════════════════════════════════════════════════════
(function() {
    var _tBusquedaGlobal = null;
    window.busquedaGlobalDebounce = function(valor) {
        var btnLimpiar = document.getElementById('btnLimpiarGlobal');
        if (btnLimpiar) btnLimpiar.style.display = (valor || '').trim() ? 'block' : 'none';
        clearTimeout(_tBusquedaGlobal);
        _tBusquedaGlobal = setTimeout(function() { window.busquedaGlobal(valor); }, 300);
    };
    var _limpiarOriginal = window.limpiarBusquedaGlobal;
    window.limpiarBusquedaGlobal = function() {
        clearTimeout(_tBusquedaGlobal);
        if (typeof _limpiarOriginal === 'function') return _limpiarOriginal.apply(this, arguments);
    };
    // Botón «Buscar productos»: lleva a la barra de búsqueda y deja el cursor listo para escribir
    window.irABuscadorCatalogo = function() {
        var zona = document.getElementById('zonaBuscadorCatalogo');
        var input = document.getElementById('inputBusquedaGlobal');
        if (!zona || !input) return;
        zona.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(function() { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }, 350);
    };
    // Botón «Filtros de productos»: abre / cierra el panel con Evento y Forma
    window.togglePanelFiltrosProductos = function() {
        var panel = document.getElementById('panelFiltrosProductos');
        var btn   = document.getElementById('btnModoFiltros');
        if (!panel) return;
        var visible = panel.style.display !== 'none';
        panel.style.display = visible ? 'none' : 'block';
        if (btn) btn.classList.toggle('abierto', !visible);
    };
})();
