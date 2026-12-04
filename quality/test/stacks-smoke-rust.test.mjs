// Smoke REAL da stack Rust (ADR de runners: docs/parking-lot/runners-go-rust-cpp-csharp-java.md):
// rotina completa (fmt/clippy/test) contra fixture com cargo de verdade — bom → nenhum fail e
// as três chaves de passagem; defeito proposital no teste → tests.fail. Sem cargo: skip com
// motivo (nunca falso-verde).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tempRepo } from './helpers.mjs';
import { which } from '../lib/tools.mjs';
import { rodarRotina, falhas, porKey } from './stacks-smoke-helpers.mjs';

const TEM_CARGO = Boolean(which('cargo'));

const CARGO_TOML = '[package]\nname = "smoke"\nversion = "0.1.0"\nedition = "2021"\n';
const LIB_BOA = 'pub fn soma(a: i32, b: i32) -> i32 {\n    a + b\n}\n\n#[cfg(test)]\nmod tests {\n    #[test]\n    fn soma_certa() {\n        assert_eq!(super::soma(2, 2), 4);\n    }\n}\n';
const LIB_QUEBRADA = LIB_BOA.replace('super::soma(2, 2), 4', 'super::soma(2, 2), 5');
const ENTRIES = [{ path: 'src/lib.rs', status: 'M', added: [{ line: 1 }] }];

test('smoke rust: código bom → fmt/clippy/testes passam (cargo real)', { skip: TEM_CARGO ? false : 'cargo ausente no hospedeiro' }, () => {
  const repo = tempRepo({ 'Cargo.toml': CARGO_TOML, 'src/lib.rs': LIB_BOA });
  try {
    const r = rodarRotina(repo.dir, 'rust.mjs', 'rustRoutine', ENTRIES, { timeoutMs: 300_000 });
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(falhas(r.out), [], `nenhum fail esperado: ${JSON.stringify(r.out)}`);
    for (const key of ['format.pass', 'lint.pass', 'tests.pass']) {
      assert.ok(porKey(r.out, key).length >= 1, `esperado ${key} em ${JSON.stringify(r.out)}`);
    }
  } finally { repo.cleanup(); }
}, { timeout: 320_000 });

test('smoke rust: teste quebrado → tests.fail com tail (cargo real)', { skip: TEM_CARGO ? false : 'cargo ausente no hospedeiro' }, () => {
  const repo = tempRepo({ 'Cargo.toml': CARGO_TOML, 'src/lib.rs': LIB_QUEBRADA });
  try {
    const r = rodarRotina(repo.dir, 'rust.mjs', 'rustRoutine', ENTRIES, { timeoutMs: 300_000 });
    assert.equal(r.code, 0, r.stderr);
    const quebras = porKey(r.out, 'tests.fail');
    assert.equal(quebras.length, 1, `esperado tests.fail: ${JSON.stringify(r.out)}`);
    assert.match(quebras[0].params.tail, /soma_certa|assertion|left|right/i);
  } finally { repo.cleanup(); }
}, { timeout: 320_000 });
