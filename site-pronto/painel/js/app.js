import { api, isDemo } from './api.js';
import { viewEditor } from './editor.js';
import { viewMidia } from './midia.js';
import { viewMarca } from './marca.js';
import { viewProjetos } from './projetos.js';

const $app = document.getElementById('app');
const $toast = document.getElementById('toast');

/* ---------- utilidades (sempre textContent: dados de visitantes nunca viram HTML) ---------- */
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (v === true) e.setAttribute(k, '');
    else e.setAttribute(k, v);
  }
  kids.flat().forEach((c) => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return e;
}
let toastT;
function toast(msg, bad) {
  $toast.textContent = msg; $toast.className = 'toast show' + (bad ? ' bad' : '');
  clearTimeout(toastT); toastT = setTimeout(() => { $toast.className = 'toast'; }, 2600);
}
const STATUS = { novo: 'Novo', em_contato: 'Em contato', proposta: 'Proposta enviada', fechado: 'Fechado', perdido: 'Perdido' };
const fmtDate = (iso) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });

let state = { user: null, sections: [], quotes: [] };

/* ---------- login ---------- */
function renderLogin(msg) {
  const email = h('input', { type: 'email', id: 'email', required: true, autocomplete: 'username', value: isDemo ? 'demo@exemplo.com' : '' });
  const pass = h('input', { type: 'password', id: 'pass', required: !isDemo, autocomplete: 'current-password' });
  const err = h('div', { class: 'err', role: 'alert' }, msg || '');
  const btn = h('button', { class: 'btn lime', type: 'submit' }, 'Entrar');
  const form = h('form', { novalidate: true, onsubmit: async (ev) => {
    ev.preventDefault(); err.textContent = '';
    if (!email.value.trim() || (!isDemo && !pass.value)) { err.textContent = 'Preencha e-mail e senha.'; return; }
    btn.disabled = true; btn.textContent = 'Entrando…';
    try { state.user = await api.signIn(email.value.trim(), pass.value); await boot(); }
    catch (e) { err.textContent = e.message; btn.disabled = false; btn.textContent = 'Entrar'; }
  } },
    h('div', { class: 'brand' }, h('img', { src: 'logo.svg', alt: '' }), 'Solaris Energia'),
    h('h1', { style: 'font-size:1.5rem' }, 'Entrar no painel'),
    isDemo ? h('div', { class: 'demo-note' }, 'Modo demonstração: dados de exemplo, guardados só neste navegador. Qualquer e-mail entra.') : null,
    h('label', {}, 'E-mail', email), h('label', {}, 'Senha', pass), err, btn);
  $app.replaceChildren(h('main', { class: 'login' }, form));
  email.focus();
}

/* ---------- estrutura ---------- */
const ROUTES = { geral: 'Visão geral', secoes: 'Seções', projetos: 'Projetos', midia: 'Mídia', marca: 'Identidade visual', orcamentos: 'Orçamentos' };
function route() { const r = location.hash.slice(1).split('/')[0]; return ROUTES[r] ? r : 'geral'; }
function subRoute() { return decodeURIComponent(location.hash.slice(1).split('/')[1] || ''); }

function renderShell() {
  const r = route();
  const novos = state.quotes.filter((q) => q.status === 'novo' && !q.archived).length;
  const link = (id, label, extra) => h('a', { href: '#' + id, 'aria-current': r === id ? 'page' : false }, label, extra || null);
  const side = h('nav', { class: 'side', 'aria-label': 'Principal' },
    h('div', { class: 'brand' }, h('img', { src: 'logo-claro.svg', alt: '' }), 'Solaris'),
    link('geral', 'Visão geral'), link('secoes', 'Seções'), link('projetos', 'Projetos'), link('midia', 'Mídia'), link('marca', 'Identidade visual'),
    link('orcamentos', 'Orçamentos', novos ? h('span', { class: 'count', 'aria-label': novos + ' novos' }, novos) : null),
    h('div', { class: 'spacer' }),
    isDemo ? h('div', { class: 'who' }, 'Demonstração · sem login') : h('div', { class: 'who' }, state.user.email),
    isDemo ? null : h('button', { class: 'btn alt', onclick: async () => { await api.signOut(); state.user = null; renderLogin(); } }, 'Sair'));
  const main = h('main', { class: 'main', id: 'conteudo' });
  $app.replaceChildren(h('div', { class: 'shell' }, side, main));
  return main;
}

function pageHead(title, lead, extra) {
  return h('header', {}, h('div', {}, h('h1', {}, title), lead ? h('p', { class: 'lead' }, lead) : null),
    isDemo ? h('span', { class: 'badge-demo' }, 'MODO DEMONSTRAÇÃO') : null, extra || null);
}

