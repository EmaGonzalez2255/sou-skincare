// SOU: comportamiento compartido por las tres páginas
(() => {
  const raiz = document.documentElement;
  // ?captura: sin transiciones, para sacar capturas de la página ya armada
  if (location.search.includes('captura')) raiz.classList.add('captura');

  // Tema: claro por defecto; la elección se recuerda en este navegador (si se puede)
  const botonTema = document.getElementById('boton-tema');
  if (botonTema) {
    botonTema.addEventListener('click', () => {
      const nuevo = raiz.getAttribute('data-tema') === 'oscuro' ? 'claro' : 'oscuro';
      raiz.setAttribute('data-tema', nuevo);
      try { localStorage.setItem('sou-tema', nuevo); } catch {}
      document.dispatchEvent(new CustomEvent('sou:tema'));
    });
  }

  // Menú del celular
  const botonMenu = document.getElementById('boton-menu');
  if (botonMenu) {
    const cerrar = () => { document.body.classList.remove('menu-abierto'); botonMenu.setAttribute('aria-expanded', 'false'); };
    botonMenu.addEventListener('click', () => {
      const abierto = document.body.classList.toggle('menu-abierto');
      botonMenu.setAttribute('aria-expanded', String(abierto));
    });
    document.querySelectorAll('.menu-movil a').forEach((a) => a.addEventListener('click', cerrar));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });
  }

  // Números que cuentan hasta su valor cuando aparecen
  const formato = (v, dec) => v.toLocaleString('es-AR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const contar = (el) => {
    const fin = parseFloat(el.dataset.contar);
    const dec = parseInt(el.dataset.decimales || '0', 10);
    if (raiz.classList.contains('captura') || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = formato(fin, dec); return; }
    const inicio = performance.now();
    const dur = 1400;
    const paso = (t) => {
      const k = Math.min(1, (t - inicio) / dur);
      const suave = 1 - Math.pow(1 - k, 3);
      el.textContent = formato(fin * suave, dec);
      if (k < 1) requestAnimationFrame(paso);
    };
    el.textContent = formato(0, dec);
    requestAnimationFrame(paso);
  };

  // Aparición al hacer scroll (y, de paso, los contadores de adentro)
  const alVer = (el) => {
    el.classList.add('visible');
    el.querySelectorAll('[data-contar]').forEach(contar);
    el.dispatchEvent(new CustomEvent('sou:visible'));
  };
  const revelables = document.querySelectorAll('.revelar');
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entradas) => {
      for (const e of entradas) if (e.isIntersecting) { alVer(e.target); obs.unobserve(e.target); }
    }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });
    revelables.forEach((el) => obs.observe(el));
  } else {
    revelables.forEach(alVer);
  }

  // Barra: sombra al bajar y la línea coral que muestra cuánto se leyó de la página
  const barra = document.querySelector('.barra');
  if (barra) {
    let pendiente = false;
    const actualizar = () => {
      pendiente = false;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      barra.classList.toggle('con-scroll', y > 8);
      barra.style.setProperty('--progreso', max > 0 ? Math.min(1, y / max).toFixed(4) : '0');
    };
    window.addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); } }, { passive: true });
    actualizar();
  }

  // Portadas: el teléfono de la app y el tablero de laboratorios se inclinan un poco siguiendo el mouse (solo con mouse y
  // si no se pidió menos movimiento)
  const figura = document.querySelector('.figura-portada, .tablero-portada');
  const quieto = raiz.classList.contains('captura') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (figura && !quieto && matchMedia('(pointer: fine)').matches) {
    const portada = figura.closest('.portada, .portada-noche') || figura.parentElement;
    portada.addEventListener('pointermove', (e) => {
      const r = portada.getBoundingClientRect();
      figura.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      figura.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    portada.addEventListener('pointerleave', () => { figura.style.setProperty('--px', '0'); figura.style.setProperty('--py', '0'); });
  }

  // Barra en la página de la app: el acceso de la sección que se está viendo queda marcado (Inicio, Para vos, Probala,
  // Planes). Cuenta como "actual" la última sección cuyo comienzo ya pasó por debajo de la barra.
  const secciones = [...document.querySelectorAll('section[data-nav]')];
  const accesos = [...document.querySelectorAll('.barra nav a[data-nav], .menu-movil a[data-nav]')];
  if (secciones.length && accesos.length) {
    let marcada = null;
    const marcarAcceso = () => {
      const linea = 90;
      let actual = null;
      for (const s of secciones) if (s.getBoundingClientRect().top <= linea) actual = s; else break;
      // pasadas las secciones marcadas (preguntas, lista de espera), no queda ningún acceso marcado
      if (actual) {
        const siguiente = actual.nextElementSibling;
        if (siguiente && siguiente.matches('section:not([data-nav])') && siguiente.getBoundingClientRect().top <= linea) actual = null;
      }
      const clave = actual ? actual.dataset.nav : null;
      if (clave === marcada) return;
      marcada = clave;
      accesos.forEach((a) => { if (a.dataset.nav === clave) a.setAttribute('aria-current', 'location'); else if (a.getAttribute('aria-current') !== 'page') a.removeAttribute('aria-current'); });
    };
    let pendienteNav = false;
    window.addEventListener('scroll', () => { if (!pendienteNav) { pendienteNav = true; requestAnimationFrame(() => { pendienteNav = false; marcarAcceso(); }); } }, { passive: true });
    marcarAcceso();
  }

  // Ir a una sección (barra, pie, botones con #ancla): la sección queda encuadrada en la pantalla, debajo de la barra.
  // Si entra entera, va centrada; si es más alta que la pantalla, su contenido arranca justo debajo de la barra (sin el
  // aire de arriba de la sección), para que se vea lo más posible, por ejemplo el botón de Premium en Planes.
  const misma = (u) => u.pathname.replace(/index\.html$/, '') === location.pathname.replace(/index\.html$/, '');
  const encuadrar = (destino, suave) => {
    const barraAlto = document.querySelector('.barra')?.offsetHeight || 0;
    const estilo = getComputedStyle(destino);
    const relleno = destino.tagName === 'SECTION' ? parseFloat(estilo.paddingTop) : 0;
    const rellenoAbajo = destino.tagName === 'SECTION' ? parseFloat(estilo.paddingBottom) : 0;
    const arriba = destino.getBoundingClientRect().top + window.scrollY + relleno;
    const alto = destino.offsetHeight - relleno - rellenoAbajo;
    const lugar = window.innerHeight - barraAlto;
    const margen = Math.max(16, (lugar - alto) / 2);
    let y = arriba - barraAlto - margen;
    // Si la sección marca lo que no se puede cortar (data-encuadre, por ejemplo el botón de Premium), en una pantalla baja
    // se baja un poco más para que eso entre entero, aunque el título quede en parte debajo de la barra
    const clave = destino.dataset.encuadre && destino.querySelector(destino.dataset.encuadre);
    if (clave) {
      const r = clave.getBoundingClientRect();
      const abajo = r.bottom + window.scrollY + 24 - window.innerHeight;
      y = Math.min(Math.max(y, abajo), r.top + window.scrollY - barraAlto - 16);
    }
    const lento = suave && !raiz.classList.contains('captura') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: Math.max(0, y), behavior: lento ? 'smooth' : 'instant' });
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a || a.target || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const url = new URL(a.href, location.href);
    if (!url.hash || !misma(url)) return;
    const destino = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!destino) return;
    e.preventDefault();
    history.pushState(null, '', url.hash);
    encuadrar(destino, true);
  });
  // Al llegar desde otra página con #ancla (por ejemplo, "Planes" desde la de laboratorios), se encuadra igual
  if (location.hash.length > 1) {
    const destino = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (destino) window.addEventListener('load', () => encuadrar(destino, false));
  }

  // Preguntas: una abierta a la vez
  document.querySelectorAll('.pregunta button').forEach((boton) => {
    boton.addEventListener('click', () => {
      const pregunta = boton.closest('.pregunta');
      const abrir = !pregunta.classList.contains('abierta');
      pregunta.parentElement.querySelectorAll('.pregunta').forEach((p) => {
        p.classList.remove('abierta');
        p.querySelector('button').setAttribute('aria-expanded', 'false');
      });
      if (abrir) { pregunta.classList.add('abierta'); boton.setAttribute('aria-expanded', 'true'); }
    });
  });

  // Formularios de aviso: es una página de demostración, no se envía nada; se muestra el agradecimiento
  document.querySelectorAll('[data-abrir-puerta]').forEach((b) => b.addEventListener('click', () => {
    const puerta = b.closest('.puerta');
    puerta.classList.add('abierta');
    const campo = puerta.querySelector('input');
    if (campo) campo.focus();
  }));
  document.querySelectorAll('form[data-aviso]').forEach((form) => form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    form.closest('[data-formulario]').classList.add('listo');
  }));
})();
