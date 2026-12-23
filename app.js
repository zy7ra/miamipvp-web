// MiamiPVP web: pestañas, Battlepass y compra con la Headless API de Tebex.
// El pago y la entrega los hace Tebex: aqui solo se crea la cesta, se inicia sesion con Cfx.re y se manda al checkout.
{
  const TEBEX_TOKEN = '15n4g-503d63b55135d9ff416eaf9be1cd86b0d9a88b30'; // token PUBLICO de la tienda (se puede compartir)
  const API = 'https://headless.tebex.io/api';
  const SITE = location.origin + location.pathname;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = (n) => Number(n).toFixed(2).replace('.', ',') + ' €';
  const money = (n) => '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
    del: (k) => { try { localStorage.removeItem(k); } catch {} },
  };
  const toast = (msg, ms = 4500) => { const t = $('toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add('hidden'), ms); };
  const icon = {
    money: '<svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>',
    crown: '<svg viewBox="0 0 24 24"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5z"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12l4 4 10-10"/></svg>',
  };

  /* ---------- pestañas (por #hash) ---------- */
  const TABS = ['inicio', 'tienda', 'battlepass', 'modos', 'ayuda'];
  function route() {
    const h = location.hash.slice(1).split(/[&?]/)[0];
    const t = TABS.includes(h) ? h : 'inicio';
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('on', v.id === 'v-' + t));
    document.querySelectorAll('[data-tab]').forEach((a) => a.classList.toggle('on', a.dataset.tab === t));
    window.scrollTo({ top: 0 });
  }
  addEventListener('hashchange', route);
  route();

  /* ---------- modos ---------- */
  const MODES = [
    { name: 'Lobby', desc: 'Zona segura donde apareces al entrar', img: 'img/lobby.jpg', tag: 'Inicio' },
    { name: 'FFA', desc: 'Todos contra todos', img: 'img/ffa.jpg', tag: 'Disponible' },
    { name: 'Bandas', desc: 'Pelea con tu banda', img: 'img/bandas.jpg', tag: 'Disponible' },
    { name: 'Redzone', desc: 'Muy pronto', img: 'img/redzone.jpg', tag: 'Próximamente', off: true },
  ];
  const modeCards = MODES.map((m) => `<div class="card tick${m.off ? ' off' : ''}">
      <div class="im" style="background-image:url('${m.img}')"><span class="lbl${m.off ? ' soon' : ''}">${m.tag}</span></div>
      <div class="ft"><b>${m.name}</b><span>${m.desc}</span></div></div>`).join('');
  $('homeModes').innerHTML = modeCards;
  $('modes').innerHTML = modeCards;

  /* ---------- battlepass (igual que Config.Battlepass del servidor) ---------- */
  const tiles = [];
  for (let l = 1; l <= 30; l++) {
    const big = l % 5 === 0, free = l % 3 === 0;
    tiles.push(`<div class="lvl${free ? ' free' : ' prem'}${big ? ' big' : ''}">
      <span class="n">${l}</span><span class="k">${free ? 'Gratis' : icon.crown.replace('<svg', '<svg style="width:12px;height:12px"')}</span>
      ${big ? icon.star : icon.money}<b>${money(big ? l * 5000 : l * 1000)}</b></div>`);
  }
  $('track').innerHTML = tiles.join('');

  /* ---------- ayuda ---------- */
  const FAQ = [
    ['¿Cómo recibo el Premium?', 'Al pagar, Tebex lo envía al servidor y se activa en tu cuenta en cuanto estés conectado. Después ábrelo en el menú M, pestaña Battlepass, y reclama tus recompensas.'],
    ['¿Tengo que estar conectado al servidor?', 'Sí. Compra estando dentro del servidor para que el Premium se active al momento.'],
    ['¿Con qué cuenta inicio sesión?', 'Con tu cuenta de Cfx.re, la misma que usas en FiveM. Así sabemos a qué jugador darle el Premium.'],
    ['¿Pierdo los niveles que ya tenía?', 'No. Tu progreso es el mismo; con Premium puedes reclamar también los niveles Premium que ya habías pasado.'],
    ['¿Cómo pago?', 'El pago lo hace Tebex, la tienda oficial de FiveM, con los métodos que ofrece en su pantalla de pago.'],
    ['Tengo un problema con mi compra', 'Escríbenos con el email del pago. Los reembolsos y la facturación los gestiona Tebex.'],
  ];
  $('faq').innerHTML = FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');

  /* ---------- tienda (Tebex Headless) ---------- */
  let packages = [];

  async function api(path, opts = {}) {
    const r = await fetch(API + path, { ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.detail || j.title || 'Error ' + r.status);
    return j.data ?? j;
  }

  function renderShop() {
    if (!packages.length) { $('shop').innerHTML = '<div class="empty">Ahora mismo no hay nada a la venta.</div>'; return; }
    $('shop').innerHTML = packages.map((p) => `<div class="pkg tick">
      <div class="pi" style="background-image:url('${esc(p.image || 'img/redzone.jpg')}'), url('img/redzone.jpg')"></div>
      <div class="pt">
        <span class="crown">${icon.crown}Premium</span>
        <h2>${esc(p.name)}</h2>
        <div class="desc">${p.description || ''}</div>
        <ul>
          <li>${icon.check}Desbloquea los 30 niveles del Battlepass</li>
          <li>${icon.check}Reclama también los niveles Premium que ya has pasado</li>
          <li>${icon.check}Se activa al momento estando en el servidor</li>
        </ul>
        <div class="buyrow">
          <div class="amount"><small>Pago único · IVA incluido</small>${eur(p.total_price)}</div>
          <button class="btn buy" data-buy="${p.id}">${icon.crown}Comprar</button>
        </div>
      </div></div>`).join('');
  }

  async function loadShop() {
    try {
      const cats = await api(`/accounts/${TEBEX_TOKEN}/categories?includePackages=1`);
      packages = cats.flatMap((c) => c.packages || []);
      renderShop();
      const main = packages[0];
      if (main) {
        const p = eur(main.total_price);
        document.querySelectorAll('.price').forEach((e) => (e.textContent = p));
        $('navPrice').textContent = p;
      }
    } catch (e) {
      $('shop').innerHTML = '<div class="empty">No se ha podido cargar la tienda. Prueba de nuevo en un rato.</div>';
    }
  }

  // Paso 1: crear cesta y mandar a iniciar sesion con Cfx.re
  async function buy(pkgId, btn) {
    btn.disabled = true; btn.textContent = 'Un momento…';
    try {
      const basket = await api(`/accounts/${TEBEX_TOKEN}/baskets`, {
        method: 'POST',
        body: JSON.stringify({ complete_url: SITE + '?compra=ok#tienda', cancel_url: SITE + '#tienda', complete_auto_redirect: true }),
      });
      store.set('mpvp_basket', basket.ident);
      store.set('mpvp_pkg', String(pkgId));
      const auth = await api(`/accounts/${TEBEX_TOKEN}/baskets/${basket.ident}/auth?returnUrl=${encodeURIComponent(SITE + '?login=1#tienda')}`);
      const link = (Array.isArray(auth) ? auth : []).find((a) => a.url);
      if (!link) throw new Error('No hay inicio de sesión disponible');
      location.href = link.url;
    } catch (e) {
      toast('No se ha podido empezar la compra: ' + e.message);
      btn.disabled = false; btn.innerHTML = icon.crown + 'Comprar';
    }
  }

  // Paso 2: de vuelta del login, añadir el paquete y abrir el pago de Tebex
  async function afterLogin() {
    const ident = store.get('mpvp_basket'), pkg = Number(store.get('mpvp_pkg'));
    if (!ident || !pkg) return;
    toast('Preparando el pago…', 15000);
    try {
      await api(`/baskets/${ident}/packages`, { method: 'POST', body: JSON.stringify({ package_id: pkg, quantity: 1 }) }).catch((e) => {
        if (!/already/i.test(e.message)) throw e;
      });
      const basket = await api(`/accounts/${TEBEX_TOKEN}/baskets/${ident}`);
      const url = basket.links && basket.links.checkout;
      if (!url) throw new Error('Tebex no ha devuelto el enlace de pago');
      store.del('mpvp_pkg');
      location.href = url;
    } catch (e) {
      toast('No se ha podido abrir el pago: ' + e.message + '. Vuelve a pulsar Comprar.', 8000);
      store.del('mpvp_basket'); store.del('mpvp_pkg');
    }
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-buy]');
    if (b) buy(Number(b.dataset.buy), b);
  });

  const qs = new URLSearchParams(location.search);
  if (qs.has('compra')) {
    store.del('mpvp_basket'); store.del('mpvp_pkg');
    toast('¡Gracias por tu compra! Entra al servidor y abre el menú M → Battlepass.', 9000);
    history.replaceState(null, '', SITE + '#tienda');
    route();
  } else if (qs.has('login')) {
    history.replaceState(null, '', SITE + '#tienda');
    route();
    afterLogin();
  }

  loadShop();
}
