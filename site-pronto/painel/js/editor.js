// Editor de conteúdo de uma seção: textos (cor/fonte por trecho), botões, imagens/vídeos, "voltar ao padrão".
import { SCHEMA, COLORS, FONTS, SECTION_LINKS, hexOk, hrefOk, clean, same } from './schema.js';

let C;
export const setCtx = (c) => { C = c; };
/* ---- copiar código ---- */
export async function copy(text, input) {
  try { await navigator.clipboard.writeText(text); C.toast('Código ' + text + ' copiado.'); return; } catch (e) {}
  try { const t = input || C.h('input', { value: text }); if (!input) document.body.append(t); t.select(); const ok = document.execCommand('copy'); if (!input) t.remove(); if (ok) { C.toast('Código ' + text + ' copiado.'); return; } } catch (e) {}
  C.toast('Não foi possível copiar. Selecione o código e copie com Ctrl+C.', true);
}

/* ---- seletor de cor: paleta com códigos + qualquer cor + campo de código + copiar ---- */
export function colorPicker({ value, onPick, labelId, allowNone }) {
  let cur = value || '#C8F24F';
  const hex = C.h('input', { type: 'text', class: 'hex', maxlength: '7', value: cur, 'aria-label': 'Código da cor (hexadecimal)', spellcheck: 'false' });
  const native = C.h('input', { type: 'color', class: 'native', value: hexOk(cur) ? cur : '#c8f24f', 'aria-label': 'Escolher qualquer cor' });
  const err = C.h('span', { class: 'hexerr', role: 'alert' });
  const set = (v, apply) => { cur = v.toUpperCase(); hex.value = cur; native.value = cur.toLowerCase(); err.textContent = ''; if (apply) onPick(cur); };
  native.addEventListener('input', () => set(native.value, true));
  hex.addEventListener('input', () => {
    let v = hex.value.trim(); if (v && v[0] !== '#') v = '#' + v;
    if (hexOk(v)) set(v, true); else err.textContent = v.length >= 7 ? 'Use o formato #RRGGBB, por exemplo #C8F24F.' : '';
  });
  const sw = C.h('div', { class: 'swatches' }, ...COLORS.map(([name, code]) => C.h('span', { class: 'sw' },
    C.h('button', { type: 'button', class: 'swb', title: name + ' ' + code, onmousedown: (e) => e.preventDefault(), onclick: () => set(code, true) },
      C.h('i', { style: 'background:' + code }), C.h('span', {}, code)),
    C.h('button', { type: 'button', class: 'cp', 'aria-label': 'Copiar código ' + code + ' (' + name + ')', title: 'Copiar ' + code, onmousedown: (e) => e.preventDefault(), onclick: () => copy(code) }, 'copiar'))));
  const row = C.h('div', { class: 'cprow' }, native, hex,
    C.h('button', { type: 'button', class: 'btn alt sm', onmousedown: (e) => e.preventDefault(), onclick: () => copy(hex.value, hex) }, 'Copiar código'), err);
  const el = C.h('div', { class: 'cpicker', 'aria-labelledby': labelId || false }, row, sw);
  el.setValue = (v) => { if (hexOk(v)) set(v, false); };
  return el;
}


