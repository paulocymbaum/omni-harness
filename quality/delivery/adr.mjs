// ADR — Architecture Decision Record: um registro numerado e PERMANENTE por decisão
// arquitetural ou técnica, em docs/decisions/ (fora da pasta da entrega: sobrevive à
// compactação e vale para o projeto inteiro). Ciclo: PROPOSTA → DECIDIDA (só o usuário
// decide) → SUPERADA (--superada-por). Spec e TRD citam os ADRs; o implementador não
// codifica uma decisão enquanto ela estiver só PROPOSTA.
//   node quality/delivery/adr.mjs novo "<título>" [--entrega <slug>]
//   node quality/delivery/adr.mjs status ADR-0001 DECIDIDA
//   node quality/delivery/adr.mjs status ADR-0002 SUPERADA --superada-por ADR-0007
//   node quality/delivery/adr.mjs listar
import fs from 'node:fs';
import path from 'node:path';
import { isMain } from '../lib/is-main.mjs';

const ROOT = process.env.QUALITY_ROOT ? path.resolve(process.env.QUALITY_ROOT) : path.resolve(import.meta.dirname, '..', '..');
const STATUSES = ['PROPOSTA', 'DECIDIDA', 'SUPERADA'];

/** Pasta dos ADRs; QUALITY_ROOT muda a raiz (testes e hospedeiros alternativos). */
export const adrDir = (root = ROOT) => path.join(root, 'docs', 'decisions');

const soAscii = (c) => c.charCodeAt(0) < 128;

/** Slug de arquivo a partir do título: ASCII, minúsculo, hifenizado, máx. 60 chars. */
export function slugify(titulo) {
  const limpo = Array.from(String(titulo).normalize('NFD')).filter(soAscii).join('')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return (limpo || 'sem-titulo').slice(0, 60);
}

/** Próximo número sequencial (ADR-0001, ADR-0002…) considerando o que já existe. */
function proximoId(dir) {
  const numeros = fs.existsSync(dir)
    ? fs.readdirSync(dir).map((f) => /^ADR-(\d{4})-/.exec(f)).filter(Boolean).map((m) => Number(m[1]))
    : [];
  return String((numeros.length ? Math.max(...numeros) : 0) + 1).padStart(4, '0');
}

/** Cria ADR-NNNN-<slug>.md com Status: PROPOSTA e devolve o caminho. Nunca sobrescreve. */
export function novoAdr(dir, titulo, entrega = null) {
  const id = proximoId(dir);
  const file = path.join(dir, `ADR-${id}-${slugify(titulo)}.md`);
  fs.mkdirSync(dir, { recursive: true });
  const hoje = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(file, [
    `# ADR-${id} — ${titulo}`, '',
    'Status: PROPOSTA',
    `Data: ${hoje}`,
    `Entrega: ${entrega ?? '—'}`, '',
    '## Contexto',
    '<qual problema ou força levou a esta decisão; evidências do código>', '',
    '## Decisão',
    '<o que foi decidido, em uma frase clara>', '',
    '## Alternativas consideradas',
    '- <alternativa — por que não>', '',
    '## Consequências',
    '- Positivas:',
    '- Negativas / ônus aceitos:', '',
    '## Referências',
    '- <spec, TRD, BRD, commit ou PR>', '',
  ].join('\n'));
  return file;
}

/** Localiza o arquivo do ADR por "ADR-0001", "ADR-0001-slug" ou nome do arquivo. */
function findAdr(dir, ref) {
  if (!fs.existsSync(dir)) return null;
  const alvo = ref.replace(/\.md$/i, '');
  const hit = fs.readdirSync(dir).find((f) => f === `${alvo}.md` || f.startsWith(`${alvo}-`));
  return hit ? path.join(dir, hit) : null;
}

/** Muda o Status do ADR; SUPERADA exige --superada-por. Devolve { file, status } ou { erro }. */
export function mudarStatus(dir, ref, status, superadaPor = null) {
  if (!STATUSES.includes(status)) return { erro: `status inválido: ${status}. Use ${STATUSES.join(', ')}.` };
  if (status === 'SUPERADA' && !superadaPor) return { erro: 'SUPERADA exige --superada-por <ADR-NNNN> (qual a substitui).' };
  const file = findAdr(dir, ref);
  if (!file) return { erro: `ADR não encontrado: ${ref} (em ${dir})` };
  let text = fs.readFileSync(file, 'utf8').replace(/^Status: .*$/m, `Status: ${status}`);
  if (superadaPor && !/Superada por:/.test(text)) text = text.replace(/^(Status: SUPERADA)$/m, `$1\nSuperada por: ${superadaPor}`);
  fs.writeFileSync(file, text);
  return { file, status };
}

/** Lista { file, status, title } dos ADRs, em ordem de número. */
export function listarAdrs(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => /^ADR-\d{4}-.*\.md$/.test(f)).sort().map((f) => {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    const status = /^Status: (\S+)/m.exec(text);
    const title = (/^# (.+)$/m.exec(text) ?? [])[1];
    return { file: f, status: status ? status[1] : 'SEM STATUS', title: title || f };
  });
}

/** Subcomando `novo`: cria o ADR PROPOSTA e devolve o código de saída. */
function cmdNovo(args, dir) {
  const titulo = args[1];
  const ei = args.indexOf('--entrega');
  if (!titulo) { console.error('uso: adr.mjs novo "<título>" [--entrega <slug>]'); return 2; }
  const entrega = ei !== -1 ? args[ei + 1] : null;
  const file = novoAdr(dir, titulo, entrega);
  console.log(`ADR PROPOSTA criado: ${path.relative(ROOT, file)}`);
  console.log('Preencha Contexto/Decisão/Alternativas. Status DECIDIDA só com aprovação do usuário.');
  return 0;
}

/** Subcomando `status`: muda o ciclo do ADR e devolve o código de saída. */
function cmdStatus(args, dir) {
  const ref = args[1];
  const st = args[2];
  const si = args.indexOf('--superada-por');
  const superadaPor = si !== -1 ? args[si + 1] : null;
  const r = mudarStatus(dir, ref, st, superadaPor);
  if (r.erro) { console.error(`✗ ${r.erro}`); return 1; }
  console.log(`${path.basename(r.file)} → ${r.status}`);
  return 0;
}

/** Subcomando `listar`: tabela id/status/título dos ADRs existentes. */
function cmdListar(dir) {
  const lista = listarAdrs(dir);
  if (!lista.length) { console.log('Nenhum ADR em docs/decisions/ (crie com: adr.mjs novo "<título>").'); return 0; }
  for (const a of lista) console.log(`${a.file.replace(/^ADR-/, '')}  [${a.status}]  ${a.title}`);
  return 0;
}

const COMANDOS = {
  novo: (args, dir) => cmdNovo(args, dir),
  status: (args, dir) => cmdStatus(args, dir),
  listar: (args, dir) => cmdListar(dir),
};

function main(args) {
  const dir = adrDir();
  const rodar = COMANDOS[args[0]];
  if (!rodar) {
    console.error('uso: adr.mjs novo "<título>" [--entrega <slug>] | status <ADR-NNNN> <PROPOSTA|DECIDIDA|SUPERADA> [--superada-por ADR-NNNN] | listar');
    return 2;
  }
  return rodar(args, dir);
}

if (isMain(import.meta.url)) process.exit(main(process.argv.slice(2)));
