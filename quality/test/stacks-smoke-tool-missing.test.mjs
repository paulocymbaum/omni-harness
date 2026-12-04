// Smoke REAL dos caminhos de ferramenta ausente / build system ausente (falha aberta — nunca
// crash nem falso-verde):
//   Go      → sem go no hospedeiro: tool.missing (impact cita fmt/vet/testes não medidos);
//   Java    → pom.xml presente, sem wrapper e sem binário global: tool.delegated com reason;
//   C++     → sem cmake no hospedeiro: tool.missing.
// O skip segue o padrão do repo: tool PRESENTE no hospedeiro = caminho não aplicável aqui
// (o caminho inverso — rotina real — é coberto nos smokes das stacks com toolchain instalada).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUALITY_DIR, tempRepo } from './helpers.mjs';
import { which } from '../lib/tools.mjs';
import { rodarRotina, porKey } from './stacks-smoke-helpers.mjs';

const TEM_GO = Boolean(which('go'));
const TEM_MVN = Boolean(which('mvn')) || Boolean(which('gradle'));
const TEM_CMAKE = Boolean(which('cmake'));

test('smoke go: sem go no hospedeiro → tool.missing real (fail-open)', { skip: TEM_GO ? 'go instalado neste hospedeiro — caminho não aplicável' : false }, () => {
  const r = rodarRotina(QUALITY_DIR, 'go.mjs', 'goRoutine', [{ path: 'svc/x.go', status: 'M', added: [{ line: 1 }] }]);
  assert.equal(r.code, 0, r.stderr);
  const avisos = porKey(r.out, 'tool.missing');
  assert.equal(avisos.length, 1, `esperado tool.missing: ${JSON.stringify(r.out)}`);
  assert.equal(avisos[0].status, 'warn');
  assert.equal(avisos[0].params.tool, 'go');
});

test('smoke java: pom.xml sem wrapper e sem mvn global → tool.delegated real', { skip: TEM_MVN ? 'maven/gradle instalado — caminho não aplicável' : false }, () => {
  const repo = tempRepo({ 'pom.xml': '<project/>\n' });
  try {
    const r = rodarRotina(repo.dir, 'java.mjs', 'javaRoutine', [{ path: 'svc/X.java', status: 'M', added: [{ line: 1 }] }]);
    assert.equal(r.code, 0, r.stderr);
    const avisos = porKey(r.out, 'tool.delegated');
    assert.equal(avisos.length, 1, `esperado tool.delegated: ${JSON.stringify(r.out)}`);
    assert.match(avisos[0].params.reason, /wrapper/);
    assert.match(avisos[0].params.what, /maven/);
  } finally { repo.cleanup(); }
});

test('smoke c++: sem cmake no hospedeiro → tool.missing real (fail-open)', { skip: TEM_CMAKE ? 'cmake instalado neste hospedeiro — caminho não aplicável' : false }, () => {
  const r = rodarRotina(QUALITY_DIR, 'cpp.mjs', 'cppRoutine', [{ path: 'src/a.cpp', status: 'M', added: [{ line: 1 }] }]);
  assert.equal(r.code, 0, r.stderr);
  const avisos = porKey(r.out, 'tool.missing');
  assert.equal(avisos.length, 1, `esperado tool.missing: ${JSON.stringify(r.out)}`);
  assert.equal(avisos[0].params.tool, 'cmake');
});
