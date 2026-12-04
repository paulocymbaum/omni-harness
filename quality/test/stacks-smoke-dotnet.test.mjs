// Smoke REAL da stack .NET: backendRoutine de verdade — dotnet build -warnaserror contra
// fixture com SDK real (perfil mínimo declarando runnerDotnet). Bom → build.pass; erro de
// sintaxe C# → build.fail com tail. Sem dotnet: skip com motivo (nunca falso-verde).
// O perfil é escrito no fixture e injetado via HARNESS_PROFILE_DIR (loadProfile o prefere).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tempRepo } from './helpers.mjs';
import { which } from '../lib/tools.mjs';
import { rodarRotina, falhas, porKey } from './stacks-smoke-helpers.mjs';

const TEM_DOTNET = Boolean(which('dotnet'));

const CSPROJ = '<Project Sdk="Microsoft.NET.Sdk">\n  <PropertyGroup>\n    <TargetFramework>net10.0</TargetFramework>\n    <Nullable>enable</Nullable>\n    <ImplicitUsings>enable</ImplicitUsings>\n  </PropertyGroup>\n</Project>\n';
const CS_BOM = 'namespace App;\n\npublic class Calculadora\n{\n    public int Soma(int a, int b) => a + b;\n}\n';
const CS_QUEBRADO = 'public class Calculadora\n{\n    public int Soma(int a, int b) => somaForaDeClasse(a, b);\n}\n';
const ENTRIES = [{ path: 'backend/src/App/App.cs', status: 'M', added: [{ line: 4 }] }];

function perfilMinimo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'smoke-profile-'));
  const perfil = {
    schemaVersion: 1,
    name: 'smoke-dotnet',
    locale: 'pt-BR',
    packs: [],
    runnerDotnet: { root: 'backend/', solution: 'backend/src/App/App.csproj' },
  };
  fs.writeFileSync(path.join(dir, 'profile.json'), JSON.stringify(perfil, null, 2));
  return dir;
}

function fixture(cs) {
  const repo = tempRepo({ 'backend/src/App/App.csproj': CSPROJ, 'backend/src/App/App.cs': cs });
  const profileDir = perfilMinimo();
  return { repo, profileDir, cleanup: () => { repo.cleanup(); fs.rmSync(profileDir, { recursive: true, force: true }); } };
}

test('smoke dotnet: build limpo → build.pass (SDK real)', { skip: TEM_DOTNET ? false : 'dotnet ausente no hospedeiro' }, () => {
  const f = fixture(CS_BOM);
  try {
    const r = rodarRotina(f.repo.dir, 'backend.mjs', 'backendRoutine', ENTRIES, {
      timeoutMs: 420_000,
      env: { HARNESS_PROFILE_DIR: f.profileDir },
    });
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(falhas(r.out), [], `nenhum fail esperado: ${JSON.stringify(r.out)}`);
    assert.ok(porKey(r.out, 'build.pass').length >= 1, `esperado build.pass: ${JSON.stringify(r.out)}`);
  } finally { f.cleanup(); }
}, { timeout: 440_000 });

test('smoke dotnet: erro de compilação → build.fail com tail', { skip: TEM_DOTNET ? false : 'dotnet ausente no hospedeiro' }, () => {
  const f = fixture(CS_QUEBRADO);
  try {
    const r = rodarRotina(f.repo.dir, 'backend.mjs', 'backendRoutine', ENTRIES, {
      timeoutMs: 420_000,
      env: { HARNESS_PROFILE_DIR: f.profileDir },
    });
    assert.equal(r.code, 0, r.stderr);
    const quebras = porKey(r.out, 'build.fail');
    assert.equal(quebras.length, 1, `esperado build.fail: ${JSON.stringify(r.out)}`);
    assert.match(quebras[0].params.tail, /error/i);
  } finally { f.cleanup(); }
}, { timeout: 440_000 });
