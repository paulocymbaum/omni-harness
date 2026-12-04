// Helpers dos smokes por stack (stacks-smoke-*.test.mjs): spawn do processo filho que roda a
// rotina de runner real contra um repo fixture. Asserções comuns: falhas() e porKey().
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { QUALITY_DIR } from './helpers.mjs';

const CHILD = path.join(path.dirname(fileURLToPath(import.meta.url)), 'stacks-smoke-child.mjs');

/**
 * Roda uma rotina de runner num processo filho com cwd no repo fixture e devolve o `out`
 * parseado. opts: { full, budgetMs, timeoutMs, env } — env extra vai para o filho (ex.:
 * HARNESS_PROFILE_DIR do smoke .NET).
 */
export function rodarRotina(repoDir, runnerFile, fn, entries, opts = {}) {
  const r = spawnSync(process.execPath, [CHILD], {
    cwd: repoDir,
    input: '',
    encoding: 'utf8',
    timeout: opts.timeoutMs || 120_000,
    env: {
      ...process.env,
      // repoRoot() = QUALITY_ROOT || dirname(QUALITY_DIR): sem isso, o runner olharia o
      // root do harness em vez do fixture (mesmo contrato do runScript em helpers.mjs).
      QUALITY_ROOT: repoDir,
      SMOKE_RUNNER: path.join(QUALITY_DIR, 'lib', 'runners', runnerFile),
      SMOKE_FN: fn,
      SMOKE_ENTRIES: JSON.stringify(entries),
      SMOKE_FULL: opts.full ? '1' : '0',
      SMOKE_BUDGET: String(opts.budgetMs || 120_000),
      ...(opts.env || {}),
    },
  });
  let out = null;
  try { out = r.stdout && r.stdout.trim() ? JSON.parse(r.stdout) : null; } catch { /* saída textual */ }
  return { code: r.status, stderr: r.stderr, out };
}

/** Resultados com status fail (o que reprovaria os gates). */
export function falhas(out) {
  return (out || []).filter((r) => r.status === 'fail');
}

/** Todos os resultados de uma chave (ex.: 'tests.pass'). */
export function porKey(out, key) {
  return (out || []).filter((r) => r.key === key);
}
