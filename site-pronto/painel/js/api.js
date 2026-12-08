// Camada de dados do painel. Duas implementações com a MESMA interface:
//  - demo:     dados de exemplo no navegador (localStorage); não toca no Supabase.
//  - supabase: fala com a API REST do Supabase (Auth + PostgREST) usando só a chave pública.
const cfg = window.SOLARIS_CONFIG || {};
export const isDemo = !(cfg.supabaseUrl && cfg.supabaseAnonKey);

const SECTIONS_SEED = [
  { id: 'hero', name: 'Banner principal', kind: 'hero', position: 1, visible: true, needs_review: false },
  { id: 'beneficios', name: 'Benefícios', kind: 'section', position: 2, visible: true, needs_review: false },
  { id: 'solucoes', name: 'Soluções', kind: 'tabs', position: 3, visible: true, needs_review: false },
  { id: 'projetos', name: 'Projetos', kind: 'gallery', position: 4, visible: true, needs_review: false },
  { id: 'como', name: 'Como funciona', kind: 'steps', position: 5, visible: true, needs_review: false },
  { id: 'orcamento', name: 'Solicitar orçamento', kind: 'form', position: 6, visible: true, needs_review: false },
];
const PROJECTS_SEED = [
  ['Projeto residencial', 'Residencial', 'Exemplo de apresentação de um sistema instalado em telhado residencial.', 'sv-residencial'],
  ['Projeto comercial', 'Comercial', 'Exemplo de apresentação de um sistema para loja, escritório ou estabelecimento.', 'sv-comercial'],
  ['Projeto industrial', 'Industrial', 'Exemplo de apresentação de um sistema de maior porte para uma operação industrial.', 'sv-industrial'],
].map(([title, category, summary, img], i) => ({ id: 'proj-' + (i + 1), title, category, summary, image_path: 'public/media/' + img + '.jpg', position: i + 1, visible: true, is_example: true }));
const QUOTES_SEED = [1, 2, 3, 4].map((n, i) => ({
  id: 'demo-' + n, name: 'Contato de exemplo ' + n, phone: '(00) 00000-000' + n, city: 'Cidade de exemplo',
  property_type: ['Residência', 'Comércio', 'Indústria', 'Residência'][i], install_type: 'Não sei ainda',
  kwh_month: null, notes: 'Mensagem de exemplo para demonstração do painel.', status: ['novo', 'novo', 'em_contato', 'proposta'][i],
  internal_notes: '', archived: false, created_at: new Date(Date.now() - i * 86400000).toISOString(), is_example: true,
}));

