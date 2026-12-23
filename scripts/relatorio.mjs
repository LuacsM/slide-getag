// Gera o "Relatório GETAG" (documento PDF A4) a partir do levantamento do portfólio.
// Uso: node scripts/relatorio.mjs  →  relatorio/relatorio-getag.html + relatorio/Relatorio-GETAG.pdf
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { promisify } from 'node:util';
import { execFile, execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const require = createRequire(import.meta.url);
const XLSX = require('xlsx');
import { TEXTOS } from './relatorio-textos.mjs';
const ROOT = process.cwd();
const OUT = path.join(ROOT, 'relatorio');
fs.mkdirSync(OUT, { recursive: true });

const rows = XLSX.utils.sheet_to_json(XLSX.readFile(path.join(ROOT, 'data/relatorio.xlsx')).Sheets.GETAG, { defval: '' });
const equipe = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/equipe.json'), 'utf8'));

/* ------------------------------------------------------------------ */
/* Curadoria: nome de exibição e domínio de cada projeto (pelo índice) */
/* ------------------------------------------------------------------ */
const DOMAINS = [
  ['aval', 'Avaliação e aprendizagem', 'O ciclo completo das avaliações da rede, da geração das folhas de resposta à leitura digital pelo celular, à correção própria e aos painéis de acompanhamento, sem logística física de cartões-resposta nem correção terceirizada.'],
  ['form', 'Formação de professores', 'Ambientes virtuais de aprendizagem e gestão da formação continuada dos profissionais da educação, incluindo o suporte digital ao ensino mediado por tecnologia.'],
  ['pess', 'Professores e servidores', 'Digitalização dos processos de ingresso, seleção e vida funcional dos servidores: admissões, processos seletivos, validação da folha de pagamento e emissão de documentos funcionais.'],
  ['alim', 'Alimentação e saúde escolar', 'Planejamento e controle da alimentação escolar, da distribuição de gêneros alimentícios à gestão do estoque em cada escola, e acompanhamento das condições de saúde dos estudantes.'],
  ['conn', 'Escola conectada', 'Inventário, conectividade e infraestrutura tecnológica das unidades escolares, com critérios objetivos para priorizar investimentos.'],
  ['terr', 'Escolas e território', 'Informação georreferenciada e condições físicas das escolas em um estado de dimensões continentais, incluindo os impactos de eventos climáticos extremos.'],
  ['pol', 'Políticas e gestão educacional', 'Monitoramento de políticas e programas educacionais estaduais e federais, com indicadores que subsidiam a gestão e o planejamento pedagógico.'],
  ['rec', 'Recursos e transparência', 'Acompanhamento da execução de recursos públicos e padronização das aquisições institucionais.'],
  ['base', 'Base digital da rede', 'Serviços estruturantes compartilhados pelos sistemas: identidade, autorização de acesso, comunicação, integração e governança de dados.'],
];

// índice → [nome, domínio (ou frente do roadmap)]
const META = {
  0: ['SISPAGE', 'base'], 1: ['GPTEC – Gestão do Parque Tecnológico', 'conn'], 2: ['Valida Folha RH', 'pess'],
  3: ['GAE – Gestão da Alimentação Escolar', 'alim'], 4: ['GCO – Gerenciamento de Coleta de Dados', 'base'],
  5: ['Autenticador SEDUC', 'base'], 6: ['Portal de Sistemas', 'base'], 7: ['Consulta Pé-de-Meia', 'pol'],
  8: ['App AVAM iOS', 'aval'], 9: ['App AVAM Android', 'aval'], 10: ['AVAM Web', 'aval'], 11: ['Provão Digital', 'aval'],
  12: ['Compras – Catálogo de Aquisições', 'rec'], 13: ['Solicitação de Férias', 'pess'], 14: ['Banco de Horas', 'pess'],
  15: ['Automail', null], 16: ['SIRESC – Ranking de Escolas', 'conn'], 17: ['SME Digital – Solicitação de Demandas', 'terr'],
  18: ['Admissional PSS', 'pess'], 19: ['Admissional Concursos', 'pess'], 20: ['PSS Bolsa Mais Professores', 'pess'],
  21: ['Backlog – Gestão de Demandas da Equipe', 'base'], 22: ['Mapa Digital de Escolas', 'terr'], 23: ['Moodle CEPAN Digital', 'form'],
  24: ['Moodle CEMEAM', 'form'], 25: ['SISDETS – Declaração de Tempo de Serviço', 'pess'],
  26: ['Acompanhamento Escolar – Notas', null], 27: ['Prestação de Contas – Convênios e Fomentos', null],
  28: ['Pesquisa de Avaliação Pedagógica', null], 29: ['Conectividade – Links de Internet', 'conn'], 30: ['CEPAN Digital (painel)', null],
  31: ['Controle de Computadores', 'conn'], 32: ['ICMS – Dados Educacionais', null], 33: ['Controle de Antenas Starlink', 'conn'],
  34: ['Dados Educacionais', 'pol'], 35: ['Emendas Parlamentares – DEPLAN (portal)', 'rec'],
  36: ['Monitoramento da Recomposição das Aprendizagens', 'aval'], 37: ['Emendas Parlamentares – DEPLAN (interno)', 'rec'],
  38: ['Plano de Gestão Escolar + R3G', 'pol'], 39: ['Programa das Adolescências', 'pol'], 40: ['Avaliação Física Escolar – IMC', 'alim'],
  41: ['Monitoramento das Ações R3G', 'pol'], 42: ['Emendas Parlamentares – DETIN', null], 43: ['Portal GEO', null],
  44: ['API Gateway', 'base'], 45: ['Mensageiro – Servidor de E-mail SEDUC', 'base'], 46: ['Autorizador SEDUC', 'base'],
  47: ['AVAM Unificado', 'aval'], 48: ['Rendimento Escolar', null], 49: ['Participação nas Avaliações Contínuas', 'aval'],
  50: ['PSS Gestão Escolar', 'pess'], 51: ['Portal GEAM', null], 52: ['Impactos de Eventos Climáticos Extremos', 'terr'],
  53: ['Política Nacional de Ensino Médio', 'pol'], 54: ['Implementação da PNEERQ', 'pol'],
  55: ['Brasil Aprende Mais – Monitoramento do Plano de Ação', 'aval'], 56: ['Brasil Aprende Mais – Resultados do Plano de Ação', 'aval'],
  57: ['Padrão Mínimo de Qualidade do Ambiente Escolar', 'terr'], 58: ['Painel Estratégico do Rendimento Escolar', 'pol'],
  59: ['Emendas Parlamentares – Controle e Monitoramento de Execução', 'rec'], 60: ['Controle de Ativos', 'conn'],
  61: ['Controle de Ativos CETI e EETI', 'conn'], 62: ['Salas Anexas', 'terr'], 63: ['Portal DGP', 'pess'],
  64: ['PSS Diversidade Indígena', 'pess'], 65: ['GAE Escola – Controle de Estoque', 'alim'], 66: ['Selo Escola Antirracista – SEAN', 'pol'],
  67: ['SACV – Automação de Cargas Vagas', 'pess'], 68: ['App GPTEC', 'conn'], 69: ['App GAE Escola', 'alim'],
  70: ['SIGEFCON – Formação Continuada', 'form'],
  71: ['GAE 3.0', 'f-log'], 72: ['Sistema R3G-NIG', 'f-dados'], 73: ['CAPI – Catálogo de APIs e Endpoints', 'f-plat'],
  74: ['ADMITES – Tramitação entre Setores', 'f-pess'], 75: ['App Provão Digital – Leitura de Cartão-Resposta', 'f-aval'],
  76: ['GAE – Solicitação Geral das Escolas', 'f-log'], 77: ['Portal de Dados Abertos – PDAS', 'f-dados'],
  78: ['AuthBR – Autenticação Gov.br', 'f-plat'], 79: ['Admissional PSS – Professores', 'f-pess'],
  80: ['Migração tecnológica de sete sistemas', 'f-plat'], 81: ['Portal Saber Mais', 'f-dados'],
  82: ['Admissional PSS – Administradores', 'f-pess'], 83: ['Admissional PSS – Diretores', 'f-pess'],
  84: ['Observabilidade e automação de backups', 'f-plat'],
  85: ['GLPI Kuë – Gestão de Chamados', 'base'],
};

const FRENTES = [
  ['f-plat', 'Plataforma e segurança', 'Base comum para todos os sistemas: integração padronizada, autenticação Gov.br, observabilidade, backups automatizados e atualização tecnológica.'],
  ['f-pess', 'Gestão de pessoas', 'Extensão do fluxo admissional digital a novos públicos e integração entre os setores envolvidos na lotação.'],
  ['f-dados', 'Dados e transparência', 'Abertura de dados públicos, modernização de portais e organização de indicadores para o planejamento pedagógico.'],
  ['f-log', 'Logística escolar', 'Nova geração do sistema de alimentação escolar e canal único de solicitações das escolas.'],
  ['f-aval', 'Avaliação', 'Leitura digital dos cartões-resposta do Provão Digital.'],
];

// textos revisados quando o registro original está incompleto ou fora do padrão formal
const OVR = {
  14: { prob: 'O registro das atividades realizadas fora do expediente, como atendimentos emergenciais e viagens ao interior, não contava com ferramenta própria de acompanhamento.' },
  6: { obj: 'Centralizar o acesso e a divulgação dos sistemas institucionais em uma única plataforma, reunindo links, informações e pontos de entrada das aplicações, com navegação padronizada e experiência unificada para o usuário.' },
  7: { prob: 'As escolas e os setores pedagógicos não tinham acesso direto e seguro aos dados dos estudantes vinculados ao programa Pé-de-Meia.' },
  15: { prob: 'Dificuldade no acompanhamento dos chamados abertos junto à empresa prestadora de serviços, sem lembretes nem notificações de pendências.' },
  21: { prob: 'A equipe de desenvolvimento não dispunha de ferramenta própria para organizar, priorizar e acompanhar suas atividades.' },
  23: { ben: 'Facilidade e disponibilidade de acesso, criação de cursos customizados (monitorados ou livres), fóruns de discussão e avaliações.' },
  24: { prob: 'A transmissão por rádio e TV via satélite do Centro de Mídias, isoladamente, não supria gargalos críticos de acompanhamento e interação com alunos e professores.' },
  43: { obj: 'Protótipo de plataforma para centralizar informações geoespaciais e dados estruturais das unidades escolares da rede estadual.' },
  46: { prob: 'Não havia ferramenta para gerenciar usuários e seus acessos aos sistemas, e as gerências não tinham autonomia para atribuir acesso às funcionalidades.' },
  73: { obj: 'Disponibilizar um catálogo de serviços web (APIs) para aplicações internas, órgãos e secretarias parceiros e parceiros externos, como fornecedores.' },
  74: { obj: 'Integrar os sistemas envolvidos na lotação de servidores, acompanhando o fluxo do departamento pessoal entre os setores.' },
  75: { obj: 'Aplicativo Android para leitura dos cartões-resposta da prova escrita do Provão Digital aplicada em unidades prisionais.' },
  76: { obj: 'Canal único para as escolas solicitarem materiais de expediente, utensílios e mobiliário.' },
  77: { obj: 'Disponibilizar dados públicos da educação a pesquisadores, órgãos e sociedade, em cumprimento à Lei de Acesso à Informação (LAI).' },
  78: { obj: 'Integrar os sistemas existentes ao autenticador único do Governo Federal (Gov.br).' },
  85: {
    obj: 'Centralizar os chamados do DETIN em um novo sistema de gerenciamento.',
    prob: 'Os chamados chegam por diversos canais e, sem centralização e priorização adequadas, podem não ser atendidos em tempo hábil.',
    ben: 'Facilidade na comunicação e no acompanhamento dos atendimentos, além da centralização dos pedidos.',
  },
};
const TECH = {
  8: 'Swift · C++ · OpenCV · TensorFlow Lite · API REST em Laravel',
  9: 'Android (Kotlin/Java) · OpenCV · TensorFlow Lite · API REST em Laravel',
  11: 'PostgreSQL · Laravel · Node.js · React', 63: 'MySQL · Java (JSF/PrimeFaces)',
  65: 'Laravel · Node.js · React', 68: 'API em Node.js',
  69: 'React Native 0.88 (Android e iOS) · API REST em Laravel', 75: 'React Native 0.88 · API REST em Laravel',
  85: 'PHP · HTML · CSS',
};

/* ------------------------------ helpers ------------------------------ */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const FIX = [
  [/especifidades/g, 'especificidades'], [/Digial/g, 'Digital'], [/pendencências/g, 'pendências'], [/discuções/g, 'discussões'],
  [/vinculadas à educação internas do DETIN/g, 'vinculadas à educação, para uso interno do DETIN'],
  [/aos gestores fazendo com que os próprios responsáveis por cada sistema detêm a autoridade/g, 'aos gestores, de modo que os próprios responsáveis por cada sistema detenham a autoridade'],
  [/apoio a tomada/g, 'apoio à tomada'], [/Plataforma analítica, automatizar o processo/g, 'Plataforma analítica que automatiza o processo'],
  [/as carências tecnológicas e conectividade/g, 'as carências tecnológicas e de conectividade'],
  [/SEDUC\/AM;/g, 'SEDUC-AM,'], [/um DUMP contendo/g, 'um arquivo contendo'], [/A solução foi implementada em ambiente/g, 'A solução opera em ambiente'],
  [/Esse cenário torna o processo/g, 'Esse cenário tornava o processo'], [/ e na tomada de decisões/g, ' e a tomada de decisões'],
  [/, é uma plataforma que reúne/g, ' é uma plataforma que reúne'], [/Escolar - Seduc \(AM\)/g, 'Escolar (SEDUC-AM)'],
  [/o que compromete a rastreabilidade e aumenta o risco de desvios e inconsistências no uso dos alimentos/g, 'o que dificulta a rastreabilidade e o planejamento do uso dos alimentos'],
  [/Redução de riscos de desvios e inconsistências no uso dos alimentos/g, 'Maior rastreabilidade no uso dos alimentos'],
  [/, prevenindo situações semelhantes às ocorridas em outubro de 2026/g, ''],
  [/mitigar riscos de segurança decorrentes de vulnerabilidades identificadas no ambiente tecnológico atual, baseado em PHP, e modernizar/g, 'reforçar a segurança e modernizar'],
  [/Fragilidades de segurança/g, 'Necessidade de reforço da segurança'], [/Fragilidade no controle de acessos/g, 'Necessidade de maior controle de acessos'],
  [/Fragilidade na integridade dos dados/g, 'Necessidade de maior integridade dos dados'],
  [/Foruns/g, 'Fóruns'], [/\.\./g, '.'], [/ ,/g, ','], [/curriculum/g, 'currículo'], [/IOS/g, 'iOS'],
  [/Controlando as origens as especificidades de cada tipo de itens/g, 'Controla também as origens e as especificidades de cada tipo de item.'],
  [/APP AVAM/g, 'App AVAM'], [/Provão DIGITAL/g, 'Provão Digital'], [/Avam WEB/g, 'AVAM Web'], [/Não nominal/g, 'não nominal'], [/Business Intelligence \(BI\)/g, 'BI'],
];
const clean = (s) => {
  let t = String(s).replace(/\s+/g, ' ').trim();
  for (const [a, b] of FIX) t = t.replace(a, b);
  if (t && !/[.!?]$/.test(t)) t += '.';
  return t;
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const tidyItem = (s) => cap(s.trim().replace(/^[-–]\s*/, '').replace(/[;.,]+$/, '').replace(/\s+e$/, '').trim());

// "• a • b" ou "A B C" (lista sem pontuação) viram lista; o resto fica em parágrafo
function block(raw) {
  const t = String(raw).replace(/\s+/g, ' ').trim();
  if (!t) return '';
  if (t.includes('•')) {
    const [lead, ...items] = t.split('•');
    return (lead.trim() ? `<p>${esc(clean(lead))}</p>` : '') + list(items.map(tidyItem).filter(Boolean));
  }
  if (!/[.,;:]/.test(t)) {
    const items = t.split(/\s(?=[A-ZÁÉÍÓÚÂÊÔÃÕ][a-zà-ú])/).map(tidyItem).filter(Boolean);
    if (items.length >= 3) return list(items);
  }
  return `<p>${esc(clean(t))}</p>`;
}
const list = (items) => `<ul class="${items.length > 7 ? 'cols' : ''}">${items.map((i) => `<li>${esc(clean(i).replace(/\.$/, ''))}</li>`).join('')}</ul>`;

const TYPE = { 'APLICAÇÃO WEB': 'Aplicação web', 'WEB ANALYTICS': 'Painel analítico', APLICATIVO: 'Aplicativo móvel', 'MIGRAÇÃO DE TECNOLOGIA': 'Migração tecnológica' };
const STATUS = (s) => {
  s = s.toUpperCase();
  if (s.includes('PRODUÇÃO')) return ['prod', 'Em produção'];
  if (s.includes('DESENVOLVIMENTO')) return ['exec', 'Em desenvolvimento'];
  if (s.includes('HOMOLOGAÇÃO')) return ['exec', 'Em homologação'];
  if (s.includes('LOJA')) return ['exec', 'Aguardando publicação na loja'];
  if (s.includes('EDITAL')) return ['exec', 'Aguardando edital'];
  if (s.includes('DESCONTINUADO')) return ['done', 'Concluído'];
  if (s.includes('FUTURA')) return ['fut', 'Entrega futura'];
  return ['', s];
};
const techOf = (i, raw) => TECH[i] || String(raw).replace(/\s+/g, ' ').trim()
  .replace(/\bnode\s?(?:\.?js)?\s*/gi, 'Node.js ')
  .replace(/NextJs\s?/gi, 'Next.js ').replace(/\bNext (\d)/g, 'Next.js $1').replace(/ReactJs\s?/gi, 'React ')
  .replace(/ v(\d)/g, ' $1')
  .replace(/\s+,/g, ',').replace(/,\s*/g, ' · ').replace(/\s+/g, ' ').trim();

// o relatório circula fora da equipe: só o nome da tecnologia, sem versões nem tecnologias ainda em avaliação
const techPub = (s) => /candidatas/i.test(s) ? '' : [...new Set(s.split(' · ').map((x) => x.replace(/\sv?\d+(\.\d+)*(?=\s|$)/g, '').trim()))].join(' · ');
const aAtualizar = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data.json'), 'utf8')).tecnologia.semSuporte;

const P = rows.map((r, i) => {
  const [stKey, stLabel] = STATUS(r.STATUS);
  const [name, dom] = META[i];
  const ano = String(r['ANO ÚLTIMA VERSÃO']).trim();
  return {
    i, name, dom, stKey, stLabel,
    type: TYPE[String(r['TIPO PROJETO']).trim()] || (i === 73 ? 'Aplicação web' : 'Plataforma'),
    ano: /^\d{4}$/.test(ano) ? ano : '',
    tech: techPub(techOf(i, r['FRAMEWORK/TECNOLOGIA/VERSÃO'])),
    obj: OVR[i]?.obj || r.OBJETIVO, prob: OVR[i]?.prob || r.PROBLEMA, ben: OVR[i]?.ben || r['BENEFÍCIOS'],
  };
}).filter((p) => p.stKey !== 'done'); // projetos encerrados não entram no relatório
for (const [name, tx] of Object.entries(TEXTOS)) {
  const p = P.find((x) => x.name === name);
  if (!p) throw new Error(`Texto sem projeto correspondente: ${name}`);
  Object.assign(p, tx);
}
const by = (k) => P.filter((p) => p.stKey === k);
const N = { total: P.length, prod: by('prod').length, exec: by('exec').length, fut: by('fut').length };
const prod2026 = by('prod').filter((p) => p.ano === '2026').length;
const pct = (a, b) => Math.round((a / b) * 100);
const prodType = (t) => by('prod').filter((p) => p.type === t).length;

function card(p, { benLabel = 'Resultados e benefícios', compact = false } = {}) {
  const chips = [`<span class="st st-${p.stKey}">${p.stLabel}</span>`, `<span>${p.type}</span>`];
  if (p.ano) chips.push(`<span>Última versão ${p.ano}</span>`);
  const rowsHtml = [
    p.prob && ['Contexto', block(p.prob)],
    p.obj && ['Objetivo', block(p.obj)],
    !compact && p.ben && [benLabel, block(p.ben)],
  ].filter(Boolean).map(([k, v]) => `<div class="row"><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const short = [p.prob, p.obj, compact ? '' : p.ben].join('').length < 1100;
  return `<article class="sol${short ? ' short' : ''}">
    <header><h4>${esc(p.name)}</h4><div class="chips">${chips.join('')}</div></header>
    ${p.tech ? `<p class="tech"><b>Tecnologia</b> ${esc(p.tech)}</p>` : ''}
    <dl>${rowsHtml}</dl>
  </article>`;
}

/* ------------------------------ conteúdo ------------------------------ */
const toc = [];
let secN = 0;
const H2 = (title, lead = '') => {
  secN += 1;
  const id = `s${secN}`;
  toc.push({ id, n: `${secN}`, title, lvl: 1 });
  return `<h2 id="${id}" class="sec"><span class="num">${String(secN).padStart(2, '0')}</span>${title}</h2>${lead ? `<p class="lead">${lead}</p>` : ''}`;
};
let subN = 0;
const H3 = (title, inToc = true) => {
  subN += 1;
  const n = `${secN}.${subN}`;
  const id = `s${n.replace('.', '-')}`;
  if (inToc) toc.push({ id, n, title, lvl: 2 });
  return `<h3 id="${id}"><span class="num">${n}</span> ${title}</h3>`;
};
const resetSub = () => { subN = 0; };

const years = {};
P.filter((p) => p.stKey !== 'fut' && p.ano).forEach((p) => { years[p.ano] = (years[p.ano] || 0) + 1; });

const groupCount = equipe.groups.map((g) => [g, equipe.team.filter((m) => m.group === g).length]);

const sections = [];

// 1 · Apresentação
resetSub();
sections.push(`<section class="chap">${H2('Apresentação')}
  <p>Este relatório consolida o portfólio de soluções tecnológicas concebidas, desenvolvidas e sustentadas pela Gerência de Tecnologia de Apoio à Gestão (GETAG), no âmbito do Departamento de Tecnologia da Informação (DETIN) da Secretaria de Estado de Educação e Desporto Escolar do Amazonas (SEDUC-AM).</p>
  <p>O documento registra o contexto que motivou cada solução, os objetivos perseguidos, os resultados alcançados e a trajetória do portfólio ao longo do tempo. A leitura está organizada em três tempos: o cenário de origem e os ciclos de entrega (passado), as soluções em operação e em execução (presente) e o roadmap estratégico (futuro).</p>
  <div class="kpis">
    <div><b>${N.total}</b><span>projetos no portfólio</span></div>
    <div><b>${N.prod}</b><span>soluções em produção</span></div>
    <div><b>${N.exec}</b><span>projetos em execução</span></div>
    <div><b>${N.fut}</b><span>entregas planejadas</span></div>
  </div>
  <h3 class="plain">Escopo e referência</h3>
  <p>O levantamento abrange as soluções em produção, em execução e planejadas sob responsabilidade da GETAG: aplicações web, aplicativos móveis, painéis analíticos e iniciativas de plataforma. A posição de referência é dezembro de 2026. As descrições de cada solução foram elaboradas a partir dos registros das equipes responsáveis e revisadas para padronização.</p>
  <h3 class="plain">Estrutura do documento</h3>
  <p>A seção 2 apresenta a equipe; a seção 3, a visão geral do portfólio; a seção 4, a trajetória histórica. As seções 5 e 6 detalham as soluções em produção, por domínio, e os projetos em execução. A seção 7 trata dos riscos e da estratégia de mitigação; a seção 8, do roadmap; e as seções 9 e 10 reúnem as recomendações para a próxima gestão e as considerações finais. O anexo traz o quadro geral do portfólio.</p>
</section>`);

// 2 · Equipe
resetSub();
sections.push(`<section class="chap">${H2('A GETAG e sua equipe', `${equipe.team.length} profissionais responsáveis pela concepção, desenvolvimento e sustentação do portfólio.`)}
  <table class="mini areas"><thead><tr><th>Área</th><th>Profissionais</th></tr></thead><tbody>
  ${groupCount.map(([g, n]) => `<tr><td>${g}</td><td>${n}</td></tr>`).join('')}
  <tr class="tot"><td>Total</td><td>${equipe.team.length}</td></tr></tbody></table>
  <div class="areas-strip">${groupCount.map(([g, n]) => `<div><b>${n}</b><span>${g}</span></div>`).join('')}<div class="tot"><b>${equipe.team.length}</b><span>Total</span></div></div>
  <p>A GETAG atua no ciclo completo das soluções: levantamento de requisitos junto às áreas demandantes, definição de arquitetura, desenvolvimento, testes, análise de dados, administração de bancos de dados e sustentação dos sistemas em operação. Essa composição permite que a mesma equipe conduza desde aplicações transacionais de grande alcance, como os processos admissionais e as avaliações da rede, até painéis analíticos que apoiam a gestão educacional.</p>

  <div class="team">${equipe.team.map((m) => `<figure><img src="../${m.img.replace('./', '')}" alt=""/><figcaption><b>${esc(m.name)}</b><span>${esc(m.role)}</span></figcaption></figure>`).join('')}</div>
</section>`);

// 3 · Visão geral
resetSub();
const domCounts = DOMAINS.map(([k, t]) => [t, P.filter((p) => p.dom === k && p.stKey === 'prod').length, P.filter((p) => p.dom === k && p.stKey === 'exec').length]);
sections.push(`<section class="chap">${H2('Visão geral do portfólio', `${N.total} projetos: ${N.prod} em produção, ${N.exec} em execução e ${N.fut} entregas planejadas.`)}
  <div class="bar">
    <i class="b-prod" style="flex:${N.prod}"></i><i class="b-exec" style="flex:${N.exec}"></i><i class="b-fut" style="flex:${N.fut}"></i>
  </div>
  <ul class="legend"><li class="b-prod">Em produção · ${N.prod}</li><li class="b-exec">Em execução · ${N.exec}</li><li class="b-fut">Entregas futuras · ${N.fut}</li></ul>
  <p>Mais da metade do portfólio (${pct(N.prod, N.total)}%) já opera em produção. Das ${N.prod} soluções em uso, ${prodType('Aplicação web')} são aplicações web, ${prodType('Painel analítico')} são painéis analíticos e ${prodType('Aplicativo móvel')} é aplicativo móvel. O portfólio é dinâmico: ${prod2026} soluções em produção (${pct(prod2026, N.prod)}%) receberam nova versão em 2026.</p>
  ${H3('Abrangência na rede')}
  <p>As ${N.prod + N.exec} soluções em produção ou em execução cobrem nove domínios da educação, da sala de aula à gestão de recursos, o que confere à GETAG papel transversal na operação da rede estadual.</p>
  <table class="mini wide"><thead><tr><th>Domínio</th><th>Em produção</th><th>Em execução</th><th>Total</th></tr></thead><tbody>
  ${domCounts.map(([t, a, b]) => `<tr><td>${t}</td><td>${a}</td><td>${b}</td><td><b>${a + b}</b></td></tr>`).join('')}
  </tbody></table>
  ${H3('Natureza das soluções')}
  <p>O portfólio combina três naturezas complementares. As <b>aplicações transacionais</b> substituem processos manuais por fluxos digitais, com rastreabilidade e controle de acesso. Os <b>painéis analíticos</b> consolidam dados dispersos e apoiam decisões da gestão educacional. Os <b>serviços de plataforma</b>, como autenticação, autorização, mensageria e integração, são compartilhados pelos demais sistemas e reduzem o custo de cada nova entrega.</p>
</section>`);

// 4 · Trajetória
resetSub();
sections.push(`<section class="chap">${H2('Trajetória: de onde partimos', 'O diagnóstico das lacunas operacionais da rede e as primeiras entregas estruturantes.')}
  ${H3('Cenário de origem')}
  <p>Antes das soluções próprias, processos essenciais da rede dependiam de papel, planilhas e terceiros. Os registros de cada projeto descrevem um conjunto recorrente de lacunas:</p>
  <div class="pains">
    <div><b>Dados sensíveis sem controle</b><p>Painéis compartilhados por link de e-mail, sem controle de permissões nem rastreabilidade de quem acessava as informações. Resposta: SISPAGE.</p></div>
    <div><b>Coleta sem governança</b><p>Pesquisas em Google Forms e consolidação em planilhas, com baixa padronização e integração limitada às ferramentas de BI. Resposta: GCO.</p></div>
    <div><b>Logística física das avaliações</b><p>Cartões-resposta transportados por via terrestre ou fluvial, com risco de extravio e atraso, e correção feita por empresa terceirizada. Resposta: AVAM Web e App AVAM.</p></div>
    <div><b>Uma credencial por sistema</b><p>Autenticações independentes em cada aplicação, dificultando a gestão de usuários, permissões e políticas de segurança. Resposta: Autenticador e Autorizador SEDUC.</p></div>
    <div><b>Admissão manual</b><p>Processo admissional burocrático e demorado, com controle em planilhas e conferência física de documentos. Resposta: Admissional PSS.</p></div>
    <div><b>Folha validada fora de casa</b><p>Conferência da folha de pagamento apoiada em sistemas externos, com limitações de agilidade, segurança e precisão. Resposta: Valida Folha RH.</p></div>
  </div>
  ${H3('Ciclos de entrega')}
  <p>Os registros de versão evidenciam a evolução recente do portfólio. Em 2025, o foco esteve em processos seletivos digitais, controle de emendas parlamentares e ferramentas internas de gestão da equipe. Em 2026, o portfólio ganhou escala: novas aplicações estruturantes, novos painéis e a renovação de versões de grande parte das soluções em produção. A tabela considera os projetos com ano de versão registrado.</p>
  <table class="mini"><thead><tr><th>Ano da última versão</th><th>Projetos</th></tr></thead><tbody>
  ${Object.keys(years).sort().map((y) => `<tr><td>${y}</td><td>${years[y]}</td></tr>`).join('')}
  </tbody></table>
</section>`);

// 5 · Em produção
resetSub();
sections.push(`<section class="chap">${H2('Soluções em produção', `${N.prod} soluções em uso, organizadas pelos domínios da rede que atendem.`)}
  <p>Cada ficha registra o contexto que motivou a solução, seu objetivo e os resultados e benefícios observados. Projetos ainda em execução são tratados na seção seguinte.</p>
  ${DOMAINS.map(([k, t, intro]) => {
    const list = P.filter((p) => p.dom === k && p.stKey === 'prod');
    if (!list.length) return '';
    return `<div class="dom"><div class="dom-head">${H3(t)}<p class="intro">${intro}</p></div>${list.map((p) => card(p)).join('')}</div>`;
  }).join('')}
</section>`);

// 6 · Em execução
resetSub();
const exec = by('exec');
const stages = {};
exec.forEach((p) => { stages[p.stLabel] = (stages[p.stLabel] || 0) + 1; });
sections.push(`<section class="chap">${H2('Projetos em execução', `${N.exec} projetos em execução e nenhum paralisado.`)}
  <p>Os projetos em execução concentram-se em avaliação, gestão de pessoas e operação das escolas. Dois deles, o SME Digital e o App GPTEC, foram retomados e seguem em desenvolvimento. Dois aguardam dependências externas à equipe: a publicação na loja de aplicativos (App AVAM iOS) e a publicação de edital (PSS Diversidade Indígena).</p>
  <table class="mini"><thead><tr><th>Etapa</th><th>Projetos</th></tr></thead><tbody>
  ${Object.entries(stages).map(([s, n]) => `<tr><td>${s}</td><td>${n}</td></tr>`).join('')}
  </tbody></table>
  ${exec.map((p) => card(p, { benLabel: 'Benefícios esperados' })).join('')}
</section>`);

// 7 · Riscos
resetSub();
sections.push(`<section class="chap">${H2('Riscos e mitigação', 'Pontos de atenção em infraestrutura de hospedagem e ciclo de vida tecnológico.')}
  ${H3('Infraestrutura de hospedagem')}
  <p>As soluções estão distribuídas principalmente entre o datacenter interno da SEDUC e o datacenter da PRODAM, que hospeda o ambiente de produção.</p>
  <table class="mini wide risk"><thead><tr><th>Ambiente</th><th>Ponto a alinhar</th></tr></thead><tbody>
    <tr><td rowspan="1">Datacenter interno (SEDUC)</td><td>Implantação de redundância elétrica, para eliminar o ponto único de falha dos serviços hospedados.</td></tr>
    <tr><td rowspan="5">Datacenter PRODAM</td><td>Compartilhamento de informações sobre incidentes com a equipe técnica.</td></tr>
    <tr><td>Política de backup, com testes periódicos de recuperação.</td></tr>
    <tr><td>Comunicação prévia de alterações em regras de rede.</td></tr>
    <tr><td>Calendário compartilhado de janelas de manutenção.</td></tr>
    <tr><td>Definição de níveis de disponibilidade para as aplicações críticas da rede.</td></tr>
  </tbody></table>
  ${H3('Ciclo de vida tecnológico')}
  <p>Toda tecnologia tem um ciclo de suporte definido pelo fabricante. Hoje, ${aAtualizar} aplicações em produção ou em execução precisam de atualização de versão para permanecer dentro desse ciclo. A atualização é rotina de segurança da informação e deve começar pelos sistemas mais críticos: folha, admissão e controle de acesso. O roadmap já prevê a migração tecnológica de sete sistemas prioritários. O detalhamento por sistema está disponível com a equipe técnica da GETAG.</p>
  ${H3('Estratégia proposta: ambiente interno em containers')}
  <p>O ambiente interno de desenvolvimento e homologação migra para containers, sob gestão da equipe técnica da SEDUC. O ambiente de produção permanece no datacenter da PRODAM e passa a receber as versões por um fluxo de deploy padronizado.</p>
  <div class="pains">
    <div><b>Padronização de ambientes</b><p>Mesma configuração em desenvolvimento, homologação e produção, reduzindo falhas causadas por diferenças entre ambientes.</p></div>
    <div><b>Entregas mais ágeis</b><p>Implantação automatizada, versionada e reversível.</p></div>
    <div><b>Isolamento e segurança</b><p>Aplicações isoladas, com imagens controladas e auditáveis.</p></div>
    <div><b>Uso eficiente da infraestrutura</b><p>Melhor aproveitamento dos servidores internos.</p></div>
  </div>
  <p>Complementarmente, a iniciativa de observabilidade e automação de backups, prevista no roadmap, endereça a recuperação de dados e o monitoramento contínuo das aplicações.</p>
</section>`);

// 8 · Roadmap
resetSub();
sections.push(`<section class="chap">${H2('Roadmap estratégico', `${N.fut} entregas planejadas em cinco frentes, que somadas aos ${N.exec} projetos em execução formam um pipeline de ${N.fut + N.exec} entregas.`)}
  <table class="mini wide left"><thead><tr><th>Frente</th><th>Entregas</th></tr></thead><tbody>
  ${FRENTES.map(([k, t]) => `<tr><td>${t}</td><td>${P.filter((p) => p.dom === k).map((p) => esc(p.name)).join(' · ')}</td></tr>`).join('')}
  </tbody></table>
  ${FRENTES.map(([k, t, intro]) => `<div class="dom"><div class="dom-head">${H3(t)}<p class="intro">${intro}</p></div>${P.filter((p) => p.dom === k).map((p) => card(p, { benLabel: 'Benefícios esperados' })).join('')}</div>`).join('')}
</section>`);

// 9 · Compromissos
resetSub();
sections.push(`<section class="chap">${H2('Recomendações para a próxima gestão')}
  <p>A partir deste balanço, a GETAG recomenda cinco prioridades para o próximo ciclo:</p>
  <ol class="prio">
    <li><b>Migrar o ambiente interno para containers.</b> Padronização, entregas ágeis e segurança, com a produção mantida no datacenter da PRODAM.</li>
    <li><b>Manter a base tecnológica atualizada.</b> Evolução de versões alinhada ao ciclo de suporte, priorizando folha, admissão e controle de acesso.</li>
    <li><b>Consolidar a plataforma comum.</b> API Gateway/CAPI, autenticação Gov.br, observabilidade e backups como padrão de todo novo sistema.</li>
    <li><b>Priorizar a conclusão do que está em execução.</b> Entregar os ${N.exec} projetos em execução, incluindo SME Digital e App GPTEC.</li>
    <li><b>Medir e comunicar resultados.</b> Indicadores por solução, como tempo de admissão, prazo de resultados do AVAM e usuários ativos.</li>
  </ol>
</section>`);

// 10 · Considerações finais
resetSub();
sections.push(`<section class="chap">${H2('Considerações finais')}
  <p>Em poucos ciclos, a SEDUC-AM substituiu processos manuais, dispersos e dependentes de terceiros por sistemas próprios, que hoje sustentam etapas críticas da rede: a avaliação dos estudantes, o ingresso de professores, a validação da folha, a alimentação escolar e a gestão da infraestrutura tecnológica das escolas.</p>
  <p>O desafio do próximo ciclo é de consolidação: manter a base tecnológica em dia, fortalecer a plataforma comum que reduz o custo de cada nova entrega, concluir os projetos em execução e medir o impacto das soluções na ponta. O portfólio descrito neste relatório é, ao mesmo tempo, um patrimônio da Secretaria e o ponto de partida para essa nova etapa.</p>
  <div class="trio">
    <div><span>Passado</span><p>Lacunas e processos manuais deram lugar a <b>sistemas próprios</b>.</p></div>
    <div><span>Presente</span><p><b>${N.prod} soluções em produção</b>, em nove domínios da educação.</p></div>
    <div><span>Futuro</span><p><b>${N.fut} novas entregas</b> e ambiente interno em containers.</p></div>
  </div>
</section>`);

// Anexo
const order = { prod: 0, exec: 1, fut: 2, done: 3 };
const domName = Object.fromEntries([...DOMAINS, ...FRENTES].map(([k, t]) => [k, t]));
toc.push({ id: 'anexo', n: 'A', title: 'Anexo: quadro geral do portfólio', lvl: 1 });
sections.push(`<section class="chap annex"><h2 id="anexo" class="sec"><span class="num">A</span>Anexo: quadro geral do portfólio</h2>
  <table class="full"><thead><tr><th>Projeto</th><th>Tipo</th><th>Domínio / frente</th><th>Situação</th><th>Versão</th></tr></thead><tbody>
  ${[...P].sort((a, b) => order[a.stKey] - order[b.stKey] || a.name.localeCompare(b.name, 'pt')).map((p) => `<tr><td>${esc(p.name)}</td><td>${p.type}</td><td>${p.dom ? domName[p.dom] : '—'}</td><td><span class="st st-${p.stKey}">${p.stLabel}</span></td><td>${p.ano || '—'}</td></tr>`).join('')}
  </tbody></table>
</section>`);

/* ------------------------------ página ------------------------------ */
const font = (f) => pathToFileURL(path.join(ROOT, 'node_modules', f)).href;
const asset = (f) => `../assets/${f}`;
const CSS = fs.readFileSync(path.join(ROOT, 'scripts/relatorio.css'), 'utf8')
  .replace('__INTER__', font('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'))
  .replace('__INTER_EXT__', font('@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2'))
  .replace('__INTER_IT__', font('@fontsource-variable/inter/files/inter-latin-wght-italic.woff2'))
  .replace('__SERIF__', font('@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2'))
  .replace('__MONO__', font('@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2'));

const TIMB_CSS = fs.readFileSync(path.join(ROOT, 'scripts/relatorio-timbrado.css'), 'utf8')
  .replace('__MONT__', pathToFileURL(path.join(ROOT, 'assets/timbrado/Montserrat-regular.ttf')).href)
  .replace('__MONT_B__', pathToFileURL(path.join(ROOT, 'assets/timbrado/Montserrat-bold.ttf')).href);

// variante "timbrado": papel timbrado da SEDUC repetido em todas as páginas
const LETTERHEAD = `<div class="lh lh-ondas"><img src="${asset('timbrado/ondas.png')}" alt=""/></div>
<div class="lh lh-gov"><img src="${asset('timbrado/govam.png')}" alt="Governo do Amazonas"/></div>
<div class="lh lh-end"><p>imprensa@educacao.am.gov.br</p><p>Av. Waldomiro Lustoza, 250, Japiim II</p><p>Manaus-AM - CEP 69076-830</p></div>
<div class="lh lh-seduc"><img src="${asset('timbrado/seduc.png')}" alt="SEDUC-AM"/></div>`;

function html(pages = {}, variant = 'padrao', flow = new Set()) {
  const timb = variant === 'timbrado';
  const tocHtml = toc.map((t) => `<li class="l${t.lvl}"><span class="n">${t.n}</span><span class="t">${esc(t.title)}</span><span class="dots"></span><span class="p">${pages[t.id] ?? ''}</span></li>`).join('');
  const cover = timb ? `<section class="cover">
  <div class="ct">
    <p class="eyebrow">DETIN · GETAG · SEDUC-AM</p>
    <h1>Relatório<br/><em>GETAG.</em></h1>
    <p class="unit">Gerência de Tecnologia de Apoio à Gestão</p>
    <p class="sub">Portfólio de soluções tecnológicas da SEDUC-AM: trajetória, operação atual e perspectivas.</p>
  </div>
  <div class="foot"><img class="detin" src="${asset('detin-getag.svg')}" alt="DETIN · GETAG"/><span>Manaus · Dezembro de 2026</span></div>
</section>` : `<section class="cover">
  <div class="logos"><img src="${asset('govam-colorida.png')}" alt="Governo do Amazonas"/><img src="${asset('seduc-colorida.png')}" alt="SEDUC-AM"/></div>
  <div class="ct">
    <p class="eyebrow">DETIN · GETAG · SEDUC-AM</p>
    <h1>Relatório<br/><em>GETAG.</em></h1>
    <p class="unit">Gerência de Tecnologia de Apoio à Gestão</p>
    <p class="sub">Portfólio de soluções tecnológicas da SEDUC-AM: trajetória, operação atual e perspectivas.</p>
  </div>
  <div class="foot"><img class="detin" src="${asset('detin-getag.svg')}" alt="DETIN · GETAG"/><span>Manaus · Dezembro de 2026</span></div>
  <img class="wave" src="${asset('onda-colorida.png')}" alt=""/>
</section>`;
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório GETAG · Dezembro de 2026</title><style>${CSS}${timb ? TIMB_CSS : ''}</style></head><body class="${variant}">
${cover}
<section class="toc"><h2>Sumário</h2><ol>${tocHtml}</ol></section>
${sections.map((sec, i) => (flow.has(i) ? sec.replace('<section class="chap', '<section class="chap flow') : sec)).join('\n')}
</body></html>`;
}

const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const norm = (s) => s.replace(/\s+/g, '').toLowerCase();

// timbrado: uma página PDF com os elementos do papel, aplicada por baixo de cada página do relatório
const LH_HTML = path.join(OUT, 'timbrado.html');
const LH_PDF = path.join(OUT, 'timbrado.pdf');
fs.writeFileSync(LH_HTML, `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${fs.readFileSync(path.join(ROOT, 'scripts/timbrado.css'), 'utf8')
  .replace('__MONT__', pathToFileURL(path.join(ROOT, 'assets/timbrado/Montserrat-regular.ttf')).href)}</style></head><body>${LETTERHEAD}</body></html>`);
execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--allow-file-access-from-files',
  '--virtual-time-budget=4000', `--print-to-pdf=${LH_PDF}`, pathToFileURL(LH_HTML).href], { stdio: 'ignore' });

// as duas versões são geradas em paralelo, cada uma com seu próprio perfil temporário do Chrome
const run = promisify(execFile);
await Promise.all([['padrao', 'Relatorio-GETAG'], ['timbrado', 'Relatorio-GETAG-timbrado']].map(async ([variant, base]) => {
  const PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), 'getag-'));
  const HTML = path.join(OUT, `${base}.html`);
  const PDF = path.join(OUT, `${base}.pdf`);
  const render = async (pages, flow) => {
    fs.writeFileSync(HTML, html(pages, variant, flow));
    await run(CHROME, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--allow-file-access-from-files', `--user-data-dir=${PROFILE}`,
      '--virtual-time-budget=8000', `--print-to-pdf=${PDF}`, pathToFileURL(HTML).href]);
  };
  const findPages = async () => {
    const doc = await getDocument({ data: new Uint8Array(fs.readFileSync(PDF)) }).promise;
    const texts = [];
    for (let p = 1; p <= doc.numPages; p++) texts.push(norm((await (await doc.getPage(p)).getTextContent()).items.map((i) => i.str).join('')));
    const pages = {};
    let from = 2; // depois da capa e do sumário
    for (const t of toc) {
      const key = norm((t.lvl === 1 ? (t.n === 'A' ? 'A' : t.n.padStart(2, '0')) : t.n + ' ') + t.title);
      for (let p = from; p < texts.length; p++) if (texts[p].includes(key)) { pages[t.id] = p + 1; from = p; break; }
    }
    return { pages, total: doc.numPages };
  };
  // capítulos começam em página nova; se a página anterior ficaria quase vazia (sobra de 2–3 linhas),
  // o capítulo passa a começar logo abaixo dessa sobra
  const flow = new Set();
  const MARG = variant === 'timbrado' ? [44, 40] : [20, 20];
  const chapIds = toc.filter((t) => t.lvl === 1).map((t) => t.id);
  let pages = {};
  for (let pass = 0; pass < toc.length; pass++) {
    await render(pages, flow);
    ({ pages } = await findPages());
    const fill = JSON.parse((await run('python', [path.join(ROOT, 'scripts/preenchimento.py'), PDF, ...MARG.map(String)])).stdout);
    let changed = false;
    chapIds.forEach((id, i) => {
      const prev = pages[id] - 2; // índice 0-based da página anterior ao início do capítulo
      if (i > 0 && !flow.has(i) && prev >= 2 && fill[prev] < 0.25) { flow.add(i); changed = true; }
    });
    if (!changed) break;
  }
  await render(pages, flow); // numeração definitiva do sumário
  const final = await findPages();
  if (JSON.stringify(final.pages) !== JSON.stringify(pages)) throw new Error(`${base}: sumário divergente das páginas`);
  if (variant === 'timbrado') {
    execFileSync('python', [path.join(ROOT, 'scripts/aplica-timbrado.py'), PDF, LH_PDF], { stdio: 'inherit' });
  }
  console.log(`${base}.pdf · páginas: ${final.total} · seções: ${Object.keys(final.pages).length}/${toc.length}`);
  fs.rmSync(PROFILE, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}));
fs.rmSync(LH_HTML, { force: true });
fs.rmSync(LH_PDF, { force: true });
