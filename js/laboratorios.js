// Página para laboratorios: los gráficos de ejemplo de los informes y el carrusel de "Qué incluye"
(() => {
  const G = window.SOUGraficos;
  const pct = (v) => G.fmt(v) + '%';
  const unaSerie = [{ nombre: '', color: 'var(--g-2)' }];

  // Ejemplos ilustrativos de los informes
  G.barras(document.getElementById('g-activos'), {
    descripcion: 'Ejemplo: activos más buscados, en porcentaje de las búsquedas del mes',
    series: unaSerie, formato: pct, grosor: 16, alturaFila: 32, anchoEtiqueta: 132, anchoFinal: 44,
    filas: [['Niacinamida', 18], ['Retinol', 15], ['Ácido hialurónico', 13], ['Vitamina C', 12], ['Ácido salicílico', 9], ['Protector solar', 8], ['Ácido glicólico', 6]]
      .map(([nombre, v]) => ({ nombre, valores: [v], detalle: 'de las búsquedas' })),
  });
  G.barras(document.getElementById('g-conflictos'), {
    descripcion: 'Ejemplo: conflictos más frecuentes en las rutinas cargadas',
    series: [{ nombre: '', color: 'var(--g-3)' }], formato: pct, grosor: 16, alturaFila: 40, anchoEtiqueta: 190, anchoFinal: 44,
    filas: [['Mismo exfoliante, dos veces', 34], ['Retinol y ácidos, misma noche', 27], ['Peróxido y retinol juntos', 14], ['Sin lista de ingredientes', 9]]
      .map(([nombre, v]) => ({ nombre, valores: [v], detalle: 'de las rutinas con alerta' })),
  });

  const REGIONES = {
    amba: [['Protectores solares', 26], ['Sérums', 23], ['Limpiadores', 19], ['Hidratantes', 18], ['Exfoliantes', 14]],
    cordoba: [['Sérums', 25], ['Protectores solares', 24], ['Hidratantes', 20], ['Limpiadores', 18], ['Exfoliantes', 13]],
    rosario: [['Protectores solares', 27], ['Hidratantes', 22], ['Sérums', 20], ['Limpiadores', 19], ['Exfoliantes', 12]],
    mendoza: [['Hidratantes', 28], ['Protectores solares', 25], ['Sérums', 19], ['Limpiadores', 17], ['Exfoliantes', 11]],
  };
  const filasRegion = (r) => REGIONES[r].map(([nombre, v]) => ({ nombre, valores: [v], detalle: 'de los escaneos' }));
  const gRegiones = G.barras(document.getElementById('g-regiones'), {
    descripcion: 'Ejemplo: categorías más escaneadas en la región elegida',
    series: [{ nombre: '', color: 'var(--g-1)' }], formato: pct, grosor: 16, alturaFila: 32, anchoEtiqueta: 150, anchoFinal: 44, maximo: 30,
    filas: filasRegion('amba'),
  });
  const pestanas = [...document.querySelectorAll('.regiones button')];
  pestanas.forEach((b) => b.addEventListener('click', () => {
    pestanas.forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    gRegiones.actualizar(filasRegion(b.dataset.region));
  }));

  // "Qué incluye": el carrusel de los cuatro informes. La pestaña, la tarjeta del centro y el punto activos van siempre
  // juntos. Pasa solo cada 7 segundos (lo cuenta un temporizador que se frena y sigue desde donde quedó; la barrita de
  // la pestaña acompaña con la misma duración); se frena mientras el mouse o el foco están encima, cuando no se ve en
  // pantalla y con el botón de pausa; no pasa solo si se pidió menos movimiento.
  const carrusel = document.querySelector('[data-carrusel]');
  if (carrusel) {
    const raiz = document.documentElement;
    const pista = carrusel.querySelector('[data-pista]');
    const tarjetas = [...pista.children];
    const pestanasInf = [...carrusel.querySelectorAll('.carrusel-pestanas [role="tab"]')]; // solo las del carrusel, no las de región
    const puntos = [...carrusel.querySelectorAll('.carrusel-puntos i')];
    const n = tarjetas.length;
    // Vuelta completa: una copia del último informe va antes del primero y una del primero después del último, así con el
    // primero en el centro asoma el cuarto a la izquierda (y al revés). Si el pase cae en una copia, cuando termina de
    // deslizarse salta sin animación al informe de verdad, que se ve igual.
    tarjetas.forEach((t, k) => { t.dataset.k = k; });
    const copiar = (t) => {
      const c = t.cloneNode(true);
      c.classList.add('copia');
      c.classList.remove('activa');
      ['id', 'role', 'aria-labelledby'].forEach((a) => c.removeAttribute(a));
      c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
      c.querySelectorAll('button, a, [tabindex]').forEach((e) => e.setAttribute('tabindex', '-1'));
      return c;
    };
    const copiaInicio = copiar(tarjetas[n - 1]);
    const copiaFin = copiar(tarjetas[0]);
    pista.prepend(copiaInicio);
    pista.append(copiaFin);
    const todas = [...pista.children];
    const quieto = raiz.classList.contains('captura') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    let actual = 0;
    const INTERVALO = 7000;
    let reiniciarPase = () => {};

    const marcar = (i) => {
      actual = i;
      todas.forEach((t) => t.classList.toggle('activa', Number(t.dataset.k) === i));
      tarjetas.forEach((t, k) => t.setAttribute('aria-hidden', String(k !== i)));
      pestanasInf.forEach((p, k) => { p.setAttribute('aria-selected', String(k === i)); p.tabIndex = k === i ? 0 : -1; });
      puntos.forEach((p, k) => p.classList.toggle('activo', k === i));
      // En el celular cada tarjeta tiene su altura: la ventana se ajusta a la activa, así las flechas quedan pegadas
      pista.style.setProperty('--alto-activa', tarjetas[i].offsetHeight + 'px');
      reiniciarPase();
    };
    const centrar = (t, suave) => pista.scrollTo({ left: t.offsetLeft - (pista.clientWidth - t.offsetWidth) / 2, behavior: suave && !quieto ? 'smooth' : 'auto' });
    // i puede ser -1 (antes del primero: la copia del último) o n (después del último: la copia del primero)
    const ir = (i, suave = true) => {
      centrar(i < 0 ? copiaInicio : i >= n ? copiaFin : tarjetas[i], suave);
      marcar((i + n) % n);
    };

    pestanasInf.forEach((p, k) => {
      p.addEventListener('click', () => ir(k));
      p.addEventListener('keydown', (e) => {
        const salto = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (salto) { e.preventDefault(); ir(actual + salto); pestanasInf[actual].focus(); }
      });
    });
    carrusel.querySelector('[data-anterior]').addEventListener('click', () => ir(actual - 1));
    carrusel.querySelector('[data-siguiente]').addEventListener('click', () => ir(actual + 1));
    puntos.forEach((p, k) => p.addEventListener('click', () => ir(k)));
    // Tocar una tarjeta que asoma la trae al centro
    todas.forEach((t) => t.addEventListener('click', (e) => {
      if (t.classList.contains('activa')) return;
      e.preventDefault();
      ir(t === copiaInicio ? -1 : t === copiaFin ? n : Number(t.dataset.k));
    }));
    // Cuando termina de deslizarse (con el dedo o con el pase): la del centro pasa a ser la activa y, si es una copia, salta
    // a la de verdad
    let espera;
    pista.addEventListener('scroll', () => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        const centro = pista.scrollLeft + pista.clientWidth / 2;
        let cerca = todas[0], dist = Infinity;
        todas.forEach((t) => { const d = Math.abs(t.offsetLeft + t.offsetWidth / 2 - centro); if (d < dist) { dist = d; cerca = t; } });
        const k = Number(cerca.dataset.k);
        if (cerca.classList.contains('copia')) centrar(tarjetas[k], false);
        if (k !== actual) marcar(k);
      }, 140);
    }, { passive: true });
    window.addEventListener('resize', () => ir(actual, false));

    // Pase automático
    if (!quieto) {
      carrusel.classList.add('con-pase', 'corriendo');
      const pausas = new Set();
      let restante = INTERVALO, inicio = 0, reloj = null;
      const parado = () => pausas.size > 0 || carrusel.classList.contains('detenido');
      const arrancar = () => { if (reloj || parado()) return; inicio = performance.now(); reloj = setTimeout(() => { reloj = null; restante = INTERVALO; ir(actual + 1); }, restante); };
      const frenar = () => { if (!reloj) return; clearTimeout(reloj); reloj = null; restante = Math.max(0, restante - (performance.now() - inicio)); };
      reiniciarPase = () => { frenar(); restante = INTERVALO; arrancar(); };
      const actualizarPausa = () => { carrusel.classList.toggle('en-pausa', pausas.size > 0); if (parado()) frenar(); else arrancar(); };
      const pausar = (motivo, si) => { si ? pausas.add(motivo) : pausas.delete(motivo); actualizarPausa(); };
      carrusel.addEventListener('pointerenter', () => pausar('mouse', true));
      carrusel.addEventListener('pointerleave', () => pausar('mouse', false));
      carrusel.addEventListener('focusin', () => pausar('foco', true));
      carrusel.addEventListener('focusout', (e) => { if (!carrusel.contains(e.relatedTarget)) pausar('foco', false); });
      document.addEventListener('visibilitychange', () => pausar('pestana', document.hidden));
      if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => pausar('fuera', !e.isIntersecting), { threshold: 0.3 }).observe(carrusel);
      const botonPausa = carrusel.querySelector('[data-pausa]');
      botonPausa.addEventListener('click', () => {
        const detener = !carrusel.classList.contains('detenido');
        carrusel.classList.toggle('detenido', detener);
        carrusel.classList.toggle('corriendo', !detener);
        botonPausa.setAttribute('aria-label', detener ? 'Reanudar el pase automático' : 'Pausar el pase automático');
        botonPausa.title = detener ? 'Reanudar' : 'Pausar';
        if (detener) frenar(); else reiniciarPase();
      });
    }
    // ?informe=2 abre el carrusel en ese informe (1 a 4), para mostrarlo o sacar capturas
    const pedido = parseInt(new URLSearchParams(location.search).get('informe') || '', 10);
    const inicial = pedido >= 1 && pedido <= n ? pedido - 1 : 0;
    ir(inicial, false);
    requestAnimationFrame(() => ir(inicial, false));
  }

})();