const fmtSize = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round((n || 0) / 1e3)) + ' KB');
export async function openLibrary(api, onPick) {
  const { h } = C; let items = [];
  try { items = await api.listMedia(); } catch (e) { C.toast(e.message, true); return; }
  const dlg = h('dialog', { 'aria-labelledby': 'lib-title', class: 'wide' });
  const grid = h('div', { class: 'libgrid' }, ...(items.length ? items.map((m) => h('button', { type: 'button', class: 'libitem', title: m.path, onclick: () => { onPick(m); dlg.close(); } },
    /^video\//.test(m.mime || '') ? h('div', { class: 'mph' }, 'Vídeo') : h('img', { src: m.src, alt: m.alt || m.path }), h('span', {}, m.path.split('/').pop()))) : [h('div', { class: 'empty' }, 'A biblioteca está vazia. Envie um arquivo no campo de imagem ou na tela Mídia.')]));
  dlg.append(h('div', { class: 'grid' }, h('h2', { id: 'lib-title' }, 'Escolher da biblioteca'), grid, h('div', { class: 'actions' }, h('button', { class: 'btn alt', onclick: () => dlg.close() }, 'Fechar'))));
  dlg.addEventListener('close', () => dlg.remove()); document.body.append(dlg); dlg.showModal();
}

export async function viewEditor(main, id, ctx) {
  setCtx(ctx);
  const { h, toast, api, state, pageHead } = ctx;
  const sec = state.sections.find((s) => s.id === id), spec = SCHEMA[id];
  if (!sec || !spec) { main.append(pageHead('Seção não encontrada', ''), h('a', { href: '#secoes', class: 'btn alt' }, 'Voltar')); return; }
  const stored = await api.getContent(id);
  const fields = spec.fields;
  const take = (obj) => { const o = {}; for (const [k, f] of Object.entries(fields)) { const v = clean(f, obj && obj[k]); if (v != null) o[k] = v; } return o; };
  const published = take(stored.published);
  let edits = take(stored.draft || stored.published);
  let dirty = false;
  const status = h('span', { class: 'estatus' });
  const cards = {};
  const valueOf = (k) => (k in edits ? edits[k] : fields[k].def);
  const setVal = (k, v) => { if (same(v, fields[k].def)) delete edits[k]; else edits[k] = v; dirty = true; refreshStatus(); cards[k] && cards[k].classList.toggle('changed', k in edits); };
  function refreshStatus() {
    const n = Object.keys(edits).length;
    status.textContent = (dirty ? 'Alterações não salvas · ' : '') + (n ? n + ' campo(s) diferente(s) do padrão' : 'Tudo no padrão do site');
    status.className = 'estatus' + (dirty ? ' dirty' : '');
  }

  /* ---- texto com cor/fonte por trecho (modelo: lista de trechos {t,c,f}) ---- */
  const norm = (runs) => { const o = []; for (const r of runs) { if (!r.t) continue; const p = o[o.length - 1]; if (p && p.c === r.c && p.f === r.f) p.t += r.t; else o.push({ ...r }); } return o; };
  const plain = (runs) => runs.map((r) => r.t).join('');
  function applyProp(runs, a, b, prop, val) {
    const out = []; let pos = 0;
    for (const r of runs) {
      const s = pos, e = pos + r.t.length; pos = e;
      const i0 = Math.max(a, s), i1 = Math.min(b, e);
      if (i0 >= i1) { out.push(r); continue; }
      if (i0 > s) out.push({ ...r, t: r.t.slice(0, i0 - s) });
      const m = { ...r, t: r.t.slice(i0 - s, i1 - s) }; if (val) m[prop] = val; else delete m[prop]; out.push(m);
      if (i1 < e) out.push({ ...r, t: r.t.slice(i1 - s) });
    }
    return norm(out);
  }
  function textEditor(k) {
    const f = fields[k]; let runs = valueOf(k).map((r) => ({ ...r })); let last = null;
    const ed = h('div', { class: 'ted', contenteditable: 'true', role: 'textbox', 'aria-multiline': 'false', 'aria-label': f.label, spellcheck: 'true' });
    const info = h('div', { class: 'tinfo', 'aria-live': 'polite' }, 'Selecione uma letra, palavra ou trecho para mudar cor ou fonte.');
    const draw = () => { ed.replaceChildren(...runs.map((r) => { const s = h('span', {}); s.textContent = r.t; if (r.c) { s.dataset.c = r.c; s.style.color = r.c; } if (r.f) { s.dataset.f = r.f; s.style.fontFamily = r.f; } return s; })); };
    const read = () => { const o = []; const walk = (n, c, fo) => { if (n.nodeType === 3) { if (n.nodeValue) o.push({ t: n.nodeValue, ...(c ? { c } : {}), ...(fo ? { f: fo } : {}) }); return; }
      if (n.nodeType !== 1 || n.tagName === 'BR') return; const c2 = n.dataset && n.dataset.c && hexOk(n.dataset.c) ? n.dataset.c : c; const f2 = n.dataset && n.dataset.f ? n.dataset.f : fo;
      n.childNodes.forEach((x) => walk(x, c2, f2)); }; ed.childNodes.forEach((x) => walk(x)); return norm(o); };
    const offs = () => { const s = getSelection(); if (!s.rangeCount) return null; const r = s.getRangeAt(0); if (!ed.contains(r.startContainer) || !ed.contains(r.endContainer)) return null;
      const at = (n, o) => { const q = document.createRange(); q.selectNodeContents(ed); q.setEnd(n, o); return q.toString().length; }; return [at(r.startContainer, r.startOffset), at(r.endContainer, r.endOffset)]; };
    const restore = (a, b) => { const find = (x) => { let p = 0; const w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (x <= p + n.nodeValue.length) return [n, x - p]; p += n.nodeValue.length; } return [ed, ed.childNodes.length]; };
      const [n1, o1] = find(a), [n2, o2] = find(b); const r = document.createRange(); r.setStart(n1, o1); r.setEnd(n2, o2); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
    const commit = () => { const v = runs.length ? runs : [{ t: '' }]; setVal(k, runs.length ? runs.map((r) => ({ ...r })) : f.def); void v; };
    const describe = () => { const o = last; if (!o || o[0] === o[1]) { info.textContent = 'Selecione uma letra, palavra ou trecho para mudar cor ou fonte.'; return; }
      let pos = 0; const set = new Set(), fs = new Set(); for (const r of runs) { const s = pos, e = pos + r.t.length; pos = e; if (Math.max(o[0], s) < Math.min(o[1], e)) { set.add(r.c || ''); fs.add(r.f || ''); } }
      const cs = [...set].map((c) => c || 'cor padrão'); info.textContent = '“' + plain(runs).slice(o[0], Math.min(o[1], o[0] + 30)) + (o[1] - o[0] > 30 ? '…' : '') + '” · cor: ' + cs.join(', ') + ' · fonte: ' + ([...fs].every((x) => !x) ? 'padrão' : 'personalizada'); };
    document.addEventListener('selectionchange', function onSel() { if (!ed.isConnected) { document.removeEventListener('selectionchange', onSel); return; } const o = offs(); if (o) { last = o; describe(); } });
    ed.addEventListener('input', () => { runs = read(); commit(); });
    ed.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
    ed.addEventListener('paste', (e) => { e.preventDefault(); const t = (e.clipboardData.getData('text/plain') || '').replace(/\s*\n\s*/g, ' '); document.execCommand('insertText', false, t); });
    function apply(prop, val, msg) {
      const o = last && last[0] !== last[1] ? last : null;
      if (!o) { toast('Selecione primeiro a letra, palavra ou trecho no campo de texto.', true); return; }
      runs = applyProp(read(), o[0], o[1], prop, val); draw(); restore(o[0], o[1]); last = o; commit(); describe(); if (msg) toast(msg);
    }
    const colorEl = colorPicker({ value: '#C8F24F', onPick: (c) => apply('c', c), labelId: null });
    const fontSel = h('select', { 'aria-label': 'Fonte do trecho selecionado', onmousedown: () => {}, onchange: () => { apply('f', fontSel.value); } }, ...FONTS.map(([n, v]) => h('option', { value: v }, n)));
    const bar = h('div', { class: 'tbar' },
      h('div', { class: 'tb' }, h('b', {}, 'Cor do trecho selecionado'), colorEl),
      h('div', { class: 'tb' }, h('b', {}, 'Fonte do trecho selecionado'), fontSel,
        h('div', { class: 'trow' },
          h('button', { type: 'button', class: 'btn alt sm', onmousedown: (e) => e.preventDefault(), onclick: () => { ed.focus(); const t = plain(runs).length; restore(0, t); last = [0, t]; describe(); } }, 'Selecionar texto todo'),
          h('button', { type: 'button', class: 'btn alt sm', onmousedown: (e) => e.preventDefault(), onclick: () => { if (!last || last[0] === last[1]) { toast('Selecione um trecho primeiro.', true); return; } const o = last; runs = applyProp(applyProp(read(), o[0], o[1], 'c', null), o[0], o[1], 'f', null); draw(); restore(o[0], o[1]); commit(); describe(); toast('Trecho voltou à cor e fonte padrão.'); } }, 'Limpar cor/fonte do trecho'))));
    const bgSel = h('select', { 'aria-label': 'Fundo da prévia', onchange: () => { ed.className = 'ted ' + bgSel.value; } },
      h('option', { value: '' }, 'Prévia em fundo claro'), h('option', { value: 'dk' }, 'Prévia em fundo escuro'));
    draw();
    const wrap = h('div', { class: 'tw' }, bar, ed, h('div', { class: 'tmeta' }, info, bgSel));
    wrap.reset = () => { runs = f.def.map((r) => ({ ...r })); draw(); last = null; describe(); };
    return wrap;
  }

  /* ---- botão: texto, destino sem código, cores ---- */
  function buttonEditor(k) {
    const f = fields[k]; let v = { ...valueOf(k) };
    const kinds = [['sec', 'Uma seção do site'], ['url', 'Link de outro site'], ['wa', 'WhatsApp'], ['tel', 'Telefone'], ['mail', 'E-mail']];
    const kindOf = (href) => (/^#/.test(href) ? 'sec' : /wa\.me/.test(href) ? 'wa' : /^tel:/.test(href) ? 'tel' : /^mailto:/.test(href) ? 'mail' : href ? 'url' : 'sec');
    let kind = kindOf(v.href);
    const push = () => { setVal(k, { ...v }); prev.textContent = v.label || 'Botão'; prev.style.background = v.bg; prev.style.color = v.fg; };
    const label = h('input', { type: 'text', maxlength: '80', value: v.label, 'aria-label': 'Texto do botão', oninput: () => { v.label = label.value; push(); } });
    const prev = h('span', { class: 'bprev' }); prev.textContent = v.label; prev.style.background = v.bg; prev.style.color = v.fg;
    const dest = h('div', { class: 'dest' }), err = h('div', { class: 'hexerr', role: 'alert' });
    const kindSel = h('select', { 'aria-label': 'Tipo de destino', onchange: () => { kind = kindSel.value; drawDest(true); } }, ...kinds.map(([a, b]) => h('option', { value: a, selected: a === kind }, b)));
    const setHref = (x) => { if (!hrefOk(x)) { err.textContent = 'Destino inválido.'; return; } err.textContent = ''; v.href = x; push(); };
    function drawDest(changed) {
      let ctl;
      if (kind === 'sec') { const cur = SECTION_LINKS.some((l) => l[1] === v.href) ? v.href : '#orcamento'; if (changed) setHref(cur);
        ctl = h('select', { 'aria-label': 'Seção de destino', onchange: () => setHref(ctl.value) }, ...SECTION_LINKS.map(([n, hr]) => h('option', { value: hr, selected: hr === cur }, n))); }
      else {
        const ph = { url: 'https://www.exemplo.com.br', wa: '11999999999 (com DDD)', tel: '1133334444 (com DDD)', mail: 'contato@exemplo.com.br' }[kind];
        const shown = kind === 'url' ? (/^https?:/.test(v.href) ? v.href : '') : kind === 'wa' ? v.href.replace(/^.*wa\.me\/(55)?/, '').replace(/\?.*$/, '') : kind === 'tel' ? v.href.replace(/^tel:(\+55)?/, '') : v.href.replace(/^mailto:/, '');
        ctl = h('input', { type: 'text', value: changed ? '' : shown, placeholder: ph, 'aria-label': 'Destino', oninput: () => {
          const t = ctl.value.trim(); if (!t) { err.textContent = ''; return; }
          if (kind === 'url') setHref(/^https?:\/\//i.test(t) ? t : 'https://' + t);
          else if (kind === 'wa' || kind === 'tel') { const d = t.replace(/\D/g, ''); if (d.length < 10) { err.textContent = 'Digite o número com DDD.'; return; } setHref(kind === 'wa' ? 'https://wa.me/' + (d.startsWith('55') && d.length > 11 ? d : '55' + d) : 'tel:+55' + d.replace(/^55(?=\d{10,11}$)/, '')); }
          else if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) setHref('mailto:' + t); else err.textContent = 'E-mail inválido.'; } });
      }
      dest.replaceChildren(ctl, h('small', { class: 'dhint' }, kind === 'sec' ? 'O botão rola até essa seção. Sem digitar código.' : 'Digite só o número/endereço; o painel monta o link certo.'));
    }
    drawDest(false);
    const bgP = colorPicker({ value: v.bg, onPick: (c) => { v.bg = c; push(); } }), fgP = colorPicker({ value: v.fg, onPick: (c) => { v.fg = c; push(); } });
    const wrap = h('div', { class: 'be' }, prev,
      h('label', {}, 'Texto do botão', label),
      f.noHref ? h('p', { class: 'dhint' }, 'Este botão envia o formulário; o destino não muda.') : h('div', { class: 'two' }, h('label', {}, 'Para onde o botão leva', kindSel), h('div', {}, h('span', { class: 'lbl' }, 'Destino'), dest, err)),
      h('div', { class: 'two' }, h('div', {}, h('span', { class: 'lbl' }, 'Cor do botão'), bgP), h('div', {}, h('span', { class: 'lbl' }, 'Cor do texto do botão'), fgP)));
    return wrap;
  }

  /* ---- imagem ou vídeo ---- */
  function mediaEditor(k) {
    const f = fields[k]; let v = { ...valueOf(k) };
    const box = h('div', { class: 'mbox' }), alt = h('input', { type: 'text', maxlength: '200', value: v.alt || '', 'aria-label': 'Descrição da imagem', oninput: () => { v.alt = alt.value; setVal(k, { ...v }); } });
    const drawPrev = () => {
      let m;
      if (v.kind === 'video') m = h('video', { src: v.src, controls: true, muted: true, playsinline: true, preload: 'metadata' });
      else { m = h('img', { src: v.src.startsWith('public/') ? '../' + v.src : v.src, alt: '' }); m.addEventListener('error', () => m.replaceWith(h('div', { class: 'mph' }, 'Imagem padrão do site', h('small', {}, v.src)))); }
      box.replaceChildren(m);
    };
    drawPrev();
    const msg = h('div', { class: 'hexerr', role: 'alert' });
    const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm', 'aria-label': 'Escolher imagem ou vídeo', onchange: async () => {
      const fl = file.files[0]; if (!fl) return; msg.textContent = '';
      const isV = /^video\/(mp4|webm)$/.test(fl.type), isI = /^image\/(jpeg|png|webp|avif)$/.test(fl.type);
      if (!isV && !isI) { msg.textContent = 'Formato não aceito. Use JPG, PNG, WebP, AVIF, MP4 ou WebM.'; return; }
      if (isI && fl.size > 8e6) { msg.textContent = 'Imagem acima de 8 MB. Reduza o arquivo.'; return; }
      if (isV && fl.size > 40e6) { msg.textContent = 'Vídeo acima de 40 MB. Comprima antes de enviar.'; return; }
      msg.textContent = 'Enviando…';
      try { const r = await api.uploadMedia(fl, isV ? 'video' : 'image'); v = { src: r.src, kind: isV ? 'video' : 'image', alt: v.alt || '' }; setVal(k, { ...v }); drawPrev();
        msg.textContent = ''; toast(r.temporary ? 'Vídeo carregado só para esta sessão (modo demonstração).' : (isV ? 'Vídeo enviado.' : 'Imagem enviada.')); }
      catch (e) { msg.textContent = e.message; }
      file.value = ''; } });
    const lib = h('button', { type: 'button', class: 'btn alt sm', onclick: () => openLibrary(api, (m) => {
      const isV = /^video\//.test(m.mime || ''); v = { src: m.src, kind: isV ? 'video' : 'image', alt: m.alt || v.alt || '' }; alt.value = v.alt; setVal(k, { ...v }); drawPrev(); toast('Arquivo da biblioteca aplicado.'); }) }, 'Escolher da biblioteca');
    const w = h('div', { class: 'me' }, box, f.warn ? h('p', { class: 'warn' }, f.warn) : null,
      h('label', {}, 'Trocar por outra imagem ou vídeo', file), lib, msg, h('label', {}, 'Descrição para quem não enxerga a imagem (acessibilidade)', alt));
    w.reset = () => { v = { ...f.def }; alt.value = v.alt || ''; drawPrev(); };
    return w;
  }

  /* ---- cartão de cada campo, com "Voltar ao padrão" ---- */
  function card(k) {
    const f = fields[k], body = h('div', { class: 'cbody' });
    const build = () => { const e = f.type === 'text' ? textEditor(k) : f.type === 'button' ? buttonEditor(k) : mediaEditor(k); body.replaceChildren(e); };
    build();
    const c = h('section', { class: 'fcard' + (k in edits ? ' changed' : ''), 'data-key': k },
      h('div', { class: 'fhead' }, h('h3', {}, f.label), h('span', { class: 'chg' }, 'alterado'),
        h('button', { type: 'button', class: 'btn alt sm', onclick: () => { delete edits[k]; dirty = true; build(); c.classList.remove('changed'); refreshStatus(); toast('“' + f.label + '” voltou ao padrão do site.'); } }, 'Voltar ao padrão')), body);
    cards[k] = c; return c;
  }

  async function save(publish) {
    try {
      const out = take(edits);
      if (publish) { await api.publish(id, out); Object.keys(published).forEach((x) => delete published[x]); Object.assign(published, out); toast('Publicado. O site passa a usar este conteúdo.'); }
      else { await api.saveDraft(id, out); toast('Rascunho salvo. O site ainda não mudou.'); }
      dirty = false; refreshStatus();
    } catch (e) { toast(e.message, true); }
  }
  const rebuild = () => Object.keys(cards).forEach((k) => { cards[k].replaceWith(cards[k] = card(k)); });
  async function openHistory() {
    let vers = [];
    try { vers = await api.listVersions(id); } catch (e) { toast(e.message, true); return; }
    const dlg = h('dialog', { 'aria-labelledby': 'hist-title', class: 'wide' });
    const ORIGIN = { panel: 'Painel', db: 'Alteração direta no banco', code: 'Código do site' };
    const rows = vers.length ? vers.map((v, i) => { const f = take(v.fields), n = Object.keys(f).length;
      return h('li', { class: 'ver' }, h('div', {}, h('b', {}, new Date(v.created_at).toLocaleString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + (i === 0 ? ' · versão atual' : '')),
        h('small', {}, (ORIGIN[v.origin] || v.origin) + ' · ' + (n ? n + ' campo(s) diferente(s) do padrão' : 'tudo no padrão do site'))),
        i === 0 ? null : h('button', { class: 'btn alt sm', onclick: () => { edits = f; dirty = true; rebuild(); refreshStatus(); dlg.close(); toast('Versão carregada no rascunho. Confira e clique em Publicar para aplicar.'); } }, 'Restaurar no rascunho')); })
      : [h('li', { class: 'empty' }, 'Ainda não há versões publicadas desta seção.')];
    dlg.append(h('div', { class: 'grid' }, h('h2', { id: 'hist-title' }, 'Histórico de versões'),
      h('p', { class: 'dhint' }, 'Cada vez que você publica, uma versão é guardada. Restaurar só carrega a versão no rascunho; o site só muda quando você publicar.'),
      h('ul', { class: 'verlist' }, ...rows), h('div', { class: 'actions' }, h('button', { class: 'btn alt', onclick: () => dlg.close() }, 'Fechar'))));
    dlg.addEventListener('close', () => dlg.remove()); document.body.append(dlg); dlg.showModal();
  }
  const resetAll = h('button', { type: 'button', class: 'btn danger', onclick: () => {
    edits = {}; dirty = true; rebuild(); refreshStatus();
    toast('Tudo voltou ao padrão do site neste rascunho. Clique em Publicar para aplicar.'); } }, 'Voltar tudo ao padrão do site');
  const list = h('div', { class: 'flist' }, ...Object.keys(fields).map(card));
  refreshStatus();
  main.append(pageHead('Editar: ' + sec.name, 'Mude textos, cores, fontes, botões e imagens desta seção. Nada vai para o site até você clicar em Publicar.',
    h('a', { href: '#secoes', class: 'btn alt' }, '← Voltar às seções')),
    h('div', { class: 'etools' }, status, h('div', { class: 'eact' }, resetAll,
      h('button', { type: 'button', class: 'btn alt', onclick: openHistory }, 'Histórico'),
      h('button', { type: 'button', class: 'btn alt', onclick: () => save(false) }, 'Salvar rascunho'),
      h('button', { type: 'button', class: 'btn', onclick: () => save(true) }, 'Publicar'))), list);
}