/* ---------- visão geral ---------- */
function viewGeral(main) {
  const total = state.sections.length, vis = state.sections.filter((s) => s.visible).length;
  const novos = state.quotes.filter((q) => q.status === 'novo' && !q.archived).length;
  const rev = state.sections.filter((s) => s.needs_review).length;
  const kpi = (n, t) => h('div', { class: 'kpi' }, h('b', {}, n), h('span', {}, t));
  main.append(pageHead('Visão geral', 'Resumo do que está no site agora.'),
    h('div', { class: 'kpis' }, kpi(novos, 'orçamentos novos'), kpi(state.quotes.length, 'orçamentos no total'),
      kpi(vis + ' de ' + total, 'seções visíveis no site'), kpi(rev, 'seções que precisam de revisão')));
}

/* ---------- seções: arrastar, subir/descer, ocultar ---------- */
function viewSecoes(main) {
  const list = h('ul', { class: 'slist', id: 'slist' });
  let dragId = null;
  async function persistOrder(ids, okMsg) {
    try { await api.reorderSections(ids); state.sections = await api.listSections(); toast(okMsg || 'Ordem salva. O site segue essa ordem.'); }
    catch (e) { toast(e.message, true); state.sections = await api.listSections(); }
    draw();
  }
  function move(id, delta) {
    const ids = state.sections.map((s) => s.id), i = ids.indexOf(id), j = i + delta;
    if (j < 0 || j >= ids.length || id === 'hero' || (state.sections[j] && state.sections[j].id === 'hero')) return;
    ids.splice(j, 0, ids.splice(i, 1)[0]); persistOrder(ids);
  }
  function draw() {
    list.replaceChildren(...state.sections.map((s, i, arr) => {
      const li = h('li', { class: 'sitem' + (s.visible ? '' : ' off'), draggable: s.id === 'hero' ? false : 'true', 'data-id': s.id,
        ondragstart: (e) => { dragId = s.id; li.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', s.id); },
        ondragend: () => { dragId = null; li.classList.remove('drag'); list.querySelectorAll('.over').forEach((x) => x.classList.remove('over')); },
        ondragover: (e) => { if (dragId && dragId !== s.id && s.id !== 'hero') { e.preventDefault(); li.classList.add('over'); } },
        ondragleave: () => li.classList.remove('over'),
        ondrop: (e) => { e.preventDefault(); if (!dragId || dragId === s.id || dragId === 'hero' || s.id === 'hero') return;
          const ids = state.sections.map((x) => x.id); const from = ids.indexOf(dragId);
          ids.splice(from, 1); ids.splice(ids.indexOf(s.id) + (from < i ? 1 : 0), 0, dragId); persistOrder(ids); } },
        h('span', { class: 'handle', 'aria-hidden': 'true', title: 'Arraste para reordenar' }, '⠿'),
        h('div', {}, h('span', { class: 'sname' }, s.name), s.needs_review ? h('span', { class: 'review' }, 'precisa de revisão') : null,
          h('div', { class: 'smeta' }, 'Posição ' + (i + 1) + ' · id: ' + s.id + (s.id === 'hero' ? ' · fica sempre no topo' : '')),
          h('a', { class: 'btn alt sm editlink', href: '#secoes/' + s.id }, 'Editar textos, cores e imagens')),
        h('div', { class: 'moves' },
          h('button', { class: 'mv', 'aria-label': 'Subir ' + s.name, disabled: i === 0 || s.id === 'hero' || (arr[i - 1] && arr[i - 1].id === 'hero'), onclick: () => move(s.id, -1) }, '↑'),
          h('button', { class: 'mv', 'aria-label': 'Descer ' + s.name, disabled: i === arr.length - 1 || s.id === 'hero', onclick: () => move(s.id, 1) }, '↓')),
        h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: s.visible, disabled: s.id === 'hero', onchange: async (e) => {
          try { await api.updateSection(s.id, { visible: e.target.checked }); state.sections = await api.listSections(); toast(e.target.checked ? 'Seção visível no site.' : 'Seção oculta do site.'); }
          catch (er) { toast(er.message, true); state.sections = await api.listSections(); } draw(); } }), 'Visível'));
      return li;
    }));
  }
  draw();
  main.append(pageHead('Seções do site', 'Arraste (ou use as setas) para mudar a ordem em que as seções aparecem. Desligue "Visível" para ocultar uma seção do site sem apagá-la.'), list);
}

