// Smoke REAL da stack TypeScript (caminho functions/): functionsRoutine de verdade — tsc
// --noEmit (types) + build temporário + node --test nos relacionados. Código bom → types.pass
// e tests.pass; erro de tipo em linha adicionada → types.issue fail. typescript@5 é instalado
// no fixture com npm (rede); sem rede ou sem npm: skip com motivo (nunca falso-verde).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tempRepo } from './helpers.mjs';
import { which } from '../lib/tools.mjs';
import { rodarRotina, falhas, porKey } from './stacks-smoke-helpers.mjs';

const TEM_NPM = Boolean(which('npm'));

const PACKAGE_JSON = JSON.stringify({ name: 'functions', private: true });
const TSCONFIG = JSON.stringify({
  compilerOptions: { target: 'es2022', module: 'commonjs', outDir: 'lib', strict: true, skipLibCheck: true },
  include: ['src/**/*.ts'],
});
const CALC_BOM = 'export function soma(a: number, b: number): number {\n  return a + b;\n}\n';
const CALC_QUEBRADO = "export function soma(a: number, b: number): number {\n  const erro: number = 'x';\n  return a + b;\n}\n";
const CALC_TEST = "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport { soma } from '../lib/calc.js';\n\ntest('soma', () => {\n  assert.equal(soma(2, 2), 4);\n});\n";

function fixtureComTsc(calcTs) {
  const repo = tempRepo({
    'functions/package.json': PACKAGE_JSON,
    'functions/tsconfig.json': TSCONFIG,
    'functions/src/calc.ts': calcTs,
    'functions/test/calc.test.js': CALC_TEST,
  });
  const functionsDir = path.join(repo.dir, 'functions');
  const install = spawnSync('npm', ['install', '--no-audit', '--no-fund', 'typescript@5', '--silent'], {
    cwd: functionsDir, encoding: 'utf8', timeout: 240_000,
  });
  const tsc = path.join(functionsDir, 'node_modules', '.bin', 'tsc');
  return { repo, tscPronto: install.status === 0 && fs.existsSync(tsc), installStderr: install.stderr };
}

const ENTRIES = [{ path: 'functions/src/calc.ts', status: 'M', added: [{ line: 1 }] }];
const SKIP_SEM_TSC = TEM_NPM ? false : 'npm ausente no hospedeiro';

test('smoke typescript: código bom → types.pass + tests.pass (tsc + node --test reais)', { skip: SKIP_SEM_TSC }, () => {
  const { repo, tscPronto, installStderr } = fixtureComTsc(CALC_BOM);
  if (!tscPronto) return repo.cleanup() || assert.fail(`npm install typescript falhou (rede?): ${installStderr}`);
  try {
    const r = rodarRotina(repo.dir, 'typescript.mjs', 'functionsRoutine', ENTRIES, { timeoutMs: 300_000 });
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(falhas(r.out), [], `nenhum fail esperado: ${JSON.stringify(r.out)}`);
    assert.ok(porKey(r.out, 'types.pass').length >= 1, `esperado types.pass: ${JSON.stringify(r.out)}`);
    assert.ok(porKey(r.out, 'tests.pass').length >= 1, `esperado tests.pass: ${JSON.stringify(r.out)}`);
  } finally { repo.cleanup(); }
}, { timeout: 320_000 });

test('smoke typescript: erro de tipo em linha adicionada → types.issue fail', { skip: SKIP_SEM_TSC }, () => {
  const { repo, tscPronto } = fixtureComTsc(CALC_QUEBRADO);
  if (!tscPronto) return repo.cleanup() || assert.fail('npm install typescript falhou (rede?)');
  try {
    const r = rodarRotina(repo.dir, 'typescript.mjs', 'functionsRoutine', [{ path: 'functions/src/calc.ts', status: 'M', added: [{ line: 2 }] }], { timeoutMs: 300_000 });
    assert.equal(r.code, 0, r.stderr);
    const issues = porKey(r.out, 'types.issue').filter((i) => i.status === 'fail');
    assert.equal(issues.length, 1, `esperado 1 types.issue fail: ${JSON.stringify(r.out)}`);
    assert.equal(issues[0].params.file, 'functions/src/calc.ts');
    assert.equal(issues[0].params.line, 2);
  } finally { repo.cleanup(); }
}, { timeout: 320_000 });
