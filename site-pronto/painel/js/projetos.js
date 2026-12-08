// Gerenciador de projetos: lista, ordem, visibilidade, edição, imagem (biblioteca ou envio) e exclusão.
import { openLibrary, setCtx } from './editor.js';

export async function viewProjetos(main, ctx) {
  setCtx(ctx);
  const { h, toast, api, pageHead } = ctx;
  let items = [], armed = null;
  const list = h('ul', { class: 'plist' });
  const reload = async () => { try { items = await api.listProjects(); } catch (e) { toast(e.message, true); } draw(); };
  async function move(id, d) {
    const ids = items.map((x) => x.id), i = ids.indexOf(id), j = i + d; if (j < 0 || j >= ids.length) return;
    ids.splice(j, 0, ids.splice(i, 1)[0]);
    try { await api.reorderProjects(ids); toast('Ordem salva.'); } catch (e) { toast(e.message, true); } await reload();
  }
  function draw() {
    list.replaceChildren(...(items.length ? items.map((p, i, arr) => {
      const src = api.mediaUrl(p.image_path);
      const img = src ? h('img', { src, alt: '' }) : h('div', { class: 'mph' }, 'Sem imagem');
      if (src) img.addEventListener('error', () => img.replaceWith(h('div', { class: 'mph' }, 'Imagem')));
      return h('li', { class: 'pitem' + (p.visible ? '' : ' off') }, img,
        h('div', { class: 'pinfo' }, h('b', {}, p.title), h('small', {}, (p.category || 'Sem categoria') + (p.is_example ? ' · exemplo' : '') + (p.visible ? '' : ' · oculto no site'))),
        h('div', { class: 'moves' },
          h('button', { class: 'mv', 'aria-label': 'Subir ' + p.title, disabled: i === 0, onclick: () => move(p.id, -1) }, '↑'),
          h('button', { class: 'mv', 'aria-label': 'Descer ' + p.title, disabled: i === arr.length - 1, onclick: () => move(p.id, 1) }, '↓')),
        h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: p.visible, onchange: async (e) => {
          try { await api.saveProject({ id: p.id, visible: e.target.checked }); toast(e.target.checked ? 'Projeto visível no site.' : 'Projeto oculto do site.'); } catch (er) { toast(er.message, true); } await reload(); } }), 'Visível'),
        h('button', { class: 'btn alt sm', onclick: () => edit(p) }, 'Editar'));
    }) : [h('li', { class: 'empty' }, 'Nenhum projeto. Clique em “Novo projeto”.')]));
  }
  function edit(p) {
    const isNew = !p;
    let cur = p ? { ...p } : { title: '', category: '', summary: '', image_path: '', visible: false, is_example: false };
    const title = h('input', { type: 'text', maxlength: '120', value: cur.title, required: true }), cat = h('input', { type: 'text', maxlength: '60', value: cur.category || '' });
    const sum = h('textarea', { maxlength: '300' }); sum.value = cur.summary || '';
    const vis = h('input', { type: 'checkbox', checked: cur.visible }), ex = h('input', { type: 'checkbox', checked: cur.is_example });
    const prev = h('div', { class: 'mbox' }), err = h('div', { class: 'hexerr', role: 'alert' });
    const drawPrev = () => { const s = api.mediaUrl(cur.image_path); prev.replaceChildren(s ? h('img', { src: s, alt: '' }) : h('div', { class: 'mph' }, 'Sem imagem')); };
    drawPrev();
    const ref = (m) => (m.src.startsWith('data:') ? m.src : m.path);
    const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/avif', 'aria-label': 'Enviar imagem', onchange: async () => {
      const fl = file.files[0]; if (!fl) return; err.textContent = '';
      if (!/^image\/(jpeg|png|webp|avif)$/.test(fl.type)) { err.textContent = 'Use JPG, PNG, WebP ou AVIF.'; return; }
      if (fl.size > 8e6) { err.textContent = 'Imagem acima de 8 MB.'; return; }
      try { const r = await api.uploadMedia(fl, 'image'); cur.image_path = r.path || r.src; drawPrev(); } catch (e) { err.textContent = e.message; } file.value = ''; } });
    const dlg = h('dialog', { 'aria-labelledby': 'p-title', class: 'wide' });
    const del = h('button', { class: 'btn danger', onclick: async () => {
      if (armed !== p.id) { armed = p.id; del.textContent = 'Confirmar exclusão'; return; }
      try { await api.deleteProject(p.id); armed = null; dlg.close(); toast('Projeto excluído.'); await reload(); } catch (e) { toast(e.message, true); } } }, 'Excluir');
    const save = async () => {
      if (title.value.trim().length < 2) { err.textContent = 'Informe o nome do projeto.'; return; }
      try { await api.saveProject({ ...(p ? { id: p.id } : {}), title: title.value.trim(), category: cat.value.trim(), summary: sum.value.trim(), image_path: cur.image_path || '', visible: vis.checked, is_example: ex.checked });
        dlg.close(); toast(isNew ? 'Projeto criado' + (vis.checked ? '.' : ' (oculto). Ligue “Visível” para aparecer no site.') : 'Projeto salvo.'); await reload(); }
      catch (e) { err.textContent = e.message; }
    };
    dlg.append(h('div', { class: 'grid' }, h('h2', { id: 'p-title' }, isNew ? 'Novo projeto' : 'Editar projeto'),
      h('label', {}, 'Nome do projeto', title), h('label', {}, 'Categoria (ex.: Residencial)', cat), h('label', {}, 'Resumo (até 300 caracteres)', sum),
      h('div', {}, h('span', { class: 'lbl' }, 'Imagem'), prev, h('div', { class: 'trow', style: 'margin-top:8px' },
        h('button', { type: 'button', class: 'btn alt sm', onclick: () => openLibrary(api, (m) => { cur.image_path = ref(m); drawPrev(); }) }, 'Escolher da biblioteca')), h('label', {}, 'Ou enviar uma imagem', file)),
      h('label', { class: 'chk' }, vis, ' Visível no site'),
      h('label', { class: 'chk' }, ex, ' Marcar como exemplo (mostra o selo “Exemplo” no site)'), err,
      h('div', { class: 'actions' }, isNew ? null : del, h('button', { class: 'btn alt', onclick: () => dlg.close() }, 'Cancelar'), h('button', { class: 'btn', onclick: save }, 'Salvar'))));
    dlg.addEventListener('close', () => dlg.remove()); document.body.append(dlg); dlg.showModal();
  }
  main.append(pageHead('Projetos', 'Os projetos visíveis aparecem na seção “Projetos” do site. Projeto novo nasce oculto; ligue “Visível” quando estiver pronto. Os de exemplo vêm com selo “Exemplo”.',
    h('button', { class: 'btn', onclick: () => edit(null) }, 'Novo projeto')), list);
  await reload();
}