/* ---------- orçamentos ---------- */
let qFilter = 'ativos';
function viewOrcamentos(main) {
  const wrap = h('div', { class: 'qlist' });
  const filters = h('div', { class: 'filters', role: 'group', 'aria-label': 'Filtrar' });
  const opts = [['ativos', 'Ativos'], ['novo', 'Novos'], ['em_contato', 'Em contato'], ['proposta', 'Proposta'], ['fechado', 'Fechados'], ['arquivados', 'Arquivados']];
  const match = (q) => qFilter === 'arquivados' ? q.archived : qFilter === 'ativos' ? !q.archived : (!q.archived && q.status === qFilter);
  function draw() {
    filters.replaceChildren(...opts.map(([k, l]) => h('button', { class: 'chip', 'aria-pressed': String(qFilter === k), onclick: () => { qFilter = k; draw(); } }, l)));
    const rows = state.quotes.filter(match);
    wrap.replaceChildren(...(rows.length ? rows.map((q) => h('button', { class: 'qrow', onclick: () => openQuote(q) },
      h('div', {}, h('b', {}, q.name), h('small', {}, fmtDate(q.created_at) + (q.is_example ? ' · exemplo' : ''))),
      h('div', {}, q.city, h('small', {}, q.property_type || '—')), h('div', {}, q.phone),
      h('span', { class: 'st ' + q.status }, STATUS[q.status] || q.status))) : [h('div', { class: 'empty' }, 'Nenhum orçamento nesta lista.')]));
  }
  function openQuote(q) {
    const status = h('select', { id: 'q-status' }, ...Object.entries(STATUS).map(([k, l]) => h('option', { value: k, selected: k === q.status }, l)));
    const notes = h('textarea', { id: 'q-notes', maxlength: '2000' }); notes.value = q.internal_notes || '';
    const dlg = h('dialog', { 'aria-labelledby': 'q-title' });
    const save = async (extra) => {
      try { await api.updateQuote(q.id, { status: status.value, internal_notes: notes.value, ...extra }); state.quotes = await api.listQuotes(); toast('Salvo.'); dlg.close(); renderRoute(); }
      catch (e) { toast(e.message, true); }
    };
    const row = (t, v) => [h('dt', {}, t), h('dd', {}, v || '—')];
    dlg.append(h('div', { class: 'grid' }, h('h2', { id: 'q-title' }, q.name),
      h('dl', {}, ...row('Telefone', q.phone), ...row('Cidade', q.city), ...row('Imóvel', q.property_type), ...row('Instalação', q.install_type),
        ...row('Consumo', q.kwh_month ? q.kwh_month + ' kWh/mês' : ''), ...row('Recebido', fmtDate(q.created_at)), ...row('Mensagem', q.notes)),
      h('label', {}, 'Situação', status), h('label', {}, 'Observações internas (só a equipe vê)', notes),
      h('div', { class: 'actions' },
        h('button', { class: 'btn danger', onclick: () => save({ archived: !q.archived }) }, q.archived ? 'Desarquivar' : 'Arquivar'),
        h('button', { class: 'btn alt', onclick: () => dlg.close() }, 'Fechar'),
        h('button', { class: 'btn', onclick: () => save({}) }, 'Salvar'))));
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg); dlg.showModal();
  }
  draw();
  main.append(pageHead('Orçamentos', 'Pedidos enviados pelo formulário do site.'), filters, wrap);
}

/* ---------- roteamento e inicialização ---------- */
function renderRoute() {
  const main = renderShell(), r = route();
  if (r === 'secoes' && subRoute()) {
    viewEditor(main, subRoute(), { h, toast, api, state, pageHead }).catch((e) => { main.append(h('p', { class: 'err' }, e.message)); });
    return;
  }
  if (r === 'projetos') { viewProjetos(main, { h, toast, api, state, pageHead }).catch((e) => main.append(h('p', { class: 'err' }, e.message))); return; }
  if (r === 'midia') { viewMidia(main, { h, toast, api, state, pageHead }).catch((e) => main.append(h('p', { class: 'err' }, e.message))); return; }
  if (r === 'marca') { viewMarca(main, { h, toast, api, state, pageHead }).catch((e) => main.append(h('p', { class: 'err' }, e.message))); return; }
  ({ geral: viewGeral, secoes: viewSecoes, orcamentos: viewOrcamentos })[r](main);
}
async function boot() {
  if (!state.user) { renderLogin(); return; }
  if (!['admin', 'editor'].includes(state.user.role)) {
    await api.signOut(); state.user = null; renderLogin('Esta conta não tem permissão para acessar o painel.'); return;
  }
  try { [state.sections, state.quotes] = await Promise.all([api.listSections(), api.listQuotes()]); }
  catch (e) { renderLogin(e.message); return; }
  renderRoute();
}
// Orçamentos novos chegam de fora do painel: recarrega a lista ao navegar para Geral/Orçamentos e ao voltar para a aba.
const refreshQuotes = async () => { if (!state.user || !state.sections) return; try { state.quotes = await api.listQuotes(); renderRoute(); } catch (e) {} };
window.addEventListener('hashchange', () => { if (!state.user) return; const r = route(); if (r === 'geral' || r === 'orcamentos') refreshQuotes(); else renderRoute(); });
window.addEventListener('focus', () => { const r = route(); if (!subRoute() && (r === 'geral' || r === 'orcamentos')) refreshQuotes(); });
(async () => { try { state.user = await api.session(); } catch (e) { state.user = null; } await boot(); })();
