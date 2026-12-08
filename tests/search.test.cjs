const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function loadTypeScriptModule(relativePath) {
  const filename = path.join(__dirname, '..', relativePath);
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  new Function('exports', 'module', 'require', '__filename', '__dirname', output)(module.exports, module, require, filename, path.dirname(filename));
  return module.exports;
}

const search = loadTypeScriptModule('src/utils/search.ts');
const validation = loadTypeScriptModule('src/utils/validation.ts');
const contentFilter = loadTypeScriptModule('src/utils/contentFilter.ts');

test('normaliza acentos, espaços e caixa para busca', () => {
  assert.equal(search.normalizeSearchText('  São José  '), 'sao jose');
});

test('cria termos completos e palavras individuais', () => {
  assert.deepEqual(search.buildSearchTerms('Serra Gaúcha', 'RS').sort(), ['gaucha', 'rs', 'serra', 'serra gaucha'].sort());
});

test('pesquisa vários campos ignorando acentos e a ordem dos termos', () => {
  assert.equal(search.matchesSearch('cafe sao', 'São José', 'Café Central'), true);
  assert.equal(search.matchesSearch('cafe rio', 'Café Central', 'São Paulo'), false);
  assert.equal(search.matchesSearch('', 'qualquer coisa'), true);
  assert.equal(search.matchesSearch('42', 'Usuário', 42), true);
});

test('valida e-mail, CNPJ e data básica', () => {
  assert.equal(validation.isValidEmail('viajante@memora.app'), true);
  assert.equal(validation.isValidCnpj('12.345.678/0001-90'), true);
  assert.equal(validation.isValidDate('2026-08-26'), true);
});

test('exige 18 anos completos e rejeita datas inválidas ou futuras', () => {
  const today = new Date(2026, 5, 30, 12);
  assert.equal(validation.isAdultBirthDate('2008-06-30', today), true);
  assert.equal(validation.isAdultBirthDate('2008-07-01', today), false);
  assert.equal(validation.isAdultBirthDate('2026-07-01', today), false);
  assert.equal(validation.isAdultBirthDate('2008-02-30', today), false);
});

test('bloqueia termos padrão em português e inglês e termos personalizados', () => {
  assert.ok(contentFilter.DEFAULT_BLOCKED_WORD_COUNTS.en > 0 && contentFilter.DEFAULT_BLOCKED_WORD_COUNTS.en < 50);
  assert.ok(contentFilter.DEFAULT_BLOCKED_WORD_COUNTS.pt > 0 && contentFilter.DEFAULT_BLOCKED_WORD_COUNTS.pt < 50);
  assert.equal(contentFilter.containsBlockedWord('texto com merdá no meio', []), true);
  assert.equal(contentFilter.containsBlockedWord('this is FUCK!', []), true);
  assert.equal(contentFilter.containsBlockedWord('comentário com termo especial', ['termo especial']), true);
  assert.equal(contentFilter.containsBlockedWord('sh1t com sinais', []), true);
  assert.equal(contentFilter.containsBlockedWord('sh1t!', []), true);
  assert.equal(contentFilter.containsBlockedWord('f.u.c.k com sinais', []), true);
  assert.equal(contentFilter.containsBlockedWord('Esse lugar é uma merda.', []), true);
  assert.equal(contentFilter.containsBlockedWord('mais opções para viajar', []), false);
  assert.equal(contentFilter.containsBlockedWord('A pessoa é gay e o céu está preto.', []), false);
  assert.equal(contentFilter.containsBlockedWord('Viajamos no verão, havia mais opções, amigos; por favor, boa noite.', []), false);
  assert.equal(contentFilter.containsBlockedWord('a estadia tinha tudo para ser incrível. Hotel à beira-mar, vista linda e som das ondas. mas o quarto estava com cheiro ruim e o chuveiro não funcionava. pelo menos a praia era maravilhosa!', []), false);
  assert.equal(contentFilter.containsBlockedWord('classico e agradável', []), false);
});
