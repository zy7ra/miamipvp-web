// MiamiPVP web: pestañas, Battlepass y compra con la Headless API de Tebex.
// El pago y la entrega los hace Tebex: aqui solo se crea la cesta, se inicia sesion con Cfx.re y se manda al checkout.
{
  const TEBEX_TOKEN = '15n4g-503d63b55135d9ff416eaf9be1cd86b0d9a88b30'; // token PUBLICO de la tienda (se puede compartir)
  const API = 'https://headless.tebex.io/api';
  // Lista de baneos: la publica el servidor en un Gist publico de esta cuenta (archivo mpvp_bans.json)
  const GH_USER = 'zy7ra';
  async function loadBanList() {
    const gists = await fetch(`https://api.github.com/users/${GH_USER}/gists?per_page=100`).then((r) => r.json());
    const g = (Array.isArray(gists) ? gists : []).find((x) => x.files && x.files['mpvp_bans.json']);
    if (!g) return null;
    const full = await fetch(`https://api.github.com/gists/${g.id}`, { cache: 'no-store' }).then((r) => r.json());
    return JSON.parse(full.files['mpvp_bans.json'].content);
  }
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
    unlock: '<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.5-2"/></svg>',
  };

  /* ---------- pestañas (por #hash) ---------- */
  const TABS = ['inicio', 'tienda', 'battlepass', 'vip', 'desbaneo', 'ayuda'];
  function route() {
    const h = location.hash.slice(1).split(/[&?]/)[0];
    const t = TABS.includes(h) ? h : 'inicio';
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('on', v.id === 'v-' + t));
    document.querySelectorAll('[data-tab]').forEach((a) => a.classList.toggle('on', a.dataset.tab === t));
    window.scrollTo({ top: 0 });
  }
  addEventListener('hashchange', route);
  route();

  /* ---------- VIP ---------- */
  const PERKS = [
    ['Sacar coches', '5 al día'], ['Correr más rápido', 'en la zona segura'], ['Chaleco automático', 'al entrar a la zona segura'],
    ['Mensaje al matar', 'lo ve quien mates'], ['Resetear K/D', 'empieza de cero cuando quieras'], ['TP al barrio', 'vuelve al barrio al momento'],
    ['Color del killfeed', '9 colores para tu nombre'], ['Reparar vehículo', 'en la zona segura y el barrio'],
    ['Recompensa diaria', '2 Micro y 5 Tec-9 · se acumula'], ['/vervip en Discord', 'mira cuántos días te quedan'],
  ];
  $('perks').innerHTML = PERKS.map(([t, d]) => `<div class="perk">${icon.check}<div><b>${t}</b><span>${d}</span></div></div>`).join('');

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
    ['¿Puedo pagar mi ban?', 'Depende de la razón. Ve a la pestaña Desbaneo, escribe el código que te sale al entrar y te dirá si se puede pagar y el precio. Ban temporal 5 €, permanente 20 €, programas externos 35 €. Si ya has pagado varios, el precio sube.'],
    ['¿Cómo funciona el VIP?', 'Compras los días en la web estando conectado y se activa al momento. Si ya eres VIP, los días se suman. Abre el menú M, pestaña VIP.'],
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

  const isUnban = (p) => /desban|unban/i.test(p.category?.name || '') || /desban|unban/i.test(p.name);
  const isVip = (p) => !isUnban(p) && (/vip/i.test(p.category?.name || '') || /vip/i.test(p.name));
  const unbanTier = (p) => (/extern|chet|program|cheat/i.test(p.name) ? 'cheat' : /perm/i.test(p.name) ? 'perm' : 'temp');
  const TIER_LABEL = { temp: 'Ban temporal', perm: 'Ban permanente', cheat: 'Programas externos' };
  function renderVip() {
    const vips = packages.filter(isVip).sort((a, b) => a.total_price - b.total_price);
    const plans = vips.map((p) => `<div class="plan tick${/siempre|lifetime/i.test(p.name) ? ' best' : ''}">
        <span>${esc(p.name.replace(/^VIP\s*[-·]?\s*/i, ''))}</span><b>${eur(p.total_price)}</b>
        <button class="btn buy" data-buy="${p.id}">${icon.crown}Comprar</button></div>`).join('');
    const html = vips.length ? plans : '<div class="empty">Muy pronto.</div>';
    $('plans').innerHTML = html;
    if ($('shopVip')) $('shopVip').innerHTML = vips.length ? `<div class="sec"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>VIP · <a href="#vip" style="color:var(--acc)">ver qué incluye</a></div><div class="plans">${plans}</div>` : '';
  }
  function renderShop() {
    renderVip();
    const bp = packages.filter((p) => !isVip(p) && !isUnban(p));
    if (!packages.length) { $('shop').innerHTML = '<div class="empty">Ahora mismo no hay nada a la venta.</div>'; return; }
    $('shop').innerHTML = bp.map((p) => `<div class="pkg tick">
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
      </div></div>`).join('') + '<div id="shopVip"></div>';
    renderVip();
  }

  async function loadShop() {
    try {
      const cats = await api(`/accounts/${TEBEX_TOKEN}/categories?includePackages=1`);
      packages = cats.flatMap((c) => c.packages || []);
      renderShop();
      const main = packages.find((p) => !isVip(p) && !isUnban(p));
      if (main) {
        const p = eur(main.total_price);
        document.querySelectorAll('.price').forEach((e) => (e.textContent = p));
        $('navPrice').textContent = p;
      }
    } catch (e) {
      $('shop').innerHTML = '<div class="empty">No se ha podido cargar la tienda. Prueba de nuevo en un rato.</div>';
      $('plans').innerHTML = '<div class="empty">No se ha podido cargar.</div>';
    }
  }

  // Paso 1: crear cesta y mandar a iniciar sesion con Cfx.re
  async function buy(pkgId, btn) {
    if (btn.dataset.code) store.set('mpvp_code', btn.dataset.code); else store.del('mpvp_code');
    const back = isUnban(packages.find((p) => p.id === pkgId) || {}) ? 'desbaneo' : 'tienda';
    store.set('mpvp_back', back);
    btn.disabled = true; btn.textContent = 'Un momento…';
    try {
      const basket = await api(`/accounts/${TEBEX_TOKEN}/baskets`, {
        method: 'POST',
        body: JSON.stringify({ complete_url: SITE + '?compra=ok#' + back, cancel_url: SITE + '#' + back, complete_auto_redirect: true }),
      });
      store.set('mpvp_basket', basket.ident);
      store.set('mpvp_pkg', String(pkgId));
      const auth = await api(`/accounts/${TEBEX_TOKEN}/baskets/${basket.ident}/auth?returnUrl=${encodeURIComponent(SITE + '?login=1#' + back)}`);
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
      await api(`/baskets/${ident}/packages`, { method: 'POST', body: JSON.stringify(Object.assign({ package_id: pkg, quantity: 1 }, store.get('mpvp_code') ? { variable_data: { codigo: store.get('mpvp_code') } } : {})) }).catch((e) => {
        if (!/already/i.test(e.message)) throw e;
      });
      const basket = await api(`/accounts/${TEBEX_TOKEN}/baskets/${ident}`);
      const url = basket.links && basket.links.checkout;
      if (!url) throw new Error('Tebex no ha devuelto el enlace de pago');
      store.del('mpvp_pkg'); store.del('mpvp_code');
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

  /* ---------- desbaneo: comprobar el código antes de dejar pagar ---------- */
  const fmtDate = (ts) => new Date(ts * 1000).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });
  $('ubForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = $('ubCode').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const out = $('ubResult');
    if (code.length < 4) { out.innerHTML = '<div class="ub-card tick bad">Escribe el código de tu ban.</div>'; return; }
    out.innerHTML = '<div class="ub-card tick">Comprobando…</div>';
    try {
      const list = await loadBanList();
      if (!list) { out.innerHTML = '<div class="ub-card tick bad">El comprobador de baneos aún no está activo. Abre un ticket en Discord.</div>'; return; }
      const b = list.bans[code];
      if (!b) { out.innerHTML = '<div class="ub-card tick bad">No hay ningún ban activo con ese código. Si ya pasó la fecha, ya puedes entrar.</div>'; return; }
      const r = { tier: b.t || null, permanent: b.p, expires: b.e, payable: !!b.t, why: b.w, category: b.c };
      const kind = r.category === 'cheat' ? 'Programas externos' : r.permanent ? 'Permanente' : 'Temporal';
      const info = `<div class="ub-info"><span>Código</span><b>${esc(code)}</b><span>Tipo</span><b>${kind}</b>
        <span>Duración</span><b>${r.permanent ? 'Permanente' : 'Hasta ' + fmtDate(r.expires)}</b></div>`;
      if (!r.payable) {
        out.innerHTML = `<div class="ub-card tick bad">${info}<p class="ub-no">Este ban no se puede pagar. ${esc(r.why || '')}</p></div>`;
        return;
      }
      const pkg = packages.filter(isUnban).find((p) => unbanTier(p) === r.tier);
      out.innerHTML = `<div class="ub-card tick ok">${info}
        <div class="buyrow"><div class="amount"><small>${TIER_LABEL[r.tier]} · IVA incluido</small>${pkg ? eur(pkg.total_price) : '—'}</div>
        ${pkg ? `<button class="btn buy" data-buy="${pkg.id}" data-code="${esc(code)}">${icon.unlock}Pagar desbaneo</button>` : '<span class="ub-no">Aún no está a la venta.</span>'}</div>
        <p class="ub-warn">Al pagar se quita el ban con el código ${esc(code)} en unos segundos. Inicia sesión en Tebex mejor con la cuenta de FiveM baneada.</p></div>`;
    } catch (err) {
      out.innerHTML = '<div class="ub-card tick bad">No se ha podido conectar con el servidor. Prueba más tarde o abre ticket.</div>';
    }
  });

  const qs = new URLSearchParams(location.search);
  const back = store.get('mpvp_back') || 'tienda';
  if (qs.has('compra')) {
    store.del('mpvp_basket'); store.del('mpvp_pkg'); store.del('mpvp_back');
    toast(back === 'desbaneo' ? '¡Pago hecho! Tu ban se quita en unos segundos. Ya puedes entrar al servidor.' : '¡Gracias por tu compra! Entra al servidor y abre el menú M.', 9000);
    history.replaceState(null, '', SITE + '#' + back);
    route();
  } else if (qs.has('login')) {
    history.replaceState(null, '', SITE + '#' + back);
    route();
    afterLogin();
  }

  loadShop();
}
