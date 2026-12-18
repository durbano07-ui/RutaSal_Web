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

  // Carrusel de reels: gira sin fin si todos caben; si no, desplaza
  const vista = document.querySelector('.carrusel__vista');
  if (!vista) return;
  const pista = vista.querySelector('.carrusel__pista');
  let ocupado = false;
  const mover = async (dir) => {
    const paso = pista.children[1].offsetLeft - pista.children[0].offsetLeft;
    const tope = vista.scrollWidth - vista.clientWidth;
    if (tope > 4) {
      const fin = dir > 0 ? vista.scrollLeft >= tope - 4 : vista.scrollLeft <= 4;
      const destino = fin ? (dir > 0 ? 0 : tope) : vista.scrollLeft + dir * paso;
      vista.scrollTo({ left: destino, behavior: suave ? 'smooth' : 'auto' });
      return;
    }
    if (ocupado) return;
    ocupado = true;
    vista.style.overflow = 'hidden';
    const sale = dir > 0 ? pista.firstElementChild : pista.lastElementChild;
    const copia = sale.cloneNode(true);
    if (dir > 0) pista.append(copia); else pista.prepend(copia);
    const cuadros = dir > 0 ? ['none', `translateX(${-paso}px)`] : [`translateX(${-paso}px)`, 'none'];
    await pista.animate({ transform: cuadros }, { duration: suave ? 450 : 0, easing: 'ease-in-out' }).finished;
    sale.remove();
    vista.scrollLeft = 0;
    vista.style.overflow = '';
    ocupado = false;
  };
  document.querySelectorAll('.carrusel__flecha').forEach((b) =>
    b.addEventListener('click', () => mover(Number(b.dataset.dir))));
})();
