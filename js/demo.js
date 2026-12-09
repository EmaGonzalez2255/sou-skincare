// "Probala": la rutina de Sofía y un producto nuevo para sumar. Las respuestas salen de las reglas documentadas en la
// Parte 1 del proyecto (retinoides con ácidos, peróxido con retinoides, vitamina C con niacinamida y producto sin la
// lista completa de ingredientes). Mientras nadie toque, la demo va pasando sola por los cuatro ejemplos.
(() => {
  const tel = document.getElementById('tel-demo');
  if (!tel) return;
  const opciones = [...document.querySelectorAll('.opcion')];
  const volver = document.getElementById('volver-demo');
  const escena = tel.querySelector('.escena');
  const r = (clave) => tel.querySelector(`[data-r="${clave}"]`);

  const FUENTE = 'Regla validada por una profesional. Fuente: bibliografía dermatológica.';
  const PRODUCTOS = {
    niacinamida: {
      nombre: 'Sérum de niacinamida 10%', clase: 'pr-niacinamida', forma: 'gotero',
      frasco: ['#bfe0e1', '#6fb0b3'], etiqueta: ['SÉRUM', 'Niacinamida', '10% · 30 ml'],
      estado: 'ok', titulo: 'Compatible', con: 'con toda tu rutina',
      porque: 'La niacinamida y la vitamina C se pueden usar juntas: la incompatibilidad que circula en redes no se sostiene en las fórmulas actuales.',
      uso: 'Dónde va', turnos: [['sun', 'Mañana', 'Después de la vitamina C y antes de la hidratante', true]],
      fuente: FUENTE, comprar: true,
    },
    glicolico: {
      nombre: 'Tónico con ácido glicólico 7%', clase: 'pr-glicolico', forma: 'frasco',
      frasco: ['#f3c3cb', '#d98b98'], etiqueta: ['TÓNICO', 'Ácido glicólico', '7% · 200 ml'],
      estado: 'alt', titulo: 'Conviene alternar', con: 'con tu sérum de retinol 0,3%',
      porque: 'Retinoides y exfoliantes ácidos juntos suman irritación. Usalos en noches distintas o en momentos separados.',
      uso: 'Cómo usarlos', turnos: [['moon', 'Noche A', 'Sérum de retinol'], ['moon', 'Noche B', 'Tónico glicólico', true]],
      fuente: FUENTE, comprar: true,
    },
    peroxido: {
      nombre: 'Gel de peróxido de benzoílo 5%', clase: 'pr-peroxido', forma: 'tubo',
      frasco: ['#cfcbef', '#8f88c9'], etiqueta: ['GEL', 'Peróxido de benzoílo', '5% · 30 g'],
      estado: 'mal', titulo: 'Conflicto conocido', con: 'con tu sérum de retinol 0,3%',
      porque: 'En la misma aplicación, el peróxido de benzoílo puede degradar algunos retinoides.',
      uso: 'Cómo usarlos', turnos: [['sun', 'Mañana', 'Gel de peróxido', true], ['moon', 'Noche', 'Sérum de retinol']],
      fuente: FUENTE, comprar: true,
    },
    local: {
      nombre: 'Crema de una marca local', clase: 'pr-local', forma: 'pote',
      frasco: ['#e6d8c6', '#b9a48c'], etiqueta: ['CREMA', 'Hidratante', '50 g'],
      estado: 'nd', titulo: 'Información insuficiente', con: 'le faltan ingredientes en el catálogo',
      porque: 'Este producto no tiene la lista completa de ingredientes, así que SOU no da un resultado categórico.',
      uso: 'Qué podés hacer', turnos: [['camera', 'Mandá una foto', 'Lo sumamos al catálogo y te avisamos']],
      fuente: 'Sin la lista completa no se aplica ninguna regla: preferimos no adivinar.', comprar: false,
    },
  };
  const ICONO_ESTADO = { ok: 'circle-check', alt: 'arrow-left-right', mal: 'triangle-alert', nd: 'circle-help' };

  const svgUso = (href, clase) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    if (clase) svg.setAttribute('class', clase);
    svg.setAttribute('aria-hidden', 'true');
    if (!clase) svg.setAttribute('viewBox', '0 0 32 32');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', href);
    svg.appendChild(use);
    return svg;
  };

  const completar = (p) => {
    const mini = r('mini');
    mini.className = 'mini ' + p.clase;
    mini.replaceChildren(svgUso('#p-' + p.forma));
    r('nombre').textContent = p.nombre;
    r('caja').className = 'app-resultado ' + p.estado;
    r('icono').replaceChildren(svgUso('#i-' + ICONO_ESTADO[p.estado], 'icono'));
    r('estado').textContent = p.titulo;
    r('con').textContent = p.con;
    r('porque').textContent = p.porque;
    r('titulo-uso').textContent = p.uso;
    const turnos = r('turnos');
    turnos.className = 'app-turnos' + (p.turnos.length === 1 ? ' uno' : '');
    turnos.replaceChildren(...p.turnos.map(([ic, titulo, texto, nuevo]) => {
      const div = document.createElement('div');
      if (nuevo) div.className = 'marcado';
      const b = document.createElement('b');
      b.append(svgUso('#i-' + ic, 'icono'), titulo);
      if (nuevo && p.estado !== 'nd') {
        const tag = document.createElement('span');
        tag.className = 'nuevo-tag';
        tag.textContent = 'nuevo';
        b.append(tag);
      }
      div.append(b, texto);
      return div;
    }));
    r('fuente').textContent = p.fuente;
    r('comprar').hidden = !p.comprar;
    r('foto').hidden = p.comprar;
  };

  const prepararEscena = (p) => {
    escena.style.setProperty('--fr-1', p.frasco[0]);
    escena.style.setProperty('--fr-2', p.frasco[1]);
    const [tipo, nombre, dato] = p.etiqueta;
    escena.querySelector('[data-e="tipo"]').textContent = tipo;
    escena.querySelector('[data-e="nombre"]').textContent = nombre;
    escena.querySelector('[data-e="dato"]').textContent = dato;
  };

  let temporizador = null;
  const mostrar = (clave) => {
    const p = PRODUCTOS[clave];
    clearTimeout(temporizador);
    opciones.forEach((o) => o.setAttribute('aria-pressed', String(o.dataset.producto === clave)));
    prepararEscena(p);
    completar(p);
    tel.dataset.estado = 'escaner';
    volver.classList.add('visible');
    temporizador = setTimeout(() => { tel.dataset.estado = 'resultado'; }, 1500);
  };
  const aLaRutina = () => {
    clearTimeout(temporizador);
    opciones.forEach((o) => o.setAttribute('aria-pressed', 'false'));
    tel.dataset.estado = 'rutina';
    volver.classList.remove('visible');
  };

  // Recorrido automático hasta que alguien toque
  let automatico = true;
  let indice = -1;
  let ciclo = null;
  const parar = () => { automatico = false; clearInterval(ciclo); };
  opciones.forEach((o) => o.addEventListener('click', () => {
    parar();
    mostrar(o.dataset.producto);
    // En el celular el teléfono queda debajo de las opciones: lo traemos a la vista
    if (window.innerWidth < 1040) tel.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
  volver.addEventListener('click', () => { parar(); aLaRutina(); });

  // ?demo=glicolico (u otro producto) abre la demo con ese resultado: sirve para mostrarlo directo o para las capturas
  const pedido = new URLSearchParams(location.search).get('demo');
  if (pedido && PRODUCTOS[pedido]) {
    parar();
    mostrar(pedido);
    clearTimeout(temporizador);
    tel.dataset.estado = new URLSearchParams(location.search).has('escaner') ? 'escaner' : 'resultado';
  }

  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const zona = document.getElementById('probala');
  if (!reducir && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && automatico && !ciclo) {
        const avanzar = () => {
          if (!automatico || document.hidden) return;
          indice = (indice + 1) % opciones.length;
          mostrar(opciones[indice].dataset.producto);
        };
        setTimeout(avanzar, 2200);
        ciclo = setInterval(avanzar, 8000);
      } else if (!e.isIntersecting && ciclo) {
        clearInterval(ciclo); ciclo = null;
      }
    }, { threshold: 0.35 });
    obs.observe(zona);
  }
})();
