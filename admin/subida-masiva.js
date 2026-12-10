// PROYECTO: Yesos Fer Kukúmita · Ruta: admin/subida-masiva.js (carpeta admin del repo). Se carga DESPUÉS de app.js.
// «Subir lote de Fer» + «Subir lote de Polo»: cada lote trae su propia imagen (con su fondo, su texto y el nombre de la empresa).
// Se editan los productos UNO POR UNO en el formulario de «Agregar producto» (se recorre el lote de Fer). Para cada producto se ven a la vez,
// en la zona de imagen del formulario, la imagen de Fer y la de Polo, cada una con su botón «Cambiar imagen»; Polo se empareja sola por el nombre
// del archivo (sugerida) y tú confirmas o cambias cualquiera de las dos (la de Polo también con ◀ ▶).
// Al guardar: la imagen de Fer va al imgbb de Fer y la elegida de Polo al imgbb de Polo (por el enlace Fer → Polo que ya existe), con los MISMOS datos.
// Si solo subes el lote de Fer, puedes mandar esa misma imagen a Polo con la casilla «Publicar también en Polo».
// COLA: con «Juntar en cola» (activado por defecto) el botón Continuar NO publica: guarda el producto en una cola en memoria y pasa al siguiente.
// Cuando hay 10 (o 20) en cola, «Publicar 10» / «Publicar 20» los publica uno tras otro en segundo plano mientras sigues editando. «Saltar» no cuenta para la cola.
// Las imágenes ya guardadas se anotan en este navegador (por nombre de archivo): si recargas y eliges las mismas carpetas, se omiten.
(function () {
    'use strict';

    var MAX_LOTE = 600;
    var MAX_COLA = 100;         // máximo de productos esperando publicarse
    var RONDAS_AUTO = 2;        // reintentos automáticos al final de cada tanda (con una pausa antes de cada uno)
    var K_FER = 'fer_lote_guardadas_v1';       // imágenes de Fer ya guardadas
    var K_POLO = 'fer_lote_polo_usadas_v1';    // imágenes de Polo ya usadas

    var cola = [], pos = 0, activo = false, guardadasEnLote = 0;
    var instantanea = null;
    var poloDisp = [];          // imágenes de Polo que aún NO se usan (ordenadas por nombre)
    var poloCargado = false;    // ¿se subió un lote de Polo?
    var poloSel = null, poloData = '', poloSugerida = false;
    var avisosFin = [];         // productos que no quedaron en las dos páginas
    var urlsPanel = [];
    var pendientes = [];        // productos listos esperando «Publicar 10/20»: { datos, fer, polo }
    var fallidos = [];          // productos que no se pudieron publicar (se pueden reintentar)
    var publicando = false, progreso = { hechos: 0, total: 0, etapa: '' };
    var finCola = false;        // ya se revisaron todas las imágenes del lote; solo falta publicar lo que queda en cola

    function $(id) { return document.getElementById(id); }
    function guardando() { var b = $('btnGuardarProducto'); return !!(b && b.dataset && b.dataset.guardando); }
    function avisar(t, ms) { if (typeof mostrarToast === 'function') mostrarToast(t, ms || 4000); }
    function leer(k) { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } }
    function anotar(k, nombre) { try { var l = leer(k); if (l.indexOf(nombre) === -1) { l.push(nombre); localStorage.setItem(k, JSON.stringify(l)); } } catch (e) { } }
    function esImagen(f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|heic)$/i.test(f.name); }
    function ordenar(a) { return a.sort(function (x, y) { return x.name.localeCompare(y.name, 'es', { numeric: true, sensitivity: 'base' }); }); }

    function nombreSugerido(archivo) {
        var n = (archivo.name || '').replace(/\.[^.]+$/, '').replace(/[_\-]+/g, ' ').replace(/\s*\(\d+\)\s*$/, '').replace(/\b(fer|polo|elba)\b/ig, '').replace(/\s+/g, ' ').trim();
        if (!n || /^(img|dsc|image|imagen|foto|photo|whatsapp|gemini|screenshot|captura|pxl|\d+)\b/i.test(n)) return '';
        return n.charAt(0).toUpperCase() + n.slice(1);
    }
    // Palabras del nombre de archivo (sin acentos ni el nombre de la empresa) para emparejar Fer con Polo
    function palabras(nombre) {
        return (nombre || '').replace(/\.[^.]+$/, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_\-]+/g, ' ')
            .replace(/\b(fer|polo|elba|yesos|kukumita|copy|copia)\b/g, ' ').split(/[^a-z0-9]+/).filter(function (p) { return p.length > 1; });
    }
    function parecido(a, b) {
        var A = palabras(a), B = palabras(b);
        if (!A.length || !B.length) return 0;
        var com = A.filter(function (p) { return B.indexOf(p) !== -1; }).length;
        return com / (A.length + B.length - com);
    }
    function mejorPolo(archivoFer) {
        var mejor = null, puntos = 0;
        poloDisp.forEach(function (f) { var s = parecido(archivoFer.name, f.name); if (s > puntos) { puntos = s; mejor = f; } });
        return puntos >= 0.34 ? mejor : null;
    }

    // ── Lo que se conserva al pasar al siguiente (opcional) ──
    function tomarInstantanea() {
        var m = $('slMantener');
        if (!m || !m.checked) return null;
        var campos = {};
        ['inputPrecioOriginal', 'inputPrecioBazar', 'inputAltoProducto', 'inputAnchoProducto', 'inputExistenciaProducto', 'inputDescripcionProducto'].forEach(function (id) { var el = $(id); if (el) campos[id] = el.value; });
        var chips = Array.prototype.slice.call(document.querySelectorAll('#chipsEtiquetaPrincipal .sap-chip.activo, #chipsEtiquetaEvento .sap-chip.activo, #chipsEtiquetaForma .sap-chip.activo, #chipsTemaPrincipal .sap-chip.activo, #chipsTemaForma .sap-chip.activo'));
        return { campos: campos, chips: chips };
    }
    function aplicarInstantanea(s) {
        if (!s) return;
        Object.keys(s.campos).forEach(function (id) { var el = $(id); if (el) el.value = s.campos[id]; });
        s.chips.forEach(function (b) { b.classList.add('activo'); b.setAttribute('aria-pressed', 'true'); });
        try { _contarAcordeonEtiquetas(); } catch (e) { }
        try { _sincronizarPlegables(); } catch (e) { }
    }

    // ── Miniaturas del par Fer / Polo ──
    function limpiarUrls() { urlsPanel.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) { } }); urlsPanel = []; }
    function miniatura(imgId, archivo) {
        var img = $(imgId); if (!img) return;
        if (!archivo) { img.removeAttribute('src'); img.style.visibility = 'hidden'; return; }
        var u = URL.createObjectURL(archivo); urlsPanel.push(u); img.src = u; img.style.visibility = 'visible';
    }

    function pintar() {
        var elegir = $('slElegir'), panel = $('slPanel');
        if (!elegir || !panel) return;
        elegir.style.display = activo ? 'none' : '';
        panel.style.display = activo ? '' : 'none';
        $('slCuentaFer').textContent = cola.length ? cola.length + ' de Fer' : 'sin lote de Fer';
        $('slCuentaPolo').textContent = poloCargado ? poloDisp.length + ' de Polo por usar' : 'sin lote de Polo';
        var verCuentaPolo = $('slCuentaPoloPanel'); if (verCuentaPolo) verCuentaPolo.textContent = poloCargado ? poloDisp.length + ' imágenes de Polo por usar' : '';
        var arriba = $('slArriba'), sub = $('submenuAgregarProducto');
        if (arriba) arriba.style.display = activo ? '' : 'none';
        if (sub) sub.classList.toggle('sl-lote-activo', activo);   // mientras hay lote, el par Fer/Polo reemplaza a la vista previa de una sola imagen
        if (!activo) return;
        $('slContador').textContent = finCola ? ('Lote revisado: ' + cola.length + ' de ' + cola.length) : ('Producto ' + (pos + 1) + ' de ' + cola.length);
        $('slBarra').style.width = Math.round(((finCola ? cola.length : pos) / cola.length) * 100) + '%';
        $('slGuardadas').textContent = guardadasEnLote ? ('✅ ' + guardadasEnLote + ' publicados') : '';
        pintarCola();
        $('slNomFer').textContent = cola[pos] ? cola[pos].name : '';
        $('slNomPolo').textContent = poloSel ? poloSel.name : (poloCargado ? '— elige una imagen de Polo —' : '— sin lote de Polo —');
        $('slNotaPolo').textContent = poloSel ? (poloSugerida ? 'Sugerida por el nombre: confirma que es el mismo producto.' : 'Elegida por ti.') : (poloCargado ? '⚠️ Sin imagen de Polo, este producto se guardará solo en Fer.' : '');
        $('slPoloMisma').style.display = poloCargado ? 'none' : '';
        $('slCargarPolo').style.display = poloCargado ? 'none' : '';
        $('slParPolo').style.display = poloCargado ? '' : 'none';
        miniatura('slImgFer', cola[pos]);
        miniatura('slImgPolo', poloSel);
    }

    function metaDe(n) { return n <= 10 ? 10 : (n <= 20 ? 20 : 100); }
    function modoCola() { var c = $('slCola'); return !!(c && c.checked); }
    function textoBotonGuardar() {
        if (modoCola()) {
            if (pendientes.length >= MAX_COLA) return 'Cola llena: publica primero';
            var n = pendientes.length + 1, meta = metaDe(n), faltan = meta - n;
            return faltan > 0 ? 'Continuar · faltan ' + faltan + ' para ' + meta : 'Continuar · completas ' + meta;
        }
        return (pos >= cola.length - 1) ? 'Guardar y terminar' : 'Guardar y continuar';
    }
    function pintarCola() {
        var caja = $('slColaCaja'); if (!caja) return;
        var usa = modoCola();
        caja.style.display = usa || pendientes.length || fallidos.length || publicando ? '' : 'none';
        var n = pendientes.length, meta = metaDe(n);
        $('slColaTexto').textContent = '🗂️ En cola: ' + n + (n < meta ? ' · faltan ' + (meta - n) + ' para ' + meta : ' · listos para publicar');
        $('slColaBarra').style.width = Math.min(100, Math.round((n / meta) * 100)) + '%';
        var soloPolo = fallidos.filter(function (x) { return x.datos.estado && x.datos.estado.ferHecho; }).length, sinFer = fallidos.length - soloPolo;
        var est = '';
        if (publicando) est = '⏳ ' + (progreso.etapa || 'Publicando') + ': ' + Math.min(progreso.hechos + 1, progreso.total) + ' de ' + progreso.total + '… puedes seguir editando; no recargues la página.';
        else if (fallidos.length) est = '⚠️ Pendientes de revisar: ' + fallidos.length + ' (' + sinFer + ' sin guardar en Fer, ' + soloPolo + ' guardados en Fer pero sin Polo). Último motivo: ' + fallidos[fallidos.length - 1].error;
        else if (finCola && n) est = 'Ya revisaste todo el lote: publica lo que queda en cola.';
        $('slColaEstado').textContent = est;
        var b10 = $('slPub10'), b20 = $('slPub20'), b100 = $('slPub100'), bt = $('slPubTodos'), br = $('slReintentar');
        b10.disabled = publicando || n < 10; b20.disabled = publicando || n < 20; b100.disabled = publicando || n < 100;
        bt.style.display = (n > 0 && n !== 10 && n !== 20 && n !== 100) ? '' : 'none';
        bt.disabled = publicando; bt.textContent = '📤 Publicar los ' + n + ' en cola';
        br.style.display = fallidos.length ? '' : 'none'; br.disabled = publicando; br.textContent = '🔁 Reintentar los ' + fallidos.length + ' pendientes';
    }
    function refrescarBoton() { var b = $('btnGuardarProducto'); if (b && activo && !guardando() && !finCola) b.textContent = textoBotonGuardar(); }

    function marcarPolo() { if (typeof _fijarPublicarEnPolo === 'function') { var c = $('slPolo'); _fijarPublicarEnPolo(poloCargado ? !!poloSel : !!(c && c.checked)); } }

    // ── Imagen de Polo del producto actual ──
    async function seleccionarPolo(archivo, sugerida) {
        poloSel = archivo || null; poloSugerida = !!sugerida; poloData = '';
        marcarPolo(); pintar();
        if (!archivo) return;
        try {
            var r = await _leerImagenProducto(archivo, 1200, 0.92, 0);
            if (poloSel === archivo) poloData = r.full;
        } catch (e) { if (poloSel === archivo) { poloSel = null; poloData = ''; marcarPolo(); pintar(); } avisar('No se pudo leer «' + archivo.name + '». Elige otra imagen de Polo.', 6000); }
    }
    function pasoPolo(delta) {
        if (!poloDisp.length) { avisar('No quedan imágenes de Polo por usar.'); return; }
        var i = poloSel ? poloDisp.indexOf(poloSel) : -1;
        i = i === -1 ? (delta > 0 ? 0 : poloDisp.length - 1) : (i + delta + poloDisp.length) % poloDisp.length;
        seleccionarPolo(poloDisp[i], false);
    }

    // Cambia la imagen de Fer del producto actual por otra del mismo lote (la actual pasa al lugar de la elegida)
    async function cambiarFer(archivo) {
        var idx = cola.indexOf(archivo);
        if (idx <= pos) return;
        if (guardando()) { avisar('Espera a que termine de guardar.'); return; }
        var vieja = cola[pos], nom = $('inputNombreProducto');
        cola[pos] = archivo; cola[idx] = vieja;
        // Si el nombre era el que se había sugerido con la imagen anterior (o está vacío), se sugiere el de la nueva
        if (nom && (!nom.value || nom.value === nombreSugerido(vieja))) nom.value = '';
        await cargarActual({ conservarPolo: !poloSugerida });
    }

    // Lista con miniaturas y buscador para elegir la imagen de Polo (lado = 'polo') o de Fer (lado = 'fer')
    function abrirLista(lado) {
        lado = lado === 'fer' ? 'fer' : 'polo';
        var origen = function () { return lado === 'fer' ? cola.slice(pos + 1) : poloDisp; };
        if (!origen().length) { avisar(lado === 'fer' ? 'No quedan más imágenes de Fer en el lote.' : 'No quedan imágenes de Polo por usar.'); return; }
        var fondo = document.createElement('div'); fondo.className = 'sl-modal';
        fondo.innerHTML = '<div class="sl-modal-caja"><div class="sl-modal-tit">' + (lado === 'fer' ? '🌸 Elige la imagen de FER para este producto' : '🔵 Elige la imagen de POLO para este producto') + '</div><div class="sl-modal-top"><input type="search" class="sl-buscar" placeholder="Buscar por nombre de archivo…"><button type="button" class="sl-btn" data-x>Cerrar</button></div><div class="sl-rejilla"></div><button type="button" class="sl-btn sl-mas">Ver más</button></div>';
        document.body.appendChild(fondo);
        var rej = fondo.querySelector('.sl-rejilla'), mas = fondo.querySelector('.sl-mas'), q = fondo.querySelector('.sl-buscar');
        var urls = [], lista = [], mostradas = 0, PAG = 40;
        function cerrar() { urls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) { } }); fondo.remove(); }
        function filtrar() {
            var t = (q.value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
            lista = origen().filter(function (f) { return !t || f.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').indexOf(t) !== -1; });
            // Primero las que más se parecen a la imagen del otro lado (Fer ↔ Polo)
            var ref = lado === 'fer' ? poloSel : cola[pos];
            if (ref) lista.sort(function (a, b) { return parecido(ref.name, b.name) - parecido(ref.name, a.name); });
            rej.innerHTML = ''; mostradas = 0; masFilas();
        }
        function masFilas() {
            lista.slice(mostradas, mostradas + PAG).forEach(function (f) {
                var u = URL.createObjectURL(f); urls.push(u);
                var b = document.createElement('button'); b.type = 'button'; b.className = 'sl-celda';
                var im = document.createElement('img'); im.loading = 'lazy'; im.src = u; im.alt = f.name;
                var c = document.createElement('span'); c.textContent = f.name;
                b.appendChild(im); b.appendChild(c);
                b.addEventListener('click', function () { cerrar(); if (lado === 'fer') cambiarFer(f); else seleccionarPolo(f, false); });
                rej.appendChild(b);
            });
            mostradas += PAG; mas.style.display = mostradas < lista.length ? '' : 'none';
            if (!lista.length) rej.textContent = 'No hay imágenes con ese nombre.';
        }
        q.addEventListener('input', filtrar); mas.addEventListener('click', masFilas);
        fondo.querySelector('[data-x]').addEventListener('click', cerrar);
        fondo.addEventListener('click', function (e) { if (e.target === fondo) cerrar(); });
        filtrar();
    }

    // ── Cargar el producto actual en el formulario ──
    async function cargarActual(opciones) {
        if (!activo || !cola[pos]) return;
        var archivo = cola[pos];
        var conservarPolo = !!(opciones && opciones.conservarPolo);   // al cambiar solo la de Fer se respeta la de Polo que ya elegiste
        if (!conservarPolo) { poloSel = null; poloData = ''; poloSugerida = false; }
        pintar();
        // Imagen de Fer: tal cual (ya trae su fondo y su texto)
        try {
            var r = await _leerImagenProducto(archivo, 1200, 0.92, 0);
            _limpiarUrlImagen();
            _principalElegida = true;
            _imagenProductoSeleccionada = r.full;
            var pf = $('previewImagenProducto');
            if (pf) { pf.src = r.full; pf.style.display = 'block'; }
        } catch (e) { avisar('No se pudo leer «' + archivo.name + '». Usa «Saltar este producto».', 6000); }
        var nom = $('inputNombreProducto');
        if (nom && !nom.value) { nom.value = nombreSugerido(archivo); try { _actualizarDuplicados(); } catch (e) { } }
        aplicarInstantanea(instantanea);
        // Imagen de Polo: se sugiere la que más se parece por el nombre del archivo (si hay lote de Polo)
        if (conservarPolo) marcarPolo();
        else if (poloCargado) await seleccionarPolo(mejorPolo(archivo), true); else marcarPolo();
        try { validarFormularioProducto(); } catch (e) { }
        refrescarBoton();
        var sub = $('submenuAgregarProducto'); if (sub) sub.scrollTop = 0;
        if (nom) { try { nom.focus({ preventScroll: true }); nom.select(); } catch (e) { } }
    }

    function terminar(mensaje) {
        if (avisosFin.length) {
            mensaje = (mensaje || '') + ' ⚠️ ' + avisosFin.length + ' no quedaron en las dos páginas: ' + avisosFin.slice(0, 6).join(' · ') + (avisosFin.length > 6 ? '…' : '') + ' (lista completa en la consola, F12).';
            try { console.warn('[Lote] No quedaron en las dos páginas:', avisosFin); } catch (e) { }
            avisosFin = [];
        }
        activo = false; cola = []; pos = 0; instantanea = null; poloSel = null; poloData = ''; pendientes = []; fallidos = []; finCola = false; publicando = false;
        limpiarUrls();
        var b = $('btnGuardarProducto'); if (b) b.textContent = 'Guardar';
        pintar();
        if (mensaje) avisar(mensaje, 9000);
    }

    // ── Elegir los lotes ──
    function elegirLote(cual) {
        var u = typeof auth !== 'undefined' ? auth.currentUser : null;
        if (typeof esCorreoAdmin === 'function' && !esCorreoAdmin(u)) return;
        var inp = $(cual === 'polo' ? 'slArchivosPolo' : 'slArchivosFer'); if (inp) inp.click();
    }
    function tomarArchivos(inp, usadas) {
        var arch = Array.prototype.slice.call(inp.files || []).filter(esImagen); inp.value = '';
        var omitidas = 0;
        arch = arch.filter(function (f) { if (usadas.indexOf(f.name) !== -1) { omitidas++; return false; } return true; });
        if (arch.length > MAX_LOTE) { avisar('Máximo ' + MAX_LOTE + ' por lote: tomé las primeras ' + MAX_LOTE + '. El resto va en otro lote.', 6000); arch = arch.slice(0, MAX_LOTE); }
        return { arch: ordenar(arch), omitidas: omitidas };
    }

    async function alElegirPolo(ev) {
        var r = tomarArchivos(ev.target, leer(K_POLO));
        if (!r.arch.length) { if (r.omitidas) avisar('Todas esas imágenes de Polo ya estaban usadas (' + r.omitidas + ').'); return; }
        poloDisp = r.arch; poloCargado = true;
        avisar('Lote de Polo listo: ' + poloDisp.length + ' imágenes' + (r.omitidas ? ' (' + r.omitidas + ' ya usadas, omitidas)' : '') + '.', 5000);
        if (activo && cola[pos]) await seleccionarPolo(mejorPolo(cola[pos]), true); else pintar();
    }

    async function alElegirFer(ev) {
        var r = tomarArchivos(ev.target, leer(K_FER));
        if (!r.arch.length) { if (r.omitidas) avisar('Todas esas imágenes de Fer ya estaban guardadas (' + r.omitidas + ').'); return; }
        if (typeof _edicionProducto !== 'undefined' && _edicionProducto) { avisar('Sal del modo edición para subir un lote.'); return; }
        cola = r.arch; pos = 0; guardadasEnLote = 0; instantanea = null; avisosFin = []; activo = true;
        if (typeof limpiarFormularioProducto === 'function') limpiarFormularioProducto();
        if (r.omitidas) avisar('Se omitieron ' + r.omitidas + ' imágenes de Fer que ya habías guardado.', 5000);
        await cargarActual();
    }

    function avanzar() {
        pos++;
        if (pos >= cola.length && (pendientes.length || fallidos.length || publicando)) {
            finCola = true; poloSel = null; poloData = ''; poloSugerida = false; pintar();
            var b = $('btnGuardarProducto'); if (b && !guardando()) b.textContent = 'Lote revisado';
            avisar('Ya revisaste todo el lote. Publica lo que queda en cola (' + pendientes.length + ').', 7000);
            return false;
        }
        if (pos >= cola.length) { terminar('🎉 Lote terminado: ' + guardadasEnLote + ' productos guardados. Recarga la página en unos segundos para verlos.'); return false; }
        return true;
    }

    // Lo llama app.js cuando el producto se guardó bien (en lugar de cerrar el formulario)
    async function alGuardar(info) {
        var nFer = cola[pos] ? cola[pos].name : '';
        if (nFer) { anotar(K_FER, nFer); guardadasEnLote++; }
        if (poloCargado) {
            if (poloSel) {
                anotar(K_POLO, poloSel.name);
                if (info && info.poloFallo) avisosFin.push(nFer + ' (falló Polo con ' + poloSel.name + ')');
                poloDisp = poloDisp.filter(function (f) { return f !== poloSel; });
            } else { avisosFin.push(nFer + ' (solo Fer)'); }
        } else if (info && info.poloFallo) { avisosFin.push(nFer + ' (falló Polo)'); }
        instantanea = tomarInstantanea();
        limpiarFormularioProducto();
        if (avanzar()) await cargarActual();
    }

    // Guarda el producto del formulario en la cola (NO publica) y pasa al siguiente
    async function encolar(datos) {
        if (!activo || !cola[pos]) return;
        if (pendientes.length >= MAX_COLA) { avisar('La cola ya tiene ' + MAX_COLA + ' productos. Publica una tanda antes de seguir.', 6000); return; }
        pendientes.push({ datos: datos, fer: cola[pos], polo: poloCargado ? poloSel : null, error: '' });
        if (poloCargado && poloSel) poloDisp = poloDisp.filter(function (f) { return f !== poloSel; });   // ya no se ofrece para otro producto
        instantanea = tomarInstantanea();
        limpiarFormularioProducto();
        if (avanzar()) await cargarActual();
        pintar(); refrescarBoton();
    }

    // Un intento de publicar un producto. Devuelve 'ok', 'polo' (Fer quedó guardado, falta Polo) o 'fer' (Fer NO quedó guardado).
    // Es seguro repetirlo: el producto recuerda qué ya se hizo (ver _publicarProductoEncolado en app.js).
    async function intentar(it) {
        try {
            var r = await _publicarProductoEncolado(it.datos);
            if (!it.ferAnotado) { anotar(K_FER, it.fer.name); guardadasEnLote++; it.ferAnotado = true; }
            if (poloCargado && !it.polo && !it.avisado) { avisosFin.push(it.fer.name + ' (solo Fer)'); it.avisado = true; }
            if (r.poloFallo) { it.error = it.fer.name + ': Polo falló (' + r.errorPolo + ')'; return 'polo'; }
            if (it.polo && !it.poloAnotado) { anotar(K_POLO, it.polo.name); it.poloAnotado = true; }
            it.error = '';
            return 'ok';
        } catch (e) {
            it.error = it.fer.name + ': ' + ((e && e.message) ? e.message : 'error desconocido');
            try { console.warn('[Lote] No se publicó', it.fer.name, e); } catch (e2) { }
            return 'fer';
        }
    }
    function esperar(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

    async function publicar(n) {
        if (publicando) { avisar('Ya se está publicando una tanda. Espera a que termine.'); return; }
        if (!pendientes.length && !fallidos.length) return;
        var tanda = pendientes.splice(0, n === 0 ? pendientes.length : n);
        var totalTanda = tanda.length;
        publicando = true; progreso = { hechos: 0, total: tanda.length, etapa: 'Publicando' };
        var ok = 0, seguidos = 0, detenido = false, nuevosFallos = [];
        pintar(); refrescarBoton();
        // Pasada principal
        for (var i = 0; i < tanda.length; i++) {
            var it = tanda[i], res = await intentar(it);
            if (res === 'ok') { ok++; seguidos = 0; }
            else {
                fallidos.push(it); nuevosFallos.push(it);
                seguidos = (res === 'fer') ? seguidos + 1 : 0;
                if (seguidos >= 3) {   // 3 seguidos sin guardarse en Fer: casi seguro es internet o la sesión; se detiene y devuelve el resto a la cola
                    pendientes = tanda.slice(i + 1).concat(pendientes); detenido = true; break;
                }
            }
            progreso.hechos++; pintar();
        }
        // Reintentos automáticos: todo lo pendiente (incluye pendientes de tandas anteriores), con pausa creciente
        for (var ronda = 1; ronda <= RONDAS_AUTO && fallidos.length && !detenido; ronda++) {
            var lista = fallidos; fallidos = [];
            progreso = { hechos: 0, total: lista.length, etapa: 'Reintento automático ' + ronda + '/' + RONDAS_AUTO };
            pintar();
            await esperar(4000 * ronda);
            var segFer = 0;
            for (var j = 0; j < lista.length; j++) {
                var it2 = lista[j], r2 = await intentar(it2);
                if (r2 === 'ok') { ok += (nuevosFallos.indexOf(it2) !== -1 ? 1 : 0); segFer = 0; }
                else { fallidos.push(it2); segFer = (r2 === 'fer') ? segFer + 1 : 0; if (segFer >= 3) { fallidos = fallidos.concat(lista.slice(j + 1)); break; } }
                progreso.hechos++; pintar();
            }
        }
        publicando = false;
        var quedan = fallidos.length;
        avisar(quedan
            ? ('Se publicaron ' + tanda.filter(function (x) { return fallidos.indexOf(x) === -1 && pendientes.indexOf(x) === -1; }).length + ' de ' + totalTanda + '. Quedan ' + quedan + ' pendientes: pulsa «Reintentar» cuando quieras.')
            : ('✅ Se publicaron ' + totalTanda + ' productos (en Fer y en Polo). Recarga la página en unos segundos para verlos.' + (detenido ? ' ⚠️ Se detuvo por fallos seguidos; el resto sigue en cola.' : '')), 9000);
        if (finCola && !pendientes.length && !fallidos.length) { terminar('🎉 Lote terminado: ' + guardadasEnLote + ' productos publicados. Recarga la página en unos segundos para verlos.'); return; }
        pintar(); refrescarBoton();
    }
    async function reintentar() {
        if (publicando || !fallidos.length) return;
        var seguro = true;
        try { seguro = await _scriptSoportaReintentos(); } catch (e) { seguro = false; }
        var sinFer = fallidos.filter(function (x) { return !(x.datos.estado && x.datos.estado.ferHecho); }).length;
        if (!seguro && sinFer && !window.confirm('Tu Apps Script de Fer aún no es la versión con reintentos seguros. Antes de reintentar, revisa en la hoja de Fer si alguno de esos productos ya quedó guardado (por ejemplo si se cortó el internet justo al terminar) para no duplicarlo. ¿Reintentar ahora?')) return;
        pendientes = fallidos.concat(pendientes); fallidos = [];
        pintar(); publicar(0);
    }

    async function saltar() {
        if (!activo) return;
        if (guardando()) { avisar('Espera a que termine de guardar.'); return; }
        instantanea = tomarInstantanea();
        limpiarFormularioProducto();
        if (avanzar()) await cargarActual();
    }
    function salir() {
        if (guardando()) { avisar('Espera a que termine de guardar.'); return; }
        if (publicando) { avisar('Espera a que termine de publicar la tanda.'); return; }
        var sinPublicar = pendientes.length + fallidos.length;
        if (!window.confirm(sinPublicar
            ? '⚠️ Hay ' + sinPublicar + ' productos en cola SIN publicar. Si sales del lote se pierden (tendrías que volver a prepararlos). ¿Salir de todos modos?'
            : '¿Salir del lote? Lo ya guardado se queda guardado. Si eliges las mismas carpetas otra vez, se omitirán esas imágenes.')) return;
        limpiarFormularioProducto();
        terminar('Saliste del lote. Guardados: ' + guardadasEnLote + '.');
    }
    function olvidar() {
        if (!window.confirm('¿Borrar las listas de imágenes ya guardadas/usadas en este navegador? (Solo afecta a la función de omitir repetidas.)')) return;
        try { localStorage.removeItem(K_FER); localStorage.removeItem(K_POLO); } catch (e) { }
        avisar('Listas borradas.');
    }

    function montar() {
        var cuerpo = document.querySelector('#submenuAgregarProducto .sap-cuerpo');
        if (!cuerpo || $('slBarra')) return;
        var caja = document.createElement('div'); caja.className = 'sl-caja';
        caja.innerHTML =
            '<div id="slElegir" class="sl-elegir">' +
              '<span class="sl-titulo">Subir en lote (cada lote con su imagen)</span>' +
              '<div class="sl-botones"><button type="button" class="sl-btn" id="slBtnFer">📦 Subir lote de Fer</button><button type="button" class="sl-btn" id="slBtnPolo">📦 Subir lote de Polo</button></div>' +
              '<p class="sl-nota"><span id="slCuentaFer"></span> · <span id="slCuentaPolo"></span>. Se editan los productos uno por uno recorriendo el lote de Fer; la imagen de Polo se elige para cada uno. Hasta ' + MAX_LOTE + ' por lote.</p>' +
              '<button type="button" class="sl-link" id="slOlvidar">Borrar listas de ya guardadas</button>' +
            '</div>' +
            '<div id="slPanel" class="sl-panel" style="display:none">' +
              '<div class="sl-fila"><strong id="slContador"></strong><span id="slGuardadas" class="sl-ok"></span></div>' +
              '<div class="sl-pista"><div id="slBarra" class="sl-barra"></div></div>' +
              '<button type="button" class="sl-btn" id="slCargarPolo">📦 Subir lote de Polo</button>' +
              '<label class="sl-check" id="slPoloMisma"><input type="checkbox" id="slPolo"> 📤 Publicar también en Yesos Polo (la misma imagen de Fer)</label>' +
              '<label class="sl-check"><input type="checkbox" id="slCola" checked> 🗂️ Juntar en cola y publicar por tandas (Continuar no publica; publicas de 10, 20 o 100 en 100)</label>' +
              '<div id="slColaCaja" class="sl-cola"><strong id="slColaTexto"></strong><div class="sl-pista"><div id="slColaBarra" class="sl-barra sl-barra-cola"></div></div><div id="slColaEstado" class="sl-nota"></div>' +
                '<div class="sl-botones"><button type="button" class="sl-btn sl-pub" id="slPub10">📤 Publicar 10</button><button type="button" class="sl-btn sl-pub" id="slPub20">📤 Publicar 20</button><button type="button" class="sl-btn sl-pub" id="slPub100">📤 Publicar 100</button></div>' +
                '<button type="button" class="sl-btn sl-pub" id="slPubTodos"></button><button type="button" class="sl-btn sl-peligro" id="slReintentar"></button></div>' +
              '<label class="sl-check"><input type="checkbox" id="slMantener" checked> Mantener precios, medidas, descripción y etiquetas del producto anterior</label>' +
              '<div class="sl-botones"><button type="button" class="sl-btn" id="slSaltar">Saltar este producto</button><button type="button" class="sl-btn sl-peligro" id="slSalir">Salir del lote</button></div>' +
            '</div>' +
            '<input type="file" id="slArchivosFer" accept="image/*" multiple style="display:none"><input type="file" id="slArchivosPolo" accept="image/*" multiple style="display:none">';
        // Igual que en Polo: la caja del lote va al final de la columna de imágenes (no como una columna más)
        var colImg = cuerpo.querySelector('.sap-col-img');
        if (colImg) colImg.appendChild(caja); else cuerpo.insertBefore(caja, cuerpo.firstChild);

        // Par Fer / Polo: va en la zona de imagen del formulario (donde estaba la vista previa de una sola imagen)
        var arriba = document.createElement('div'); arriba.id = 'slArriba'; arriba.className = 'sl-arriba'; arriba.style.display = 'none';
        arriba.innerHTML =
            '<div class=\"sl-arriba-tit\">Imágenes que se van a publicar</div>' +
            '<p class=\"sl-nota\">Se publican las dos a la vez, cada una en su página, con los mismos datos de este formulario (nombre, texto, precios, medidas, etiquetas…).</p>' +
            '<div class=\"sl-par\">' +
              '<div class=\"sl-lado sl-lado-fer\"><span class=\"sl-etq sl-etq-fer\">🌸 YESOS FER</span><img id=\"slImgFer\" alt=\"Imagen de Fer\"><span id=\"slNomFer\" class=\"sl-archivo\"></span>' +
                '<button type=\"button\" class=\"sl-btn sl-btn-cambiar\" id=\"slCambiarFer\">🔄 Cambiar imagen de Fer</button></div>' +
              '<div class=\"sl-lado sl-lado-polo\" id=\"slParPolo\"><span class=\"sl-etq sl-etq-polo\">🔵 YESOS POLO</span><img id=\"slImgPolo\" alt=\"Imagen de Polo\"><span id=\"slNomPolo\" class=\"sl-archivo\"></span>' +
                '<button type=\"button\" class=\"sl-btn sl-btn-cambiar\" id=\"slLista\">🔄 Cambiar imagen de Polo</button>' +
                '<div id=\"slPoloControles\" class=\"sl-botones sl-botones-centro\"><button type=\"button\" class=\"sl-btn\" id=\"slPrev\" aria-label=\"Imagen anterior de Polo\">◀</button><button type=\"button\" class=\"sl-btn\" id=\"slNext\" aria-label=\"Imagen siguiente de Polo\">▶</button><button type=\"button\" class=\"sl-btn\" id=\"slSinPolo\">Sin Polo</button></div>' +
                '<span id=\"slCuentaPoloPanel\" class=\"sl-nota\"></span></div>' +
            '</div>' +
            '<div id=\"slNotaPolo\" class=\"sl-nota sl-nota-polo\"></div>';
        var prevImg = $('previewImagenProducto');
        if (colImg && prevImg && prevImg.parentNode === colImg) colImg.insertBefore(arriba, prevImg);
        else if (colImg) colImg.insertBefore(arriba, caja);
        $('slBtnFer').addEventListener('click', function () { elegirLote('fer'); });
        $('slBtnPolo').addEventListener('click', function () { elegirLote('polo'); });
        $('slCargarPolo').addEventListener('click', function () { elegirLote('polo'); });
        $('slArchivosFer').addEventListener('change', alElegirFer);
        $('slArchivosPolo').addEventListener('change', alElegirPolo);
        $('slPrev').addEventListener('click', function () { pasoPolo(-1); });
        $('slNext').addEventListener('click', function () { pasoPolo(1); });
        $('slLista').addEventListener('click', function () { abrirLista('polo'); });
        $('slCambiarFer').addEventListener('click', function () { abrirLista('fer'); });
        $('slSinPolo').addEventListener('click', function () { seleccionarPolo(null, false); });
        $('slPolo').addEventListener('change', marcarPolo);
        $('slCola').addEventListener('change', function () { refrescarBoton(); pintar(); try { if (typeof _aplicarModoFormulario === 'function') _aplicarModoFormulario(); } catch (e) { } });
        $('slPub10').addEventListener('click', function () { publicar(10); });
        $('slPub20').addEventListener('click', function () { publicar(20); });
        $('slPub100').addEventListener('click', function () { publicar(100); });
        $('slPubTodos').addEventListener('click', function () { publicar(0); });
        $('slReintentar').addEventListener('click', reintentar);
        window.addEventListener('beforeunload', function (ev) { if (pendientes.length || fallidos.length || publicando) { ev.preventDefault(); ev.returnValue = ''; } });
        $('slSaltar').addEventListener('click', saltar);
        $('slSalir').addEventListener('click', salir);
        $('slOlvidar').addEventListener('click', olvidar);
        pintar();
    }

    window.SubidaMasiva = {
        activo: function () { return activo; },
        textoBtn: textoBotonGuardar,
        alGuardar: alGuardar,
        modoCola: function () { return activo && !finCola && modoCola(); },
        encolar: encolar,
        // Imagen que se manda a Polo: la elegida del lote de Polo, o (si no hay lote de Polo) la misma de Fer
        imagenPolo: function () { return poloCargado ? poloData : (_imagenProductoSeleccionada || ''); }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();
