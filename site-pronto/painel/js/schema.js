// Campos editáveis de cada seção e seus valores PADRÃO (o que o site tem hoje).
// Só as diferenças em relação ao padrão são guardadas no banco ("sobrescritas").
// Tipos: text (texto com cor/fonte por trecho), button (texto, destino, cores), media (imagem ou vídeo).

export const COLORS = [ // cores da identidade (tokens) — cada uma com seu código
  ['Verde escuro', '#0C2A20'], ['Verde médio', '#1F6B4F'], ['Verde limão', '#C8F24F'], ['Amarelo sol', '#F6BE2C'],
  ['Branco', '#FFFFFF'], ['Texto escuro', '#0C1A14'], ['Cinza texto', '#5E6B64'], ['Vermelho', '#B3261E'],
];
export const FONTS = [ // fontes disponíveis (as duas da identidade + seguras do sistema)
  ['Padrão do site', ''], ['Outfit (títulos)', "'Outfit', 'Segoe UI', system-ui, sans-serif"],
  ['Manrope (textos)', "'Manrope', 'Segoe UI', system-ui, sans-serif"], ['Serifada (Georgia)', "Georgia, 'Times New Roman', serif"],
  ['Monoespaçada', "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"],
];
export const SECTION_LINKS = [ // destinos prontos dos botões: sem digitar código
  ['Início', '#inicio'], ['Benefícios', '#beneficios'], ['Soluções', '#solucoes'], ['Como funciona', '#como'], ['Solicitar orçamento', '#orcamento'],
];
export const BTN_DEFAULT = { bg: '#C8F24F', fg: '#07150F' };

const T = (label, text, hint) => ({ type: 'text', label, hint, def: [{ t: text }] });
const B = (label, text, href, bg, fg) => ({ type: 'button', label, def: { label: text, href, bg: bg || BTN_DEFAULT.bg, fg: fg || BTN_DEFAULT.fg } });
const M = (label, src, alt, extra) => ({ type: 'media', label, def: { src, alt: alt || '', kind: 'image' }, ...(extra || {}) });

const solu = [
  ['Energia solar residencial', 'Sistemas dimensionados a partir do consumo da sua conta de luz, com projeto, instalação e acompanhamento.', 'sv-residencial'],
  ['Energia solar comercial', 'Para lojas, escritórios e estabelecimentos que querem reduzir a dependência da energia da distribuidora.', 'sv-comercial'],
  ['Energia solar industrial', 'Projetos de maior porte, com estudo técnico do local e do perfil de consumo da operação.', 'sv-industrial'],
  ['Manutenção de sistemas', 'Limpeza, inspeção e verificação periódica para manter o sistema funcionando como projetado.', 'sv-manutencao'],
  ['Monitoramento de geração', 'Acompanhe a geração do sistema e identifique rapidamente quedas fora do esperado.', 'sv-monitoramento'],
];
const steps = [
  ['Primeiro contato', 'Você conta sobre o imóvel e o que espera do sistema.'], ['Análise do consumo', 'Avaliamos a conta de luz e as características do local.'],
  ['Desenvolvimento do projeto', 'Dimensionamos o sistema e apresentamos a proposta.'], ['Instalação', 'A equipe instala e conecta o sistema com segurança.'],
  ['Acompanhamento', 'Monitoramos a geração e prestamos suporte depois da instalação.'],
];
const tiles = [
  ['Energia renovável', 'Geração a partir do sol, sem depender de combustível para produzir a própria eletricidade.', 'sol-campo'],
  ['Menos gasto com luz', 'Possibilidade de reduzir a conta de eletricidade. O resultado varia caso a caso.', 'sol-fileiras'],
  ['Valorização do imóvel', 'Um sistema bem instalado pode agregar valor ao imóvel, conforme o mercado local.', 'sol-casa'],
];

