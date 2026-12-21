(() => {
  const suave = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Menú móvil
  const boton = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  const abrir = (si) => {
    menu.classList.toggle('abierto', si);
    boton.setAttribute('aria-expanded', si);
  };
  boton.addEventListener('click', () => abrir(!menu.classList.contains('abierto')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) abrir(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('abierto')) { abrir(false); boton.focus(); }
  });

  // Barra fija: se compacta al bajar
  const barra = document.querySelector('.cabecera');
  const compactar = () => barra.classList.toggle('fija', scrollY > 40);
  addEventListener('scroll', compactar, { passive: true });
  compactar();

  // Animaciones al entrar en pantalla
  const grupos = [
    ['.hero__texto > *', 'arriba', 0.12],
    ['.hero__arte', 'zoom', 0],
    ['.titulo', 'arriba', 0],
    ['.tarjeta', 'arriba', 0.12],
    ['.lema', 'arriba', 0],
    ['.historia > img', 'izq', 0],
    ['.historia__texto > *', 'der', 0.1],
    ['.pilar', 'arriba', 0.15],
    ['.franja h2', 'zoom', 0],
    ['.carrusel', 'arriba', 0],
    ['.contacto h2, .contacto__col', 'arriba', 0.1],
    ['.carta__cabeza > *', 'arriba', 0.08],
    ['.carta__cierre', 'arriba', 0]
  ];
  const animados = [];
  grupos.forEach(([selector, tipo, paso]) => {
    const vistos = new Map();
    document.querySelectorAll(selector).forEach((el) => {
      const n = vistos.get(el.parentElement) || 0; // escalonado entre hermanos
      vistos.set(el.parentElement, n + 1);
      el.dataset.anim = tipo;
      if (paso) el.style.setProperty('--retraso', (n * paso).toFixed(2) + 's');
      animados.push(el);
    });
  });
  const mostrar = (el) => {
    el.classList.add('visible');
    el.addEventListener('transitionend', () => el.classList.add('listo'), { once: true });
  };
  if (!suave || !('IntersectionObserver' in window)) {
    animados.forEach(mostrar);
  } else {
    const observador = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (e.isIntersecting) { mostrar(e.target); observador.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    animados.forEach((el) => observador.observe(el));
  }

  // El dibujo de la portada se inserta en la página: así su animación es más fluida que como imagen.
  // Si algo falla, se queda la imagen, que también se anima sola.
  const arte = document.querySelector('img.hero__arte');
  if (arte && suave && 'IntersectionObserver' in window) {
    const inicio = performance.now();
    const espera = new Promise((r) => setTimeout(r, 1500)); // deja terminar la animación de entrada
    Promise.all([fetch(arte.src).then((r) => { if (!r.ok) throw r; return r.text(); }), espera]).then(([texto]) => {
      const svg = document.importNode(new DOMParser().parseFromString(texto, 'image/svg+xml').documentElement, true);
      if (svg.localName !== 'svg') return;
      svg.setAttribute('class', 'hero__arte');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', arte.alt);
      arte.replaceWith(svg);
      // Sigue en el mismo punto del movimiento, sin saltos
      svg.getAnimations({ subtree: true }).forEach((a) => { a.currentTime = (a.currentTime || 0) + performance.now() - inicio; });
      new IntersectionObserver(([e]) => svg.classList.toggle('en-pausa', !e.isIntersecting)).observe(svg);
    }).catch(() => {});
  }

  // Parallax suave de la foto de Salinas
  const franja = document.querySelector('.franja');
  if (franja && suave) {
    let esperando = false;
    const mover = () => {
      esperando = false;
      const r = franja.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const avance = 1 - (r.bottom / (innerHeight + r.height)); // 0 → 1 mientras cruza la pantalla
      franja.style.backgroundPosition = `50% ${(20 + avance * 80).toFixed(1)}%`;
    };
    const pedir = () => { if (!esperando) { esperando = true; requestAnimationFrame(mover); } };
    addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', pedir);
    mover();
  }

  // Carrusel de reels: cinta sin fin que se desliza sola de derecha a izquierda
  const vista = document.querySelector('.carrusel__vista');
  if (!vista) return;
  const pista = vista.querySelector('.carrusel__pista');
  const originales = [...pista.children];
  const pausa = document.querySelector('.carrusel__pausa');
  let tarjetas = [], paso = 0, vuelta = 0, ancho = 0;
  let pos = 0, velocidad = 0, pendiente = 0; // pendiente: lo que falta por recorrer tras una flecha o un arrastre
  let quieto = !suave, encima = false, enfocado = false, arrastre = null, visible = false, cuadro = 0, antes = 0;

  const medir = () => {
    const antesPaso = paso;
    ancho = vista.clientWidth;
    paso = originales[0].offsetWidth + parseFloat(getComputedStyle(pista).columnGap);
    vuelta = paso * originales.length;
    pos = antesPaso ? pos / antesPaso * paso : (paso - ancho) / 2; // empieza con la primera al centro
    // Copias suficientes para que nunca se vea el final de la cinta
    const grupos = Math.ceil(ancho / vuelta) + 1;
    while (pista.children.length < grupos * originales.length) {
      const copia = originales[pista.children.length % originales.length].cloneNode(true);
      copia.setAttribute('aria-hidden', 'true');
      copia.querySelector('a').tabIndex = -1;
      pista.append(copia);
    }
    tarjetas = [...pista.children];
    pintar();
  };
  const pintar = () => {
    const x = ((pos % vuelta) + vuelta) % vuelta;
    pista.style.transform = `translate3d(${-x}px,0,0)`;
    const medio = ancho / 2;
    tarjetas.forEach((li, i) => { // la del centro, más grande
      const lejos = Math.min(1, Math.abs(i * paso + (paso / 2) - x - medio) / medio);
      li.style.transform = `scale(${(1.04 - 0.16 * lejos * lejos).toFixed(4)})`;
    });
  };
  const animar = (ahora) => {
    const dt = Math.min(0.05, (ahora - antes) / 1000);
    antes = ahora;
    if (!arrastre) {
      const meta = quieto || encima || enfocado ? 0 : paso / 6; // una tarjeta cada 6 segundos
      velocidad += (meta - velocidad) * (1 - Math.exp(-dt * 3)); // frena y arranca con suavidad
      const tramo = suave ? pendiente * (1 - Math.exp(-dt * 5)) : pendiente;
      pendiente -= tramo;
      pos += velocidad * dt + tramo;
    }
    pintar();
    cuadro = visible ? requestAnimationFrame(animar) : 0;
  };

  vista.classList.add('viva');
  medir();
  new ResizeObserver(medir).observe(vista);
  new IntersectionObserver(([e]) => { // solo trabaja mientras se ve
    visible = e.isIntersecting;
    if (visible && !cuadro) { antes = performance.now(); cuadro = requestAnimationFrame(animar); }
  }).observe(vista);

  document.querySelectorAll('.carrusel__barra [data-dir]').forEach((b) =>
    b.addEventListener('click', () => { pendiente += Number(b.dataset.dir) * paso; }));
  const marcarPausa = () => {
    pausa.classList.toggle('quieto', quieto);
    pausa.setAttribute('aria-label', quieto ? 'Reanudar movimiento' : 'Pausar movimiento');
  };
  pausa.addEventListener('click', () => { quieto = !quieto; marcarPausa(); });
  marcarPausa();

  vista.addEventListener('pointerenter', (e) => { encima = e.pointerType === 'mouse'; });
  vista.addEventListener('pointerleave', () => { encima = false; });
  // Con el teclado, la tarjeta enfocada va al centro
  vista.addEventListener('focusin', (e) => {
    if (!e.target.matches(':focus-visible')) return;
    enfocado = true;
    const x = ((pos % vuelta) + vuelta) % vuelta;
    pendiente = tarjetas.indexOf(e.target.closest('li')) * paso + paso / 2 - ancho / 2 - x;
  });
  vista.addEventListener('focusout', () => { enfocado = false; });

  // Arrastrar con el mouse o el dedo, con inercia al soltar
  let arrastrado = false;
  vista.addEventListener('dragstart', (e) => e.preventDefault());
  vista.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    arrastrado = false;
    arrastre = { inicio: e.clientX, x: e.clientX, t: e.timeStamp, v: 0 };
    pendiente = 0;
  });
  addEventListener('pointermove', (e) => {
    if (!arrastre) return;
    if (!arrastrado && Math.abs(e.clientX - arrastre.inicio) < 6) return;
    if (!arrastrado) { arrastrado = true; vista.classList.add('arrastra'); }
    const dx = arrastre.x - e.clientX;
    arrastre.v = 0.7 * (dx / Math.max(1, e.timeStamp - arrastre.t)) + 0.3 * arrastre.v;
    arrastre.x = e.clientX;
    arrastre.t = e.timeStamp;
    pos += dx;
  });
  const soltar = (e) => {
    if (!arrastre) return;
    if (suave && arrastrado && e.timeStamp - arrastre.t < 80) pendiente = arrastre.v * 260;
    arrastre = null;
    velocidad = 0;
    vista.classList.remove('arrastra');
  };
  addEventListener('pointerup', soltar);
  addEventListener('pointercancel', soltar);
  // Un arrastre no debe abrir el reel
  vista.addEventListener('click', (e) => { if (arrastrado) { e.preventDefault(); arrastrado = false; } }, true);
})();
