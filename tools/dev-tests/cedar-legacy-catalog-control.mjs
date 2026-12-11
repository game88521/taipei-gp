// Independent catalog control shared by legacy browser suites. No suite or product side effects.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {stripTypeScriptTypes} from 'node:module';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {pureUrl} from './pure-module-loader.mjs';
import {CEDAR_CATALOG_ROWS} from './cedar-catalog-fixtures.mjs';
import {DAWN_CATALOG_ROWS} from './dawn-catalog-fixtures.mjs';
export const CEDAR_LEGACY_CATALOG_FILES=['tools/dev-tests/cedar-legacy-catalog-control.mjs','tools/dev-tests/cedar-catalog-fixtures.mjs','tools/dev-tests/dawn-catalog-fixtures.mjs','tools/dev-tests/pure-module-loader.mjs'];
export const CEDAR_CARD_GOLDENS=[
 {row:CEDAR_CATALOG_ROWS[0],family:'team',service:'offline',counts:[1],goal:'真人與 AI 各管方向或油煞，在真道路練習換手'},
 {row:CEDAR_CATALOG_ROWS[1],family:'team',service:'service',counts:[4],goal:'兩隊交換護送與攔截，依固定兩回合規則決勝'},
 {row:CEDAR_CATALOG_ROWS[2],family:'explore',service:'service',counts:[2,3,4],goal:'隊友分頭取不同站，每站全隊只計一次，全員返家才入帳'},
 {row:CEDAR_CATALOG_ROWS[3],family:'team',service:'hybrid',counts:[1,2,3,4],goal:'單人或合作在途中接多組乘客，安排座位與繞路；成績分開'},
];
export async function loadCedarCatalogControl(root){
 const commit='07f58cc437c163a6c6adc41b4aff78d1d51fdb78',sourceRoot=path.resolve(root,'../../Rex/taipei-gp');
 const source=execFileSync('git',['--no-pager','-c','safe.directory='+sourceRoot.replaceAll('\\','/'),'-C',sourceRoot,'show',commit+':src/atlas-modes.ts'],{encoding:'utf8',windowsHide:true,maxBuffer:1024*1024});
 const before=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source,{mode:'transform'})).toString('base64'));
 const catalog=await import(await pureUrl(root,'atlas-modes.ts'));
 assert.equal(before.ATLAS_MODES.length,51,'Git control contains the original 51 complete rows');
 assert.deepEqual(catalog.ATLAS_MODES.slice(0,51),before.ATLAS_MODES,'Every original field and its order remain frozen');
 assert.deepEqual(catalog.ATLAS_MODES.slice(51,55),CEDAR_CATALOG_ROWS,'All four complete Cedar row goldens retain their incoming order');
 assert.deepEqual(catalog.ATLAS_MODES.slice(55),DAWN_CATALOG_ROWS,'Exactly three independently specified Dawn rows follow the complete incoming 55 rows');
 assert.equal(catalog.ATLAS_MODES.length,58);assert.equal(new Set(catalog.ATLAS_MODES.map(row=>row.id)).size,58);
 return{catalog,baseline:{commit,file:'src/atlas-modes.ts',sha256:createHash('sha256').update(source).digest('hex'),legacyRows:51,cedarRows:4,dawnRows:3,totalRows:58}};
}
