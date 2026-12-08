// Biblioteca de mídia: enviar, ver, descrever (texto alternativo), copiar endereço e excluir.
import { copy, setCtx } from './editor.js';

const size = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round((n || 0) / 1e3)) + ' KB');

export async function viewMidia(main, ctx) {
  setCtx(ctx);
  const { h, toast, api, pageHead } = ctx;
  let items = [], armed = null;
  const grid = h('div', { class: 'mgrid' });
  const msg = h('div', { class: 'hexerr', role: 'alert' });
  async function reload() { try { items = await api.listMedia(); } catch (e) { toast(e.message, true); } draw(); }
  function draw() {
    grid.replaceChildren(...(items.length ? items.map((m) => {
      const isV = /^video\//.test(m.mime || '');
      const alt = h('input', { type: 'text', maxlength: '200', value: m.alt || '', 'aria-label': 'Descrição de ' + m.path, placeholder: 'Descreva a imagem (acessibilidade)',
        onchange: async () => { try { await api.updateMedia(m.id, { alt: alt.value }); m.alt = alt.value; toast('Descrição salva.'); } catch (e) { toast(e.message, true); } } });
      const del = h('button', { class: 'btn danger sm', onclick: async () => {
        if (armed !== m.id) { armed = m.id; draw(); return; }
        try { await api.deleteMedia(m); armed = null; toast('Arquivo excluído.'); await reload(); } catch (e) { toast(e.message, true); } } }, armed === m.id ? 'Confirmar exclusão' : 'Excluir');
      return h('article', { class: 'mcard' },
        isV ? h('video', { src: m.src, muted: true, controls: true, preload: 'metadata' }) : h('img', { src: m.src, alt: m.alt || '', loading: 'lazy' }),
        h('div', { class: 'minfo' }, h('b', {}, m.path.split('/').pop()), h('small', {}, size(m.size_bytes) + ' · ' + new Date(m.created_at).toLocaleDateString('pt-BR'))),
        alt, h('div', { class: 'mact' }, h('button', { class: 'btn alt sm', onclick: () => copy(m.src.startsWith('data:') ? m.path : m.src) }, 'Copiar endereço'), del));
    }) : [h('div', { class: 'empty' }, 'Nenhum arquivo ainda. Envie a primeira imagem ou vídeo.')]));
  }
  const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm', multiple: true, 'aria-label': 'Enviar arquivos', onchange: async () => {
    msg.textContent = '';
    for (const fl of [...file.files]) {
      const isV = /^video\/(mp4|webm)$/.test(fl.type), isI = /^image\/(jpeg|png|webp|avif)$/.test(fl.type);
      if (!isV && !isI) { msg.textContent = '“' + fl.name + '”: formato não aceito (use JPG, PNG, WebP, AVIF, MP4 ou WebM).'; continue; }
      if ((isI && fl.size > 8e6) || (isV && fl.size > 40e6)) { msg.textContent = '“' + fl.name + '”: arquivo grande demais (imagem até 8 MB, vídeo até 40 MB).'; continue; }
      try { await api.uploadMedia(fl, isV ? 'video' : 'image'); toast('“' + fl.name + '” enviado.'); } catch (e) { msg.textContent = e.message; }
    }
    file.value = ''; await reload();
  } });
  main.append(pageHead('Mídia', 'Imagens e vídeos enviados. Use o endereço em qualquer lugar ou escolha o arquivo direto no editor de cada seção.'),
    h('div', { class: 'upl' }, h('label', {}, 'Enviar imagens ou vídeos', file), msg), grid);
  await reload();
}