/* ---------- DEMO ---------- */
function demoApi() {
  const KEY = 'solaris-painel-demo';
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (v) return v; } catch (e) {} return { sections: SECTIONS_SEED, quotes: QUOTES_SEED, session: null }; };
  let mem = load();
  if (!mem.sections.some((x) => x.id === 'projetos')) { // salvamentos antigos: inclui a seção Projetos na posição 4
    mem.sections = mem.sections.map((x) => (x.position >= 4 ? { ...x, position: x.position + 1 } : x)).concat([SECTIONS_SEED[3]]);
  }
  mem.projects = mem.projects || PROJECTS_SEED.map((x) => ({ ...x }));
  mem.content = mem.content || {}; mem.versions = mem.versions || {}; mem.media = mem.media || []; mem.brand = mem.brand || { draft: null, published: {} };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };
  const INBOX = 'solaris-demo-quotes-inbox'; // orçamentos enviados pelo formulário do site de demonstração (mesmo navegador)
  const mergeInbox = () => {
    try { const box = JSON.parse(localStorage.getItem(INBOX) || '[]'); if (!box.length) return;
      const have = new Set(mem.quotes.map((q) => q.id)); box.forEach((q) => { if (!have.has(q.id)) mem.quotes.push(q); });
      localStorage.removeItem(INBOX); save(); } catch (e) {}
  };
  mergeInbox();
  return {
    mode: 'demo',
    async session() { return { email: 'demonstracao', role: 'admin' }; }, // demo: sem login
    async signIn(email) { mem.session = { email: email || 'demo@exemplo.com', role: 'admin' }; save(); return mem.session; },
    async signOut() { mem.session = null; save(); },
    async listSections() { return [...mem.sections].sort((a, b) => a.position - b.position); },
    async updateSection(id, patch) { mem.sections = mem.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)); save(); },
    async reorderSections(ids) { ids.forEach((id, i) => { mem.sections = mem.sections.map((s) => (s.id === id ? { ...s, position: i + 1 } : s)); }); save(); },
    async listQuotes() { mergeInbox(); return [...mem.quotes].sort((a, b) => b.created_at.localeCompare(a.created_at)); },
    async updateQuote(id, patch) { mem.quotes = mem.quotes.map((q) => (q.id === id ? { ...q, ...patch } : q)); save(); },
    async getContent(id) { const c = mem.content[id] || {}; return { draft: c.draft || null, published: c.published || {} }; },
    async saveDraft(id, fields) { mem.content[id] = { ...(mem.content[id] || {}), draft: fields }; save(); },
    async publish(id, fields) {
      mem.content[id] = { draft: null, published: fields };
      mem.versions[id] = [{ id: 'v' + Date.now(), created_at: new Date().toISOString(), origin: 'panel', fields }, ...(mem.versions[id] || [])].slice(0, 30); save();
    },
    async listVersions(id) { return mem.versions[id] || []; },
    async listMedia() { return [...mem.media].sort((a, b) => b.created_at.localeCompare(a.created_at)); },
    async updateMedia(id, patch) { mem.media = mem.media.map((m) => (m.id === id ? { ...m, ...patch } : m)); save(); },
    async deleteMedia(m) { mem.media = mem.media.filter((x) => x.id !== m.id); save(); },
    async listProjects() { return [...mem.projects].sort((a, b) => a.position - b.position); },
    async saveProject(p) {
      if (p.id) mem.projects = mem.projects.map((x) => (x.id === p.id ? { ...x, ...p } : x));
      else { const pos = Math.max(0, ...mem.projects.map((x) => x.position)) + 1; mem.projects.push({ ...p, id: 'proj-' + Date.now(), position: pos }); }
      save();
    },
    async deleteProject(id) { mem.projects = mem.projects.filter((x) => x.id !== id); save(); },
    async reorderProjects(ids) { mem.projects = mem.projects.map((x) => ({ ...x, position: ids.indexOf(x.id) + 1 })); save(); },
    mediaUrl(path) { return /^(public\/|data:)/.test(path || '') ? ((path || '').startsWith('public/') ? '../' + path : path) : ''; },
    async getBrand() { return { draft: mem.brand.draft, published: mem.brand.published || {} }; },
    async saveBrandDraft(tokens) { mem.brand = { ...mem.brand, draft: tokens }; save(); },
    async publishBrand(tokens) { mem.brand = { draft: null, published: tokens }; save(); },
    async uploadMedia(file, kind) {
      if (kind === 'video') { if (file.size > 40e6) throw new Error('Vídeo grande demais (máx. 40 MB).'); return { src: URL.createObjectURL(file), temporary: true }; }
      const bmp = await createImageBitmap(file); const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const src = c.toDataURL('image/jpeg', 0.82);
      if (mem.media.length >= 40) throw new Error('Biblioteca de demonstração cheia (40 itens). Exclua alguns.');
      const item = { id: 'm' + Date.now() + Math.random().toString(36).slice(2, 6), path: file.name, src, alt: '', mime: 'image/jpeg', size_bytes: Math.round(src.length * 0.75), created_at: new Date().toISOString() };
      mem.media.push(item); try { save(); } catch (e) {} return { src, mediaId: item.id };
    },
    async resetDemo() { mem = { sections: SECTIONS_SEED, quotes: QUOTES_SEED, projects: PROJECTS_SEED.map((x) => ({ ...x })), content: {}, versions: {}, media: [], brand: { draft: null, published: {} }, session: mem.session }; save(); },
  };
}

