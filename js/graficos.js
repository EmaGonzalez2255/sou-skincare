// Gráficos en SVG, sin librerías. Se dibujan al ancho real del contenedor (y se redibujan si cambia), con colores que
// salen de variables CSS: al cambiar el tema no hace falta redibujar. Cada gráfico tiene tooltip al pasar el mouse o con
// el teclado, y su tabla al lado (en el HTML), así ningún valor depende solo del tooltip.
window.SOUGraficos = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const nodo = (tag, attrs = {}, padre) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, v);
    if (padre) padre.appendChild(n);
    return n;
  };
  const texto = (padre, x, y, contenido, attrs = {}) => {
    const t = nodo('text', { x, y, ...attrs }, padre);
    t.textContent = contenido;
    return t;
  };
  const fmt = (v, dec = 0) => v.toLocaleString('es-AR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const usd = (v) => (v < 0 ? '−' : '') + 'USD ' + fmt(Math.abs(Math.round(v)));
  const compacto = (v) => {
    const a = Math.abs(v);
    const s = a >= 1000 ? fmt(a / 1000, a % 1000 === 0 ? 0 : 1) + ' mil' : fmt(a);
    return (v < 0 ? '−' : '') + s;
  };
  const pasoLindo = (rango, n) => {
    const bruto = rango / n;
    const p = Math.pow(10, Math.floor(Math.log10(bruto)));
    const f = bruto / p;
    return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
  };
  const marcasY = (min, max, n = 5) => {
    const paso = pasoLindo(max - min || 1, n);
    const ini = Math.floor(min / paso) * paso;
    const fin = Math.ceil(max / paso) * paso;
    const out = [];
    for (let v = ini; v <= fin + paso / 2; v += paso) out.push(Math.round(v * 1e6) / 1e6);
    return out;
  };

  // Tooltip: el valor manda, el nombre acompaña. Todo con textContent.
  const crearTooltip = (cont) => {
    const tip = document.createElement('div');
    tip.className = 'tooltip';
    tip.setAttribute('role', 'status');
    cont.appendChild(tip);
    return {
      mostrar(titulo, filas, x, y) {
        tip.replaceChildren();
        if (titulo) { const t = document.createElement('div'); t.className = 't-titulo'; t.textContent = titulo; tip.appendChild(t); }
        for (const f of filas) {
          const fila = document.createElement('div'); fila.className = 't-fila';
          if (f.color) { const i = document.createElement('i'); i.style.setProperty('--c', f.color); fila.appendChild(i); }
          const b = document.createElement('b'); b.textContent = f.valor; fila.appendChild(b);
          if (f.nombre) { const s = document.createElement('span'); s.textContent = f.nombre; fila.appendChild(s); }
          tip.appendChild(fila);
        }
        tip.classList.add('visible');
        const ancho = cont.clientWidth;
        const w = tip.offsetWidth;
        let izq = x + 14;
        if (izq + w > ancho) izq = x - w - 14;
        tip.style.left = Math.max(0, izq) + 'px';
        tip.style.top = Math.max(0, y - tip.offsetHeight - 10) + 'px';
      },
      ocultar() { tip.classList.remove('visible'); },
    };
  };

  // Redibuja al cambiar el ancho
  const responsivo = (cont, dibujar) => {
    let ancho = 0;
    const correr = () => {
      const w = cont.clientWidth;
      if (w && Math.abs(w - ancho) > 2) { ancho = w; dibujar(w); }
    };
    if ('ResizeObserver' in window) new ResizeObserver(correr).observe(cont);
    else window.addEventListener('resize', correr);
    correr();
    return () => { ancho = 0; correr(); };
  };

  /* Línea (una o más series en el mismo eje), con área suave opcional, línea del cero y marcas anotadas.
     opciones: { etiquetas, series: [{ nombre, valores, color, area }], formato, etiquetaX(i), marcas: [{ i, serie, texto, abajo }], alto } */
  function linea(cont, op) {
    const svgPadre = cont.querySelector('.lienzo') || cont;
    const tip = crearTooltip(cont);
    const formato = op.formato || ((v) => fmt(v));
    responsivo(svgPadre, (W) => {
      svgPadre.querySelector('svg')?.remove();
      const H = op.alto || 300;
      const m = { t: 18, r: op.margenDerecho ?? 18, b: 30, l: op.margenIzquierdo ?? 64 };
      const svg = nodo('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': op.descripcion || '' });
      svgPadre.appendChild(svg);
      const todos = op.series.flatMap((s) => s.valores);
      const ticks = marcasY(Math.min(0, op.yMin ?? 0, ...todos), Math.max(...todos), op.nTicks || 5);
      const y0 = ticks[0], y1 = ticks[ticks.length - 1];
      const n = op.etiquetas.length;
      const X = (i) => m.l + (i / (n - 1)) * (W - m.l - m.r);
      const Y = (v) => m.t + (1 - (v - y0) / (y1 - y0)) * (H - m.t - m.b);
      const grilla = nodo('g', { class: 'grilla' }, svg);
      for (const v of ticks) {
        nodo('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v) }, grilla);
        texto(svg, m.l - 10, Y(v) + 4, op.formatoEje ? op.formatoEje(v) : compacto(v), { 'text-anchor': 'end' });
      }
      if (y0 < 0) nodo('line', { x1: m.l, x2: W - m.r, y1: Y(0), y2: Y(0), class: 'eje', style: 'stroke: var(--texto-suave); opacity: .55' }, svg);
      for (let i = 0; i < n; i++) {
        const et = op.etiquetaX ? op.etiquetaX(i, W) : op.etiquetas[i];
        if (et) texto(svg, X(i), H - 8, et, { 'text-anchor': 'middle' });
      }
      for (const s of op.series) {
        const d = s.valores.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('');
        if (s.area) nodo('path', { d: `${d}L${X(n - 1)},${Y(Math.max(0, y0))}L${X(0)},${Y(Math.max(0, y0))}Z`, style: `fill:${s.color};opacity:.1` }, svg);
        nodo('path', { d, fill: 'none', style: `stroke:${s.color}`, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
      }
      // Marcas anotadas (punto con anillo del color de la superficie y un texto corto)
      for (const mk of op.marcas || []) {
        const s = op.series[mk.serie || 0];
        const cx = X(mk.i), cy = Y(s.valores[mk.i]);
        nodo('circle', { cx, cy, r: 5, style: `fill:${s.color};stroke:var(--superficie)`, 'stroke-width': 2 }, svg);
        const ancla = cx > W * 0.75 ? 'end' : cx < W * 0.2 ? 'start' : 'middle';
        // Arriba del punto: el texto fuerte primero y el detalle debajo; abajo del punto, igual
        const ty = mk.abajo ? cy + 22 : cy - 12 - (mk.detalle ? 15 : 0);
        texto(svg, cx, ty, mk.texto, { 'text-anchor': ancla, class: 'fuerte' });
        if (mk.detalle) texto(svg, cx, ty + 15, mk.detalle, { 'text-anchor': ancla });
      }
      // Etiqueta al final de cada línea
      if (op.etiquetaFinal) {
        op.series.forEach((s, k) => {
          const v = s.valores[n - 1];
          texto(svg, X(n - 1) + 8, Y(v) + 4 + (op.desfaseFinal?.[k] || 0), op.etiquetaFinal(s, v), { class: 'fuerte' });
        });
      }
      // Capa de hover: la cruz busca la X más cercana
      const cruz = nodo('line', { class: 'cruz', y1: m.t, y2: H - m.b }, svg);
      const puntos = op.series.map((s) => nodo('circle', { r: 4.5, style: `fill:${s.color};stroke:var(--superficie);opacity:0`, 'stroke-width': 2, 'pointer-events': 'none' }, svg));
      const zona = nodo('rect', { class: 'zona-hover', x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, tabindex: 0, 'aria-label': 'Recorrer los valores con las flechas' }, svg);
      let actual = n - 1;
      const marcar = (i) => {
        actual = i;
        const x = X(i);
        cruz.setAttribute('x1', x); cruz.setAttribute('x2', x);
        cont.classList.add('sobre');
        op.series.forEach((s, k) => { puntos[k].setAttribute('cx', x); puntos[k].setAttribute('cy', Y(s.valores[i])); puntos[k].style.opacity = 1; });
        const yMin = Math.min(...op.series.map((s) => Y(s.valores[i])));
        const r2 = svg.getBoundingClientRect(), cr = cont.getBoundingClientRect();
        const ex = r2.width / W, ey = r2.height / H;
        tip.mostrar(op.tituloTooltip ? op.tituloTooltip(i) : op.etiquetas[i], op.series.map((s) => ({ color: s.color, valor: formato(s.valores[i]), nombre: s.nombre })), (r2.left - cr.left) + x * ex, (r2.top - cr.top) + yMin * ey);
      };
      const salir = () => { cont.classList.remove('sobre'); puntos.forEach((p) => (p.style.opacity = 0)); tip.ocultar(); };
      zona.addEventListener('pointermove', (e) => {
        const r = svg.getBoundingClientRect();
        const px = ((e.clientX - r.left) / r.width) * W;
        marcar(Math.max(0, Math.min(n - 1, Math.round(((px - m.l) / (W - m.l - m.r)) * (n - 1)))));
      });
      zona.addEventListener('pointerleave', salir);
      zona.addEventListener('focus', () => marcar(actual));
      zona.addEventListener('blur', salir);
      zona.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { marcar(Math.min(n - 1, actual + 1)); e.preventDefault(); }
        if (e.key === 'ArrowLeft') { marcar(Math.max(0, actual - 1)); e.preventDefault(); }
      });
    });
  }

  /* Barras horizontales: una serie (un color) o apiladas (varias series, con 2 px de separación).
     opciones: { filas: [{ nombre, valores: [..], detalle }], series: [{ nombre, color }], formato, total(fila), resaltar(i), maximo } */
  function barras(cont, op) {
    const lienzo = cont.querySelector('.lienzo') || cont;
    const tip = crearTooltip(cont);
    const formato = op.formato || ((v) => fmt(v));
    const redibujar = responsivo(lienzo, (W) => {
      lienzo.querySelector('svg')?.remove();
      tip.ocultar();
      const grosor = op.grosor || 22;
      const filaH = op.alturaFila || grosor + 22;
      const etiq = op.anchoEtiqueta ?? Math.min(220, W * 0.38);
      const finales = op.anchoFinal ?? 84;
      const H = op.filas.length * filaH + 6;
      const svg = nodo('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': op.descripcion || '' });
      lienzo.appendChild(svg);
      const totales = op.filas.map((f) => f.valores.reduce((a, b) => a + b, 0));
      const max = op.maximo || Math.max(...totales);
      const ancho = W - etiq - finales;
      const XL = (v) => (v / max) * ancho;
      op.filas.forEach((f, i) => {
        const y = i * filaH + (filaH - grosor) / 2;
        const t = texto(svg, etiq - 12, y + grosor / 2 + 4.5, f.nombre, { 'text-anchor': 'end' });
        if (op.resaltar && op.resaltar(i)) t.setAttribute('class', 'fuerte');
        let x = etiq;
        const visibles = f.valores.map((v, k) => ({ v, k })).filter((s) => s.v > 0);
        visibles.forEach(({ v, k }, j) => {
          const ultimo = j === visibles.length - 1;
          const w = Math.max(XL(v) - (ultimo ? 0 : 2), 1.5);
          const color = op.series[k].color;
          const r = Math.min(4, w / 2);
          // Esquina redondeada solo en el extremo de los datos; recta contra la base
          const d = ultimo
            ? `M${x},${y}h${w - r}a${r},${r} 0 0 1 ${r},${r}v${grosor - 2 * r}a${r},${r} 0 0 1 -${r},${r}h-${w - r}z`
            : `M${x},${y}h${w}v${grosor}h-${w}z`;
          const seg = nodo('path', { d, style: `fill:${(op.colorFila && op.colorFila(i)) || color}`, class: 'marca-hover', tabindex: 0 }, svg);
          const mostrar = () => {
            const filas = op.series.length > 1
              ? f.valores.map((vv, kk) => ({ color: op.series[kk].color, valor: formato(vv), nombre: op.series[kk].nombre })).filter((_, kk) => f.valores[kk] > 0 || op.mostrarCeros)
              : [{ valor: formato(v), nombre: f.detalle || '' }];
            const r2 = svg.getBoundingClientRect();
            const cr = cont.getBoundingClientRect();
            tip.mostrar(f.nombre, filas, (r2.left - cr.left) + (x + w / 2) * (r2.width / W), (r2.top - cr.top) + y * (r2.height / H));
            seg.style.filter = 'brightness(1.08)';
          };
          const ocultar = () => { tip.ocultar(); seg.style.filter = ''; };
          seg.addEventListener('pointerenter', mostrar);
          seg.addEventListener('pointerleave', ocultar);
          seg.addEventListener('focus', mostrar);
          seg.addEventListener('blur', ocultar);
          x += XL(v);
        });
        const rotulo = op.total ? op.total(f, totales[i]) : formato(totales[i]);
        texto(svg, etiq + XL(totales[i]) + 8, y + grosor / 2 + 4.5, rotulo, { class: 'fuerte' });
      });
    });
    return { actualizar(filas) { op.filas = filas; redibujar(); } };
  }

  /* Barras divergentes alrededor de cero (positivos a la derecha, negativos a la izquierda).
     opciones: { filas: [{ nombre, valor, detalle, tooltip: [..] }], colorPositivo, colorNegativo, formato, resaltar(i) } */
  function divergentes(cont, op) {
    const lienzo = cont.querySelector('.lienzo') || cont;
    const tip = crearTooltip(cont);
    const formato = op.formato || ((v) => fmt(v));
    responsivo(lienzo, (W) => {
      lienzo.querySelector('svg')?.remove();
      const grosor = 18, filaH = 38;
      const etiq = Math.min(230, W * 0.4);
      const H = op.filas.length * filaH + 30;
      const svg = nodo('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': op.descripcion || '' });
      lienzo.appendChild(svg);
      const valores = op.filas.map((f) => f.valor);
      const min = Math.min(0, ...valores), max = Math.max(0, ...valores);
      const ticks = marcasY(min, max, 4);
      const t0 = ticks[0], t1 = ticks[ticks.length - 1];
      const m = { l: etiq + 50, r: 70 };
      const X = (v) => m.l + ((v - t0) / (t1 - t0)) * (W - m.l - m.r);
      const grilla = nodo('g', { class: 'grilla' }, svg);
      for (const v of ticks) {
        nodo('line', { x1: X(v), x2: X(v), y1: 0, y2: H - 24 }, grilla);
        texto(svg, X(v), H - 6, compacto(v), { 'text-anchor': 'middle' });
      }
      nodo('line', { x1: X(0), x2: X(0), y1: 0, y2: H - 24, style: 'stroke: var(--texto-suave); opacity: .6' }, svg);
      op.filas.forEach((f, i) => {
        const y = i * filaH + (filaH - grosor) / 2;
        const t = texto(svg, etiq, y + grosor / 2 + 4.5, f.nombre, { 'text-anchor': 'end' });
        if (op.resaltar && op.resaltar(i)) t.setAttribute('class', 'fuerte');
        const pos = f.valor >= 0;
        const xa = X(Math.min(0, f.valor)), w = Math.max(Math.abs(X(f.valor) - X(0)), 1.5);
        const r = Math.min(4, w / 2);
        const d = pos
          ? `M${xa},${y}h${w - r}a${r},${r} 0 0 1 ${r},${r}v${grosor - 2 * r}a${r},${r} 0 0 1 -${r},${r}h-${w - r}z`
          : `M${xa + w},${y}h-${w - r}a${r},${r} 0 0 0 -${r},${r}v${grosor - 2 * r}a${r},${r} 0 0 0 ${r},${r}h${w - r}z`;
        const color = pos ? op.colorPositivo : op.colorNegativo;
        const seg = nodo('path', { d, style: `fill:${color}`, class: 'marca-hover', tabindex: 0 }, svg);
        // El valor de una barra negativa va del otro lado del cero, donde hay lugar
        const lx = pos ? xa + w + 8 : X(0) + 8;
        texto(svg, lx, y + grosor / 2 + 4.5, formato(f.valor), { 'text-anchor': 'start', class: 'fuerte' });
        const mostrar = () => {
          const r2 = svg.getBoundingClientRect(), cr = cont.getBoundingClientRect();
          tip.mostrar(f.nombre, (f.tooltip || []).map((x) => ({ valor: x[0], nombre: x[1] })), (r2.left - cr.left) + (xa + w / 2) * (r2.width / W), (r2.top - cr.top) + y * (r2.height / H));
          seg.style.filter = 'brightness(1.08)';
        };
        const ocultar = () => { tip.ocultar(); seg.style.filter = ''; };
        seg.addEventListener('pointerenter', mostrar);
        seg.addEventListener('pointerleave', ocultar);
        seg.addEventListener('focus', mostrar);
        seg.addEventListener('blur', ocultar);
      });
    });
  }

  return { linea, barras, divergentes, fmt, usd, compacto };
})();
