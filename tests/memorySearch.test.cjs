const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function loadTypeScriptModule(relativePath) {
  const filename = path.join(__dirname, '..', relativePath);
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const loadedModule = { exports: {} };
  const localRequire = (request) => request.startsWith('.')
    ? loadTypeScriptModule(path.relative(path.join(__dirname, '..'), path.resolve(path.dirname(filename), `${request}.ts`)))
    : require(request);
  new Function('exports', 'module', 'require', '__filename', '__dirname', output)(
    loadedModule.exports, loadedModule, localRequire, filename, path.dirname(filename),
  );
  return loadedModule.exports;
}

const { filterMemories } = loadTypeScriptModule('src/utils/memorySearch.ts');

const memories = [
  { id: 'm1', title: 'Café da manhã', placeName: 'Parque das Flores', authorName: 'Ana Costa', authorUsername: 'ana', travelDate: '2025-01-10', rating: 5 },
  { id: 'm2', title: 'Trilha do vale', placeName: 'Pão de Açúcar', authorName: 'Bruno Lima', authorUsername: 'bruno', travelDate: '2025-01-20', rating: 3 },
  { id: 'm3', title: 'Praia tranquila', placeName: 'Praia do Forte', authorName: 'Ana Costa', authorUsername: 'ana', travelDate: '2025-02-01', rating: 4 },
];

test('pesquisa memórias por nome, @usuário ou título, ignorando acentos e caixa', () => {
  assert.deepEqual(filterMemories(memories, { search: '@ANA', startDate: '', endDate: '', rating: null }).map((item) => item.id), ['m1', 'm3']);
  assert.deepEqual(filterMemories(memories, { search: 'cafe', startDate: '', endDate: '', rating: null }).map((item) => item.id), ['m1']);
});

test('aplica nota exata e intervalo inclusivo da viagem em conjunto', () => {
  assert.deepEqual(filterMemories(memories, {
    search: '',
    startDate: '2025-01-10',
    endDate: '2025-01-20',
    rating: 3,
  }).map((item) => item.id), ['m2']);
  assert.deepEqual(filterMemories(memories, {
    search: '',
    startDate: '2025-01-10',
    endDate: '2025-01-20',
    rating: null,
  }).map((item) => item.id), ['m1', 'm2']);
});

test('no próprio perfil, pesquisa não considera nome de autor, @usuário ou data', () => {
  assert.deepEqual(filterMemories(memories, {
    search: 'ana',
    startDate: '',
    endDate: '',
    rating: null,
    includeAuthor: false,
    includeDate: false,
  }).map((item) => item.id), []);
  assert.deepEqual(filterMemories(memories, {
    search: 'cafe',
    startDate: '',
    endDate: '',
    rating: null,
    includeAuthor: false,
    includeDate: false,
  }).map((item) => item.id), ['m1']);
  assert.deepEqual(filterMemories(memories, {
    search: '2025-01-10',
    startDate: '',
    endDate: '',
    rating: null,
    includeAuthor: false,
    includeDate: false,
  }).map((item) => item.id), []);
});

test('no próprio perfil, também pesquisa pelo nome do lugar', () => {
  assert.deepEqual(filterMemories(memories, {
    search: 'acucar',
    startDate: '',
    endDate: '',
    rating: null,
    includeAuthor: false,
    includeDate: false,
    includePlace: true,
  }).map((item) => item.id), ['m2']);
});
