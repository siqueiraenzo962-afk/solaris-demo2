// Identidade visual: cores principais do site (cada uma com código e "copiar") + voltar ao padrão.
import { colorPicker, setCtx } from './editor.js';
import { hexOk } from './schema.js';

export const BRAND = [
  ['--color-primary', 'Verde escuro (cor principal)', '#0C2A20'], ['--color-primary-light', 'Verde médio', '#1F6B4F'],
  ['--color-accent', 'Verde limão (destaque)', '#C8F24F'], ['--color-sun', 'Amarelo sol', '#F6BE2C'],
  ['--color-bg', 'Fundo das páginas', '#F6F7F3'], ['--color-ink', 'Cor dos textos', '#0C1A14'], ['--color-primary-dark', 'Verde mais escuro', '#07150F'],
];
const cleanTokens = (o) => { const r = {}; for (const [k, , d] of BRAND) { const v = o && o[k]; if (hexOk(v) && v.toUpperCase() !== d) r[k] = v.toUpperCase(); } return r; };

export async function viewMarca(main, ctx) {
  setCtx(ctx);
  const { h, toast, api, pageHead } = ctx;
  const stored = await api.getBrand();
  let edits = cleanTokens(stored.draft || stored.published), dirty = false;
  const status = h('span', { class: 'estatus' }), cards = {};
  const refresh = () => { const n = Object.keys(edits).length; status.textContent = (dirty ? 'Alterações não salvas · ' : '') + (n ? n + ' cor(es) diferente(s) do padrão' : 'Tudo no padrão do site'); status.className = 'estatus' + (dirty ? ' dirty' : ''); };
  const card = ([tok, label, def]) => {
    const prev = h('i', { class: 'bsw' }); prev.style.background = edits[tok] || def;
    const body = h('div', { class: 'cbody' });
    const build = () => { const cp = colorPicker({ value: edits[tok] || def, onPick: (c) => { if (c === def) delete edits[tok]; else edits[tok] = c; dirty = true; prev.style.background = c; c0.classList.toggle('changed', tok in edits); refresh(); } }); body.replaceChildren(cp); };
    const c0 = h('section', { class: 'fcard' + (tok in edits ? ' changed' : ''), 'data-key': tok },
      h('div', { class: 'fhead' }, prev, h('h3', {}, label), h('span', { class: 'dhint' }, 'Padrão: ' + def), h('span', { class: 'chg' }, 'alterado'),
        h('button', { type: 'button', class: 'btn alt sm', onclick: () => { delete edits[tok]; dirty = true; prev.style.background = def; build(); c0.classList.remove('changed'); refresh(); toast('“' + label + '” voltou ao padrão.'); } }, 'Voltar ao padrão')), body);
    build(); cards[tok] = c0; return c0;
  };
  const list = h('div', { class: 'flist' }, ...BRAND.map(card));
  async function save(pub) {
    try { const t = cleanTokens(edits); if (pub) { await api.publishBrand(t); toast('Publicado. O site passa a usar estas cores.'); } else { await api.saveBrandDraft(t); toast('Rascunho salvo. O site ainda não mudou.'); } dirty = false; refresh(); }
    catch (e) { toast(e.message, true); }
  }
  refresh();
  main.append(pageHead('Identidade visual', 'Cores principais do site e do painel de demonstração. Nada vai para o site até você clicar em Publicar.'),
    h('div', { class: 'etools' }, status, h('div', { class: 'eact' },
      h('button', { type: 'button', class: 'btn danger', onclick: () => { edits = {}; dirty = true; list.replaceChildren(...BRAND.map(card)); refresh(); toast('Todas as cores voltaram ao padrão neste rascunho. Clique em Publicar para aplicar.'); } }, 'Voltar tudo ao padrão do site'),
      h('button', { type: 'button', class: 'btn alt', onclick: () => save(false) }, 'Salvar rascunho'), h('button', { type: 'button', class: 'btn', onclick: () => save(true) }, 'Publicar'))), list);
}
