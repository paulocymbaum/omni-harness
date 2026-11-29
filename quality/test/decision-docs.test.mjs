// Testes dos documentos de decisão: TRD da entrega (feature-docs) e ADR permanente
// (adr.mjs → docs/decisions/). TRD segue o mesmo contrato do BRD (Status: ready, sem PII);
// ADR tem ciclo PROPOSTA → DECIDIDA → SUPERADA com numeração sequencial.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { featureDocs, docsProblemas, scaffoldDocs } from '../delivery/feature-docs.mjs';
import { novoAdr, mudarStatus, listarAdrs, slugify, adrDir } from '../delivery/adr.mjs';
import { QUALITY_DIR } from './helpers.mjs';

const tmp = (prefix) => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));

test('scaffoldDocs cria brd, trd e fluxo em rascunho e nunca sobrescreve', () => {
  const dir = tmp('docs-');
  try {
    const criados = scaffoldDocs(dir, 'Entrega X');
    assert.deepEqual(criados.sort(), ['brd.md', 'fluxo-usuario.md', 'trd.md']);
    assert.match(fs.readFileSync(path.join(dir, 'trd.md'), 'utf8'), /^# TRD — Entrega X\nStatus: draft/);
    for (const secao of ['Requisitos técnicos', 'Decisões técnicas e ADRs', 'Estratégia de teste']) {
      assert.ok(fs.readFileSync(path.join(dir, 'trd.md'), 'utf8').includes(secao), secao);
    }
    assert.deepEqual(scaffoldDocs(dir, 'Entrega X'), [], 'segunda passada não recria');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('docsProblemas exige os três documentos prontos; TRD ausente/rascunho aparece na lista', () => {
  const dir = tmp('docs-');
  try {
    const faltando = docsProblemas(featureDocs(dir));
    assert.equal(faltando.length, 3);
    assert.ok(faltando.some((p) => /TRD ausente: trd\.md/.test(p)), faltando.join(' | '));
    fs.writeFileSync(path.join(dir, 'brd.md'), '# BRD\nStatus: ready\n');
    fs.writeFileSync(path.join(dir, 'trd.md'), '# TRD\nStatus: draft\n');
    fs.writeFileSync(path.join(dir, 'fluxo-usuario.md'), '# fluxo\nStatus: ready\n');
    const rascunho = docsProblemas(featureDocs(dir));
    assert.deepEqual(rascunho, ['TRD em rascunho (falta `Status: ready`): trd.md']);
    fs.writeFileSync(path.join(dir, 'trd.md'), '# TRD\nStatus: ready\n\n## Requisitos técnicos\n- RT-01\n');
    assert.deepEqual(docsProblemas(featureDocs(dir)), []);
    assert.equal(featureDocs(dir).trd.state, 'ready');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('slugify: ASCII, minúsculo, hifenizado, teto de 60 chars', () => {
  assert.equal(slugify('Decisão de Infra: KEDA vs Render!'), 'decisao-de-infra-keda-vs-render');
  assert.ok(slugify('x'.repeat(80)).length <= 60);
  assert.equal(slugify('***'), 'sem-titulo');
});

test('ADR: numeração sequencial, template PROPOSTA e nunca sobrescreve', () => {
  const dir = tmp('adr-');
  try {
    const a = novoAdr(dir, 'Decisão de Infra: KEDA');
    assert.match(path.basename(a), /^ADR-0001-decisao-de-infra-keda\.md$/);
    const texto = fs.readFileSync(a, 'utf8');
    assert.match(texto, /^Status: PROPOSTA$/m);
    for (const secao of ['## Contexto', '## Decisão', '## Alternativas consideradas', '## Consequências']) assert.ok(texto.includes(secao), secao);
    const b = novoAdr(dir, 'Outra decisão');
    assert.match(path.basename(b), /^ADR-0002-/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('ADR status: DECIDIDA direto; SUPERADA exige --superada-por e grava a referência', () => {
  const dir = tmp('adr-');
  try {
    const a = novoAdr(dir, 'Banco vetorial');
    const ref = path.basename(a).replace(/\.md$/, '').slice(0, 8);
    assert.equal(mudarStatus(dir, ref, 'DECIDIDA').status, 'DECIDIDA');
    assert.match(fs.readFileSync(a, 'utf8'), /^Status: DECIDIDA$/m);
    assert.ok(mudarStatus(dir, ref, 'SUPERADA').erro, 'SUPERADA sem substituta é recusado');
    assert.equal(mudarStatus(dir, ref, 'SUPERADA', 'ADR-0009').status, 'SUPERADA');
    const texto = fs.readFileSync(a, 'utf8');
    assert.match(texto, /^Status: SUPERADA$/m);
    assert.match(texto, /^Superada por: ADR-0009$/m);
    assert.deepEqual(listarAdrs(dir).map((x) => x.status), ['SUPERADA']);
    assert.ok(mudarStatus(dir, 'ADR-9999', 'DECIDIDA').erro, 'ADR inexistente é recusado');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('CLI adr.mjs respeita QUALITY_ROOT: novo → status → listar ponta a ponta', () => {
  const repo = tmp('adr-cli-');
  try {
    const run = (...args) => {
      const r = spawnSync(process.execPath, [path.join(QUALITY_DIR, 'delivery', 'adr.mjs'), ...args], {
        encoding: 'utf8', env: { ...process.env, QUALITY_ROOT: repo }, timeout: 30_000,
      });
      return { code: r.status, out: r.stdout, err: r.stderr };
    };
    assert.equal(adrDir(repo), path.join(repo, 'docs', 'decisions'));
    const criado = run('novo', 'Adotar TRD e ADR no ciclo', '--entrega', 'docs/entregas/x');
    assert.equal(criado.code, 0, criado.err);
    assert.match(criado.out, /ADR-0001-/);
    assert.equal(run('status', 'ADR-0001', 'BOBO').code, 1, 'status inválido é recusado');
    assert.equal(run('status', 'ADR-0001', 'DECIDIDA').code, 0);
    const lista = run('listar');
    assert.equal(lista.code, 0);
    assert.match(lista.out, /\[DECIDIDA\]/);
    const semUso = run();
    assert.equal(semUso.code, 2);
  } finally { fs.rmSync(repo, { recursive: true, force: true }); }
});