export const SCHEMA = {
  hero: {
    texts: 'Textos do banner',
    fields: {
      lead: T('Frase de apoio', 'Projeto, instalação e acompanhamento de sistemas fotovoltaicos para casas, empresas e indústrias.'),
      btn: B('Botão principal', 'Solicitar orçamento', '#orcamento', '#F6BE2C', '#0C1A14'),
      card1n: T('Cartão 1: número', '05'), card1t: T('Cartão 1: texto', 'etapas, do primeiro contato ao acompanhamento do sistema.'),
      card2t: T('Cartão 2: texto', 'Residencial, comercial e industrial. Cada projeto parte do seu consumo.'),
      card2img: M('Cartão 2: imagem', 'public/media/hero-card.jpg', 'Painéis solares sobre telhado'),
      bg: M('Foto de fundo do banner', 'public/media/hero-titulo.jpg', '', { warn: 'Atenção: o título "Gere a sua própria Energia" faz parte da foto atual. Ao trocar a foto, o título some, a menos que a nova imagem tenha o título.' }),
    },
  },
  beneficios: {
    fields: {
      tag: T('Etiqueta', 'Benefícios da energia solar'),
      headline: { type: 'text', label: 'Título', def: [{ t: 'Gere energia renovável com projeto feito para o seu consumo. ', c: '#1F6B4F' }, { t: 'Cada telhado tem uma realidade, e a proposta nasce da análise dela.', c: '#0C1A14' }] },
      sub: T('Parágrafo', 'A energia solar aproveita um recurso que chega todos os dias ao seu telhado. O quanto isso reduz a conta de luz depende do consumo, do local e das condições do contrato com a distribuidora.'),
      btn: B('Botão', 'Falar com a equipe', '#orcamento', '#0C2A20', '#FFFFFF'),
      photo: M('Imagem da coluna esquerda', 'public/media/painel-solo.webp', 'Painel solar fotovoltaico'),
      ...Object.fromEntries(tiles.flatMap(([t, p, img], i) => [
        ['t' + i + 't', T('Cartão ' + (i + 1) + ': título', t)], ['t' + i + 'p', T('Cartão ' + (i + 1) + ': texto', p)],
        ['t' + i + 'img', M('Cartão ' + (i + 1) + ': imagem', 'public/media/' + img + '.jpg')]])),
    },
  },
  solucoes: {
    fields: {
      tag: T('Etiqueta', 'Soluções'), title: T('Título', 'Soluções solares para cada tipo de projeto'),
      btn: B('Botão do topo', 'Solicitar orçamento', '#orcamento', '#C8F24F', '#07150F'),
      ...Object.fromEntries(solu.flatMap(([t, p, img], i) => [
        ['s' + i + 't', T('Aba ' + (i + 1) + ': título', t)], ['s' + i + 'p', T('Aba ' + (i + 1) + ': texto', p)],
        ['s' + i + 'img', M('Aba ' + (i + 1) + ': imagem ou vídeo', 'public/media/' + img + '.jpg')]])),
      sbtn: B('Botão dentro de cada aba', 'Pedir orçamento', '#orcamento', '#FFFFFF', '#07150F'),
    },
  },
  projetos: {
    fields: {
      tag: T('Etiqueta', 'Projetos'), title: T('Título', 'Nossos projetos'),
      lead: T('Texto de apoio', 'Exemplos ilustrativos de como cada instalação é pensada para o imóvel e para o consumo.'),
    },
  },
  como: {
    fields: {
      tag: T('Etiqueta', 'Como funciona'),
      headline: { type: 'text', label: 'Título', def: [{ t: 'Um processo completo, do planejamento à instalação. ' }, { t: 'Cada etapa é conduzida com a sua participação.', c: '#8D9891' }] },
      ...Object.fromEntries(steps.flatMap(([t, p], i) => [
        ['e' + i + 't', T('Etapa ' + (i + 1) + ': título', t)], ['e' + i + 'p', T('Etapa ' + (i + 1) + ': texto', p)],
        ['e' + i + 'img', M('Etapa ' + (i + 1) + ': imagem ou vídeo', 'public/media/cf-' + (i + 1) + '.jpg')]])),
    },
  },
  orcamento: {
    fields: {
      tag: T('Etiqueta', 'Orçamento'), title: T('Título', 'Vamos analisar o seu consumo?'),
      lead: T('Texto de apoio', 'Preencha os dados e a equipe entra em contato para entender o seu projeto.'),
      whats: T('WhatsApp', 'WhatsApp: a definir'), tel: T('Telefone', 'Telefone: a definir'), mail: T('E-mail', 'E-mail: a definir'),
      btn: { type: 'button', label: 'Botão de envio do formulário', noHref: true, def: { label: 'Enviar solicitação', href: '', bg: '#0C2A20', fg: '#FFFFFF' } },
    },
  },
};

export const hexOk = (v) => /^#[0-9a-fA-F]{6}$/.test(v);
export const fontOk = (v) => FONTS.some((f) => f[1] === v);
export const hrefOk = (v) => /^(#[a-z0-9_-]+|https?:\/\/[^\s]+|mailto:[^\s]+|tel:[+0-9()\-\s]+)$/i.test(v);

// Limpa qualquer valor vindo do banco antes de usar (nada de HTML, só campos conhecidos).
export function clean(field, v) {
  if (v == null) return null;
  if (field.type === 'text') {
    if (!Array.isArray(v)) return null;
    const runs = v.slice(0, 2000).map((r) => {
      const o = { t: String((r && r.t) ?? '').slice(0, 3000) };
      if (r && hexOk(r.c)) o.c = r.c.toUpperCase();
      if (r && r.f && fontOk(r.f)) o.f = r.f;
      return o;
    }).filter((r) => r.t);
    return runs.length ? runs : null;
  }
  if (field.type === 'button') {
    if (typeof v !== 'object') return null;
    const d = field.def;
    return { label: String(v.label ?? d.label).slice(0, 80), href: field.noHref ? '' : (hrefOk(v.href) ? v.href : d.href),
      bg: hexOk(v.bg) ? v.bg.toUpperCase() : d.bg, fg: hexOk(v.fg) ? v.fg.toUpperCase() : d.fg };
  }
  if (field.type === 'media') {
    if (typeof v !== 'object' || typeof v.src !== 'string' || !/^(https:\/\/|data:image\/|blob:|public\/)/.test(v.src)) return null;
    return { src: v.src, kind: v.kind === 'video' ? 'video' : 'image', alt: String(v.alt ?? '').slice(0, 200) };
  }
  return null;
}
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
