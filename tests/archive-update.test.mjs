import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source = fs.readFileSync(new URL('../app/film-library.ts', import.meta.url), 'utf8');
function runTs(code, requireFn) {
  const js = ts.transpileModule(code, {compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
  const context = {exports:{}, require:requireFn};
  vm.runInNewContext(js,context);
  return context.exports;
}
const filmKeys = runTs(fs.readFileSync(new URL('../lib/film-keys.ts', import.meta.url),'utf8'), () => ({}));
function library(code) {
  return runTs(code, (path) => path.endsWith('film-keys') ? filmKeys : JSON.parse(fs.readFileSync(new URL('../app/'+path, import.meta.url),'utf8'))).FILM_LIBRARY;
}
test('adds exactly 400 films without losing existing references or artwork',()=>{
  // Expansion 3 is checked in library-expansion.test.mjs; leave it out here.
  const withoutThree = source.replace('for (const film of expansionThree as FilmReference[])', 'for (const film of [] as FilmReference[])');
  assert.notEqual(withoutThree, source);
  const all = library(withoutThree);
  const base = library(withoutThree.replace(', ...expansion',''));
  const additions=JSON.parse(fs.readFileSync(new URL('../app/film-expansion.json',import.meta.url),'utf8'));
  // Second names of films listed twice (FILM_KEY_ALIASES) are merged away.
  // Streaming-only films (STREAMING_ONLY in film-library.ts) are left out too.
  const streamingOnly=new Set([...source.matchAll(/^  "([^"]+::\d{4})",$/gm)].map(m=>m[1]));
  const merged=additions.filter(f=>{const key=filmKeys.rawFilmKey(f.title,f.year);return key in filmKeys.FILM_KEY_ALIASES||streamingOnly.has(key);}).length;
  assert.equal(all.length-base.length,400-merged);
  for (const film of base) assert.ok(all.some(f=>f.title===film.title && f.director===film.director));
  assert.ok(streamingOnly.has('train dreams::2025'));
  assert.equal(additions.length,400);
  assert.ok(additions.every(f=>f.artworkUrl && f.director && f.year>1900));
});
test('service-worker activation removes only its own obsolete caches',async()=>{
  const source=fs.readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');
  // Read the live cache name so this test survives the next cache bump.
  const current=source.match(/const CACHE_NAME = "([^"]+)"/)?.[1];
  assert.ok(current?.startsWith('shelf-app-'),'sw.js declares a shelf-app- cache name');
  const handlers={}; const removed=[]; let claimed=false; let pending;
  vm.runInNewContext(source,{
    self:{addEventListener:(name,fn)=>handlers[name]=fn,clients:{claim:async()=>{claimed=true;}}},
    caches:{keys:async()=>['shelf-app-v2','shelf-app-2026-11-09',current,'unrelated-cache'],delete:async k=>removed.push(k)}
  });
  handlers.activate({waitUntil:p=>pending=p}); await pending;
  // Every older shelf-app- cache goes; the current cache and other apps' caches stay.
  assert.deepEqual(removed.sort(),['shelf-app-2026-11-09','shelf-app-v2']); assert.equal(claimed,true);
});
test('API and server-component responses are never cached',()=>{
  const handlers={};
  vm.runInNewContext(fs.readFileSync(new URL('../public/sw.js',import.meta.url),'utf8'),{self:{location:{origin:'https://example.com'},addEventListener:(name,fn)=>handlers[name]=fn},URL});
  for(const request of [new Request('https://example.com/api/private'),new Request('https://example.com/?_rsc=abc'),new Request('https://example.com/',{headers:{rsc:'1'}})]) {
    handlers.fetch({request,respondWith:()=>assert.fail('private response intercepted')});
  }
});
