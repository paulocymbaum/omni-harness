// Processo filho dos smokes por stack (stacks-smoke-*.test.mjs): roda UMA rotina de runner
// com cwd no repo fixture e imprime o `out` (lista de resultados) em JSON no stdout — mesmo
// padrão do stepProbe de limits.test.mjs. O runner lê PROFILE/repoRoot() no import, por isso
// precisa de processo próprio com o cwd do fixture (e HARNESS_PROFILE_DIR quando o smoke
// declara perfil próprio). Env de entrada:
//   SMOKE_RUNNER=<caminho do módulo em quality/lib/runners>  SMOKE_FN=<nome do export>
//   SMOKE_ENTRIES=<json de entries>  SMOKE_FULL=0|1  SMOKE_BUDGET=<ms>
import path from 'node:path';

const runnerPath = path.resolve(process.env.SMOKE_RUNNER || '');
const fnNome = process.env.SMOKE_FN || '';
const mod = await import(runnerPath);
const rotina = mod[fnNome];
if (typeof rotina !== 'function') {
  console.error(`SMOKE_FN "${fnNome}" não é função em ${runnerPath}`);
  process.exit(3);
}
const common = await import(path.join(path.dirname(runnerPath), 'common.mjs'));
const out = [];
rotina(JSON.parse(process.env.SMOKE_ENTRIES || '[]'), out, new common.Budget(Number(process.env.SMOKE_BUDGET || 120_000)), process.env.SMOKE_FULL === '1');
console.log(JSON.stringify(out));
