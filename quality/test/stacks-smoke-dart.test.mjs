// Smoke REAL da stack Dart: flutterAnalyze (dart analyze arquivo a arquivo, formato machine)
// contra fixture com dart de verdade — bom → lint.pass; erro de sintaxe em linha adicionada →
// lint.issue fail. Sem dart: skip com motivo (nunca falso-verde).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tempRepo } from './helpers.mjs';
import { which } from '../lib/tools.mjs';
import { rodarRotina, falhas, porKey } from './stacks-smoke-helpers.mjs';

const TEM_DART = Boolean(which('dart'));

const PUBSPEC = 'name: smoke\nenvironment:\n  sdk: ^3.0.0\n';
const DART_BOM = 'int soma(int a, int b) => a + b;\n';
const DART_QUEBRADO = 'int soma(int a, int b) {\n  return a + ;\n}\n';

test('smoke dart: código bom → lint.pass (dart analyze real)', { skip: TEM_DART ? false : 'dart ausente no hospedeiro' }, () => {
  const repo = tempRepo({ 'pubspec.yaml': PUBSPEC, 'lib/exemplo.dart': DART_BOM });
  try {
    const r = rodarRotina(repo.dir, 'flutter.mjs', 'flutterAnalyze', [{ path: 'lib/exemplo.dart', status: 'M', added: [{ line: 1 }] }], { timeoutMs: 180_000 });
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(falhas(r.out), [], `nenhum fail esperado: ${JSON.stringify(r.out)}`);
    assert.ok(porKey(r.out, 'lint.pass').length >= 1, `esperado lint.pass: ${JSON.stringify(r.out)}`);
  } finally { repo.cleanup(); }
}, { timeout: 200_000 });

test('smoke dart: erro de sintaxe em linha adicionada → lint.issue fail', { skip: TEM_DART ? false : 'dart ausente no hospedeiro' }, () => {
  const repo = tempRepo({ 'pubspec.yaml': PUBSPEC, 'lib/exemplo.dart': DART_QUEBRADO });
  try {
    const r = rodarRotina(repo.dir, 'flutter.mjs', 'flutterAnalyze', [{ path: 'lib/exemplo.dart', status: 'M', added: [{ line: 2 }] }], { timeoutMs: 180_000 });
    assert.equal(r.code, 0, r.stderr);
    const issues = porKey(r.out, 'lint.issue').filter((i) => i.status === 'fail');
    // O analyzer pode emitir mais de um diagnóstico para a mesma linha (ex.: a + ; gera
    // RETURN_OF_INVALID_TYPE e MISSING_IDENTIFIER): o contrato é ≥1 na linha adicionada.
    assert.ok(issues.length >= 1, `esperado lint.issue fail: ${JSON.stringify(r.out)}`);
    assert.ok(issues.every((i) => i.params.file === 'lib/exemplo.dart'), JSON.stringify(issues));
    assert.equal(issues[0].params.line, 2);
  } finally { repo.cleanup(); }
}, { timeout: 200_000 });
