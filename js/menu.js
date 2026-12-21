(() => {
  const datos = window.MENU;
  const lista = document.querySelector('.carta__lista');
  const filtros = document.querySelector('.carta__filtros');
  const estado = document.querySelector('.carta__estado');
  const campo = document.getElementById('buscar-plato');
  const barra = document.querySelector('.buscador');
  if (!datos || !lista) return;

  const limpiar = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const escapar = (t) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const precio = (p) => (typeof p === 'number' ? '$' + p.toFixed(2) : 'Precio a consultar');

  // Resalta las palabras buscadas sin importar tildes ni mayúsculas
  const resaltar = (texto, palabras) => {
    if (!palabras.length) return escapar(texto);
    const base = limpiar(texto).length === texto.length ? limpiar(texto) : null;
    if (!base) return escapar(texto);
    const marcas = new Array(texto.length).fill(false);
    palabras.forEach((p) => {
      let i = base.indexOf(p);
      while (i !== -1) { for (let k = i; k < i + p.length; k++) marcas[k] = true; i = base.indexOf(p, i + 1); }
    });
    let html = '', abierto = false;
    [...texto].forEach((c, i) => {
      if (marcas[i] && !abierto) { html += '<mark>'; abierto = true; }
      if (!marcas[i] && abierto) { html += '</mark>'; abierto = false; }
      html += escapar(c);
    });
    return html + (abierto ? '</mark>' : '');
  };

  // Con pocos platos sobran los filtros y el buscador grande; reaparecen solos al ampliar la carta
  const totalPlatos = datos.categorias.reduce((n, c) => n + c.platos.length, 0);
  filtros.hidden = datos.categorias.length < 2;
  campo.closest('.carta__buscar').hidden = totalPlatos < 5;

  let categoria = 'todas';
  const botones = ['todas', ...datos.categorias.map((c) => c.nombre)].map((nombre) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = nombre === 'todas' ? 'Todo' : nombre;
    b.setAttribute('aria-pressed', nombre === categoria);
    b.addEventListener('click', () => {
      categoria = nombre;
      botones.forEach((x) => x.setAttribute('aria-pressed', x === b));
      pintar();
    });
    filtros.append(b);
    return b;
  });

  const pintar = () => {
    const consulta = campo.value;
    const palabras = limpiar(consulta).split(' ').filter(Boolean);
    let total = 0;
    lista.innerHTML = datos.categorias
      .filter((c) => categoria === 'todas' || c.nombre === categoria)
      .map((c) => {
        const platos = c.platos.filter((p) => {
          const texto = limpiar(`${p.nombre} ${p.descripcion || ''} ${c.nombre}`);
          return palabras.every((w) => texto.includes(w));
        });
        total += platos.length;
        if (!platos.length) return '';
        const pedir = (p) => 'https://wa.me/593993456381?text=' + encodeURIComponent(`Hola, Ruta Sal. Quiero pedir: ${p.nombre}.`);
        return `<section class="grupo${totalPlatos === 1 ? ' grupo--unico' : ''}"><h2>${escapar(c.nombre)}</h2><ul>${platos.map((p, i) => `
          <li class="plato${p.foto ? ' plato--foto' : ''}" style="--i:${i}">
            ${p.foto ? `<img class="plato__foto" src="${escapar(p.foto)}" alt="${escapar(p.fotoTexto || p.nombre)}">` : ''}
            <div class="plato__texto">
              <div class="plato__fila"><h3>${resaltar(p.nombre, palabras)}</h3><span class="plato__precio">${precio(p.precio)}</span></div>
              ${p.descripcion ? `<p>${resaltar(p.descripcion, palabras)}</p>` : ''}
              <a class="plato__pedir" href="${pedir(p)}" target="_blank" rel="noopener"><img src="assets/img/whatsapp.svg" width="26" height="26" alt="">Pedir por WhatsApp</a>
            </div>
          </li>`).join('')}</ul></section>`;
      }).join('');

    if (!total) {
      lista.innerHTML = `<div class="carta__vacio"><p>No encontramos «${escapar(consulta.trim())}» en el menú.</p>
        <a class="boton" target="_blank" rel="noopener" href="https://wa.me/593993456381?text=${encodeURIComponent('Hola, Ruta Sal. ¿Tienen ' + consulta.trim() + '?')}">Pregúntanos por WhatsApp</a><br><button type="button">Ver todo el menú</button></div>`;
      lista.querySelector('button').addEventListener('click', () => {
        campo.value = '';
        botones[0].click(); // vuelve a «Todo»
        barra.q.value = '';
      });
    }
    estado.textContent = palabras.length ? `${total} ${total === 1 ? 'resultado' : 'resultados'} para «${consulta.trim()}»` : '';

    const url = new URL(location.href);
    if (consulta.trim()) url.searchParams.set('q', consulta.trim()); else url.searchParams.delete('q');
    history.replaceState(null, '', url);
  };

  // El buscador de la barra y el de la página van sincronizados
  const sincronizar = (desde, hacia) => { hacia.value = desde.value; pintar(); };
  campo.addEventListener('input', () => sincronizar(campo, barra.q));
  barra.q.addEventListener('input', () => sincronizar(barra.q, campo));
  barra.addEventListener('submit', (e) => {
    e.preventDefault();
    sincronizar(barra.q, campo);
    document.querySelector('.menu-btn[aria-expanded="true"]')?.click();
    lista.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  campo.value = barra.q.value = new URLSearchParams(location.search).get('q') || '';
  pintar();
})();
