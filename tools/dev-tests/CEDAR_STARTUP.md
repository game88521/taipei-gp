# Cedar startup evidence

`cedar-startup-browser.mjs` is a local static-preview measurement, using only preview port 4317, the local harness service on 4320, and the existing Chrome CDP endpoint on 9338. It does not build, launch another browser, or access a public site. The native deny-external policy and separate blocked-loopback page/worker canary remain active.

The historical control is `cedar-startup-reference.json`, captured once with `--capture-before` from the immutable sibling `taipei-gp-cedar-reference` at baseline `07f58cc437c163a6c6adc41b4aff78d1d51fdb78`, build `5f6bf383b38b`. Capture uses exclusive `wx` writes and refuses to overwrite this file. Its captured SHA-256 is `530e44a2a406d55f3d30fe798c6985f74bca6fb80d0ab39da7c883cc928fc426`; the final delivery manifest should independently pin this digest. The historical receipt is under `cedar-startup-before-evidence-1796367688976/`.

Normal runs execute only the current build:

```powershell
node tools/dev-tests/cedar-startup-browser.mjs
```

The current run validates the control schema, baseline/build, capture status, method, script/dependency hashes, sample digest, provenance, and the immutable reference dist manifest. It audits the control during the run. The sibling reference tree and `../cedar-reference-source.json` must still be available at this DCISI location; the control contains its absolute path. This is evidence for that workspace, not a portable benchmark package. Both reports record Chrome/V8 versions; a future run on a different version requires separate interpretation because the script does not enforce version equality.

Each batch uses three fresh Chrome contexts, disables the HTTP cache, bypasses service workers, seeds the same local save, and uses a 1280×800 viewport with low quality. Each prior measured page is navigated to `about:blank` before the next sample. `Performance.enable` and the baseline CPU counters are installed before the actual navigation. The endpoint is the first 10ms poll or DOMContentLoaded callback observing `window.__gp`, an enabled `#btn-start`, and `#btn-expedition-social`; the button is initially enabled in markup, so button presence alone is insufficient. The readiness binding immediately requests CPU metrics, and the endpoint sampling lag is recorded. Harness renderer resizing happens after measurement collection completes.

`ScriptDuration` and `TaskDuration` are main-target CPU deltas in milliseconds. ScriptDuration is included in TaskDuration and is never added to it. Worker CPU, GPU work, and a separate V8 parse duration are not measured. JavaScript resource evidence is limited to main-frame responses; worker sessions and the worker root URL are excluded. `Network.loadingFinished.encodedDataLength` supplies actual wire bytes, including protocol overhead as Chrome reports it. Response-body bytes are separate and their SHA-256 hashes must match the served dist assets. Every response must be HTTP 200 with no disk/prefetch cache, service worker, or served-from-cache flag. The report separates bytes completed by readiness from eventual bytes for requests started by readiness and lists any requests unfinished at readiness.

The full reference batch ran before the full current batch in the same Chrome process. **V8 cross-context codecache was not independently verified; Chrome/V8, GPU, and shader warm-up across contexts were not isolated.** Fresh contexts, HTTP cache disabling, and SW bypass do not establish a cold process or a cold GPU. There are only three samples, with wide reference timing variation. Raw/min/median/max values and descriptive differences are retained; there is no improvement threshold, statistical significance claim, percentile claim, or causal attribution to lazy loading. The observations do not establish a cold-start speedup. This is desktop Chrome on local static HTTP, not a physical phone or production network.

The initial current observation used build `563aa26a6f9b` and passed 2 current cases. Historical reference PASS is explicitly not counted as a current PASS. A later central run must freshly measure its own current build; use its latest result/evidence JSON rather than this initial observation.

| Metric | Reference raw samples | Initial current raw samples |
| --- | --- | --- |
| Readiness ms | 17563.9, 11288.3, 8098.0 | 8937.1, 9040.1, 10817.0 |
| Main-target Script ms | 4230.032, 110.789, 2162.965 | 1976.051, 1920.963, 3855.182 |
| Main-target Task ms | 15773.378, 9110.126, 6479.588 | 6723.345, 6610.525, 9110.586 |
| JS wire bytes, each sample | 625998 | 611539 |
| JS response-body bytes, each sample | 1774623 | 1737474 |

All six initial samples had zero unfinished JS requests at readiness. The measured current JS wire total was 14459 bytes lower (2.31%); response bodies were 37149 bytes lower (2.09%). Every response body was checked against its subject dist asset. These byte observations are distinct from the uncertain timing interpretation. Both batches used Chrome `158.0.8127.88` and V8 `15.8.62.31`.
