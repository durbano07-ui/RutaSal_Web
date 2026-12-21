/* Modal «Cómo llegar»: mapa de OpenStreetMap con la ruta desde el visitante hasta el local. */
(() => {
  const LOCAL = [-1.4080856548857625, -79.02254049617264];
  // Fotos del local: salen del pin y se amplían al tocarlas. La miniatura es el mismo nombre con «-mini»
  const FOTOS = [
    { archivo: 'local-fachada', ancho: 1220, alto: 715, texto: 'Nuestro local' },
    { archivo: 'local-familia', ancho: 778, alto: 1055, texto: 'Mesas con vista a las montañas' }
  ];
  const RUTAS = 'https://routing.openstreetmap.de/';
  const suave = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Google Maps busca la ficha del negocio por su nombre: con coordenadas la ajusta a la calle y queda unos 100 m más arriba
  const destino = encodeURIComponent('Ruta Sal, Salinas de Guaranda, Ecuador');

  // Al cargar, los botones flotantes enseñan su texto unos segundos
  const flotantes = document.querySelector('.flotantes');
  setTimeout(() => flotantes.classList.add('asoma'), 1200);
  setTimeout(() => flotantes.classList.remove('asoma'), 5200);

  const enlaces = document.querySelectorAll('[data-mapa]');
  if (!window.HTMLDialogElement) return; // navegador antiguo: el enlace abre Google Maps

  let modal, mapa, pinLocal, capaRuta, pinOrigen, viajero, animacion;
  let origen = null, modo = 'car', turno = 0;
  const $ = (s) => modal.querySelector(s);

  const crearModal = () => {
    modal = document.createElement('dialog');
    modal.className = 'mapa';
    modal.setAttribute('aria-labelledby', 'mapa-titulo');
    modal.innerHTML = `
      <div class="mapa__panel">
        <div><h2 id="mapa-titulo">Cómo <br>llegar</h2></div>
        <p class="mapa__direccion">Diagonal a El Salinerito, Salinas de Guaranda.</p>
        <div class="mapa__modos" role="group" aria-label="Medio de transporte">
          <button type="button" data-modo="car" aria-pressed="true">En auto</button>
          <button type="button" data-modo="foot" aria-pressed="false">A pie</button>
        </div>
        <div class="mapa__datos" hidden>
          <div><b data-tiempo></b><span>de viaje</span></div>
          <div><b data-distancia></b><span>de recorrido</span></div>
        </div>
        <p class="mapa__estado" role="status"></p>
        <div class="mapa__acciones">
          <button type="button" data-ubicar>Mi ubicación</button>
          <a href="https://www.google.com/maps/dir/?api=1&destination=${destino}" target="_blank" rel="noopener">Google Maps</a>
        </div>
        <p class="mapa__nota">Tu ubicación solo se envía al servicio de rutas de OpenStreetMap para calcular el camino. No la guardamos.</p>
      </div>
      <div class="mapa__lienzo">
        <div id="mapa-lienzo" aria-label="Mapa con la ruta a Ruta Sal"></div>
        <button class="mapa__cerrar" type="button" aria-label="Cerrar mapa"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="m3 3 14 14M17 3 3 17"/></svg></button>
      </div>
      <div class="galeria" role="group" aria-label="Fotos del local" hidden>
        <div class="galeria__fondo">${FOTOS.map((f) => `<img src="assets/img/${f.archivo}-mini.webp" alt="">`).join('')}</div>
        <div class="galeria__pila">${FOTOS.map((f) => `
          <figure class="galeria__foto" style="--r:${f.ancho / f.alto}">
            <div><img data-src="assets/img/${f.archivo}.webp" width="${f.ancho}" height="${f.alto}" alt="${f.texto}" draggable="false" style="background-image:url(assets/img/${f.archivo}-mini.webp)"></div>
            <figcaption>${f.texto}</figcaption>
          </figure>`).join('')}</div>
        <div class="galeria__barra">
          <button type="button" data-paso="-1" aria-label="Foto anterior"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12.5 4-6 6 6 6"/></svg></button>
          <span role="status"></span>
          <button type="button" data-paso="1" aria-label="Foto siguiente"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7.5 4 6 6-6 6"/></svg></button>
        </div>
        <button class="mapa__cerrar" type="button" data-volver aria-label="Volver al mapa"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="m3 3 14 14M17 3 3 17"/></svg></button>
      </div>`;
    document.body.append(modal);
    prepararGaleria();
    $('.mapa__cerrar').addEventListener('click', () => modal.close());
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });
    modal.addEventListener('close', () => { turno++; pararViajero(); cerrarFotos(false); });
    $('[data-ubicar]').addEventListener('click', ubicar);
    modal.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => {
      modo = b.dataset.modo;
      modal.querySelectorAll('[data-modo]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      if (origen) trazar();
    }));
  };

  /* ---- Visor de fotos ---- */
  const curva = 'cubic-bezier(.2,.8,.2,1)';
  let actual = 0, pasando = false, cerrando = false;
  const galeria = () => $('.galeria');
  const fotos = () => [...modal.querySelectorAll('.galeria__foto')];

  // La foto actual va delante; las demás asoman detrás, giradas como una pila
  const ordenar = () => {
    fotos().forEach((f, i) => {
      const detras = (i - actual + FOTOS.length) % FOTOS.length;
      f.style.setProperty('--detras', detras);
      f.classList.toggle('activa', !detras);
      f.setAttribute('aria-hidden', !!detras);
    });
    modal.querySelectorAll('.galeria__fondo img').forEach((img, i) => img.classList.toggle('activa', i === actual));
    $('.galeria__barra span').textContent = `${actual + 1} / ${FOTOS.length}`;
  };

  const pasar = async (dir) => {
    if (pasando || cerrando || FOTOS.length < 2) return;
    pasando = true;
    const sale = fotos()[actual];
    // La de delante se aparta girando y vuelve al fondo de la pila
    if (suave) await sale.animate({ transform: ['none', `translateX(${dir * -72}%) rotate(${dir * -14}deg)`] }, { duration: 320, easing: 'cubic-bezier(.4,0,.7,.4)', fill: 'forwards' }).finished;
    if (cerrando || galeria().hidden) { pasando = false; return; } // se cerró a mitad del paso
    const desde = getComputedStyle(sale).transform;
    sale.getAnimations().forEach((a) => a instanceof CSSTransition || a.cancel());
    actual = (actual + dir + FOTOS.length) % FOTOS.length;
    ordenar();
    if (suave) {
      sale.style.transition = 'none';
      const hasta = getComputedStyle(sale).transform;
      await sale.animate({ transform: [desde, hasta] }, { duration: 420, easing: curva }).finished.catch(() => {});
      sale.style.transition = '';
    }
    pasando = false;
  };

  // Transición entre la miniatura del pin y la foto grande
  const viaje = (i) => {
    const mini = modal.querySelector(`.pin-foto[data-foto="${i}"]`).getBoundingClientRect();
    const grande = fotos()[i].getBoundingClientRect();
    const x = mini.left + mini.width / 2 - grande.left - grande.width / 2;
    const y = mini.top + mini.height / 2 - grande.top - grande.height / 2;
    return `translate(${x}px, ${y}px) scale(${mini.width / grande.width}) rotate(${i % 2 ? 9 : -9}deg)`;
  };

  const abrirFotos = (i) => {
    const g = galeria();
    if (!g.hidden) return;
    modal.querySelectorAll('.galeria [data-src]').forEach((img) => { img.src = img.dataset.src; img.removeAttribute('data-src'); });
    actual = i;
    g.hidden = false;
    ordenar();
    $('.mapa__lienzo').inert = true;
    $('.mapa__panel').inert = innerWidth < 700; // en celular el visor cubre todo
    $('[data-volver]').focus({ preventScroll: true });
    if (!suave) return;
    g.animate({ opacity: [0, 1] }, { duration: 350 });
    fotos()[i].animate({ transform: [viaje(i), 'none'] }, { duration: 750, easing: 'cubic-bezier(.2,1.15,.3,1)' });
  };

  const cerrarFotos = async (animar = true) => {
    const g = galeria();
    if (g.hidden || (cerrando && animar)) return;
    $('.mapa__lienzo').inert = $('.mapa__panel').inert = false;
    if (animar && suave) {
      cerrando = true;
      const foto = fotos()[actual];
      foto.animate({ transform: ['none', viaje(actual)] }, { duration: 420, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
      await g.animate({ opacity: [1, 1, 0] }, { duration: 420, fill: 'forwards' }).finished;
      [g, ...fotos()].forEach((e) => e.getAnimations().forEach((a) => a.cancel()));
      cerrando = false;
    }
    g.hidden = true;
    if (animar) pinLocal.getElement().focus({ preventScroll: true });
  };

  const prepararGaleria = () => {
    const g = galeria();
    $('[data-volver]').addEventListener('click', () => cerrarFotos());
    modal.querySelectorAll('[data-paso]').forEach((b) => {
      b.hidden = FOTOS.length < 2;
      b.addEventListener('click', () => pasar(Number(b.dataset.paso)));
    });
    // Escape (o «atrás» en Android) vuelve primero al mapa
    modal.addEventListener('cancel', (e) => { if (!g.hidden) { e.preventDefault(); cerrarFotos(); } });
    modal.addEventListener('keydown', (e) => {
      if (g.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); cerrarFotos(); }
      if (e.key === 'ArrowRight') pasar(1);
      if (e.key === 'ArrowLeft') pasar(-1);
    });
    // Deslizar con el dedo o tocar la foto
    const pila = $('.galeria__pila');
    let x0 = null;
    pila.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    pila.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) pasar(dx < 0 ? 1 : -1);
      else if (e.target.closest('.galeria__foto')) pasar(1);
    });
    pila.addEventListener('pointercancel', () => { x0 = null; });
  };

  const decir = (texto) => { $('.mapa__estado').textContent = texto; };

  // Leaflet se descarga solo la primera vez que se abre el modal
  let carga;
  const cargarLeaflet = () => carga ||= new Promise((bien, mal) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'assets/leaflet/leaflet.css';
    const js = document.createElement('script');
    js.src = 'assets/leaflet/leaflet.js';
    let faltan = 2;
    css.onload = js.onload = () => { if (!--faltan) bien(); };
    css.onerror = js.onerror = () => { carga = null; mal(new Error('leaflet')); };
    document.head.append(css, js);
  });

  const crearMapa = () => {
    mapa = L.map('mapa-lienzo', { zoomControl: false }).setView(LOCAL, 15);
    L.control.zoom({ position: 'bottomright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(mapa);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      referrerPolicy: 'strict-origin-when-cross-origin', // OpenStreetMap bloquea el mapa si no sabe qué web lo pide
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · Rutas: <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener">OSRM / FOSSGIS</a>'
    }).addTo(mapa);
    const minis = FOTOS.slice(0, 2).map((f, i) => `<span class="pin-foto" data-foto="${i}"><img src="assets/img/${f.archivo}-mini.webp" alt="" draggable="false"></span>`).join('');
    pinLocal = L.marker(LOCAL, {
      icon: L.divIcon({ className: '', html: `<div class="pin-local">${minis}<div class="pin-gota"><img src="assets/img/isotipo.svg" alt=""></div></div>`, iconSize: [58, 72], iconAnchor: [29, 61] }),
      title: 'Ver fotos de Ruta Sal', alt: 'Ver fotos de Ruta Sal', zIndexOffset: 1000
    }).addTo(mapa);
    pinLocal.on('click', (e) => abrirFotos(Number(e.originalEvent.target.closest?.('[data-foto]')?.dataset.foto || 0)));
    pinLocal.on('keypress', (e) => { if (e.originalEvent.key === 'Enter' || e.originalEvent.key === ' ') { e.originalEvent.preventDefault(); abrirFotos(0); } });
    // Tocar el mapa elige otro punto de partida
    mapa.on('click', (e) => ponerOrigen(e.latlng));
  };

  const ponerOrigen = (punto) => {
    turno++; // descarta una búsqueda de ubicación que siga en curso
    origen = L.latLng(punto);
    if (!pinOrigen) {
      pinOrigen = L.marker(origen, {
        draggable: true, title: 'Punto de partida (arrástralo para cambiarlo)', alt: 'Punto de partida',
        icon: L.divIcon({ className: '', html: '<div class="pin-origen"></div>', iconSize: [22, 22] })
      }).addTo(mapa);
      pinOrigen.on('dragend', () => ponerOrigen(pinOrigen.getLatLng()));
    } else pinOrigen.setLatLng(origen);
    trazar();
  };

  const ubicar = () => {
    if (!mapa) return;
    if (!window.isSecureContext) {
      decir('Para usar tu ubicación, abre la ');
      const a = document.createElement('a');
      a.href = location.href.replace(/^http:/, 'https:');
      a.textContent = 'versión segura de la página';
      $('.mapa__estado').append(a, '. También puedes tocar el mapa para elegir desde dónde sales.');
      return;
    }
    if (!navigator.geolocation) return decir('Tu navegador no comparte la ubicación. Toca el mapa para elegir desde dónde sales.');
    const mio = ++turno;
    decir('Buscando tu ubicación. Acepta el permiso del navegador.');
    navigator.geolocation.getCurrentPosition(
      (p) => { if (mio === turno) ponerOrigen([p.coords.latitude, p.coords.longitude]); },
      (error) => {
        if (mio !== turno) return;
        decir((error.code === 1 ? 'No tenemos permiso para ver tu ubicación.' : 'No pudimos encontrar tu ubicación.') + ' Toca el mapa para elegir desde dónde sales.');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  };

  const limpiarRuta = () => {
    pararViajero();
    capaRuta?.remove();
    capaRuta = null;
    $('.mapa__datos').hidden = true;
  };

  const trazar = async () => {
    const mio = ++turno;
    limpiarRuta();
    decir('Calculando la mejor ruta…');
    try {
      const r = await fetch(`${RUTAS}routed-${modo}/route/v1/driving/${origen.lng},${origen.lat};${LOCAL[1]},${LOCAL[0]}?overview=full&geometries=geojson`, { signal: AbortSignal.timeout(20000) });
      const datos = await r.json();
      if (mio !== turno) return;
      if (datos.code !== 'Ok') {
        decir('No hay una ruta desde ese punto. Toca otro lugar del mapa.');
        return;
      }
      const ruta = datos.routes[0];
      $('[data-tiempo]').textContent = tiempo(ruta.duration);
      $('[data-distancia]').textContent = distancia(ruta.distance);
      $('.mapa__datos').hidden = false;
      decir('Arrastra el punto azul o toca el mapa para salir desde otro lugar.');
      mapa.invalidateSize({ animate: false }); // en celular el panel crece y el mapa se achica
      mostrarRuta(ruta.geometry.coordinates.map(([x, y]) => [y, x]), mio);
    } catch {
      if (mio === turno) decir('No pudimos calcular la ruta. Inténtalo otra vez o ábrela en Google Maps.');
    }
  };

  const tiempo = (s) => {
    const m = Math.max(1, Math.round(s / 60));
    return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
  };
  const distancia = (m) => m < 1000 ? `${Math.round(m)} m`
    : `${(m / 1000).toLocaleString('es-EC', { maximumFractionDigits: m < 100000 ? 1 : 0 })} km`;

  const mostrarRuta = (puntos, mio) => {
    const dibujar = () => {
      if (mio !== turno) return;
      const base = { lineCap: 'round', lineJoin: 'round', interactive: false };
      const borde = L.polyline(puntos, { ...base, color: '#3b4c27', weight: 10 });
      const linea = L.polyline(puntos, { ...base, color: '#ee7b2c', weight: 5 });
      capaRuta = L.layerGroup([borde, linea]).addTo(mapa);
      if (!suave) return;
      // La línea se dibuja sola desde el visitante hasta el local
      const trazos = [borde, linea].map((l) => {
        const el = l.getElement(), largo = el.getTotalLength();
        return el.animate({ strokeDasharray: [`0 ${largo + 20}`, `${largo} ${largo + 20}`] }, { duration: 1800, easing: 'ease-in-out' });
      });
      trazos[1].finished.then(() => { if (mio === turno) moverViajero(puntos); }, () => {});
    };
    const movil = innerWidth < 700;
    const limites = L.latLngBounds(puntos).extend(LOCAL).extend(origen);
    const opciones = { paddingTopLeft: movil ? [95, 80] : [140, 95], paddingBottomRight: movil ? [95, 30] : [140, 50], maxZoom: 17 };
    if (suave) {
      mapa.once('moveend', dibujar);
      mapa.flyToBounds(limites, { ...opciones, duration: 1.4 });
    } else {
      mapa.fitBounds(limites, { ...opciones, animate: false });
      dibujar();
    }
  };

  // Un punto recorre la ruta una y otra vez
  const moverViajero = (puntos) => {
    const marcas = [0];
    for (let i = 1; i < puntos.length; i++) marcas.push(marcas[i - 1] + mapa.distance(puntos[i - 1], puntos[i]));
    const total = marcas.at(-1);
    if (!total) return;
    viajero = L.marker(puntos[0], { interactive: false, keyboard: false, icon: L.divIcon({ className: '', html: '<div class="pin-viajero"></div>', iconSize: [16, 16] }) }).addTo(mapa);
    let inicio, i = 1;
    const paso = (t) => {
      inicio ??= t;
      const avance = ((t - inicio) % 7000) / 7000 * total;
      if (avance < marcas[i - 1]) i = 1;
      while (i < marcas.length - 1 && marcas[i] < avance) i++;
      const tramo = marcas[i] - marcas[i - 1];
      const f = tramo ? (avance - marcas[i - 1]) / tramo : 0;
      const [a, b] = [puntos[i - 1], puntos[i]];
      viajero.setLatLng([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      animacion = requestAnimationFrame(paso);
    };
    animacion = requestAnimationFrame(paso);
  };
  const pararViajero = () => {
    cancelAnimationFrame(animacion);
    viajero?.remove();
    viajero = null;
  };

  const abrir = async (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (!modal) crearModal();
    modal.showModal();
    try {
      if (!mapa) { decir('Cargando el mapa…'); await cargarLeaflet(); }
      if (!modal.open) return;
      if (!mapa) crearMapa();
      mapa.invalidateSize();
      if (origen) trazar(); else ubicar();
    } catch {
      decir('No pudimos cargar el mapa. Abre la ruta en Google Maps.');
    }
  };
  enlaces.forEach((a) => a.addEventListener('click', abrir));
})();
