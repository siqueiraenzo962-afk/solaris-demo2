// Aplica no site o que foi PUBLICADO no painel: ordem e visibilidade das seções, textos (com cor/fonte por trecho),
// botões (texto, destino, cores) e imagens/vídeos. Se algo falhar, o site fica exatamente como está no código.
// Nunca usa innerHTML: todo texto entra por textContent e todo valor é validado antes de ser usado.
(function () {
  var cfg = window.SOLARIS_CONFIG || {};
  var useDb = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);
  var FONTS = ["'Outfit', 'Segoe UI', system-ui, sans-serif", "'Manrope', 'Segoe UI', system-ui, sans-serif", "Georgia, 'Times New Roman', serif", "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"];
  var hexOk = function (v) { return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v); };
  var hrefOk = function (v) { return typeof v === 'string' && /^(#[a-z0-9_-]+|https?:\/\/[^\s]+|mailto:[^\s]+|tel:[+0-9()\-\s]+)$/i.test(v); };
  var mediaOk = function (m) { return m && typeof m.src === 'string' && /^(https:\/\/|data:image\/|public\/)/.test(m.src); };

  /* ---------- criação/atualização segura de elementos ---------- */
  function setText(el, runs) {
    if (typeof runs === 'string') { el.textContent = runs; return; }
    el.textContent = '';
    runs.forEach(function (r) {
      var s = document.createElement('span'); s.textContent = String(r.t == null ? '' : r.t).slice(0, 3000);
      if (hexOk(r.c)) s.style.color = r.c;
      if (FONTS.indexOf(r.f) > -1) s.style.fontFamily = r.f;
      el.appendChild(s);
    });
  }
  function makeMedia(m, like) {
    var el;
    if (m.kind === 'video') {
      el = document.createElement('video'); el.muted = true; el.defaultMuted = true; el.loop = true; el.autoplay = true; el.playsInline = true; el.preload = 'metadata';
      el.setAttribute('muted', ''); el.setAttribute('playsinline', ''); el.src = m.src;
      if (m.alt) el.setAttribute('aria-label', m.alt); else el.setAttribute('aria-hidden', 'true');
    } else {
      el = document.createElement('img'); el.src = m.src; el.alt = m.alt || ''; el.decoding = 'async';
    }
    if (like) { if (like.className) el.className = like.className; if (like.id) el.id = like.id; }
    return el;
  }
  function setMedia(el, m) {
    var isVideo = el.tagName === 'VIDEO';
    if ((m.kind === 'video') === isVideo) {
      el.src = m.src;
      if (!isVideo) { el.alt = m.alt || ''; el.removeAttribute('srcset'); el.removeAttribute('sizes'); }
      return el;
    }
    var n = makeMedia(m, el); el.parentNode.replaceChild(n, el); return n;
  }
  function setButton(a, b) {
    var arr = a.querySelector('.arr'), kids = Array.prototype.slice.call(a.childNodes);
    kids.forEach(function (n) { if (n.nodeType === 3) a.removeChild(n); });
    var t = document.createTextNode(String(b.label || '').slice(0, 80) + (arr ? ' ' : ''));
    if (arr) a.insertBefore(t, arr); else a.appendChild(t);
    if (hexOk(b.bg)) a.style.background = b.bg;
    if (hexOk(b.fg)) a.style.color = b.fg;
    if (b.href && hrefOk(b.href) && a.tagName === 'A') {
      a.setAttribute('href', b.href);
      if (/^https?:/i.test(b.href)) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener noreferrer'); }
    }
  }

  /* ---------- onde cada campo do painel aparece no site: [seletor, tipo] ---------- */
  var T = 'text', B = 'button', M = 'media';
  function mapFor(id) {
    var m = {};
    if (id === 'hero') m = { lead: ['.hbot .lead', T], btn: ['.hbot a.pill-btn', B], card1n: ['.gcard:nth-child(1) b', T], card1t: ['.gcard:nth-child(1) span', T],
      card2t: ['.gcard:nth-child(2) span', T], card2img: ['.gcard:nth-child(2) img', M], bg: ['.hero-img', M] };
    if (id === 'beneficios') { m = { tag: ['#beneficios .tag', T], headline: ['#beneficios h2.big', T], sub: ['#beneficios .sub', T], btn: ['#beneficios .split a.pill-btn', B], photo: ['#beneficios .solo', M] };
      for (var i = 0; i < 3; i++) { var q = '#beneficios .tiles .tile:nth-child(' + (i + 1) + ') '; m['t' + i + 't'] = [q + 'h3', T]; m['t' + i + 'p'] = [q + 'p', T]; m['t' + i + 'img'] = [q + 'img', M]; } }
    if (id === 'solucoes') m = { tag: ['#solucoes .top .tag', T], title: ['#solucoes .top h2', T], btn: ['#solucoes .top a.pill-btn', B], sbtn: ['#solucoes .info a.pill-btn', B],
      s0t: ['#s-t', T], s0p: ['#s-p', T], s0img: ['#s-img', M] };
    if (id === 'projetos') m = { tag: ['#projetos .tag', T], title: ['#projetos h2', T], lead: ['#projetos .sub', T] };
    if (id === 'como') { m = { tag: ['#como .tag', T], headline: ['#como .head h2', T] };
      for (var j = 0; j < 5; j++) { var r = '#como .steps li:nth-child(' + (j + 1) + ') '; m['e' + j + 't'] = [r + 'h4', T]; m['e' + j + 'p'] = [r + 'p', T]; } }
    if (id === 'orcamento') m = { tag: ['#orcamento .tag', T], title: ['#orcamento h2', T], lead: ['#orcamento .lead', T],
      whats: ['#orcamento .contacts span:nth-child(1)', T], tel: ['#orcamento .contacts span:nth-child(2)', T], mail: ['#orcamento .contacts span:nth-child(3)', T], btn: ['#f button.pill-btn', B] };
    return m;
  }
  function cleanRuns(v) {
    if (!Array.isArray(v)) return null;
    var o = v.slice(0, 2000).filter(function (r) { return r && typeof r.t === 'string' && r.t; }); return o.length ? o : null;
  }
  var ov = { solu: {}, steps: {} };
  function applyFields(id, fields) {
    var map = mapFor(id);
    Object.keys(fields || {}).forEach(function (k) {
      var v = fields[k], mm;
      if ((mm = /^s(\d)(t|p|img)$/.exec(k)) && id === 'solucoes') { // abas de Soluções: guardadas para o clique nas abas
        var i = +mm[1]; ov.solu[i] = ov.solu[i] || {};
        if (mm[2] === 'img') { if (mediaOk(v)) ov.solu[i].img = v; } else { var rr = cleanRuns(v); if (rr) ov.solu[i][mm[2]] = rr; }
      }
      if ((mm = /^e(\d)img$/.exec(k)) && id === 'como') { if (mediaOk(v)) ov.steps[+mm[1]] = v; return; }
      var spec = map[k]; if (!spec) return;
      var el = document.querySelector(spec[0]); if (!el) return;
      if (spec[1] === T) { var runs = cleanRuns(v); if (runs) setText(el, runs); }
      else if (spec[1] === B) { if (v && typeof v === 'object') setButton(el, v); }
      else if (spec[1] === M) { if (mediaOk(v)) setMedia(el, v); }
    });
  }

  /* ---------- cores da identidade (somente os tokens conhecidos, só valores #RRGGBB) ---------- */
  var TOKENS = ['--color-primary', '--color-primary-light', '--color-accent', '--color-sun', '--color-bg', '--color-ink', '--color-primary-dark'];
  function applyBrand(t) {
    if (!t || typeof t !== 'object') return;
    TOKENS.forEach(function (k) { if (hexOk(t[k])) document.documentElement.style.setProperty(k, t[k]); });
  }

  /* ---------- ordem e visibilidade das seções ---------- */
  var ORDER = ['beneficios', 'solucoes', 'projetos', 'como', 'orcamento'];
  function applySections(rows, complete) {
    if (!rows || !rows.length) return;
    var pos = {}, vis = {};
    rows.forEach(function (r) { pos[r.id] = +r.position || 0; vis[r.id] = r.visible !== false; });
    var main = document.querySelector('main'), nav = document.querySelector('.links');
    var present = ORDER.filter(function (id) { return document.getElementById(id); });
    var shown = present.filter(function (id) { return complete ? vis[id] !== false : vis[id] === true; });
    var sorted = shown.slice().sort(function (a, b) { return (pos[a] || 99) - (pos[b] || 99); });
    sorted.forEach(function (id) { main.appendChild(document.getElementById(id)); });
    present.forEach(function (id) {
      var a = nav && nav.querySelector('a[href="#' + id + '"]');
      if (shown.indexOf(id) < 0) { document.getElementById(id).hidden = true; if (a) a.parentNode.removeChild(a); }
    });
    sorted.forEach(function (id) { var a = nav && nav.querySelector('a[href="#' + id + '"]'); if (a) nav.appendChild(a); });
  }

  /* ---------- projetos (cartões gerados a partir da lista publicada) ---------- */
  function projSrc(p, base) {
    var x = p.image_path || '';
    if (/^(public\/|data:image\/|https:\/\/)/.test(x)) return x;
    return x && base ? base + '/storage/v1/object/public/media/' + x.replace(/^\/+/, '') : '';
  }
  function renderProjects(list, base) {
    var wrap = document.getElementById('pj-list'), sec = document.getElementById('projetos'); if (!wrap || !sec) return;
    if (!list.length) { sec.hidden = true; var a = document.querySelector('.links a[href="#projetos"]'); if (a) a.parentNode.removeChild(a); return; }
    var ex = false; wrap.textContent = '';
    list.forEach(function (p) {
      var c = document.createElement('article'); c.className = 'pj-card';
      var src = projSrc(p, base);
      if (src) { var im = document.createElement('img'); im.src = src; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; c.appendChild(im); }
      var d = document.createElement('div');
      if (p.category) { var k = document.createElement('span'); k.className = 'pj-cat'; k.textContent = String(p.category).slice(0, 60); d.appendChild(k); }
      var h = document.createElement('h3'); h.textContent = String(p.title || '').slice(0, 120); d.appendChild(h);
      if (p.summary) { var q = document.createElement('p'); q.textContent = String(p.summary).slice(0, 300); d.appendChild(q); }
      c.appendChild(d);
      if (p.is_example) { ex = true; var b = document.createElement('span'); b.className = 'pj-ex'; b.textContent = 'Exemplo'; c.appendChild(b); }
      wrap.appendChild(c);
    });
    var fine = document.getElementById('pj-fine'); if (fine) fine.hidden = !ex;
  }

  /* ---------- leitura do que foi publicado ---------- */
  function load() {
    if (!useDb) { // modo demonstração: lê o que o painel de demonstração guardou NESTE navegador (mesma origem)
      try {
        var d = JSON.parse(localStorage.getItem('solaris-painel-demo'));
        if (!d || !d.sections) return Promise.resolve(null);
        var c = {}; Object.keys(d.content || {}).forEach(function (id) { c[id] = d.content[id].published || {}; });
        return Promise.resolve({ sections: d.sections, content: c, brand: d.brand && d.brand.published, projects: d.projects ? d.projects.filter(function (p) { return p.visible; }).sort(function (a, b) { return a.position - b.position; }) : null, complete: true });
      } catch (e) { return Promise.resolve(null); }
    }
    var base = cfg.supabaseUrl.replace(/\/+$/, ''), h = anonHeaders();
    var get = function (p) { return fetch(base + '/rest/v1/' + p, { headers: h }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
    return Promise.all([get('sections?select=id,position,visible&order=position.asc'), get('section_content?select=section_id,content&status=eq.published'), get('brand_settings?select=tokens&status=eq.published'), get('projects?select=title,category,summary,image_path,position,is_example&order=position.asc')]).then(function (res) {
      var c = {}; res[1].forEach(function (r) { c[r.section_id] = (r.content && r.content.fields) || {}; });
      return { sections: res[0], content: c, brand: res[2][0] && res[2][0].tokens, projects: res[3], base: base, complete: false }; // o banco só devolve as seções visíveis
    });
  }

  /* ---------- envio do formulário de orçamento ---------- */
  var PROP = ['Residência', 'Comércio', 'Indústria', 'Rural'], INST = ['Não sei ainda', 'Sistema novo', 'Ampliação', 'Manutenção'];
  function validateQuote(d) { // as mesmas regras do banco (o banco confere de novo: esta é só para avisar rápido)
    var digits = String(d.phone || '').replace(/\D/g, '');
    if (String(d.name || '').trim().length < 2) return 'Informe seu nome.';
    if (digits.length < 10 || d.phone.length > 30) return 'Informe um telefone com DDD.';
    if (String(d.city || '').trim().length < 2) return 'Informe sua cidade.';
    if (PROP.indexOf(d.property) < 0 || INST.indexOf(d.install) < 0) return 'Confira o tipo de imóvel e de instalação.';
    if (d.kwh != null && !(d.kwh >= 0 && d.kwh <= 10000000)) return 'Consumo inválido.';
    if (String(d.notes || '').length > 2000) return 'Mensagem longa demais (máximo 2000 caracteres).';
    return '';
  }
  function submitQuote(d, elapsed, trap) {
    var bad = validateQuote(d); if (bad) return Promise.resolve({ ok: false, error: bad });
    if (useDb) {
      var base = cfg.supabaseUrl.replace(/\/+$/, '');
      return fetch(base + '/rest/v1/rpc/submit_quote', { method: 'POST', headers: Object.assign(anonHeaders(), { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ p_name: d.name, p_phone: d.phone, p_city: d.city, p_property: d.property, p_install: d.install, p_kwh: d.kwh, p_notes: d.notes || null, p_website: trap || '', p_elapsed_ms: elapsed }) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (j) { return j && typeof j === 'object' ? j : { ok: false, error: 'Resposta inesperada.' }; })
        .catch(function () { return { ok: false, error: 'Não foi possível enviar agora. Tente novamente em instantes.' }; });
    }
    if (trap) return Promise.resolve({ ok: true, demo: true });
    if (elapsed < 2000) return Promise.resolve({ ok: false, error: 'Envio rápido demais. Confira os dados e tente de novo.' });
    try { // modo demonstração: guarda numa "caixa de entrada" local, que o painel de demonstração do mesmo endereço lê
      var box = JSON.parse(localStorage.getItem('solaris-demo-quotes-inbox') || '[]');
      box.push({ id: 'site-' + Date.now(), name: d.name.trim(), phone: d.phone.trim(), city: d.city.trim(), property_type: d.property, install_type: d.install, kwh_month: d.kwh, notes: d.notes || '', status: 'novo', internal_notes: '', archived: false, created_at: new Date().toISOString() });
      localStorage.setItem('solaris-demo-quotes-inbox', JSON.stringify(box.slice(-50)));
    } catch (e) { return Promise.resolve({ ok: false, error: 'Não foi possível guardar neste navegador.' }); }
    return Promise.resolve({ ok: true, demo: true });
  }

  // Chave nova ("sb_publishable_...") vai só no cabeçalho apikey; a chave antiga "anon" (um JWT, começa com eyJ) também pode ir em Authorization.
  function anonHeaders() { var h = { apikey: cfg.supabaseAnonKey }; if (/^eyJ/.test(cfg.supabaseAnonKey)) h.Authorization = 'Bearer ' + cfg.supabaseAnonKey; return h; }

  var timedOut = false;
  var ready = Promise.race([
    load().then(function (data) {
      if (!data || timedOut) return;
      try { applyBrand(data.brand); applySections(data.sections, data.complete); Object.keys(data.content).forEach(function (id) { applyFields(id, data.content[id]); });
        if (data.projects) renderProjects(data.projects, data.base); }
      catch (e) { if (window.console) console.warn('Conteúdo do painel não aplicado:', e); }
    }),
    new Promise(function (res) { setTimeout(function () { timedOut = true; res(); }, 1500); }),
  ]).catch(function () {});

  window.SolarisContent = { ready: ready, ov: ov, setText: setText, setMedia: setMedia, makeMedia: makeMedia, submitQuote: submitQuote, isDemo: !useDb };
})();
