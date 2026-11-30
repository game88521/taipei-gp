// Rex <game88521@gmail.com>. Fixed, redacted pre-fix handler; no external checkout or environment secrets.
// Historical handler logic is unchanged. Only URL_ / TOKEN declarations and CRLF normalization differ.
import {createHash} from 'node:crypto';
const legacyLines =
[
    "// 線上排行榜（Vercel Serverless Function）：計時賽最快圈，每個車手名字只留最快的一圈",
    "// 資料存在 Upstash Redis（Vercel 後台 Storage → Upstash for Redis → Connect 到這個專案，會自動加上環境變數）",
    "// GET  /api/leaderboard          → 前 20 名 { top: [{ name, time }] }",
    "// GET  /api/leaderboard?name=Rex → 另外附上這個人的名次 { me: { rank, time } }",
    "// POST /api/leaderboard { name, time } → 寫入（比原本慢就不會蓋掉）並回傳名次",
    "",
    "const URL_ = \"__PRISM_LOOPBACK_URL__\";",
    "const TOKEN = \"local-fixture-only\";",
    "const KEY = \u0027taipei-gp:tt:v2\u0027; // 賽道改了就換 key",
    "const MIN_LAP = 40, MAX_LAP = 300; // 圈速合理範圍（秒）；目前最快的 AI 約 52 秒",
    "",
    "async function redis(...cmd) {",
    "  const r = await fetch(URL_, { method: \u0027POST\u0027, headers: { Authorization: `Bearer ${TOKEN}`, \u0027Content-Type\u0027: \u0027application/json\u0027 }, body: JSON.stringify(cmd) });",
    "  const j = await r.json();",
    "  if (j.error) throw new Error(j.error);",
    "  return j.result;",
    "}",
    "",
    "const cleanName = (s) =\u003e String(s ?? \u0027\u0027).replace(/[\\u0000-\\u001f\u003c\u003e\"\u0027`\\\\]/g, \u0027\u0027).trim().slice(0, 12);",
    "",
    "async function top() {",
    "  const flat = await redis(\u0027ZRANGE\u0027, KEY, 0, 19, \u0027WITHSCORES\u0027);",
    "  const out = [];",
    "  for (let i = 0; i + 1 \u003c flat.length; i += 2) out.push({ name: flat[i], time: Number(flat[i + 1]) });",
    "  return out;",
    "}",
    "",
    "export default async function handler(req, res) {",
    "  res.setHeader(\u0027Cache-Control\u0027, \u0027no-store\u0027);",
    "  if (!URL_ || !TOKEN) { res.status(503).json({ error: \u0027not-configured\u0027 }); return; }",
    "  try {",
    "    if (req.method === \u0027GET\u0027) {",
    "      const name = cleanName(req.query?.name);",
    "      const body = { top: await top() };",
    "      if (name) {",
    "        const [rank, time] = await Promise.all([redis(\u0027ZRANK\u0027, KEY, name), redis(\u0027ZSCORE\u0027, KEY, name)]);",
    "        if (rank != null) body.me = { rank: rank + 1, time: Number(time) };",
    "      }",
    "      res.status(200).json(body);",
    "      return;",
    "    }",
    "    if (req.method === \u0027POST\u0027) {",
    "      const b = typeof req.body === \u0027string\u0027 ? JSON.parse(req.body || \u0027{}\u0027) : req.body || {};",
    "      const name = cleanName(b.name), time = Number(b.time);",
    "      if (!name) { res.status(400).json({ error: \u0027name\u0027 }); return; }",
    "      if (!Number.isFinite(time) || time \u003c MIN_LAP || time \u003e MAX_LAP) { res.status(400).json({ error: \u0027time\u0027 }); return; }",
    "      // 同一個 IP 10 秒內只能上傳一次",
    "      const ip = String(req.headers[\u0027x-forwarded-for\u0027] || \u0027x\u0027).split(\u0027,\u0027)[0].trim();",
    "      const ok = await redis(\u0027SET\u0027, `taipei-gp:rl:${ip}`, \u00271\u0027, \u0027NX\u0027, \u0027EX\u0027, 10);",
    "      if (ok !== \u0027OK\u0027) { res.status(429).json({ error: \u0027slow-down\u0027 }); return; }",
    "      await redis(\u0027ZADD\u0027, KEY, \u0027LT\u0027, Math.round(time * 1000) / 1000, name); // LT：比原本快才更新",
    "      const rank = await redis(\u0027ZRANK\u0027, KEY, name);",
    "      res.status(200).json({ rank: rank + 1, top: await top() });",
    "      return;",
    "    }",
    "    res.status(405).json({ error: \u0027method\u0027 });",
    "  } catch (e) {",
    "    res.status(500).json({ error: String(e.message || e) });",
    "  }",
    "}",
    ""
]
;
const legacyTemplate=legacyLines.join('\n');
export const legacyLeaderboardProvenance=Object.freeze({
 historicalPath:'taipei-gp-priority-before-20261111/api/leaderboard.js',
 historicalSourceSha256:'2f7b3582aa67cc48d8a393e59327e21018cc95e90bd9e371ac37bb70e31ed037',
 sanitizedTemplateSha256:'b3ba7009e84be3cfd282bbcbdcdeebdfbf58354b23b37c0c3056085af3f23988',
 transformations:['Replace the entire URL_ declaration with a loopback placeholder.','Replace the entire TOKEN declaration with the fixed local-fixture-only value.','Normalize CRLF to LF; retain all other source text.'],
});
export function legacyLeaderboardSource(redisUrl){
 const url=new URL(redisUrl);
 if(url.protocol!=='http:'||url.hostname!=='127.0.0.1'||!url.port||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw Error('Legacy fixture only accepts an explicit loopback HTTP origin.');
 if(createHash('sha256').update(legacyTemplate).digest('hex')!==legacyLeaderboardProvenance.sanitizedTemplateSha256)throw Error('Historical fixture template changed.');
 return legacyTemplate.replace(/^const URL_ =.*$/m,'const URL_ = '+JSON.stringify(url.origin)+';');
}
