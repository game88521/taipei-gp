// 在 Node 中載入真 TypeScript 純模組；只改寫 import 路徑，不替換受測邏輯。
import { readFile, realpath } from 'node:fs/promises';
import { stripTypeScriptTypes, createRequire } from 'node:module';
import { dirname, resolve, extname, relative, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
// Three has distinct require/import exports. Resolve from each requested base,
// then select that exact installed package's import condition; no global-base fallback.
async function pureBareUrl(base, spec) {
  const require = createRequire(resolve(base, 'package.json')), entry = require.resolve(spec);
  if (spec !== 'three') return pathToFileURL(entry).href;
  const required = await realpath(entry);
  let scope = dirname(required), manifest;
  for (;;) {
    try {
      const candidate = JSON.parse(await readFile(resolve(scope, 'package.json'), 'utf8'));
      if (candidate.name === 'three') { manifest = candidate; break; }
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
    const parent = dirname(scope);
    if (parent === scope) throw Error('Cannot identify the resolved Three package');
    scope = parent;
  }
  const choices = manifest.exports?.['.'], imported = choices?.import, common = choices?.require;
  if (typeof imported !== 'string' || !imported.startsWith('./') || typeof common !== 'string' || !common.startsWith('./')) throw Error('Unsupported Three import/require exports');
  const esm = await realpath(resolve(scope, imported)), cjs = await realpath(resolve(scope, common));
  for (const file of [esm, cjs]) {
    const local = relative(scope, file);
    if (isAbsolute(local) || local.split(/[\\/]/)[0] === '..') throw Error('Three entry escapes its resolved package');
  }
  if (cjs !== required) throw Error('Three exports do not match the base-resolved dependency');
  return pathToFileURL(esm).href;
}
const cache = new Map();
export const moduleUrl = (code) => `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
export async function pureSource(base, name) {
  const file = resolve(base, 'src', name);
  let code = stripTypeScriptTypes(await readFile(file, 'utf8'), { mode: 'transform' });
  const specs = [...code.matchAll(/\bfrom\s+(['"])([^'"]+)\1/g)].map((m) => m[2]);
  const mappings = new Map();
  for (const spec of new Set(specs)) {
    if (spec.startsWith('.')) {
      const dependency = resolve(dirname(file), extname(spec) ? spec : `${spec}.ts`);
      // Keep native JSON import attributes and real catalog bytes; JSON is not TypeScript.
      mappings.set(spec, extname(dependency)==='.json'?pathToFileURL(dependency).href:await pureUrl(base, dependency));
    } else if (!spec.startsWith('node:')) mappings.set(spec, await pureBareUrl(base, spec));
  }
  return code.replace(/\bfrom\s+(['"])([^'"]+)\1/g, (all, q, spec) => mappings.has(spec) ? `from ${q}${mappings.get(spec)}${q}` : all);
}
export async function pureUrl(base, name) {
  const key = resolve(base, 'src', name);
  if (!cache.has(key)) cache.set(key, pureSource(base, key).then(moduleUrl));
  return cache.get(key);
}
