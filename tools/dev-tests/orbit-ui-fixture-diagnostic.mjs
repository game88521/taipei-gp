// Rex <game88521@gmail.com>. Read actual recorder event timing before asserting browser marker distribution.
import {makeOrbitReplayFixture} from './orbit-replay-fixture.mjs';
import {pureUrl} from './pure-module-loader.mjs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const root=fileURLToPath(new URL('../../',import.meta.url)),{orbitTimelineMarks,orbitTimelineBuckets}=await import(await pureUrl(root,'orbit-ui-models.ts'));
const{replay,evidence}=makeOrbitReplayFixture(8),marks=orbitTimelineMarks(replay.recordedMs,(replay.events??[]).map(e=>({at:e.at,type:e.type,label:e.detail})));
const buckets=[0,390,1180].map(width=>({width,buckets:orbitTimelineBuckets(replay.recordedMs,marks,width)}));assert.equal(replay.events.length,2);assert.equal(buckets[2].buckets.length,1);assert.equal(buckets[2].buckets[0].marks.length,2);const withBookmark=orbitTimelineBuckets(replay.recordedMs,orbitTimelineMarks(replay.recordedMs,marks,[{at:Math.floor(replay.recordedMs),label:'尾端本機書籤'}]),1180);assert.ok(withBookmark.length>=2);assert.equal(withBookmark.flatMap(b=>b.marks).length,3);
const report={diagnosis:'Real events at 0ms and 183ms correctly share one 333ms bucket; use an explicit local bookmark for keyboard distribution checks.',evidence,duration:replay.durationMs,recorded:replay.recordedMs,events:replay.events,buckets,withBookmark};await writeFile(new URL('orbit-ui-fixture-diagnostic-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