/* ---------- SUPABASE (REST) ---------- */
function supabaseApi() {
  const base = cfg.supabaseUrl.replace(/\/+$/, '');
  const SKEY = 'solaris-painel-session';
  let sess = null;
  try { sess = JSON.parse(sessionStorage.getItem(SKEY)); } catch (e) {}
  const store = (s) => { sess = s; try { s ? sessionStorage.setItem(SKEY, JSON.stringify(s)) : sessionStorage.removeItem(SKEY); } catch (e) {} };
  const fromAuth = (j) => ({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user_id: j.user && j.user.id, email: j.user && j.user.email });
  async function authCall(path, body) {
    const r = await fetch(base + '/auth/v1/' + path, { method: 'POST', headers: { apikey: cfg.supabaseAnonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 400 ? 'E-mail ou senha incorretos.' : (j.msg || j.error_description || 'Falha ao entrar.'));
    return j;
  }
  async function token() {
    if (!sess) throw new Error('Sessão expirada. Entre novamente.');
    if (sess.expires_at - 60 < Date.now() / 1000) {
      try { store(fromAuth(await authCall('token?grant_type=refresh_token', { refresh_token: sess.refresh_token }))); }
      catch (e) { store(null); throw new Error('Sessão expirada. Entre novamente.'); }
    }
    return sess.access_token;
  }
  async function rest(path, opts = {}) {
    const r = await fetch(base + '/rest/v1/' + path, {
      ...opts,
      headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + (await token()), 'Content-Type': 'application/json', Prefer: 'return=minimal', ...(opts.headers || {}) },
    });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || 'Erro ao falar com o banco (' + r.status + ').'); }
    return r.status === 204 ? null : r.json().catch(() => null);
  }
  const enc = encodeURIComponent;
  return {
    mode: 'supabase',
    async session() {
      if (!sess) return null;
      const rows = await rest('profiles?select=role&id=eq.' + enc(sess.user_id), { headers: { Prefer: '' } });
      const role = rows && rows[0] ? rows[0].role : 'none';
      return { email: sess.email, role };
    },
    async signIn(email, password) { store(fromAuth(await authCall('token?grant_type=password', { email, password }))); return this.session(); },
    async signOut() { try { await fetch(base + '/auth/v1/logout', { method: 'POST', headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + (sess ? sess.access_token : '') } }); } catch (e) {} store(null); },
    async listSections() { return rest('sections?select=*&order=position.asc', { headers: { Prefer: '' } }); },
    async updateSection(id, patch) { await rest('sections?id=eq.' + enc(id), { method: 'PATCH', body: JSON.stringify(patch) }); },
    async reorderSections(ids) { for (let i = 0; i < ids.length; i++) await rest('sections?id=eq.' + enc(ids[i]), { method: 'PATCH', body: JSON.stringify({ position: i + 1 }) }); },
    async listQuotes() { return rest('quote_requests?select=*&order=created_at.desc', { headers: { Prefer: '' } }); },
    async updateQuote(id, patch) { await rest('quote_requests?id=eq.' + enc(id), { method: 'PATCH', body: JSON.stringify(patch) }); },
    async getContent(id) {
      const rows = await rest('section_content?select=status,content&section_id=eq.' + enc(id), { headers: { Prefer: '' } }) || [];
      const f = (st) => { const r = rows.find((x) => x.status === st); return r ? (r.content && r.content.fields) || {} : null; };
      return { draft: f('draft'), published: f('published') || {} };
    },
    async _put(id, status, fields) {
      await rest('rpc/save_section_content', { method: 'POST', body: JSON.stringify({ p_section: id, p_status: status, p_fields: fields }) });
    },
    async saveDraft(id, fields) { await this._put(id, 'draft', fields); },
    async publish(id, fields) { await this._put(id, 'published', fields); },
    async listVersions(id) {
      const rows = await rest('content_versions?select=id,created_at,origin,content&section_id=eq.' + enc(id) + '&order=created_at.desc&limit=30', { headers: { Prefer: '' } }) || [];
      return rows.map((r) => ({ id: r.id, created_at: r.created_at, origin: r.origin, fields: (r.content && r.content.fields) || {} }));
    },
    async listMedia() {
      const rows = await rest('media?select=*&order=created_at.desc', { headers: { Prefer: '' } }) || [];
      return rows.map((m) => ({ ...m, src: base + '/storage/v1/object/public/media/' + m.path }));
    },
    async updateMedia(id, patch) { await rest('media?id=eq.' + enc(id), { method: 'PATCH', body: JSON.stringify(patch) }); },
    async deleteMedia(m) {
      const r = await fetch(base + '/storage/v1/object/media/' + m.path, { method: 'DELETE', headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + (await token()) } });
      if (!r.ok && r.status !== 404) throw new Error('Não foi possível excluir o arquivo (' + r.status + ').');
      await rest('media?id=eq.' + enc(m.id), { method: 'DELETE' });
    },
    async listProjects() { return rest('projects?select=*&order=position.asc', { headers: { Prefer: '' } }); },
    async saveProject(p) {
      const { id, ...body } = p;
      if (id) await rest('projects?id=eq.' + enc(id), { method: 'PATCH', body: JSON.stringify(body) });
      else { const all = await this.listProjects(); await rest('projects', { method: 'POST', body: JSON.stringify({ ...body, position: Math.max(0, ...all.map((x) => x.position)) + 1 }) }); }
    },
    async deleteProject(id) { await rest('projects?id=eq.' + enc(id), { method: 'DELETE' }); },
    async reorderProjects(ids) { for (let i = 0; i < ids.length; i++) await rest('projects?id=eq.' + enc(ids[i]), { method: 'PATCH', body: JSON.stringify({ position: i + 1 }) }); },
    mediaUrl(path) { return /^https:\/\//.test(path || '') ? path : (path ? base + '/storage/v1/object/public/media/' + path : ''); },
    async getBrand() {
      const rows = await rest('brand_settings?select=status,tokens', { headers: { Prefer: '' } }) || [];
      const f = (st) => { const r = rows.find((x) => x.status === st); return r ? r.tokens || {} : null; };
      return { draft: f('draft'), published: f('published') || {} };
    },
    async _brand(status, tokens) { await rest('brand_settings?on_conflict=status', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ status, tokens }) }); },
    async saveBrandDraft(tokens) { await this._brand('draft', tokens); },
    async publishBrand(tokens) { await this._brand('published', tokens); await rest('brand_settings?status=eq.draft', { method: 'DELETE' }); },
    async uploadMedia(file, kind) {
      const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5);
      const path = 'site/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
      const r = await fetch(base + '/storage/v1/object/media/' + path, { method: 'POST',
        headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + (await token()), 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false' }, body: file });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || 'Falha ao enviar o arquivo (' + r.status + ').'); }
      let mediaId = null;
      try { const ins = await rest('media', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ path, alt: '', mime: file.type, size_bytes: file.size }) }); mediaId = ins && ins[0] && ins[0].id; } catch (e) {}
      return { src: base + '/storage/v1/object/public/media/' + path, path, mediaId };
    },
    async resetDemo() {},
  };
}

export const api = isDemo ? demoApi() : supabaseApi();
