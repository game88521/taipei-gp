import {setDawnTaskProbe} from './dawn-task-probe';
import {mountAsterGames} from './aster-lazy-games';
import {mountCedarDualPractice,mountCedarEscortBattle,mountCedarRides} from './cedar-lazy-games';
import {mountCedarTeamOrienteer} from './cedar-lazy-orienteer';
import {mountCedarAsterReplay} from './cedar-lazy-aster-replay';
import {CedarHeardPool} from './cedar-driving-budget';
import {CedarTraining,CedarTtConditionLatch,sameCedarTrainingContext,type CedarTrainingContext,type CedarTrainingTask} from './cedar-training';
import {mountCedarTraining} from './cedar-training-ui';
import {beaconSocialQuery} from './beacon-mode-launch';
import {writeAsterRecovery,readAsterRecovery,mountAsterRecovery,asterRecoveryMessage,type AsterRecovery} from './aster-recovery';
import {PulseReplayRenderGate} from './pulse-replay-render';
import {PULSE_READABILITY_KEY,parsePulseReadability,type PulseReadability} from './pulse-readability-model';
import {createPulseReadability,mountPulseReadability} from './pulse-readability';
import './style.css';
import {mountExpeditionSocial,mountExpeditionDuty} from './expedition-lazy-city';
import {mountMeridianTelemetry,type MeridianTelemetryContext} from './meridian-telemetry';
import {PHYSICS_VERSION} from '../shared/multiplayer-protocol';
import {mountAuroraTouch} from './aurora-touch-ui';
import {mountMeridianLazyStrategy as mountAuroraStrategy} from './meridian-lazy-tools';
import {AURORA_COMPOUNDS,type AuroraStrategyContext} from './aurora-strategy';
import {mountFrontierRally,mountFrontierTandemPractice} from './frontier-lazy-city';
import {mountCedarCityReplay as mountFrontierCityReplay} from './cedar-lazy-tools';
import {mountCedarPerformance as mountExpeditionPerformance} from './cedar-lazy-tools';
import {mountExpeditionHud} from './expedition-hud-ui';
import {mountExpeditionDaily} from './expedition-daily';
import './voyager-platform.css';
import {getVoyagerComfort,mountVoyagerComfort} from './voyager-comfort';
import {prismReduceMotion} from './prism-comfort';
import './harbor-accessibility.css';
import {installHarborMobile} from './harbor-mobile';
import {installHarborAccessibility} from './harbor-accessibility';
import {mountVoyagerOfflinePacks} from './voyager-offline-packs';
import {CedarPhoto as VoyagerPhoto,mountCedarResultCard as mountResultCard} from './cedar-lazy-tools';
import {mountAtlasPlatform} from './atlas-platform';
import {acquireAtlasPageLease} from './atlas-storage-lease';
import {beginStorageRestore} from './save';
import './evolution-city.css';
import { mountEvolutionCity } from './evolution-city-ui';
import { mountHorizonCity } from './horizon-city-ui';
import { mountNexusWorkshop, mountNexusCoop } from './summit-lazy-city';
import { mountSummitCityRace } from './summit-city-race-ui';
import { mountSummitDuty } from './summit-city-ui';
import { mountSummitNavigation } from './summit-navigation-ui';
import { applyAppearance } from './horizon-appearance';
import './horizon-city.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { qualityFor, defaultLevel, LOWER, LEVEL_NAME, type Level } from './quality';
import { buildTrack, spreadLegs, VMAX, BRAKE, ENGINE, GRIP0, GRIPK, GRIPMAX, setRealPerf, heightAt, locate, surfaceY, bankRoll, type Locate } from './track';
import { buildWorld } from './world';
import { BrakingAssist } from './braking-assist';
import { CEIL, holeAware } from './tunnel';
import type { GaragePreview } from './garage3d';
import { pitBaselineLoss, wetTrend, estimatePitStrategy } from './strategy';
import { SessionLaps, QualifyingAttempts } from './racing-laps';
import { appendGhostPoint, officialLapTime } from './bounded-recording';
import { PracticeRun, practiceSegments, mountPracticeUi, type PracticeConfig } from './tt-practice';
import { PitCalibration } from './pit-calibration';
import { bindPracticeCancellation } from './practice-entry';
import { PracticeRewind, preserveWeekendField, newWeekend, weekendQualifying, weekendFinish, archiveWeekend, type WeekendConfig, type WeekendStage } from './horizon-racing';
import { mountHorizonWeekend } from './horizon-racing-ui';
import { randomUuid } from './identity';
import { makeReplayWheelIndex, replayWheelAngle, clampReplayTime, replayEventLabel } from './racing-replay';
import { CIRCUIT, CIRCUITS, loadCircuitData } from './circuits';
import { driverStandings, teamStandings, standingsHtml, roundName, roundPoints, pointsAfterEachRound, titleFight, nextForm, formTag, seasonPrize, defaultSeason, seasonCalendar, seasonLength, seasonCircuitId, isFullSeason, POINTS, FASTEST_LAP_POINT, type SeasonSave, type RoundResult } from './season';
import { buildCircuitEnv } from './circuitenv';
import { PitLane, PIT, mountedAt } from './pitlane';
import { setupInstall } from './install';
import { PedZones } from './pedzone';
import { bootProgress, bootDone, bootFail } from './boot';
import {DawnScenePreparation,DawnStartupMetrics} from './dawn-startup';
import {dawnTaskGuidance} from './dawn-task-guidance';
import {mountDawnHide,mountDawnPuzzle,mountDawnBall} from './dawn-lazy-games';
import {DawnSceneIsolation} from './dawn-scene-isolation';
import {mountDawnDebrief} from './dawn-debrief-lazy';
import {createDawnGpReport,type DawnGpReport,type DawnRaceContext} from './dawn-debrief';
import {COOP_CITY_STAMP} from '../shared/nexus-coop';
import {DawnMastery} from './dawn-mastery';
import {mountDawnMastery} from './dawn-mastery-ui';
import { buildEnvMap, makeComposer, setBloomScale, disposeComposer, applyShadowFlags as applyShadowFlagsIn } from './graphics';
import { loadCity } from './city';
import { makeF1, setTyre, TEAMS } from './f1model';
import { TeamRadio } from './radio';
import { Podium } from './podium';
import { FreeCar, CAR_VMAX, DEFAULT_SPEC } from './freecar';
import { stage, marks, onProgress, prefetch } from './loading';
import { Weather, headlightRig, TIME_NAME, cycleAt, CYCLE_LEN, type TimeKind } from './weather';
import { Cockpit } from './cockpit';
import { Damage } from './damage';
import { emptyStats, newlyUnlocked, renderAchPage, type Stats } from './achievements';
import { mountControlSettings } from './controls-ui';
import { mountOdysseyGamepad } from './odyssey-gamepad';
import './controls.css';
import { BigMap, NavArrows } from './bigmap';
import { RainFx } from './rainfx';
import { DriftScore, DriftChallenge, type DriftDuration, type DriftChallengeResult } from './drift';
import { StreetSeries, STREET_DIFFICULTY, streetChallengeKey, recordStreetResult, type StreetRaceOptions } from './street-series';
import { VEHICLES, vehicleById, buildPlayerVehicle, PAINTS, PAINT_PRICE, type PlayerVehicle, type VehicleId, type Vehicle } from './vehicles';
import { groundH, type Collider, RoadNet } from './citydata';
import { shortEn, type Landmark } from './decor';
import { Minimap } from './minimap';
import { Traffic } from './traffic';
import { Pedestrians } from './peds';
import { RaceField, PLAYER_LIVERY, TYRES, RAIN, PERSONAS, type Racer, type GpWeather, type Difficulty, DIFFICULTY } from './rivals';
import { WALL_OFF, TOWER_101 } from './track';
import { StreetRace, routeIndexNear, type Challenge } from './streetrace';
import type { Breakables } from './breakables';
import { Router } from './router';
import { TaxiJob } from './taxi';
import { Police, LOSE_TIME } from './police';
import { Car } from './car';
import { Input, isInteractiveTarget } from './input';
import { mountControlHints, tutorialPages } from './horizon-controls';
import { Sound } from './audio';
import { physicsTest } from './physicstest';
import { initLeaderboard, submitLap, cancelLeaderboardRequests } from './leaderboard-ui';
import {captureLanternWeeklyLap,mountLanternWeeklyRun} from './lantern-weekly-run';
import { sameRoadLevel, routeRemaining, routeDeviation, streetRecordKey } from './mission';
import { touchScaleLabel } from './touch-layout';
import { ROAD_Y } from './surface';
import { routeBends, routePreview } from './route-preview';
import { recordTransaction, summarizeTransactions } from './economy';
import { fetchJsonWithRetry } from './network';
import { frameCap, RenderPacer, RenderMeter } from './frame-pacing';
import { VisualWorkClock } from './lantern-streaming';
import { showSaveRecovery } from './save-recovery-ui';
import { showSaveWriterConflict } from './save-writer-ui';
import { newPlayerProgress, visitLandmarks, explorationSummary, landmarkId, explorationRegion, togglePinned, pinnedTargets, equippedTitle, TITLES } from './player-progress';
import { mountTiltTools, mountSoundTools } from './platform-tools';
import { mountOfflineManager } from './offline-manager';
import { mountHudNotices } from './hud-notices';
import { RacingToolsUi } from './racing-tools-ui';
import { mountCedarSeasonEditor as mountSeasonEditor } from './cedar-lazy-tools';
import { mountCityJobsUi } from './city-jobs-ui';
import { CityEntryIntent, bindCityEntryCancellation } from './city-entry-intent';
import { PoliceEscapeWarning } from './police-warning';
import { CityGuidance } from './city-guidance';
import { streetPerformance, isClassStreetRule, baseStreetRule } from './street-performance';
import { GpChallengeRun, ChallengeRecords, makeChallengeSnapshot, challengeRecordKey, type GpChallenge } from './evolution-challenges';
import { mountGpChallenges, mountGhostShare } from './evolution-racing-ui';


import { save, writeSave, requestSave, getSavePerformanceStats, KEY, bestLapOf, gpBestLapOf, legacyBestLapOf, selectRecordRules, selectedRecordRules, trackStamp, checkTrackStamp, setOnSaveFail, exportSave, parseSaveFile, prepareImportedSave, writeImported, askPersist, initializeSaveWriter, getSaveWriterState, subscribeSaveWriter, setBeforeSaveWriterRelease, type Ghost, type SteerMode, type Save } from './save';

// ---------------------------------------------------------------- 場景
await initializeSaveWriter();
await acquireAtlasPageLease();
let atlasInterruptedRestore=false;
try { atlasInterruptedRestore=localStorage.getItem('taipei-gp-full-backup-pending-v1')==='1'; } catch { /* Existing save recovery handles unreadable storage. */ }
if(atlasInterruptedRestore) await (await import('./atlas-backup-ui')).recoverAtlasProfileIfNeeded();
if (showSaveWriterConflict()) await new Promise<never>(() => {});
if (showSaveRecovery()) await new Promise<never>(() => {});
const DAWN_EAGER_SCENE=!!CIRCUIT||['bot','sim','alltiles','cam','view','prof','passport','coop'].some(key=>new URLSearchParams(location.search).has(key));
const dawnStartup=new DawnStartupMetrics();
let dawnHomeInteractive=false,dawnEntryTicket=0;
if (!CIRCUIT&&DAWN_EAGER_SCENE) prefetch('/data/city.json'); // 台北街景 3.7 MB：模組一跑起來就開始下載，不等後面建 WebGL、賽道、天空那段同步工作（實測約 2 秒）（各國賽道不載入街景）
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
mountHudNotices($('hud'), $('warn'), $('gp-strategy'), $('rotate'));
const writerNotice = $('save-writer-notice');
writerNotice.textContent = getSaveWriterState().message;
writerNotice.hidden = getSaveWriterState().protection !== 'raw-check';
// 觸控裝置（手機、平板）：有些手機／瀏覽器（例如「電腦版網站」模式）會回報 pointer: fine，
// 所以也看觸控點數；真的被手指點到也算。觸控按鈕的顯示看 html.touch（style.css）
const TOUCH = matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints > 0;
const MOBILE = matchMedia('(pointer: coarse)').matches || (TOUCH && !matchMedia('(hover: hover)').matches);
// 選單「觸控按鈕」：自動（有觸控螢幕或被手指點到就顯示）／總是顯示／不顯示（觸控筆電當電腦玩）
let touchSeen = false;
function applyTouch() {
  const pref = save.touch ?? 'auto';
  document.documentElement.classList.toggle('touch', pref === 'on' || (pref === 'auto' && (TOUCH || touchSeen)));
}
applyTouch();
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !touchSeen) { touchSeen = true; applyTouch(); } }, { capture: true });
const qPref = (new URLSearchParams(location.search).get('q') as Level | null) ?? save.quality ?? 'auto'; // ?q=medium 給測試用
let level: Level = qPref === 'auto' ? defaultLevel(MOBILE) : qPref;
const Q = qualityFor(level);
const renderer = await (async () => {
  try {
    return new THREE.WebGLRenderer({ antialias: devicePixelRatio < 2 && !Q.bloom, powerPreference: 'high-performance', stencil: true });
  } catch (error) {
    console.error('3D畫面啟動失敗', error);
    bootFail('無法啟動 3D 畫面。請關閉其他遊戲分頁後重試，或嘗試低畫質。若瀏覽器不支援 3D 圖形，請改用支援的瀏覽器。', false, true);
    return new Promise<never>(() => {});
  }
})();
renderer.setPixelRatio(Math.min(devicePixelRatio, Q.pixelRatio));
renderer.shadowMap.enabled = Q.shadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.domElement.tabIndex = -1;
renderer.domElement.setAttribute('aria-label', '遊戲駕駛畫面，使用駕駛按鍵或觸控控制');
$('app').appendChild(renderer.domElement);
// 城市 CPU 陣列已釋放，contextrestored 也不能安全重用場景；重載只導回模式面板，續賽由玩家確認。
let ctxLostNow = false, onCtxLost: (() => void) | null = null;
renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ctxLostNow = true; if(onCtxLost)onCtxLost();else{writeAsterRecovery({path:location.pathname,target:'menu',message:'畫面初始化中斷；已保存的成績與設定保留，請重新選擇模式。'});$('ctx-lost').classList.remove('hidden');installHarborAccessibility().refresh();$('ctx-reload').focus();} });
$('ctx-reload').addEventListener('click', () => location.reload());

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.5, 5000);
// 調到 AI 排位圈速跟真實竿位差 ±5%（蒙札 +3%、鈴鹿 +5%、摩納哥 -2%）：極速 342 km/h、煞車約 5g、高速彎約 6.7g
const REAL_PERF = { vmax: 95, engine: 16, brake: 50, g0: 23, gk: 0.0068, gmax: 66 };
// 各國賽道（?circuit=suzuka）：先讀中心線再建賽道；不載入台北街景，改成通用的賽道場景（circuitenv.ts）
// 下載失敗（沒網路、伺服器錯誤）時，載入畫面要說明並給出路——以前這個 await 一拋例外，後面整支程式都不會執行，
// 載入畫面永遠停在「準備中 0%」。失敗後用一個永遠不會 resolve 的 Promise 停在這裡（頁面的出路是載入畫面上的按鈕）
const circuitData = await loadCircuitData().catch((e) => {
  console.error(e);
  bootFail(`賽道資料下載失敗（${e instanceof Error ? e.message : String(e)}）。請檢查網路後重試；也可以先回台北街道賽。`, true);
  return new Promise<never>(() => {});
});
// 各國賽道用接近真實 F1 的性能（台北街道賽維持原本的手感、線上排行榜才比得下去）；?perf=v,e,b,g0,gk,gmax 測試用
// 海拔：空氣稀薄 → 空氣阻力小、下壓力小（墨西哥城 2,235 m 的空氣密度只有海平面的 77%）。
// 車隊會換最大下壓力的翼片、渦輪也會補回大部分馬力，所以只算一部分：極速多 1/4 的阻力減少量、高速下壓力少一半的密度減少量、煞車稍微變長
const AIR = Math.exp(-(circuitData?.alt ?? 0) / 8434);
const atAltitude = (p: typeof REAL_PERF) => ({ ...p, vmax: p.vmax * (1 + 0.25 * (1 - AIR)), gk: p.gk * (0.55 + 0.45 * AIR), brake: p.brake * (0.94 + 0.06 * AIR) });
if (circuitData) {
  const pq = new URLSearchParams(location.search).get('perf')?.split(',').map(Number);
  setRealPerf(pq?.length === 6 ? { vmax: pq[0], engine: pq[1], brake: pq[2], g0: pq[3], gk: pq[4], gmax: pq[5] } : atAltitude(REAL_PERF));
}
// 中心線先平滑兩次（前後各 2 點、約 16 m）：OSM 的線有細小的鋸齒，曲率會亂跳，AI 的賽車線跟著亂擺就會撞牆
const smooth = (p: [number, number][]) => p.map((_, i) => { let x = 0, z = 0; for (let k = -2; k <= 2; k++) { const q = p[(i + k + p.length) % p.length]; x += q[0]; z += q[1]; } return [x / 5, z / 5] as [number, number]; });
/** 圈長照官方：OSM 中心線平滑後會差一點（巴庫短 1.2%），整條等比例縮放到官方長度 */
const toOfficial = (p: [number, number][], km: number | null) => {
  if (!km) return p;
  let L = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  const k = (km * 1000) / L;
  return p.map(([x, z]) => [x * k, z * k] as [number, number]);
};
const track = (() => {
  if (!circuitData) return buildTrack();
  // elev：高低起伏（tools/fetch-elevation.mjs）；bank：傾斜彎。建賽道時會再做曲線平滑、長度又短一點 → 建好量一次再縮放重建
  // 折返（髮夾彎的兩條腿）中心線太近、路面（14 m 寬）會重疊：推開到至少 17.5 m（英國 Luffield 原始資料兩腿只隔 3.9 m）；高度差 > 1.5 m 的立體交叉不推
  const pts = toOfficial(spreadLegs(smooth(smooth(circuitData.points)), circuitData.elev, 17.5), circuitData.info.lengthKm);
  const t0 = buildTrack(pts, circuitData.elev, CIRCUIT?.bank), km = circuitData.info.lengthKm;
  if (!km) return t0;
  const k = (km * 1000) / t0.length;
  return buildTrack(pts.map(([x, z]) => [x * k, z * k] as [number, number]), circuitData.elev, CIRCUIT?.bank);
})();
// 存檔裡的最快圈、影子車是照哪一版賽道跑的：賽道形狀改過（換了資料、修了接縫）就清掉，不然影子車會穿牆、最快圈不能比
const trackCleared = checkTrackStamp(trackStamp(track));
if (trackCleared) writeSave();
const world = buildWorld(scene, track, CIRCUIT?.banner, CIRCUIT ? `${CIRCUIT.banner[1]}  ${CIRCUIT.banner[0]}` : undefined);
const brakingAssist = new BrakingAssist(track, { vmax: VMAX, brake: BRAKE, engine: ENGINE, g0: GRIP0, gk: GRIPK, gmax: GRIPMAX });
let circuitEnv: ReturnType<typeof buildCircuitEnv> | null = null;
(scene.fog as THREE.Fog).far = Q.fogFar;
// 陰影：只涵蓋玩家周圍（每幀跟著移動），範圍越小越清楚
{
  const sc = world.sun.shadow;
  world.sun.castShadow = Q.shadows;
  sc.mapSize.set(Q.shadowSize, Q.shadowSize);
  const R = Q.shadowRange;
  Object.assign(sc.camera, { left: -R, right: R, top: R, bottom: -R, near: 10, far: 1200 });
  sc.camera.updateProjectionMatrix();
  sc.bias = -0.0004;
  sc.normalBias = 0.6;
}
const buildEnv = (sunColor?: THREE.Color) => buildEnvMap(renderer, scene, world, sunColor);
buildEnv();
scene.environmentIntensity = 0.75; // 不要讓反光蓋過原本的顏色
// 光暈（Bloom）：霓虹招牌、亮燈的窗戶、路燈、車燈、紅綠燈會暈開；最後加一點暗角與暖色調
let composer: EffectComposer | null = null, bloom: UnrealBloomPass | null = null, gradePass: ShaderPass | null = null;
function setupBloom() { ({ composer, bloom, gradePass } = makeComposer(renderer, scene, camera, Q.bloomScale)); }
const applyShadowFlags = () => applyShadowFlagsIn(scene, Q.shadows);
let cityReady = false;
let streetSystemsReady = false;
let prepareStreetSystems: (() => Promise<void>) | null = null;
let streetSystemsJob: Promise<boolean> | null = null;
let collider: Collider | null = null, roadNet: RoadNet | null = null, minimap: Minimap | null = null;
let landmarks: Landmark[] = [];
let traffic: Traffic | null = null;
let peds: Pedestrians | null = null;
let sr: StreetRace | null = null;
let breakables: Breakables | null = null;
let taxi: TaxiJob | null = null;
let police: Police | null = null;
let router: Router | null = null;
let bigmap: BigMap | null = null;
let rainfx: RainFx | null = null;
let pedzones: PedZones | null = null; // 行人徒步區
let zoneIn = false, zoneT = 0, zoneStare = false;
let trains: import('./trains').Trains | null = null;
const WANTED_TEST = new URLSearchParams(location.search).has('wanted');
const PURSUIT_TEST = new URLSearchParams(location.search).has('pursuit');
const policeLog: string[] = []; // 測試標題用
const HONK_TEST = new URLSearchParams(location.search).has('honktest');
let honkYield = 0, honkBack = 0, honkT = 0, honkPlaced = false;
const taxiOn = () => !!taxi && taxi.phase !== 'off';
let raceHide: THREE.Object3D[] = []; // 街道賽封路時要藏起來的東西（賽道旁的路名牌）
let cityCull: ((x: number, z: number, r: number) => void) | null = null;
let cityStream: import('./city').CityStream | null = null;
let surface: import('./surface').Surface | null = null; // 立體路面（地面＋高架；surface.ts）
let tunDim = 0, tunWas = false, groundHid = false; // 隧道調暗的程度（0~1）、全圖平面地面是不是因為隧道收起來了
let cityDataRef: import('./citydata').CityData | null = null;
let lastImpact = 0; // 這一步撞牆的力道（測試用）
const hitLog: string[] = []; // 測試：自由駕駛模擬的重撞紀錄
// 載入進度：選單的按鈕上顯示目前在做什麼＋進度條
// 開始建城市之後先不重畫背景：每加進一批新東西，畫面第一次畫到它就要同步編譯著色器，載入會一直卡
let holdRender = true; // 一開始就先不畫：開場就建好的車、警車、雨…第一次畫到也要同步編譯，等最後 compileAsync 一次編
onProgress((label, f) => {
  if (cityReady) return;
  // holdRender 從一開始就是 true；解除只在著色器編好之後（下面）
  $('free-label').textContent = `${label}… ${Math.round(f * 100)}%`;
  bootProgress(label, f);
  $('load-bar').style.width = `${Math.round(f * 100)}%`;
});
// 自動測試（?sim）是同步模擬，等不到背景載入：一次載入全部區塊（?alltiles 也可以）
const ALL_TILES = new URLSearchParams(location.search).has('sim') || new URLSearchParams(location.search).has('alltiles');
/** 賽道模式：蓋場景、準備畫面（跟台北街景載完之後同一套：陰影旗標、天氣、著色器先編好） */
async function loadCircuitScene() {
  await stage('蓋賽道場景', 0.4);
  circuitEnv = buildCircuitEnv(scene, track, CIRCUIT!, world);
  circuitEnv.setDetail(level); // 手機預設「中」、上次自動降過級的話照那一級
  await stage('準備畫面', 0.9);
  applyShadowFlags();
  weather.collect();
  weather.prepareWet(scene); // 濕路材質先建好，跟下面的 compileAsync 一起編著色器（不然第一次下雨那一格會卡一下）
  applyWeather();
  const hidden: THREE.Object3D[] = [];
  scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  try { await renderer.compileAsync(scene, camera); } catch { /* 不支援就照舊第一次畫時編 */ }
  for (const o of hidden) o.visible = false;
  holdRender = false;
  await stage('完成', 1);
  $('load-bar').parentElement!.style.display = 'none';
  refreshGarage();
  cityReady = true;
  if (state === 'menu'&&!dawnHomeInteractive) showMenu(false);
  bootDone();
}
// 自由駕駛上次停在哪（save.freePos）：開場先載入那一帶的街景，一進自由駕駛四周就有房子
const START_POS = !new URLSearchParams(location.search).has('bot') && validFreePos(save.freePos) ? save.freePos! : null;
function validFreePos(p: { x: number; z: number; h: number } | undefined) { return !!p && [p.x, p.z, p.h].every(Number.isFinite) && Math.abs(p.x) < 20000 && Math.abs(p.z) < 20000; }
/** 賽道先就緒；第一次選城市玩法時才建立任務、車流與行人。 */
async function ensureStreetSystems(): Promise<boolean> {
  const ticket=++dawnEntryTicket;
  if(!await dawnCityScene.request(()=>ticket===dawnEntryTicket&&!document.hidden))return false;
  if (CIRCUIT || !prepareStreetSystems) { toast('城市內容尚未就緒，請重新載入後再試', 'bad'); return false; }
  if (streetSystemsReady) return ticket===dawnEntryTicket&&!document.hidden&&!ctxLostNow;
  if (streetSystemsJob) return await streetSystemsJob&&ticket===dawnEntryTicket&&!document.hidden&&!ctxLostNow;
  $('street-loading').classList.remove('hidden');
  streetSystemsJob = (async () => {
    try { await prepareStreetSystems!(); streetSystemsReady = true; return true; }
    catch (error) { console.error('城市玩法準備失敗', error); toast('城市玩法準備失敗，請再次選擇重試', 'bad'); return false; }
    finally { $('street-loading').classList.add('hidden'); streetSystemsJob = null; }
  })();
  return await streetSystemsJob&&ticket===dawnEntryTicket&&!document.hidden&&!ctxLostNow;
}
const dawnCityScene = new DawnScenePreparation(()=>CIRCUIT ? loadCircuitScene() : loadCity(scene, track, Q, { all: ALL_TILES, cx: START_POS?.x ?? track.px[0], cz: START_POS?.z ?? track.pz[0] }).then(async (c) => {
  await stage('建立碰撞與路網', 0.76);
  collider = c.collider;
  cityStream = c.stream;
  c.stream.onAdd = (g) => applyShadowFlagsIn(g, Q.shadows); // 串流進來的區塊：跟載入時一樣只接受陰影
  c.stream.onRemove = () => renderer.renderLists.dispose(); // 繪製清單會留著卸掉區塊的物件，下一格重建一份新的
  for (const b of c.filler.boxes) collider.addRect(b.x, b.z, b.w, b.d);
  // 立體路面：車子照它決定在哪一層；碰撞的「地面帶」照地面高度
  surface = c.surface;
  FreeCar.surface = (x, z, y, o) => c.surface.at(x, z, y, o);
  collider.groundAt = (x, z) => c.surface.groundAt(x, z);
  for (const [x, z, r, top] of c.elev.posts) collider.addPost(x, z, r, top != null ? -10 : undefined, top); // 橋墩：只擋橋下的車
  for (const [x1, z1, x2, z2, y1, y2] of c.elev.walls) collider.addWall(x1, z1, x2, z2, y1, y2); // 橋面護欄：只擋橋上的車
  for (const [x1, z1, x2, z2, y1, y2] of c.tunnels.walls) collider.addWall(x1, z1, x2, z2, y1, y2); // 隧道側牆、路塹矮牆
  holeAware(world.ground.material as THREE.Material); // 隧道路塹的開口不畫地面
  for (const [x, z] of c.marketSpots) collider.addPost(x, z, 1.1); // 夜市攤位
  roadNet = new RoadNet(c.data);
  cityDataRef = c.data;
  // 水邊：擋住不讓車開進河裡；附近 8 m 內有車道的那段不擋（跨河、跨溝的橋）
  for (const w of c.data.water ?? []) {
    const P = w.p, n = P.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, mx = (P[i * 2] + P[j * 2]) / 2, mz = (P[i * 2 + 1] + P[j * 2 + 1]) / 2;
      if (roadNet.segGrid.query(mx, mz, 8).some((s) => s.way.c <= 3)) continue;
      collider.addWall(P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1]);
    }
  }
  minimap = new Minimap($<HTMLCanvasElement>('minimap'), roadNet);
  landmarks = c.landmarks;
  breakables = c.breakables;
  raceHide = c.raceHide;
  cityCull = c.cull;
  trains = c.trains;
  trains.frozen = new URLSearchParams(location.search).has('trainfreeze');
  prepareStreetSystems = async () => {
    const label = (text: string) => { $('street-loading-progress').textContent = text; };
    label('準備車流與紅綠燈…');
    await stage('車流與紅綠燈', 0.82);
    traffic ??= new Traffic(scene, c.data, Q.traffic, c.breakables);
    traffic.collider = collider;
    label('準備行人與街道互動…');
    await stage('行人', 0.9);
    peds ??= new Pedestrians(scene, c.data, collider!, Q.peds);
    rainfx ??= new RainFx(scene, c.data);
    pedzones ??= new PedZones(scene, c.data);
    label('準備路線與城市任務…');
    await stage('街頭挑戰與導航', 0.95);
    sr ??= new StreetRace(scene, c.data, c.landmarks);
    router ??= new Router(c.data);
    taxi ??= new TaxiJob(scene, c.landmarks, router);
    taxi.money = save.taxi?.money ?? 0; taxi.trips = save.taxi?.trips ?? 0;
    taxi.setSettledIds(save.taxiSettled ?? []);
    if (!bigmap) {
      bigmap = new BigMap($<HTMLCanvasElement>('bigmap'), roadNet!, c.landmarks);
      bigmap.onPick = (x, z) => setNav(x, z);
      buildMapShortcuts();
    }
    police ??= new Police(scene, router, roadNet!);
    if (WANTED_TEST) police.heat = police.stars = +new URLSearchParams(location.search).get('wanted')!;
    label('準備城市畫面…');
    applyShadowFlags(); weather.collect(); weather.prepareWet(scene); applyWeather();
    const hidden: THREE.Object3D[] = [];
    scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    try { await renderer.compileAsync(scene, camera); } catch { /* 首次繪製編譯備援 */ }
    finally { for (const o of hidden) o.visible = false; }
    initStreetProgress();
  };
  // 同步測試會直接呼叫城市API；一般玩家則待選玩法才建置。
  if (ALL_TILES && new URLSearchParams(location.search).has('bot')) { await prepareStreetSystems(); streetSystemsReady = true; }
  // 著色器一次編好：隱藏的東西（其他車、遠處區塊、計程車頂燈）也先打開一起編，之後切換才不會卡一下；
  // 有平行編譯擴充（KHR_parallel_shader_compile）時不會卡住主執行緒
  await stage('準備畫面', 0.98);
  applyShadowFlags();
  weather.collect();
  weather.prepareWet(scene); // 濕路材質先建好，跟下面的 compileAsync 一起編著色器（不然第一次下雨那一格會卡一下）
  applyWeather();
  const hidden: THREE.Object3D[] = [];
  scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  try { await renderer.compileAsync(scene, camera); } catch { /* 不支援就照舊第一次畫時編 */ }
  for (const o of hidden) o.visible = false;
  hidden.length = 0; // 這個範圍會被之後的回呼（大地圖 onPick…）一直留著：不清掉的話，卸掉的城市區塊永遠放不掉
  await stage('完成', 1);
  $('load-bar').parentElement!.style.display = 'none';
  if (new URLSearchParams(location.search).has('prof')) document.title = 'PROF ' + marks.map(([l, ms]) => `${l}:${ms}`).join(' ');
  refreshGarage();
  applyShadowFlags();
  cityReady = true;
  if (state === 'menu'&&!dawnHomeInteractive) showMenu(false);
  bootDone(); // 載入畫面淡出，接上選單運鏡
}).catch((e) => {
  bootDone();
  console.error(e);
  holdRender = false; // 街景載入失敗：至少把賽道畫出來
  cityReady = true; // 街景載入失敗也讓人能玩（只剩賽道）
  $('menu-best').textContent = '城市場景未完成，可重新選擇玩法重試';
  throw e;
}),(loading,error)=>{if(loading){holdRender=true;$('street-loading').classList.remove('hidden');$('street-loading-progress').textContent='準備所選玩法的城市場景…';}else{holdRender=false;if(!error)dawnStartup.mark('mode-data-ready');$('street-loading').classList.add('hidden');if(error)toast('城市場景未完成，請重試。','bad');}});

const carModel = makeF1(PLAYER_LIVERY); // 玩家：躍馬紅（紅白黑）
carModel.root.userData.dynamic = true;
scene.add(carModel.root);
const ghostModel = makeF1(PLAYER_LIVERY, true);
ghostModel.root.visible = false;
scene.add(ghostModel.root);

// 自由駕駛／計程車可選的車（vehicles.ts）：全部先建好藏起來，選哪台就顯示哪台
// 會動的東西才投射即時陰影（建築、樹的影子是預先算好的）；buildPlayerVehicle 會標成 dynamic
const playerCars = new Map<VehicleId, PlayerVehicle>();
for (const v of VEHICLES) {
  const pv = buildPlayerVehicle(v);
  pv.model.root.visible = false;
  scene.add(pv.model.root);
  playerCars.set(v.id, pv);
}
// 車庫：所有車都免費選（Rex 要一開始就能全部玩到）；烤漆照樣用錢買，每台各自記（save.paints 買過的、save.paint 目前的）
// 要改回「賺錢買車」：把 FREE_CARS 改成 false（價格在 vehicles.ts，save.owned 記買過的）
const FREE_CARS = true;
const ownedCars = () => new Set<string>(FREE_CARS ? VEHICLES.map((v) => v.id) : ['sedan', 'taxi', ...(save.owned ?? [])]);
for (const [id, pv] of playerCars) { const c = save.paint?.[id]; if (c) pv.setPaint(c); }
// ?car=muscle 測試用：直接指定車（不管有沒有買）
const CAR_Q = new URLSearchParams(location.search).get('car');
let chosen = vehicleById(CAR_Q ?? (ownedCars().has(save.car ?? '') ? save.car : 'sedan'));
const pcar = () => playerCars.get(streetVehicle().id)!;
// 時段天氣（weather.ts）
const pulseReplayGate=new PulseReplayRenderGate();
let pulseReadability:PulseReadability={v:1,mode:'standard'},pulseReadabilityRaw:string|null=null;
try{pulseReadabilityRaw=localStorage.getItem(PULSE_READABILITY_KEY);pulseReadability=parsePulseReadability(JSON.parse(pulseReadabilityRaw??'null'))??pulseReadability;}catch{}
const pulseNight=createPulseReadability(scene);
const weather = new Weather(scene, world, Q.level === 'high' ? 3000 : Q.level === 'medium' ? 1800 : 900);
{
  const FRONT: Record<string, [number, number, number]> = { sedan: [2.35, 0.75, 0.6], taxi: [2.35, 0.75, 0.6], muscle: [2.45, 0.72, 0.68], super: [2.38, 0.58, 0.62], police: [2.35, 0.75, 0.6], pickup: [2.3, 0.75, 0.6], f1: [3.2, 0.35, 0.35] };
  for (const [id, pv] of playerCars) { const h = headlightRig(...(FRONT[id] ?? FRONT.sedan)); pv.model.root.add(h); weather.headlights.push(h); }
  const h = headlightRig(...FRONT.f1);
  carModel.root.add(h);
  weather.headlights.push(h);
}
const TIMES = Object.keys(TIME_NAME) as TimeKind[];
// 各國賽道照那一站的時段（新加坡、拉斯維加斯、卡達是夜賽、阿布達比黃昏）
let timeKind: TimeKind = TIMES.includes(new URLSearchParams(location.search).get('time') as TimeKind) ? new URLSearchParams(location.search).get('time') as TimeKind : CIRCUIT ? CIRCUIT.time : TIMES.includes(save.time as TimeKind) ? save.time as TimeKind : 'dusk';
// 自動日夜循環：從白天開始（cycleT 秒），每 0.25 秒漸變一次；環境反射只在每段開始時重做（很花時間）
let cycleT = +(new URLSearchParams(location.search).get('cyclet') ?? 0), cycleAcc = 0, cycleSeg = -1; // 測試：&cyclet=520 直接跳到循環第 520 秒
let envFor = 'dusk'; // 環境反射目前是照哪個時段做的（開場的 buildEnv() 是黃昏）
function applyWeather() {
  weather.apply(timeKind, Q.fogFar, bloom, gradePass, cycleT);
  pulseNight.update(pulseReadability.mode,weather.night);pulseReplayGate.request();
  // 環境反射（PMREM，很花時間）照「基底時段」做：選了雨天／雨夜 → 照雨天的天空；其他時段下雨是漸變，反射沿用原時段的天空，不在下雨當格重做（會卡一下）
  const k = timeKind === 'auto' ? `auto${cycleAt(cycleT).seg}` : timeKind;
  if (k !== envFor) { envFor = k; buildEnv(weather.envSun); } // 很花時間：時段真的變了才重做
  if (traffic) traffic.lightsOn = weather.night || weather.raining;
}
function tickCycle(dt: number) {
  const clock = $('clock');
  if (timeKind !== 'auto') { clock.style.display = 'none'; return; }
  cycleT = (cycleT + dt) % CYCLE_LEN;
  cycleAcc += dt;
  const c = cycleAt(cycleT);
  if (cycleAcc > 0.25 || c.seg !== cycleSeg) {
    cycleAcc = 0;
    weather.apply('auto', Q.fogFar, bloom, gradePass, cycleT);
    pulseNight.update(pulseReadability.mode,weather.night);
    if (traffic) traffic.lightsOn = weather.night;
    if (c.seg !== cycleSeg) { cycleSeg = c.seg; envFor = `auto${c.seg}`; buildEnv(weather.envSun); }
  }
  const hh = Math.floor(c.clock) % 24, mm = Math.floor((c.clock % 1) * 60);
  clock.style.display = state === 'free' || state === 'race' ? '' : 'none';
  clock.textContent = `🕐 ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
weather.pick(timeKind, true); // 存檔／網址選了雨天：一開場就是雨天，不從晴天慢慢下起
applyWeather(); // 載入中的天空就先換好（城市載入完會再套一次，連窗戶、路燈）

const car = new Car(); // 街道賽的 F1
const field = new RaceField(scene, track, car); // 正賽的 7 台 AI 對手
field.pitlane = new PitLane(world.race, track, !CIRCUIT, CIRCUIT?.id); // 維修區：起跑線右側（台北搭臨時車庫，各國賽道用 circuitenv 的車庫）
field.playerModel = carModel; // 換胎動畫、胎色圈（玩家的車由 main 擺位置，RaceField 只管輪子）
let raceKind: 'gp' | 'tt' = 'tt'; // 正賽 or 計時賽
const fcar = new FreeCar(); // 自由駕駛的汽車
type Mode = 'free' | 'race';
let mode: Mode = 'free';
const veh = () => (mode === 'race' ? car : fcar);
const input = new Input($('pad'), $('pad-dot'), $('brake'), $('gas'), $('steer-l'), $('steer-r'), $('btn-drift'));
installHarborMobile({release:()=>input.release()});
mountControlSettings($('control-settings'), input);
mountOdysseyGamepad({ host: $('control-settings'), input, onBack: () => { goBack(); } });
const drift = new DriftScore(); // 甩尾計分（drift.ts）
const driftChallenge = new DriftChallenge(drift);
const streetSeries = new StreetSeries();
let seriesRace = false, taxiCheckpointPending = !!save.taxiJob, streetProgressInitialized = false;
let driftPractice = false, driftPracticeNote = '';
const sound = new Sound();
function gameShortcut(e: KeyboardEvent, allowControl = false) {
  return !e.isComposing && !e.metaKey && !e.altKey && (allowControl || !e.ctrlKey) && !isInteractiveTarget(e.target);
}

addEventListener('resize', () => {
  pulseReplayGate.request();frontierCityReplay?.invalidate();
  renderer.setSize(innerWidth, innerHeight);
  composer?.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

// ---------------------------------------------------------------- 選項
// 手機轉向：左右按鈕（預設）／拖曳滑桿／傾斜手機；舊存檔勾過「傾斜手機轉向」的沿用
let steerMode: SteerMode = save.steer ?? (save.opts.tilt ? 'tilt' : 'buttons');
const controlHints = mountControlHints(input, { steering: () => steerMode });
const timeSel = $<HTMLSelectElement>('opt-time');
timeSel.value = timeKind;
timeSel.addEventListener('change', () => {
  if(expeditionOwned()){timeSel.value=timeKind;toast('目前玩法的天候由房規固定；還車後可變更。','');return;}
  timeKind = timeSel.value as TimeKind; save.time = timeKind; writeSave();
  // 環境反射（PMREM）是照「當下的天空」做的，而且很花時間：在選單裡先讓雨強度跳到目標、照目標的天空做一次（卡一下沒關係），
  // 再退回原本的強度，之後由 weather.stepPicked 慢慢推——這樣不會在開車中才重做，反射也跟最後的天氣一致
  const from = weather.pickedNow;
  weather.pick(timeKind, true);
  applyWeather();
  weather.pickedNow = from;
  weather.pick(timeKind, false);
  applyWeather();
});
let frameCapPref = frameCap(save.opts['opt-frame-cap'], MOBILE);
const framePacer = new RenderPacer(), renderMeter = new RenderMeter();
const visualWorkClock = new VisualWorkClock();
const frameCapSelect = $<HTMLSelectElement>('opt-frame-cap');
frameCapSelect.value = frameCapPref;
frameCapSelect.addEventListener('change', () => {
  frameCapPref = frameCap(frameCapSelect.value, MOBILE);
  save.opts['opt-frame-cap'] = frameCapPref;
  writeSave(); framePacer.reset(); renderMeter.reset(); fpsT = fpsN = slowWin = 0;
});
document.addEventListener('visibilitychange', () => { framePacer.reset(); renderMeter.reset(); visualWorkClock.reset(); fpsT = fpsN = 0; });
// 轉向靈敏度、音量（滑桿；記在存檔）
{
  const sens = $<HTMLInputElement>('opt-sens');
  sens.value = String(save.sens ?? 1);
  input.sens = save.sens ?? 1;
  const curve = $<HTMLSelectElement>('opt-curve');
  curve.value = input.curve = save.curve ?? 'linear';
  curve.addEventListener('change', () => { input.curve = save.curve = curve.value === 'gentle' ? 'gentle' : 'linear'; writeSave(); });
  const showSens = () => { $('sens-val').textContent = `${(+sens.value).toFixed(1)}×`; };
  showSens();
  sens.addEventListener('input', () => { input.sens = save.sens = +sens.value; showSens(); writeSave(); });
  // 觸控按鈕：大小、透明度、位置（CSS 變數 --tc-scale、--tc-op、--tc-lift；html.tc-swap 左右對調）
  const tc: NonNullable<typeof save.tc> = save.tc ?? { size: 1, op: 1, pos: 'std' };
  const tcSize = $<HTMLInputElement>('opt-tc-size'), tcOp = $<HTMLInputElement>('opt-tc-op'), tcPos = $<HTMLSelectElement>('opt-tc-pos');
  const applyTc = () => {
    const st = document.documentElement.style;
    st.setProperty('--tc-request-scale', String(tc.size));
    st.setProperty('--tc-op', String(tc.op));
    st.setProperty('--tc-lift', tc.pos.endsWith('lift') ? '46px' : '0px');
    document.documentElement.classList.toggle('tc-swap', tc.pos.startsWith('swap'));
    document.documentElement.classList.toggle('tc-radio-top', tc.size > 1.05 || tc.pos !== 'std');
    $('tc-size-val').textContent = touchScaleLabel(tc.size, innerWidth, innerHeight);
    $('tc-op-val').textContent = `${Math.round(tc.op * 100)}%`;
  };
  tcSize.value = String(tc.size); tcOp.value = String(tc.op); tcPos.value = tc.pos;
  const saveTc = () => { save.tc = { ...tc }; writeSave(); applyTc(); };
  tcSize.addEventListener('input', () => { tc.size = +tcSize.value; saveTc(); });
  tcOp.addEventListener('input', () => { tc.op = +tcOp.value; saveTc(); });
  tcPos.addEventListener('change', () => { tc.pos = tcPos.value as typeof tc.pos; saveTc(); });
  applyTc();
  addEventListener('resize', applyTc);
  // 傾斜轉向：反過來、死區、中立角度（存檔 save.tilt）
  const tl: NonNullable<typeof save.tilt> = { inv: false, zero: 0, dead: 2, ...save.tilt };
  const tInv = $<HTMLInputElement>('opt-tilt-inv'), tDead = $<HTMLInputElement>('opt-tilt-dead');
  const applyTilt = () => {
    input.tiltInvert = tl.inv; input.tiltZero = tl.zero; input.tiltDead = tl.dead;
    $('tilt-dead-val').textContent = `${tl.dead}°`;
    $('tilt-zero-val').textContent = tl.zero ? `目前 ${tl.zero > 0 ? '+' : ''}${tl.zero.toFixed(0)}°` : '水平';
  };
  const saveTilt = () => { save.tilt = { ...tl }; writeSave(); applyTilt(); };
  tInv.checked = tl.inv; tDead.value = String(tl.dead);
  tInv.addEventListener('change', () => { tl.inv = tInv.checked; saveTilt(); });
  tDead.addEventListener('input', () => { tl.dead = +tDead.value; saveTilt(); });
  $('opt-tilt-zero').addEventListener('click', () => {
    const result = input.calibrateTilt();
    if (!result.ok) { toast(result.error, ''); return; }
    tl.zero = result.zero; saveTilt();
  });
  applyTilt();
  mountTiltTools($('tilt-tools'), input, (zero) => { tl.zero = zero; saveTilt(); });
  const vol = { master: 1, engine: 1, fx: 1, ...save.vol, others: save.vol?.others ?? save.vol?.engine ?? 1, ambient: save.vol?.ambient ?? save.vol?.fx ?? 1 };
  sound.setVolume(vol);
  for (const k of ['master', 'engine', 'others', 'fx', 'ambient'] as const) {
    const el = $<HTMLInputElement>(`opt-vol-${k}`);
    el.value = String(vol[k]);
    el.addEventListener('input', () => { vol[k] = +el.value; save.vol = vol; sound.setVolume(vol); writeSave(); });
  }
}
mountSoundTools($('sound-tools'), sound);
const auroraTouch=mountAuroraTouch($('control-settings'),()=>input.release());
mountOfflineManager($('offline-manager'));
mountVoyagerOfflinePacks($('voyager-offline-packs'));
mountPulseReadability($('control-settings'),{get:()=>pulseReadability,set:value=>{try{if(localStorage.getItem(PULSE_READABILITY_KEY)!==pulseReadabilityRaw)return '設定已在其他頁變更，請重新載入。';const raw=JSON.stringify(value);localStorage.setItem(PULSE_READABILITY_KEY,raw);if(localStorage.getItem(PULSE_READABILITY_KEY)!==raw)return false;pulseReadabilityRaw=raw;pulseReadability=value;pulseNight.update(value.mode,weather.night);pulseReplayGate.request();frontierCityReplay?.invalidate();return true;}catch{return false;}}});
mountVoyagerComfort($('voyager-comfort-host'));
let performanceScale:number|null=null;
const expeditionPerformance=mountExpeditionPerformance($('voyager-comfort-host'),'main',{
  context:()=>({
    mode:cedarOrienteer?.active?'team-orienteer':cedarRides?.active?cedarRides.mode:cedarAsterReplay?.active?'aster-replay':cedarDual?.active?'ai-dual-practice':cedarEscort?.active?'escort-versus':frontierRally?.active?'city-rally':frontierTandemPractice?.active?'tandem-practice':frontierCityReplay?.active?'city-replay':expeditionSocial?.active?'city-'+(expeditionSocial.client.watchRoom?'watch':expeditionSocial.client.room?.mode??'social'):expeditionDuty?.active?'city-duty':mode==='free'?'city-free':raceKind==='gp'?'gp':'time-trial',
    track:CIRCUIT?.id??'taipei',quality:level,fpsCap:frameCapPref==='unlimited'?0:Number(frameCapPref),
    viewportWidth:innerWidth,viewportHeight:innerHeight,dpr:devicePixelRatio,
    bufferWidth:renderer.domElement.width,bufferHeight:renderer.domElement.height,
    effectiveScale:renderer.getPixelRatio()/Math.min(devicePixelRatio,Q.pixelRatio),
    players:frontierRally?.client?.room?.players.length??expeditionSocial?.client?.room?.players.length??expeditionDuty?.client?.room?.players.length??(mode==='race'&&raceKind==='gp'?field.racers.length:1),
    streamLoaded:cityStream?.loaded??0,streamPending:cityStream?.pending??0,
  }),
  position:()=>mode==='free'?{x:fcar.x,z:fcar.z}:{x:car.x,z:car.z,along:car.pos.s},
  onScale:scale=>{performanceScale=scale;updatePixelRatio();},
});
const expeditionHud=mountExpeditionHud($('voyager-comfort-host'),'main',[
 {id:'speed',label:'時速／檔位',selector:'#hud .speedo'},
 {id:'timing',label:'計時',selector:'#hud > .tl'},
 {id:'board',label:'名次',selector:'#hud > .gp-panel'},
 {id:'map',label:'小地圖',selector:'#minimap'},
 {id:'status',label:'狀態訊息',selector:'#top-stack'},
]);
// 新手教學：第一次進自由駕駛時跳出來；選單也可以重看
let tutPage = 0;
function showTut(page = 0) {
  const pages = tutorialPages(controlHints.state());
  tutPage = Math.max(0, Math.min(pages.length - 1, page));
  const [t, b] = pages[tutPage];
  $('tut-title').textContent = t;
  $('tut-text').textContent = b;
  $('tut-step').textContent = `${tutPage + 1} / ${pages.length}`;
  $('tut-next').textContent = tutPage === pages.length - 1 ? '開始開車！' : '下一頁';
  $('tut').classList.remove('hidden');
}
function closeTut() { $('tut').classList.add('hidden'); save.tutDone = true; writeSave(); }
$('tut-next').addEventListener('click', () => {
  const pages = tutorialPages(controlHints.state());
  if (tutPage >= pages.length - 1) closeTut(); else showTut(tutPage + 1);
});
$('tut-skip').addEventListener('click', closeTut);
$('btn-tut').addEventListener('click', () => showTut(0));
controlHints.subscribe(() => { if (!$('tut').classList.contains('hidden')) showTut(tutPage); });
const touchSel = $<HTMLSelectElement>('opt-touch');
touchSel.value = save.touch ?? 'auto';
touchSel.addEventListener('change', () => { save.touch = touchSel.value as 'auto' | 'on' | 'off'; writeSave(); applyTouch(); });
const steerSel = $<HTMLSelectElement>('opt-steer');
steerSel.value = steerMode;
steerSel.addEventListener('change', () => { steerMode = steerSel.value as SteerMode; save.steer = steerMode; writeSave(); applyOpts(); });
const opts = {
  assist: typeof save.opts.assist === 'boolean' ? save.opts.assist : true,
  ghost: typeof save.opts.ghost === 'boolean' ? save.opts.ghost : true,
  sound: typeof save.opts.sound === 'boolean' ? save.opts.sound : true,
  fps: typeof save.opts.fps === 'boolean' ? save.opts.fps : false,
  quali: typeof save.opts.quali === 'boolean' ? save.opts.quali : true,
};
for (const k of Object.keys(opts) as (keyof typeof opts)[]) {
  const el = $<HTMLInputElement>('opt-' + k);
  el.checked = opts[k];
  el.addEventListener('change', () => { opts[k] = el.checked; save.opts = { ...save.opts, ...opts }; writeSave(); applyOpts(); });
}
function applyOpts() {
  world.assist.visible = opts.assist;
  sound.enabled = opts.sound;
  input.tilt = steerMode === 'tilt';
  $('tilt-opts').style.display = steerMode === 'tilt' ? '' : 'none'; // 傾斜的細項只在選了傾斜轉向時出現
  // 傾斜模式仍顯示拖曳滑桿（陀螺儀不能用時可以改用手指）
  document.documentElement.dataset.steer = steerMode === 'buttons' ? 'buttons' : 'drag';
}
applyOpts();
for (const id of ['city-pursuit-sound', 'city-nav-sound'] as const) {
  const el = $<HTMLInputElement>(id); el.checked = save.opts[id] === true;
  el.addEventListener('change', () => { save.opts[id] = el.checked; writeSave(); });
}
// 正賽的圈數與起跑胎（記在存檔裡）
for (const id of ['opt-laps', 'opt-tyre', 'opt-rules', 'opt-gpwx', 'opt-diff', 'opt-sc'] as const) {
  const el = $<HTMLSelectElement>(id);
  const v = (save.opts as Record<string, unknown>)[id];
  if (typeof v === 'string') el.value = v;
  el.addEventListener('change', () => {
    if (id === 'opt-rules' && state === 'paused' && mode === 'race') { el.value = field.rules; toast('請先結束目前賽事，再切換規則', ''); return; }
    save.opts[id] = el.value;
    if (id === 'opt-rules') { selectRecordRules(el.value === '2026' ? '2026' : 'classic'); checkTrackStamp(trackStamp(track)); showMenu(state === 'paused'); }
    writeSave();
  });
}

// ---------------------------------------------------------------- 比賽狀態
type State = 'menu' | 'countdown' | 'race' | 'free' | 'paused' | 'qualifying' | 'settling' | 'results' | 'replay' | 'podium';
let state: State = 'menu';
let racingTools: RacingToolsUi | undefined;
let dawnLatestGpReport:DawnGpReport|null=null,dawnGpInitial:DawnRaceContext|null=null,dawnGpChanged=false,dawnGpId='';
function dawnGpContext():DawnRaceContext{return{circuit:CIRCUIT?.id??'taipei',stamp:trackStamp(track),physics:PHYSICS_VERSION+':'+[VMAX,ENGINE,BRAKE,GRIP0,GRIPK,GRIPMAX].join(','),rules:field.rules,difficulty:field.difficulty,laps:field.laps,assist:opts.assist};}
function dawnNewGpId(){return Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');}
function observeDawnGpConditions(){if(dawnGpInitial&&(opts.assist!==dawnGpInitial.assist||field.rules!==dawnGpInitial.rules||field.difficulty!==dawnGpInitial.difficulty||field.laps!==dawnGpInitial.laps))dawnGpChanged=true;}
let cedarTraining:CedarTraining|undefined;
const cedarTtConditions=new CedarTtConditionLatch();
let cedarVerificationIntent=0;
let cedarTrainingUi:ReturnType<typeof mountCedarTraining>|undefined;
let cedarFullTt:{context:CedarTrainingContext;seconds:number}|null=null;
let practiceRun: PracticeRun | undefined;
let practiceUi: ReturnType<typeof mountPracticeUi> | undefined;
let practiceIntent = 0;
const practiceRewind = new PracticeRewind();
let horizonSession: WeekendStage | null = null;
let horizonUi: ReturnType<typeof mountHorizonWeekend> | undefined;
let horizonIntent = 0, horizonJob: AbortController | null = null;
let horizonFieldOwned = false;
let horizonRestoreSettings: (() => void) | null = null;
const gpChallenge = new GpChallengeRun(track.length);
let gpChallengeUi: ReturnType<typeof mountGpChallenges> | undefined;
let ghostShareUi: ReturnType<typeof mountGhostShare> | undefined;
let gpChallengeIntent = 0;
let cityJobsUi: ReturnType<typeof mountCityJobsUi> | undefined;
let evolutionCity: ReturnType<typeof mountEvolutionCity> | undefined;
let horizonCity: ReturnType<typeof mountHorizonCity> | undefined;
let nexusWorkshop: ReturnType<typeof mountNexusWorkshop> | undefined;
let nexusCoop: ReturnType<typeof mountNexusCoop> | undefined;
let summitCityRace: ReturnType<typeof mountSummitCityRace> | undefined;
let summitDuty: ReturnType<typeof mountSummitDuty> | undefined;
let expeditionSocial:ReturnType<typeof mountExpeditionSocial>|undefined;
let expeditionDuty:ReturnType<typeof mountExpeditionDuty>|undefined;
let frontierCityReplay:ReturnType<typeof mountFrontierCityReplay>|undefined;
let frontierRally:ReturnType<typeof mountFrontierRally>|undefined;
let frontierTandemPractice:ReturnType<typeof mountFrontierTandemPractice>|undefined;
let asterGames:ReturnType<typeof mountAsterGames>|undefined;
let cedarDual:ReturnType<typeof mountCedarDualPractice>|undefined;
let cedarEscort:ReturnType<typeof mountCedarEscortBattle>|undefined;
let cedarAsterReplay:ReturnType<typeof mountCedarAsterReplay>|undefined;
let cedarOrienteer:ReturnType<typeof mountCedarTeamOrienteer>|undefined;
let cedarRides:ReturnType<typeof mountCedarRides>|undefined;
let dawnHide:ReturnType<typeof mountDawnHide>|undefined,dawnPuzzle:ReturnType<typeof mountDawnPuzzle>|undefined,dawnBall:ReturnType<typeof mountDawnBall>|undefined;
type CedarOwner='cedar-dual'|'cedar-escort'|'cedar-orienteer'|'cedar-rides'|'dawn-hide'|'dawn-puzzle'|'dawn-ball';
const cedarOtherBusy=(owner?:string)=>!!((owner!=='dawn-hide'&&(dawnHide?.active||dawnHide?.busy||dawnHide?.opened))||(owner!=='dawn-puzzle'&&(dawnPuzzle?.active||dawnPuzzle?.busy||dawnPuzzle?.opened))||(owner!=='dawn-ball'&&(dawnBall?.active||dawnBall?.busy||dawnBall?.opened))||(owner!=='cedar-dual'&&(cedarDual?.active||cedarDual?.busy||cedarDual?.opened))||(owner!=='cedar-escort'&&(cedarEscort?.active||cedarEscort?.busy||cedarEscort?.opened))||(owner!=='cedar-orienteer'&&(cedarOrienteer?.active||cedarOrienteer?.busy||cedarOrienteer?.opened))||(owner!=='cedar-rides'&&(cedarRides?.active||cedarRides?.busy||cedarRides?.opened))||(owner!=='aster-replay'&&(cedarAsterReplay?.active||cedarAsterReplay?.opened||cedarAsterReplay?.busy)));
const cedarDriving=()=>dawnHide?.active||dawnHide?.busy?dawnHide:dawnPuzzle?.active||dawnPuzzle?.busy?dawnPuzzle:dawnBall?.active||dawnBall?.busy?dawnBall:cedarDual?.active||cedarDual?.busy?cedarDual:cedarEscort?.active||cedarEscort?.busy?cedarEscort:cedarOrienteer?.active||cedarOrienteer?.busy?cedarOrienteer:cedarRides?.active||cedarRides?.busy?cedarRides:null;

let expeditionVehicleId:string|null=null;
const expeditionOwned=()=>!!(cedarDriving()||cedarAsterReplay?.active||cedarAsterReplay?.opened||cedarAsterReplay?.busy||asterGames?.active||asterGames?.busy||expeditionSocial?.active||expeditionSocial?.busy||expeditionDuty?.active||expeditionDuty?.busy||frontierCityReplay?.active||frontierRally?.active||frontierRally?.busy||frontierTandemPractice?.active||frontierTandemPractice?.busy);
const expeditionBusy=()=>expeditionOwned()||cedarOtherBusy()||!!(asterGames?.opened||expeditionSocial?.opened||expeditionDuty?.opened||frontierCityReplay?.busy||frontierRally?.opened||frontierTandemPractice?.opened);
input.isDriving = () => ['race', 'free', 'countdown'].includes(state) && !mapOpen && menu.classList.contains('hidden') && expeditionHud.editor.hidden && !auroraTouch.opened && !document.querySelector('.overlay:not(.hidden)');
let countdown = 0, lightsOutAt = 0, litShown = 0;
let lap = 1, lapTime = 0, lastLap: number | null = null;
let sectorIdx = 0, sectorStart = 0, lapValid = true;
const sessionLaps = new SessionLaps(10);
let lapSectors: (number | null)[] = [null, null, null];
function renderSessionLaps() {
  const summary = sessionLaps.summary();
  $('lap-history-summary').textContent = summary.validCount ? `最近 ${summary.validCount} 個有效圈：平均 ${fmt(summary.average)}、標準差 ${summary.stddev?.toFixed(3)} 秒、最快與最慢差 ${summary.spread?.toFixed(3)} 秒。場次最佳 ${fmt(summary.best)}，理論最佳 ${fmt(summary.theoreticalBest)}。` : '本場尚無有效圈；無效圈保留在圈表，排除最佳與穩定度計算。';
  const body = $('lap-history-body');
  body.replaceChildren();
  const header = document.createElement('tr');
  for (const value of ['圈', '圈速', 'S1／差距', 'S2／差距', 'S3／差距', '較先前最佳', '狀態']) { const th = document.createElement('th'); th.textContent = value; header.appendChild(th); }
  body.appendChild(header);
  for (const row of sessionLaps.rows()) {
    const tr = document.createElement('tr');
    if (!row.valid) tr.className = 'invalid-lap';
    for (const value of [String(row.lap), fmt(row.time), ...row.sectors.map((s, i) => `${fmt(s)}${row.sectorDeltas[i] === null ? '' : ` (${fmtDelta(row.sectorDeltas[i]!)})`}`), row.delta === null ? '—' : fmtDelta(row.delta), row.valid ? '有效' : '無效']) {
      const td = document.createElement('td'); td.textContent = value; tr.appendChild(td);
    }
    body.appendChild(tr);
  }
}
function recordSessionLap(time: number) {
  sessionLaps.add({ time, sectors: [...lapSectors.slice(0, 2), time - sectorStart], valid: lapValid });
  renderSessionLaps();
}
const bounds = [track.length / 3, (track.length * 2) / 3];
let rec: Ghost = { t: [], s: [], x: [], z: [], h: [] }, recAcc = 0;
let ghostPtr = 0;
let wrongWay = 0, warnText = '', toastUntil = 0, clearSectorsAt = 0, deltaAcc = 0;
let deltaHoldUntil = 0; // 分段差距（S1、S2 比最佳快慢多少）顯示到這個時間；在那之前影子車的即時差距不能蓋掉它

const fmt = (t: number | null) => {
  if (t == null) return '--';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
};
const fmtDelta = (d: number) => (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(3);

function resetRace() {
  car.placeAt(track, 1);
  lap = 1;
  startLap();
  lastLap = null;
  $('last').textContent = '--';
  $('best').textContent = fmt(raceKind === 'gp' ? save.gpBest ?? null : save.best); // 大獎賽顯示正賽最快圈，不是計時賽的
  $('lap').textContent = '1';
  camSnap = true;
}

function startLap() {
  lapTime = 0;
  sectorIdx = 0;
  sectorStart = 0;
  lapSectors = [null, null, null];
  rec = { t: [0], s: [car.pos.s], x: [car.x], z: [car.z], h: [car.h] };
  lapValid = true;
  recAcc = 0;
  ghostPtr = 0;
  clearSectorsAt = performance.now() + 2500;
  racingTools?.resetTtLap();
  cedarTtConditions.begin(cedarTrainingContext());
  if(typeof meridianTelemetry!=='undefined'){const context=meridianTelemetryContext();if(context)meridianTelemetry.begin(context);else meridianTelemetry.invalidate();}
}

function sectorDone(k: number, time: number) {
  lapSectors[k] = time;
  // 大獎賽的分段不記：吃尾流、在車陣裡鑽出來的分段時間，不能拿去跟計時賽乾淨的分段最佳比（理論最佳圈也是用這個算的）
  if (raceKind === 'gp' || qualiRun || !lapValid) return;
  const best = save.sectors[k];
  const el = $('s' + k);
  el.className = best == null || time < best ? 'purple' : 'yellow';
  if (best != null) {
    const d = $('delta');
    d.textContent = `S${k + 1} ${fmtDelta(time - best)}`;
    d.className = time < best ? 'good' : 'bad';
    deltaHoldUntil = performance.now() + 2000; // 以前約 0.15 秒就被影子車的即時差距蓋掉，幾乎看不到
  }
  // 先與進入本圈前的最佳比較；完整有效計時圈結束後才提交，避免後段重置污染分段紀錄。
}

function completeLap() {
  const t = lapTime;
  if (!qualiRun && !officialLapTime(t)) {
    lapValid = false; recordSessionLap(t); lastLap = t; $('last').textContent = fmt(t);
    toast('本圈超出正式紀錄範圍（10 秒～60 分鐘），不更新 PB、最佳分段或影子；其他進度仍可保存', '');
    lap++; $('lap').textContent = String(lap); startLap(); return;
  }
  recordSessionLap(t);
  if (qualiRun) {
    // 單圈模式保留原本的無效圈重跑；150 秒總時限不會因 startLap 重置。
    if (!lapValid && qualifyingAttempts.limit === 1) { toast('這圈使用重置／扶正，不列入排位；請再跑一圈', ''); startLap(); return; }
    finishQualifyingAttempt(lapValid ? t : null); return;
  }
  if(!BOT&&raceKind==='tt'){const context=cedarTrainingContext();cedarTraining?.finishVerification(t,lapValid,context);const completeContext=cedarTtConditions.finish(context,lapValid);if(completeContext)cedarFullTt={context:completeContext,seconds:t};cedarTrainingUi?.render();meridianTelemetry.finishLap({seconds:t,valid:lapValid});}
  if (raceKind === 'tt') racingTools?.finishTtLap({ time: t, valid: lapValid, newBest: lapValid && (save.best == null || t < save.best) });
  sectorDone(2, t - sectorStart);
  lastLap = t;
  $('last').textContent = fmt(t);
  // 大獎賽的圈速：吃尾流（前車 25 m 內引擎 +5%）、跟車 DRS，又是在車陣裡鑽出來的，
  // 不能寫進「你的最快圈」、影子車，更不能上傳計時賽排行榜（以前會）。另外記一個「正賽最快圈」，選賽道頁分開顯示
  if (raceKind === 'gp') {
    if (!lapValid) toast(`${fmt(t)}（重置／扶正圈，不更新正賽最快圈）`, '');
    else if (save.gpBest == null || t < save.gpBest) { save.gpBest = t; toast(`正賽最快圈！${fmt(t)}`, 'purple'); } else toast(`${fmt(t)}（正賽最快 ${fmt(save.gpBest)}）`, '');
    writeSave();
    if (BOT) document.title = `BOT lap${lap} ${t.toFixed(3)} hits=${botHits}`;
    lap++;
    $('lap').textContent = String(lap);
    startLap();
    return;
  }
  if (!lapValid) { toast(`${fmt(t)}（重置／扶正圈，不更新紀錄）`, ''); lap++; $('lap').textContent = String(lap); startLap(); return; }
  for (let k = 0; k < 3; k++) {
    const time = lapSectors[k], best = save.sectors[k];
    if (time !== null && Number.isFinite(time) && time > 0 && (best == null || time < best)) save.sectors[k] = time;
  }
  if (rec.t[rec.t.length - 1] < t) {
    appendGhostPoint(rec, { t, s: track.length + car.pos.s, x: car.x, z: car.z, h: car.h });
  }
  if (save.best == null || t < save.best) {
    const first = save.best == null;
    save.best = t;
    save.ghost = rec;
    $('best').textContent = fmt(t);
    toast(first ? `完成第一圈！${fmt(t)}` : `最快圈！${fmt(t)}`, 'purple');
    if (!BOT) void submitLap(t); // 依目前賽道、規則及版本分榜。
    if (first && !BOT) void askPersist(); // 第一次有成績：請瀏覽器別在空間不夠時自動清掉存檔（不一定會給）
  } else {
    toast(`${fmt(t)}（${fmtDelta(t - save.best)}）`, '');
  }
  if(!BOT&&raceKind==='tt'&&!practiceRun?.active&&!horizonSession&&!gpChallenge?.active)captureLanternWeeklyLap(t,rec,trackStamp(track));
  writeSave();
  if (BOT) document.title = `BOT lap${lap} ${t.toFixed(3)} hits=${botHits}`;
  lap++;
  $('lap').textContent = String(lap);
  startLap();
}

function toast(text: string, cls: string) {
  const el = $('toast');
  el.textContent = text;
  el.className = 'show ' + cls;
  toastUntil = performance.now() + 2600;
}

function ghostTimeAt(s: number): number | null {
  const g = (typeof ghostShareUi === 'undefined' ? null : ghostShareUi?.active) ?? save.ghost;
  if (!g || g.s.length < 2) return null;
  let lo = 0, hi = g.s.length - 1;
  if (s <= g.s[0] || s >= g.s[hi]) return null;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (g.s[m] < s) lo = m; else hi = m;
  }
  const f = (s - g.s[lo]) / (g.s[hi] - g.s[lo] || 1);
  return g.t[lo] + (g.t[hi] - g.t[lo]) * f;
}

// ---------------------------------------------------------------- 物理步進（固定 120 Hz）
const STEP = 1 / 120;
// ?bot：自動駕駛，給截圖與調整手感用（照建議速度開、看前方一點轉向）
const BOT = new URLSearchParams(location.search).has('bot');
let botHits = 0;
let lastHitSound = 0; // 碰撞音效冷卻：接觸期間每一步都會回報撞擊
function botInput() {
  const i = car.pos.i, N = track.N;
  const j = (i + Math.round((8 + car.v * 0.45) / track.ds)) % N;
  let err = Math.atan2(track.px[j] - car.x, track.pz[j] - car.z) - car.h;
  err = Math.atan2(Math.sin(err), Math.cos(err));
  const ahead = (i + Math.round((car.v * 0.5) / track.ds)) % N;
  return { steer: Math.max(-1, Math.min(1, -err * 2.5)), brake: car.v > track.vTarget[ahead] + 1 };
}
function step(dt: number) {
  const inp = BOT ? botInput() : input.read();
  cedarTraining?.observe(field.rules,opts.assist,timeKind);cedarTtConditions.observe(field.rules,opts.assist,timeKind);
  const prevS = car.pos.s;
  // DRS：計時賽在 DRS 區隨時可開；正賽要在偵測點落後前車 1 秒內
  const zone = field.drsZoneAt(car.pos.s);
  if (zone < 0) { car.drs = false; car.ovt = false; }
  car.aeroZone = zone >= 0; // 2026：直線模式區段
  if (BOT) { drsPress = true; if (raceKind === 'gp' && (field.me.wear > 0.7 || (field.wet > 0.35 && field.me.compound !== RAIN)) && !field.me.pitReq && !field.me.pit && field.laps - field.me.laps >= 1) pitPress = true; if (raceKind === 'gp' && new URLSearchParams(location.search).has('pittest') && field.me.laps === 1 && !field.me.pits && !field.me.pit && !field.me.pitReq) pitPress = true; } // 測試用的駕駛：能開就開 DRS、胎磨太多就進站
  if (drsPress) {
    drsPress = false;
    if (raceKind === 'tt' && zone >= 0) { if (car.r26) { if (car.energy > 0.1) car.ovt = true; } else car.drs = true; }
    else if (raceKind === 'gp') field.playerDrs();
  }
  if (pitPress) {
    pitPress = false;
    if (raceKind === 'gp' && !field.me.pit) {
      if (field.playerPit()) { toast('🔧 Box, box！經過進站口就進維修區', ''); radio.say('box', 'Box, box！這圈進站，選好要換的胎', 8); }
      else toast('取消進站', '');
    }
  }
  // 在維修區裡：自動駕駛（限速、停進停車格、換胎、放行），位置由 field.update 推進
  const inPit = raceKind === 'gp' && !!field.me.pit;
  let impact = inPit ? 0 : car.update(dt, track, inp.steer, inp.brake);
  if (typeof horizonSession !== 'undefined' && horizonSession) { stepHorizonWeekend(dt, prevS); return; }
  if (typeof gpChallenge !== 'undefined' && gpChallenge.active) {
    impact = Math.max(impact, field.update(dt, true));
    for (const ev of field.events.splice(0)) gpEvent(ev);
    const wasComplete = !!gpChallenge.result;
    const result = gpChallenge.update(field, prevS, lapValid, impact);
    lapTime += dt;
    gpChallengeUi?.render(gpChallenge, gpChallenge.progress(field));
    if (result && !wasComplete) {
      if(gpChallenge.definition!.id.startsWith('daily-')) expeditionDaily.result(gpChallenge.definition!,result);
      else challengeRecords.record(challengeRecordKey(trackStamp(track), gpChallenge.definition!.id), result);
      horizonCity?.refreshRewards();
      gpChallengeUi?.refresh(); state = 'paused'; pausedFrom = 'race'; sound.engine(0, 0, false);
    } else if (!result) sound.engine(.25 + Math.min(1, car.v / 80) * .65, inp.brake ? .15 : .8, true);
    return;
  }
  if (practiceRun?.active) {
    if (!practiceRun.running) return;
    const result = practiceRun.update(dt, car.pos.s, car.v, lapValid);
    lapTime = practiceRun.status.elapsed;
    practiceRewind.capture(dt, () => ({ car: car.snapshot(), practice: practiceRun!.snapshot(), lapTime, lapValid }));
    updatePracticeRewindUi();
    if (practiceUi) {
      practiceUi.hud.hidden = false;
      practiceUi.text.textContent = result ? `${result.valid ? '完成' : '無效練習'} ${result.time.toFixed(3)} 秒・出彎 ${result.exitSpeed.toFixed(1)} km/h${result.timeMet === null ? '' : `・時間目標${result.timeMet ? '達成' : '未達'}`}${result.exitMet === null ? '' : `・速度目標${result.exitMet ? '達成' : '未達'}`}；不記正式成績` : practiceRun.status.approach ? '獨立練習：前往區段起點，尚未開始計時' : `獨立練習 ${practiceRun.status.elapsed.toFixed(2)} 秒・剩 ${Math.ceil(practiceRun.status.remaining)} m`;
      practiceUi.hud.dataset.complete = String(!!result);
    }
    if (result) { cedarTraining?.finish(result,cedarTrainingContext());cedarTrainingUi?.render();practiceRewind.clear(); updatePracticeRewindUi(); state = 'paused'; pausedFrom = 'race'; sound.engine(0, 0, false); }
    else sound.engine(.25 + Math.min(1, car.v / 80) * .65, inp.brake ? .15 : .8, true);
    return;
  }
  let carImpact = 0;
  let gpLapTime: number | null = null, gpLapStarted = false;
  if (raceKind === 'gp') {
    carImpact = field.update(dt, true); // 撞到別台賽車的力道
    observePitCalibration();
    impact = Math.max(impact, carImpact);
    if (impact > 22 && car.v < 3) field.incident(); // 玩家重撞、車停住了也可能出安全車
    if (SC_AT != null && field.raceTime >= SC_AT) field.incident(true); // 測試：&scat=秒數 強制出安全車
    for (const ev of field.events.splice(0)) gpEvent(ev);
    const me = field.racers.find((r) => r.isPlayer)!;
    const previousLaps = me.laps, previousLapStart = me.lapStart;
    // GP與下方本地圈速共用依序分段狀態；未跑完整圈不可先由field判定完賽。
    field.playerLap(prevS, lapValid, sectorIdx === 2);
    racingTools?.observeRace(field, lapValid);
    gpLapStarted = previousLaps === 0 && me.laps === 1;
    if (previousLaps >= 1 && me.laps > previousLaps) {
      gpLapTime = field.raceTime - previousLapStart;
      if(typeof auroraStrategy!=='undefined')auroraStrategy.observe({trackId:CIRCUIT?.id??'taipei',trackStamp:trackStamp(track),rules:field.rules,laps:field.laps},{lap:previousLaps,seconds:gpLapTime,compound:AURORA_COMPOUNDS[me.compound]??'medium',pits:me.pits});
    }
    if (me.finish != null && state === 'race') {
      // 完賽會先離開 step，最後一圈仍必須保存；不改既有模擬／亂數順序。
      const t = gpLapTime ?? lapTime + dt;
      recordSessionLap(t);
      lastLap = t;
      if (lapValid && officialLapTime(t) && (save.gpBest == null || t < save.gpBest)) save.gpBest = t;
      writeSave();
      saveSeasonCheckpoint();
      if (BOT) { if (!new URLSearchParams(location.search).has('podium')) showResults(); else startPodium(); }
      else void completeGpResults();
      return;
    }
  }
  if (impact && performance.now() - lastHitSound > 250) { sound.hit(impact, carImpact >= impact * 0.9 ? 'car' : 'wall'); lastHitSound = performance.now(); botHits++; }
  sound.scrape(car.touch && car.v > 8 && !inPit ? Math.min(1, car.v / 60) : 0);
  lapTime += dt;
  if (raceKind === 'tt' && !qualiRun) racingTools?.sampleTt({ time: lapTime, s: car.pos.s, speed: car.v, brake: inp.brake, valid: lapValid });
  if(!BOT&&raceKind==='tt'&&!qualiRun)meridianTelemetry.sample({time:lapTime,s:car.pos.s,x:car.x,z:car.z,h:car.h,speed:car.v,throttle:inp.brake?0:1,brake:inp.brake,steer:inp.steer,wheelSteer:car.steer,valid:lapValid});
  if (qualiRun) {
    qualiAttemptTime += dt;
    if (qualiAttemptTime >= 150) { lapValid = false; recordSessionLap(lapTime); finishQualifyingAttempt(null); return; }
  }

  const s = car.pos.s, L = track.length;
  if (sectorIdx < 2 && prevS < bounds[sectorIdx] && s >= bounds[sectorIdx] && s - prevS < 30) {
    sectorDone(sectorIdx, lapTime - sectorStart);
    sectorStart = lapTime;
    sectorIdx++;
  }
  if (prevS > L - 40 && s < 40) {
    if (raceKind === 'gp') {
      if (gpLapTime != null) { lapTime = gpLapTime; completeLap(); saveSeasonCheckpoint(); }
      else if (gpLapStarted) startLap();
      else { sectorIdx = 0; sectorStart = lapTime; lapSectors = [null, null, null]; } // 未完整過線不重啟圈時計或洗掉無效標記。
    } else if (sectorIdx === 2) completeLap();
    else if (qualiRun && qualifyingAttempts.limit > 1 && qualiAttemptTime >= 20) { lapValid = false; recordSessionLap(lapTime); finishQualifyingAttempt(null); return; }
    else startLap(); // 未完整跑圈不可記成有效成績
  }

  recAcc += dt;
  if (recAcc >= 0.05 && lapTime > (rec.t[rec.t.length - 1] ?? -1)) {
    recAcc -= 0.05;
    appendGhostPoint(rec, { t: +lapTime.toFixed(3), s: +s.toFixed(2), x: +car.x.toFixed(2), z: +car.z.toFixed(2), h: +car.h.toFixed(3) });
  }

  // 反方向：車頭跟賽道方向相反太久就自動扶正
  const i = car.pos.i;
  const dot = Math.sin(car.h) * track.tx[i] + Math.cos(car.h) * track.tz[i];
  wrongWay = dot < -0.3 ? wrongWay + dt : 0;
  if (wrongWay > 2.5) { car.placeAt(track, i); wrongWay = 0; lapValid = false; }

  updateBrakingAssist();
  warnText = '';
  if (wrongWay > 0.4) warnText = '反方向！';
  else if (opts.assist && !inp.brake && !(raceKind === 'gp' && field.me.pit)) {
    const ahead = (i + Math.round((car.v * 0.7) / track.ds)) % track.N;
    if (car.v > brakingAssist.targets[ahead] + 5) warnText = '煞車！';
  }

  // 這一步裡比賽結束了（排位賽跑完一圈會切到成績表）：別再把引擎聲打開，不然之後不再步進，聲音就一直卡著
  if (state !== 'race') return;
  const gear = gearOf(car.v);
  sound.setEngine('f1');
  // 進站：停在格子裡是怠速（以前照 0 速的檔位算成 0.3 轉速＋全油門，像在格子裡空催）；
  // 維修區限速中按了限速器，轉速固定在一個值、引擎一頓一頓的（限速器斷火）
  const mp = raceKind === 'gp' ? field.me.pit : null;
  if (mp?.ph === 'box') sound.engine(0.12, 0.15, true);
  else if (mp && (mp.ph === 'in' || mp.sd < PIT.LIM_OUT)) { sound.engine(0.42, 0.55, true); sound.limiter(); }
  else sound.engine(gear.rpm, inp.brake ? 0.15 : 1, true);
  raceAudio(dt);
}

/** 正賽：其他賽車的引擎聲（最近的幾台，在維修區裡的也聽得到）、看台觀眾、雨 */
let raceAudioAcc = 0;
function raceAudio(dt: number) {
  if (!sound.started) return;
  raceAudioAcc += dt;
  if (raceAudioAcc < 1 / 30) return;
  raceAudioAcc = 0;
  const cars: Heard[] = [];
  if (raceKind === 'gp') for (const r of field.racers) {
    if (r.isPlayer) continue;
    const c = r.car, d = Math.hypot(c.x - car.x, c.z - car.z);
    if (d > 300) continue;
    const still = c.v < 1; // 停著（起跑格、進站停車格）：引擎怠速
    cars.push({ key: r.name, voice: 'f1', x: c.x, z: c.z, vx: Math.sin(c.h) * c.v, vz: Math.cos(c.h) * c.v, rpm: still ? 0.12 : gearOf(c.v).rpm, load: still ? 0.15 : c.v > 5 ? 0.9 : 0.3, d });
  }
  cars.sort((a, b) => a.d - b.d);
  sound.otherEngines(cars, car.x, car.z, Math.sin(car.h) * car.v, Math.cos(car.h) * car.v, car.h);
  // 觀眾：在看台附近才大聲；歡呼（起跑、超車、完賽）時整個拉高；雨賽時有雨聲
  // 風：預兆期（強度 0 → 0.3，天色變暗的那段）慢慢起風，下雨之後風小一點、雨聲接手；強度 0 的晴天沒有風
  const rl = raceKind === 'gp' ? weather.rain01 : 0;
  sound.ambience({ crowd: circuitEnv ? Math.max(0.2, circuitEnv.crowd.near(car.x, car.z)) : 0, excite: circuitEnv?.crowd.excite ?? 0, city: circuitEnv ? 0 : 0.5, rain: Math.max(0, (rl - 0.3) / 0.7), wind: rl < 0.3 ? rl / 0.3 : 1 - 0.5 * Math.min(1, (rl - 0.3) / 0.7) }); // 雨聲跟畫面的雨一起：預兆期（強度 < 0.3）還沒有聲音
}

const GEARS = [0, 17, 28, 38, 48, 57, 66, 75];
function gearOf(v: number) {
  let g = 0;
  while (g < GEARS.length - 1 && v >= GEARS[g + 1]) g++;
  const lo = GEARS[g], hi = g === GEARS.length - 1 ? VMAX : GEARS[g + 1];
  return { n: g + 1, rpm: 0.3 + 0.7 * Math.min(1, (v - lo) / (hi - lo)) };
}

// ---------------------------------------------------------------- 畫面
let camSnap = true;
let pitCam = 0; // 進站停車時的換胎鏡頭 0~1（慢慢轉過去、出站時慢慢轉回來）
// ?cam=x,y,z,看向x,y,z：固定鏡頭（截圖檢查街景用）
const CAM = new URLSearchParams(location.search).get('cam')?.split(',').map(Number) ?? null;
const VIEW_FRONT = new URLSearchParams(location.search).get('view') === 'front';
// ---------------------------------------------------------------- 大地圖與導航
// 🗺（電腦 M）開全螢幕地圖，點一下或選地標＝目的地；路上一排箭頭指路，偏離太多自動重新規劃
const navArrows = new NavArrows(scene);
const cityGuidance = new CityGuidance();
function showCityGuidance(path: [number, number][] | null, ys: number[] | null, owner: string, name: string, elementId = 'nav-hud') {
  const el = $(elementId), guidance = cityGuidance.update(path, ys, owner, fcar.x, fcar.z, fcar.y - ROAD_Y, groundH);
  if (!guidance) { el.style.display = 'none'; return; }
  el.style.display = '';
  el.textContent = `🧭 ${name} · ${guidance.distance}\n${guidance.instruction} · ${guidance.layer}`;
  if (guidance.cue && save.opts['city-nav-sound'] === true && state === 'free') sound.beep(guidance.cue === 'left' ? 620 : guidance.cue === 'right' ? 820 : 460, 0.08);
}
type NavigationTarget={x:number;z:number;y:number;nm:string;path:[number,number][]|null;ys:number[]|null;t:number};
let nav:NavigationTarget|null=null;
let mapOpen = false;
function setNav(x: number, z: number, nm?: string) {
  if (streetRacing() || taxiOn()) { closeMap(); toast('目前跟隨街賽／載客路線；結束任務後即可設定其他目的地', ''); return; }
  if (!nm) {
    let best = '地圖上的點', bd = 80;
    for (const l of landmarks) { const d = Math.hypot(l.x - x, l.z - z); if (d < bd) { bd = d; best = l.nm; } }
    nm = best;
  }
  // 目的地吸附到最近的主要道路（跟計程車的上下車點同一個做法，taxi.ts）：地標給的是中心點，
  // 台北 101、市府、中正紀念堂這些大地標的中心 25 m 內根本沒有路，以前永遠到不了「抵達」，箭頭一直掛著
  const snapped = router?.route(x, z, x, z);
  const snap = snapped?.path[0];
  if (snap) { x = snap[0]; z = snap[1]; }
  nav = { x, z, y: (snapped?.ys[0] ?? 0) + ROAD_Y, nm, path: null, ys: null, t: 99 };
  closeMap();
  toast(`🧭 導航到 ${nm}`, '');
}
function updateNav(dt: number) {
  if(expeditionOwned()){const owner=cedarDriving(),route=owner?.navInfo()??asterGames?.navInfo()??expeditionSocial?.navInfo()??expeditionDuty?.navInfo()??frontierRally?.navInfo();navArrows.update(route?.path??null,fcar.x,fcar.z,performance.now()/1000,route?.ys);const guidance=dawnTaskGuidance(route,owner?.mode??'task');showCityGuidance(guidance.path,guidance.ys,guidance.owner,guidance.label);$('taxi-guidance').style.display='none';return;}
  $('taxi-guidance').style.display = 'none';
  if (summitCityRace?.active) { const route = summitCityRace.navInfo(); navArrows.update(route?.path ?? null, fcar.x, fcar.z, performance.now() / 1000, route?.ys); cityGuidance.clear(); $('nav-hud').style.display = 'none'; return; }
  if (typeof summitDuty !== 'undefined' && summitDuty?.active) { const route = summitDuty.navInfo(); navArrows.update(route?.path ?? null, fcar.x, fcar.z, performance.now() / 1000, route?.ys); cityGuidance.clear(); $('nav-hud').style.display = 'none'; return; }
  if (nexusWorkshop?.ownsDriving) {
    const route = nexusWorkshop.navInfo();
    navArrows.update(route?.path ?? null, fcar.x, fcar.z, performance.now() / 1000, route?.ys);
    cityGuidance.clear(); $('nav-hud').style.display = 'none'; return;
  }
  if (streetRacing() && sr?.active) {
    navArrows.update(sr.active.path, fcar.x, fcar.z, performance.now() / 1000);
    cityGuidance.clear(); $('nav-hud').style.display = 'none'; return;
  }
  if (taxiOn() && taxi?.target) {
    navArrows.update(taxi.route, fcar.x, fcar.z, performance.now() / 1000, taxi.routeYs);
    $('nav-hud').style.display = 'none';
    showCityGuidance(taxi.route, taxi.routeYs, `taxi:${taxi.phase}:${taxi.target.x}:${taxi.target.z}:${taxi.target.y}`, taxi.phase === 'seek' ? `接客：${taxi.target.nm}` : taxi.target.nm, 'taxi-guidance'); return;
  }
  if (!nav || !router) {
    cityGuidance.clear();
    $('nav-hud').style.display = 'none';
    // 開計程車（沒有另外點導航）：路上的箭頭照乘客／目的地的路線走（以前只畫在小地圖上，要一直低頭看）
    if (taxiOn() && taxi?.route) navArrows.update(taxi.route, fcar.x, fcar.z, performance.now() / 1000, taxi.routeYs);
    else navArrows.update(null, 0, 0, 0);
    return;
  }
  nav.t += dt;
  const d = Math.hypot(nav.x - fcar.x, nav.z - fcar.z);
  // 偏離路線 25 m 以上、或每 6 秒，重新規劃
  const off = nav.path ? routeDeviation(nav.path, fcar.x, fcar.z, nav.ys, fcar.y) : 0;
  if (nav.t > 6 || off > 25) { nav.t = 0; const r = router.routeWithPreference ? router.routeWithPreference(router.navigationPreference, fcar.x, fcar.z, nav.x, nav.z, fcar.y, nav.y - ROAD_Y) : router.route(fcar.x, fcar.z, nav.x, nav.z, fcar.y, nav.y - ROAD_Y); nav.path = r?.path ?? null; nav.ys = r?.ys ?? null; } // 起訖都使用已確認的路層
  const len = nav.path ? routeRemaining(nav.path, fcar.x, fcar.z, nav.ys, fcar.y) : d;
  // 抵達：離目的地（已吸附到路上）25 m 內，或剛規劃的路線只剩 30 m 內（車子停在路口另一側也算到了）
  if (sameRoadLevel(fcar, nav) && (d < 25 || (nav.path && len < 30 && d < 60))) { toast(`🏁 抵達 ${nav.nm}`, 'purple'); nav = null; cityGuidance.clear(); navArrows.update(null, 0, 0, 0); $('nav-hud').style.display = 'none'; return; }
  navArrows.update(nav.path, fcar.x, fcar.z, performance.now() / 1000, nav.ys);
  showCityGuidance(nav.path, nav.ys, `map:${nav.x}:${nav.z}:${nav.y}`, nav.nm);
}
function openMap() {
  input.release();
  if (!bigmap || state !== 'free') return;
  mapOpen = true;
  $('map-page').classList.remove('hidden');
  bigmap.setZoom(bigmap.zoom);
  bigmap.focus(fcar.x, fcar.z);
  bigmap.visited = new Set(playerProgress.visited);
}
function closeMap() { mapOpen = false; $('map-page').classList.add('hidden'); }
function buildMapShortcuts() {
  const box = $('map-marks');
  const want = ['台北101', '臺北市政府', '國父紀念館', '臺北大巨蛋', '臺北小巨蛋', '臺北國際會議中心', '捷運象山站', '臺北市議會'];
  // 往西擴的地標：有些不在地標清單裡（太小、或名字太長），直接給座標
  const west: [string, number, number][] = [['中正紀念堂', -4063, 311], ['總統府', -5045, -276], ['台北車站', -4527, -1130], ['西門町', -5560, -470], ['北門', -5121, -1131]];
  const addBtn = (label: string, x: number, z: number, nm: string) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', () => setNav(x, z, nm));
    box.appendChild(b);
  };
  for (const nm of want) {
    const l = landmarks.find((m) => m.nm === nm);
    if (l) addBtn(nm.replace(/^臺北/, ''), l.x, l.z, l.nm);
  }
  for (const [nm, x, z] of west) addBtn(nm, x, z, nm);
  if (bigmap) bigmap.areas = west;
}
$('btn-map').addEventListener('click', openMap);
$('map-close').addEventListener('click', closeMap);
$('map-in').addEventListener('click', () => bigmap?.setZoom(bigmap.zoom * 1.6));
$('map-out').addEventListener('click', () => bigmap?.setZoom(bigmap.zoom / 1.6));
$('map-all').addEventListener('click', () => bigmap?.showAll());
$('map-clear').addEventListener('click', () => { nav = null; closeMap(); });
addEventListener('keydown', (e) => { if (gameShortcut(e) && e.code === 'KeyM' && !e.repeat) { if (mapOpen) closeMap(); else openMap(); } });

// 鏡頭：車後追蹤／車內（📷 按鈕、電腦 C）；車內時藏起車身，畫面疊上儀表板與雨刷（cockpit.ts）
let camView: 'chase' | 'cockpit' = new URLSearchParams(location.search).get('view') === 'cockpit' ? 'cockpit' : 'chase';
const cockpit = new Cockpit($<HTMLCanvasElement>('cockpit'));
const damage = new Damage(scene); // 車損（damage.ts）：自由駕駛、計程車、街頭比賽都算
damage.restore(save.damage ?? {});
damage.useVehicle(chosen.id);
// 成就與統計（achievements.ts）
const stats: Stats = { ...emptyStats(), ...save.stats };
save.stats = stats;
save.ach ??= [];
const playerProgress = save.progress ??= newPlayerProgress();
let passportWasMap = false;
function renderPassport() {
  horizonCity?.renderThemes();
  const summary = explorationSummary(playerProgress, landmarks);
  $('passport-summary').textContent = `已造訪 ${summary.count} / ${summary.total} 個地標${summary.total ? `（${Math.round(summary.count / summary.total * 100)}%）` : ''}。請在地面接近地標，高架經過不計入。`;
  $('passport-regions').replaceChildren();
  for (const [name, region] of summary.regions) { const span = document.createElement('span'); span.textContent = `${name} ${region.visited}/${region.total}`; $('passport-regions').appendChild(span); }
  const seen = new Set(playerProgress.visited), filter = $<HTMLSelectElement>('passport-filter').value;
  const list = $('passport-list'); list.replaceChildren();
  for (const l of [...landmarks].sort((a, b) => a.nm.localeCompare(b.nm, 'zh-Hant'))) {
    const done = seen.has(landmarkId(l));
    if (filter === 'visited' && !done || filter === 'unvisited' && done) continue;
    const button = document.createElement('button'), name = document.createElement('b'), detail = document.createElement('small');
    name.textContent = `${done ? '✓' : '○'} ${l.nm}`; detail.textContent = `${explorationRegion(l)} · ${done ? '已造訪' : '尚未造訪'} · 導航前往`;
    button.type = 'button'; button.append(name, detail);
    button.addEventListener('click', async () => {
      if (taxiOn() || streetRacing() || police?.active) { toast('先完成或放棄目前任務，再設定探索導航', ''); return; }
      if (!await ensureStreetSystems()) return;
      if(!await userStart())return false;
      if (state !== 'free') { saveSeasonCheckpoint(); abandonTaxi(); mode = 'free'; field.hide(); hideMenu(); beginFree(); }
      closePassport(); closeMap(); setNav(l.x, l.z, l.nm);
    });
    list.appendChild(button);
  }
  if (!list.childElementCount) { const p = document.createElement('p'); p.textContent = summary.total ? '沒有符合篩選的地標。' : '城市地標尚未載入。'; list.appendChild(p); }
}
async function openPassport() {
  input.release();
  if (CIRCUIT) { location.search = '?passport=1'; return; }
  if(!await dawnCityScene.request())return;
  passportWasMap = mapOpen; if (state === 'free') mapOpen = true;
  renderPassport(); $('passport-page').classList.remove('hidden');
}
function closePassport() { horizonCity?.invalidate(); $('passport-page').classList.add('hidden'); if (state === 'free') mapOpen = passportWasMap; }
$('btn-passport').addEventListener('click', () => void openPassport());
$('map-passport').addEventListener('click', () => void openPassport());
$('passport-close').addEventListener('click', closePassport);
$('passport-filter').addEventListener('change', renderPassport);
function updatePinnedTargets() {
  const targets = pinnedTargets(playerProgress, stats, save.ach ?? []), body = $('pinned-targets-body');
  body.replaceChildren(); $('pinned-targets').classList.toggle('hidden', !targets.length);
  for (const t of targets) { const p = document.createElement('p'); p.textContent = `${t.done ? '✓' : t.icon} ${t.name}　${t.done ? '已完成' : `${t.progress}（${Math.round(t.fraction * 100)}%）`}`; body.appendChild(p); }
}
function renderProfileTools() {
  const box = $('profile-tools'); box.replaceChildren();
  const h = document.createElement('h3'); h.textContent = '車手稱號';
  const select = document.createElement('select'); select.setAttribute('aria-label', '裝備車手稱號');
  for (const title of TITLES) {
    const option = document.createElement('option'); option.value = title.id; option.disabled = !title.unlocked(playerProgress, save.ach ?? []);
    option.textContent = `${title.label}${option.disabled ? `（${title.requirement}）` : ''}`; select.appendChild(option);
  }
  select.value = TITLES.find((t) => t.id === playerProgress.title && t.unlocked(playerProgress, save.ach ?? []))?.id ?? 'rookie';
  select.addEventListener('change', () => { playerProgress.title = select.value; writeSave(); $('player-title').textContent = equippedTitle(playerProgress, save.ach ?? []); });
  const p = document.createElement('p'); p.className = 'sub'; p.textContent = '完成探索與成就可解鎖稱號；所有車款仍免費。到成就頁可置頂最多 3 個目標。'; box.append(h, select, p);
  $('player-title').textContent = equippedTitle(playerProgress, save.ach ?? []);
}
let statAcc = 0, statSave = 0, lastKnocked = -1;
function tickStats(dt: number) {
  if(expeditionOwned()) return;
  if (typeof summitDuty !== 'undefined' && summitDuty?.active) return;
  if (nexusWorkshop?.ownsDriving) return;
  if (nexusCoop?.active || nexusCoop?.busy || summitCityRace?.active || summitCityRace?.busy) return;
  if (practiceRun?.active || (typeof horizonSession !== 'undefined' && horizonSession) || (typeof gpChallenge !== 'undefined' && gpChallenge.active)) return;
  if (state !== 'free' && state !== 'race') return;
  const v = mapOpen ? 0 : Math.abs(veh().v); // 地圖暫停車輛，不能沿用開圖前的速度增加里程。
  stats.dist += v * dt;
  if (weather.night) stats.nightDist += v * dt;
  stats.topSpeed = Math.max(stats.topSpeed, v * 3.6);
  stats.playTime += dt; // 遊玩時間包含駕駛狀態看地圖；paused／menu 已在上方排除。
  const kn = breakables?.knocked ?? 0;
  if (lastKnocked >= 0 && kn > lastKnocked) stats.knocked += kn - lastKnocked;
  lastKnocked = kn;
  statAcc += dt; statSave += dt;
  if (statAcc > 1) {
    statAcc = 0;
    if (checkAchievements()) statSave = 99;
    updatePinnedTargets();
  }
  if (statSave > 5) { statSave = 0; save.damage = damage.snapshot(); saveSeasonCheckpoint(false); requestSave(); }
}
/** 有新達成的成就就解鎖、提示；回傳有沒有解鎖 */
function checkAchievements(): boolean {
  let any = false;
  for (const a of newlyUnlocked(stats, save.ach!)) {
    save.ach!.push(a.id);
    // 解鎖給獎金（直接進錢包；不算進「累積賺到」，不然「小有積蓄」會被成就獎金自己推上去）
    setMoney(money() + a.prize, `成就：${a.name}`);
    toast(`🏆 成就解鎖：${a.icon} ${a.name}　💰 +NT$ ${a.prize.toLocaleString()}`, 'purple');
    sound.beep(1180, 0.3);
    any = true;
  }
  return any;
}
initLeaderboard(toast, fmt);
setOnSaveFail(() => toast('⚠️ 存檔寫不進去（瀏覽器儲存空間滿了或被封鎖），這次的紀錄可能不會保留', 'bad'));
if (trackCleared) setTimeout(() => toast('這條賽道更新過，舊的最快圈與影子車已清除', ''), 1500);
$('btn-ach').addEventListener('click', () => {
  $('ach-body').innerHTML = renderAchPage(stats, save.ach ?? [], playerProgress.pinned);
  $('ach-page').classList.remove('hidden');
});
$('ach-close').addEventListener('click', () => $('ach-page').classList.add('hidden'));
$('ach-body').addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>('button[data-ach]');
  if (!button?.dataset.ach) return;
  if (!togglePinned(playerProgress, button.dataset.ach)) { toast('最多置頂 3 個目標，請先取消一個', ''); return; }
  writeSave(); updatePinnedTargets(); $('ach-body').innerHTML = renderAchPage(stats, save.ach ?? [], playerProgress.pinned);
});
if (new URLSearchParams(location.search).get('dmg')) damage.value = +new URLSearchParams(location.search).get('dmg')!; // 測試：&dmg=0.8
// 駕駛的眼睛在車上的位置（本地座標：x 往左、y 往上、z 往前；台灣駕駛座在左邊）
const EYE: Record<string, [number, number, number]> = { sedan: [0.38, 1.2, 0.15], taxi: [0.38, 1.2, 0.15], police: [0.38, 1.2, 0.15], muscle: [0.4, 1.12, -0.1], super: [0.38, 0.98, -0.25], pickup: [0.4, 1.66, 1.5], f1: [0, 0.98, -0.05] };
function toggleCam() { camView = camView === 'chase' ? 'cockpit' : 'chase'; camSnap = true; }
$('btn-cam').addEventListener('click', toggleCam);
addEventListener('keydown', (e) => { if (gameShortcut(e) && e.code === 'KeyC' && !e.repeat && (state === 'free' || state === 'race' || state === 'countdown')) toggleCam(); });
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
let camH = 0;

// 選單背景的運鏡：四個鏡位輪流（每個 10 秒），都在起點與 101 附近（開場就載好的區塊）
// ?menucam=2 固定在第 2 個鏡位（截圖用）；?nomenucam 關掉
const MENU_CAM_OFF = new URLSearchParams(location.search).has('nomenucam');
const MENU_CAM_FIX = new URLSearchParams(location.search).get('menucam');
const SHOT_LEN = 10;
let menuT = 0;
function menuCamera(dt: number) {
  menuT += dt;
  const shot = MENU_CAM_FIX != null ? +MENU_CAM_FIX : Math.floor(menuT / SHOT_LEN) % 4, u = (menuT % SHOT_LEN) / SHOT_LEN;
  const N = track.N, T = circuitEnv ? { x: circuitEnv.center.x, z: circuitEnv.center.z } : TOWER_101;
  const big = circuitEnv ? circuitEnv.extent : 0; // 各國賽道：繞整條賽道拍（沒有 101）
  // 賽道上第 i 點（可以是小數）
  const at = (i: number) => { const k = ((Math.floor(i) % N) + N) % N, j = (k + 1) % N, f = i - Math.floor(i); return [track.px[k] + (track.px[j] - track.px[k]) * f, track.pz[k] + (track.pz[j] - track.pz[k]) * f]; };
  const ds = Math.hypot(track.px[1] - track.px[0], track.pz[1] - track.pz[0]) || 2; // 取樣間距
  let fov = 50;
  if (shot === 0) {
    // 沿著賽道低空往前推，看向前方
    const i = (8 + u * 16 * SHOT_LEN) / ds, [x, z] = at(i), [lx, lz] = at(i + 40 / ds);
    camera.position.set(x, 1.8 + heightAt(track, i * ds), z);
    camera.lookAt(lx, 2.4 + heightAt(track, (i + 40 / ds) * ds), lz);
    fov = 58;
  } else if (shot === 1) {
    // 環繞 101：高空慢慢繞
    const a = 2.2 + u * 0.55, R = big ? big * 0.6 : 560;
    camera.position.set(T.x + Math.cos(a) * R, big ? big * 0.28 + track.py[0] : 150, T.z + Math.sin(a) * R);
    camera.lookAt(T.x, big ? 0 : 170, T.z);
    fov = 46;
  } else if (shot === 2) {
    // 101 從低空斜看：一邊慢慢升高、一邊繞一點（仰角不要太大，會看到天空球頂）
    if (big) {
      // 主看台、維修區那段直線：從賽道外側斜看起跑線
      const i0 = 0, a = 0.6 + u * 0.5;
      camera.position.set(track.px[i0] + Math.cos(a) * 90, 22 + track.py[i0], track.pz[i0] + Math.sin(a) * 90);
      camera.lookAt(track.px[i0], 2 + track.py[i0], track.pz[i0]);
    } else {
      const a = 4.0 + u * 0.3, R = 680;
      camera.position.set(T.x + Math.cos(a) * R, 30 + u * 40, T.z + Math.sin(a) * R);
      camera.lookAt(T.x, 210, T.z);
    }
    fov = 48;
  } else {
    // 沿賽道高空飛越，看前方的路
    const i = (N * 0.5 + u * 30 * SHOT_LEN / ds), [x, z] = at(i), [lx, lz] = at(i + 320 / ds);
    camera.position.set(x, 120 + heightAt(track, i * ds), z);
    camera.lookAt(lx, 10 + heightAt(track, (i + 320 / ds) * ds), lz);
    fov = 55;
  }
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  camSnap = true; // 離開選單時鏡頭直接跳回車後
}
/** 提示與線色讀同一份純視覺曲線，不改 BOT 的 track.vTarget。 */
function updateBrakingAssist(reset = false) {
  if (reset) brakingAssist.reset();
  const active = mode === 'race' && raceKind === 'gp' && !qualiRun && opts.assist && state !== 'replay';
  if (brakingAssist.update(active ? car.gripMul : 1, field.raceTime, active) || reset) world.updateAssist(brakingAssist.targets);
}
function updateVisuals(dt: number, visualDt: number | null = dt) {
  updateBrakingAssist();
  // 車子
  // 街道賽、街頭比賽都開 F1；平常自由駕駛、計程車開選單選的車
  const f1Look = mode === 'race' || streetUsesF1();
  const visualVehicle = streetVehicle();
  const pv = pcar(), vc = veh(), model = f1Look ? carModel : pv.model;
  // 事件來源保持每次callback：維修聲、水花、列車停站、倒木恢復與自由模式提示不可跟著繪圖略過。
  if (mode === 'race' && raceKind === 'gp') {
    field.render(dt);
    for (const p of field.pitlane?.sounds ?? []) sound.pitSound(p.kind, p.x, p.z, car.x, car.z);
  }
  const cityVisible = !dawnIsolation.active;
  if (cityVisible) {
    trains?.update(dt);
    if (peds) { peds.raining = weather.raining; peds.rain01 = weather.rain01; }
    if (rainfx) { rainfx.update(dt, mode === 'free' ? weather.rain01 : 0, fcar); if (rainfx.splash) sound.splash(rainfx.splash); }
    breakables?.update(dt, vc.x, vc.z);
  }
  if (state === 'race' && raceKind === 'tt' && !practiceRun?.active && !horizonSession) ghostShareUi?.update(car.pos.s, car.v, lapTime);
  if (state === 'free') updateFreeHud(dt);
  if (visualDt === null) return;
  dt = visualDt;
  nexusWorkshop?.refreshHud();
  carModel.root.visible = f1Look && !summitDuty?.active && !expeditionOwned();
  for (const p of playerCars.values()) p.model.root.visible = !f1Look && p === pv && !summitDuty?.active && !expeditionOwned();
  if (pv.taxiSign) pv.taxiSign.visible = taxiOn(); // 開別台車載客：車頂加 TAXI 燈箱
  pv.tick(performance.now() / 1000);
  world.race.visible = mode === 'race' || !!CIRCUIT; // 各國賽道：選單時也看得到賽道
  if (traffic) {
    traffic.visible = mode === 'free' && !expeditionOwned() && !nexusWorkshop?.ownsDriving && !nexusCoop?.active && !nexusCoop?.busy && !summitCityRace?.active && !summitCityRace?.busy && !(typeof summitDuty !== 'undefined' && (summitDuty?.active || summitDuty?.busy));
    if (mode === 'free' && cityVisible) traffic.render(dt);
  }
  // 安全車：在領先者前面 35 m 帶隊，車頂黃燈閃
  const scOn = mode === 'race' && raceKind === 'gp' && field.sc.phase !== 'off' && (state === 'race' || state === 'paused');
  scCar.model.root.visible = scOn;
  if (scOn) {
    const i = Math.floor(field.sc.s / track.ds) % track.N;
    scCar.model.root.position.set(track.px[i], track.py[i], track.pz[i]);
    scCar.model.root.rotation.set(-Math.atan(track.grade[i]), Math.atan2(track.tx[i], track.tz[i]), 0, 'YXZ');
    const on = Math.floor(performance.now() / 250) % 2 === 0;
    scLights[0].color.set(on ? '#ffb000' : '#3a2600');
    scLights[1].color.set(on ? '#3a2600' : '#ffb000');
  }
  if (sr && mode === 'free' && cityVisible) sr.render(dt);
  if (police && cityVisible) { if (mode === 'free') police.render(dt, performance.now() / 1000); else police.hide(); }
  // 街道賽封路：挑戰光柱、紅綠燈、賽道旁的路名牌都不出現（會擋視線）
  sr?.showMarkers(mode === 'free' && !taxiOn() && !nexusWorkshop?.ownsDriving && !nexusCoop?.active && !nexusCoop?.busy && !summitCityRace?.active && !summitCityRace?.busy && !(typeof summitDuty !== 'undefined' && (summitDuty?.active || summitDuty?.busy)));
  if (cityVisible) taxi?.render(performance.now() / 1000);
  if (traffic) traffic.signalsVisible = mode === 'free' && !summitDuty?.roadActive;
  if (cityVisible) for (const o of raceHide) { o.userData.off = mode !== 'free'; o.visible = !o.userData.off && o.userData.inRange !== false; }
  if (peds) {
    peds.visible = mode === 'free' && !expeditionOwned() && !nexusWorkshop?.ownsDriving && !nexusCoop?.active && !nexusCoop?.busy && !summitCityRace?.active && !summitCityRace?.busy && !(typeof summitDuty !== 'undefined' && (summitDuty?.active || summitDuty?.busy));
    if (mode === 'free' && cityVisible) peds.render();
  }
  // 高度：比賽照賽道（各國賽道的高低起伏、傾斜彎）；自由駕駛照立體路面（高架、坡道；城市路面比賽道低 0.25 m）
  const ry = mode === 'race' ? surfaceY(track, car.pos.i, car.pos.lat) + (raceKind === 'gp' ? field.me.lift : 0) : fcar.y + 0.25; // 換胎時千斤頂抬車
  model.root.position.set(vc.x, mode === 'free' ? fcar.y : ry, vc.z);
  if (mode === 'race') model.root.rotation.set(-Math.atan(track.grade[car.pos.i]), vc.h, bankRoll(track, car.pos.i, car.pos.lat), 'YXZ'); // 上坡車頭抬起來、傾斜彎車身跟著斜
  else model.root.rotation.set(-fcar.pitch, vc.h, fcar.roll, 'YXZ');
  model.body.rotation.z = vc.steer * Math.min(1, Math.abs(vc.v) / 40) * (mode === 'race' ? 0.04 : 0.06);
  for (const w of model.steer) w.rotation.y = -vc.steer * 0.45;
  for (const w of model.spin) w.rotation.x += (vc.v / 0.35) * dt;

  // 影子車
  const g = ghostShareUi?.active ?? save.ghost;
  const showGhost = opts.ghost && g && g.t.length > 1 && state === 'race' && raceKind === 'tt' && !practiceRun?.active && !horizonSession;
  ghostModel.root.visible = !!showGhost;
  if (showGhost && g) {
    while (ghostPtr < g.t.length - 2 && g.t[ghostPtr + 1] < lapTime) ghostPtr++;
    const a = ghostPtr, b = ghostPtr + 1;
    const f = Math.max(0, Math.min(1, (lapTime - g.t[a]) / (g.t[b] - g.t[a] || 1)));
    let dh = g.h[b] - g.h[a];
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    ghostModel.root.position.set(g.x[a] + (g.x[b] - g.x[a]) * f, 0.02 + heightAt(track, g.s[a]), g.z[a] + (g.z[b] - g.z[a]) * f);
    ghostModel.root.rotation.y = g.h[a] + dh * f;
    if (lapTime > g.t[g.t.length - 1]) ghostModel.root.visible = false;
  }

  // 追蹤鏡頭：車頭方向平滑跟隨，速度越快視野越寬
  let d = vc.h - camH;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  camH += camSnap ? d : d * Math.min(1, dt * 7);
  const fx = Math.sin(camH), fz = Math.cos(camH);
  const lowCar = f1Look || visualVehicle.id === 'f1', back = lowCar ? 8 : visualVehicle.id === 'pickup' ? 8 : 7.5, up = lowCar ? 2.9 : visualVehicle.id === 'pickup' ? 3.7 : 3.3;
  const dutyBack = summitDuty?.active ? (summitDuty.kind === 'bus' ? 14 : 11) : back, dutyUp = summitDuty?.active ? 6 : up;
  const target = new THREE.Vector3(vc.x - fx * dutyBack, dutyUp + ry, vc.z - fz * dutyBack);
  const look = new THREE.Vector3(vc.x + fx * 6, 1.2 + ry, vc.z + fz * 6);
  // 進站停在格子裡：鏡頭轉到車子左前方、稍微高一點，看得到維修人員換胎（車庫在車子右邊，從賽道那側看過去）
  const myPit = mode === 'race' && raceKind === 'gp' ? field.me.pit : null;
  pitCam += ((myPit?.ph === 'box' ? 1 : 0) - pitCam) * Math.min(1, dt * 2.5);
  if (pitCam > 0.002) {
    const lx = Math.cos(vc.h), lz = -Math.sin(vc.h); // 車子的左邊（賽道那側）
    target.lerp(new THREE.Vector3(vc.x + lx * 6.5 + Math.sin(vc.h) * 4.5, 3.4 + ry, vc.z + lz * 6.5 + Math.cos(vc.h) * 4.5), pitCam);
    look.lerp(new THREE.Vector3(vc.x - lx * 0.6, 0.5 + ry, vc.z - lz * 0.6), pitCam);
  }
  if (camSnap) { camPos.copy(target); camLook.copy(look); camSnap = false; }
  const k = Math.min(1, dt * 10);
  camPos.lerp(target, k);
  camLook.lerp(look, k);
  camera.position.copy(camPos);
  camera.lookAt(camLook);
  const fov = getVoyagerComfort().fixedFov || prismReduceMotion() ? 62 : 62 + Math.min(1, Math.abs(vc.v) / (mode === 'race' ? VMAX : fcar.spec.vmax)) * 14;
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  // 車內視角
  const inCar = !summitDuty?.active && camView === 'cockpit' && (state === 'free' || state === 'race' || state === 'countdown') && !CAM;
  model.body.visible = !inCar;
  for (const w of [...model.steer, ...model.spin]) w.visible = !inCar;
  model.root.traverse((o) => { if (o.userData.lens) o.visible = !inCar; });
  if (mode === 'free' && state === 'free' && !expeditionOwned() && !nexusWorkshop?.ownsDriving && !nexusCoop?.active && !nexusCoop?.busy && !summitCityRace?.active && !summitCityRace?.busy && !(typeof summitDuty !== 'undefined' && (summitDuty?.active || summitDuty?.busy))) damage.update(dt, model, f1Look ? '#d40000' : save.paint?.[visualVehicle.id] ?? pv.baseColor, vc.x, fcar.y, vc.z, vc.h);
  // 甩尾胎煙：跟輪胎嘯叫同一個強度（側滑角過了約 10°、而且夠快）；只有自由駕駛在地面上才冒（高架、隧道裡一樣冒，車在哪煙就在哪）
  if (mode === 'free') {
    const sp = Math.hypot(fcar.vx, fcar.vz), sl = fcar.slip;
    const k = state === 'free' && sp > 8 && sl > 0.18 && sl < 1.45 ? Math.min(1, ((sl - 0.18) / 0.5) * Math.min(1, (sp - 8) / 14)) : 0;
    damage.smoke(dt, k, vc.x, fcar.y, vc.z, vc.h, fcar.vx, fcar.vz);
  }
  if (inCar) {
    const [ex, ey, ez] = EYE[f1Look ? 'f1' : visualVehicle.id] ?? EYE.sedan;
    const hx = Math.sin(vc.h), hz = Math.cos(vc.h), lx = Math.cos(vc.h), lz = -Math.sin(vc.h); // 前、左
    const base = mode === 'free' ? fcar.y : ry;
    camera.position.set(vc.x + lx * ex + hx * ez, base + ey, vc.z + lz * ex + hz * ez);
    camera.lookAt(vc.x + lx * ex + hx * 30, base + ey - 0.8, vc.z + lz * ex + hz * 30);
    if (Math.abs(camera.fov - 72) > 0.05) { camera.fov = 72; camera.updateProjectionMatrix(); }
    cockpit.draw(dt, f1Look || visualVehicle.id === 'f1', weather.rain01, vc.v, vc.steer);
  } else cockpit.hide();
  if (state === 'menu' && cityReady && !CAM && !VIEW_FRONT && !MENU_CAM_OFF && !getVoyagerComfort().staticMenu && !prismReduceMotion()) menuCamera(dt);
  if (CAM) { camera.position.set(CAM[0], CAM[1], CAM[2]); camera.lookAt(CAM[3], CAM[4], CAM[5]); }
  if (VIEW_FRONT) { // 截圖檢查車子外型：從左前方斜看
    const sx = Math.cos(vc.h), sz = -Math.sin(vc.h);
    camera.position.set(vc.x + fx * 5.2 + sx * 3.2, 1.7, vc.z + fz * 5.2 + sz * 3.2);
    camera.lookAt(vc.x, 1.9, vc.z);
  }
  world.sky.position.copy(camera.position);
  world.mountains.position.y = -camera.position.y;
  if (Q.shadows && world.sun.castShadow) {
    // 陰影範圍的中心在車子前方一點；對齊陰影貼圖的格子，移動時陰影邊緣才不會閃
    const step = (Q.shadowRange * 2) / Q.shadowSize;
    const cx = Math.round((vc.x + Math.sin(vc.h) * 25) / step) * step, cz = Math.round((vc.z + Math.cos(vc.h) * 25) / step) * step;
    world.sun.target.position.set(cx, 0, cz);
    world.sun.position.set(cx, 0, cz).addScaledVector(world.sunDir, 500);
    world.sun.target.updateMatrixWorld();
  }

  // HUD
  if (state === 'race' || state === 'countdown') {
    $('time').textContent = fmt(lapTime);
    $('time').title = lapValid ? '本圈可更新個人紀錄' : '本圈使用重置／扶正，不更新個人紀錄';
    $('time').classList.toggle('invalid-lap', !lapValid);
    if (!lapValid) $('time').textContent += ' · 無效圈';
    if (raceKind === 'gp') updateGpHud();
    $('speed').textContent = String(Math.round(car.v * 3.6));
    $('gear').textContent = car.v < 0.5 ? 'N' : String(gearOf(car.v).n);
    const w = $('warn');
    if (w.textContent !== warnText) { w.textContent = warnText; w.className = warnText ? 'show' : ''; }
    const now = performance.now();
    if (toastUntil && now > toastUntil) { $('toast').className = ''; toastUntil = 0; }
    if (clearSectorsAt && now > clearSectorsAt) {
      for (let s = 0; s < 3; s++) $('s' + s).className = '';
      $('delta').textContent = '';
      clearSectorsAt = 0;
    }
    deltaAcc += dt;
    if (deltaAcc > 0.15 && state === 'race' && raceKind === 'tt' && !qualiRun && !practiceRun?.active && lapValid && !clearSectorsAt && now > deltaHoldUntil) {
      deltaAcc = 0;
      const gt = ghostTimeAt(car.pos.s);
      const el = $('delta');
      if (gt != null && lapTime > 3) {
        const dd = lapTime - gt;
        el.textContent = fmtDelta(dd);
        el.className = dd <= 0 ? 'good' : 'bad';
      }
    }
  }
}

// ---------------------------------------------------------------- 起跑燈
const lights = Array.from($('lights').children) as HTMLElement[];
function updateCountdown(dt: number) {
  countdown += dt;
  const lit = Math.min(5, Math.floor(countdown));
  if (lit !== litShown) {
    litShown = lit;
    lights.forEach((l, n) => l.classList.toggle('on', n < lit));
    world.setStartLights(lit);
    if (lit > 0) sound.beep(440);
  }
  sound.setEngine('f1');
  sound.engine(0.25 + (lit / 5) * 0.3, 0.4, true);
  raceAudio(dt);
  if (countdown >= lightsOutAt) {
    lights.forEach((l) => l.classList.remove('on'));
    world.setStartLights(0);
    circuitEnv?.crowd.cheer(1); // 燈號熄滅：全場歡呼
    $('lights').classList.add('go');
    setTimeout(() => $('lights').classList.remove('go'), 900);
    sound.beep(880, 0.35);
    state = 'race';
  }
}

function beginCountdown(quali = false) {
  if(typeof auroraStrategy!=='undefined'&&auroraStrategy.session.report()?.actual.length)auroraStrategy.finish();
  if (typeof stopHorizonSession === 'function') stopHorizonSession();
  if (typeof practiceRewind !== 'undefined') practiceRewind.clear();
  cedarTraining?.cancel();cedarTraining?.cancelVerification();
  horizonFieldOwned = false;
  if (typeof stopGpChallenge === 'function') stopGpChallenge();
  if (typeof ghostShareUi !== 'undefined') ghostShareUi?.invalidate();
  practiceRun?.stop(); if (practiceUi) practiceUi.hud.hidden = true;
  pitCalibration?.reset();
  finishDrift('bank');
  gpSettlementJob?.abort();
  settled = null;
  gpRewarded = false;
  sessionLaps.clear();
  renderSessionLaps();
  resetRace();
  $('delta').textContent = ''; // 新場次不能帶入上一場 TT 的秒差；GP／排位不與 TT 影子比較。
  qualiRun = false; // 新的一輪開始：上一次放棄的排位不能留著，不然計時賽／正賽的第一圈跑完會跳出排位結果（startQuali 會在呼叫完這個之後再設回 true）
  world.setStartLights(0); // 倒數到一半離開的話燈還亮著
  // 比賽規則（設定頁）：經典＝DRS；2026＝主動空力＋電池＋超車模式
  // AI 難度（設定頁；測試可用 ?diff=easy|normal|hard）
  const ssn = inSeasonRound() && (raceKind === 'gp' || quali) ? save.season! : null; // 排位也要吃本站狀態（不然 startQuali 設好的 form 會在這裡被清成空的） // 賽季這一站：圈數、難度、規則整季固定
  field.aiPolicy = BOT || ssn ? 'legacy' : ($<HTMLSelectElement>('opt-ai-policy').value === 'legacy' ? 'legacy' : 'safe-v1');
  field.form = ssn?.form ?? {};
  field.setDifficulty(((ssn?.diff ?? new URLSearchParams(location.search).get('diff')) ?? $<HTMLSelectElement>('opt-diff').value) as Difficulty);
  field.applyDifficulty(); // 狀態每站不同，難度沒變也要重算
  field.rules = ((ssn?.rules ?? new URLSearchParams(location.search).get('rules')) ?? $<HTMLSelectElement>('opt-rules').value) === '2026' ? '2026' : 'classic';
  selectRecordRules(field.rules);
  checkTrackStamp(trackStamp(track));
  car.resetTransient(field.rules === '2026');
  drsPress = pitPress = false;
  $('best').textContent = fmt(raceKind === 'gp' ? save.gpBest ?? null : save.best);
  hud.dataset.rules = field.rules;
  $('drs').textContent = field.rules === '2026' ? '超車' : 'DRS';
  if (raceKind === 'gp') {
    // 發車格：剛跑完的排位賽（或上一場的）；沒跑排位就從第 10 格起跑
    const grid = qualiGrid ?? lastGrid;
    lastGrid = grid;
    qualiGrid = null;
    const wx = (BOT ? new URLSearchParams(location.search).get('gpwx') ?? 'dry' : $<HTMLSelectElement>('opt-gpwx').value) as GpWeather;
    field.setup(9, +$<HTMLSelectElement>('opt-tyre').value, ssn?.laps ?? +$<HTMLSelectElement>('opt-laps').value, grid ?? undefined, wx);
    strategyWet = field.wet;
    if (ssn) { seasonGrid = (grid ?? field.racers).map((r) => r.name); ssn.pending = { id: CIRCUIT!.id, grid: seasonGrid, at: Date.now(), elapsed: 0 }; saveSeasonCheckpoint(); }
    // 安全車（設定 → 比賽）：正常＝有車撞停六成機率出、少見＝兩成五、關閉；測試 ?sc 一定出
    field.scChance = ({ normal: 0.6, rare: 0.25, off: 0 } as Record<string, number>)[$<HTMLSelectElement>('opt-sc').value] ?? 0.6;
    if (new URLSearchParams(location.search).has('sc')) field.scChance = 1;
    if (new URLSearchParams(location.search).get('rainat')) field.rainAt = +new URLSearchParams(location.search).get('rainat')!; // 測試：比賽第幾秒開始下雨
    setRaceRain(field.wet > 0);
    radio.reset(PLAYER_LIVERY.main);
    lastPos = -1;
    scBanner('');
    field.ttMode = false;
    $('lap').textContent = `0/${field.laps}`;
  } else { field.hide(); field.ttMode = true; }
  car.drs = false;
  car.gripMul = 1;
  car.r26 = field.rules === '2026';
  car.energy = 1;
  car.ovt = false;
  hud.dataset.kind = raceKind;
  countdown = 0;
  litShown = 0;
  lightsOutAt = 5.4 + Math.random() * 1.2; // 五燈全亮後隨機停一下才熄，跟真的一樣
  state = 'countdown';
  updateBrakingAssist(true);
  if (raceKind === 'gp') { dawnGpInitial=dawnGpContext();dawnGpChanged=false;dawnGpId=dawnNewGpId();racingTools?.resetRace(); racingTools?.observeRace(field); }
  else if (!quali) racingTools?.startTtSession(save.best);
  if (raceKind === 'gp') saveSeasonCheckpoint();
  if(!BOT&&raceKind==='tt'&&!quali){cedarTtConditions.begin(cedarTrainingContext());const context=meridianTelemetryContext();if(context)meridianTelemetry.begin(context);}
}

// ---------------------------------------------------------------- 選單
const menu = $('menu'), hud = $('hud');
racingTools = new RacingToolsUi({ raceHost: $('race-analysis-host'), ttHost: $('tt-coach-host'), trackLength: track.length, trackKey: trackStamp(track), rules: () => field.rules, practiceAdvice:(config,meta)=>{if(meta.trackKey!==trackStamp(track)||meta.rules!==field.rules||meta.rules!==((new URLSearchParams(location.search).get('rules')??$<HTMLSelectElement>('opt-rules').value)==='2026'?'2026':'classic')||!practiceUi)return;menuTab(practiceUi.panel.closest<HTMLElement>('[data-pane]')?.dataset.pane??'records');if(!practiceUi.select(config))return;for(let e:HTMLElement|null=practiceUi.panel;e;e=e.parentElement)if(e instanceof HTMLDetailsElement)e.open=true;void startPractice(config);} });
function meridianTelemetryContext():MeridianTelemetryContext|null{return !BOT&&mode==='race'&&raceKind==='tt'&&!qualiRun&&!practiceRun?.active&&!horizonSession&&!gpChallenge?.active?{circuit:CIRCUIT?.id??'taipei',stamp:trackStamp(track),physics:PHYSICS_VERSION,rules:field.rules,car:'f1',assist:opts.assist,length:track.length,throttleModel:'auto-on-unless-braking'}:null;}
const meridianTelemetry=mountMeridianTelemetry($('tt-coach-host'),{context:meridianTelemetryContext});
const aiPolicyRow = document.createElement('label'); aiPolicyRow.className = 'q'; aiPolicyRow.textContent = 'AI 並排與扶正規則 ';
const aiPolicySelect = document.createElement('select'); aiPolicySelect.id = 'opt-ai-policy';
for (const [v, label] of [['safe-v1', '安全並排 v1（新一般 GP）'], ['legacy', '原版（固定 BOT／賽季）']]) { const o = document.createElement('option'); o.value = v; o.textContent = label; aiPolicySelect.append(o); }
aiPolicySelect.value = save.opts['opt-ai-policy'] === 'legacy' ? 'legacy' : 'safe-v1';
aiPolicySelect.addEventListener('change', () => { save.opts['opt-ai-policy'] = aiPolicySelect.value; writeSave(); });
aiPolicyRow.append(aiPolicySelect); $('opt-diff').closest('label')?.parentElement?.append(aiPolicyRow);
const challengeRecords = new ChallengeRecords(localStorage);
gpChallengeUi = mountGpChallenges($('evolution-challenges-host'), { start: d => void startGpChallenge(d), retry: retryGpChallenge, exit: exitGpChallenge, records: challengeRecords, stamp: trackStamp(track) });
const expeditionDaily=mountExpeditionDaily($('evolution-challenges-host'),{trackId:CIRCUIT?.id??'taipei',start:d=>void startGpChallenge(d)});
const expeditionDailyEntry=document.createElement('button');expeditionDailyEntry.type='button';expeditionDailyEntry.className='ghost-btn';expeditionDailyEntry.id='btn-expedition-daily';expeditionDailyEntry.textContent='每日固定條件挑戰';
$('btn-city-challenges').parentElement!.append(expeditionDailyEntry);
expeditionDailyEntry.onclick=()=>{menuTab('play');for(let e:HTMLElement|null=expeditionDaily.panel;e;e=e.parentElement)if(e instanceof HTMLDetailsElement)e.open=true;expeditionDaily.refresh();expeditionDaily.panel.scrollIntoView({block:'center'});$('expedition-daily-start').focus({preventScroll:true});};
ghostShareUi = mountGhostShare($('evolution-ghost-host'), { context: () => ({ circuit: CIRCUIT?.id ?? 'taipei', stamp: trackStamp(track), rules: selectedRecordRules(), car: 'formula', track }), own: () => ({ time: save.best, ghost: save.ghost }), coach: racingTools.coach, changed: () => { ghostPtr = 0; $('delta').textContent = ''; } });
bindPracticeCancellation(document, window, target => target instanceof Node && (!!gpChallengeUi?.panel.contains(target)||expeditionDaily.panel.contains(target)), () => { gpChallengeIntent++; });
addEventListener('pagehide', () => { gpChallengeIntent++; if (gpChallenge.active) exitGpChallenge(); ghostShareUi?.invalidate(); });

function stopGpChallenge() {
  gpChallengeIntent++;
  if (!gpChallenge.active) return;
  gpChallenge.stop(); if (gpChallengeUi) gpChallengeUi.hud.hidden = true;
  field.events = []; field.hide(); field.aiPolicy = 'legacy'; scBanner('');
}
function exitGpChallenge() { stopGpChallenge(); state = 'menu'; sound.engine(0, 0, false); showMenu(false); }
function retryGpChallenge() {
  if (!gpChallenge.initial || !gpChallenge.definition) return;
  launchGpChallenge(gpChallenge.initial, gpChallenge.definition);
}
async function startGpChallenge(def: GpChallenge) {
  expeditionSocial?.stop();expeditionDuty?.stop();frontierRally?.leave();frontierTandemPractice?.stop();
  const intent = ++gpChallengeIntent;
  if (!cityReady || !(def.id.startsWith('daily-')?expeditionDaily.panel:gpChallengeUi?.panel)?.getClientRects().length) return;
  if(!await userStart())return false;
  if (intent !== gpChallengeIntent || !(def.id.startsWith('daily-')?expeditionDaily.panel:gpChallengeUi?.panel)?.getClientRects().length || menu.classList.contains('hidden')) return;
  saveSeasonCheckpoint(); finishDrift('bank'); abandonTaxi(); sr?.cancel(); stopPolice();
  gpSettlementJob?.abort(); practiceRun?.stop(); if (practiceUi) practiceUi.hud.hidden = true;
  launchGpChallenge(makeChallengeSnapshot(field, track, def), def);
}
function launchGpChallenge(snapshot: ReturnType<typeof makeChallengeSnapshot>, def: GpChallenge) {
  stopHorizonSession(); practiceRewind.clear(); horizonFieldOwned = false;
  gpChallenge.start(field, snapshot, def); mode = 'race'; raceKind = 'gp'; qualiRun = false;
  lapValid = true; lapTime = 0; wrongWay = 0; camSnap = true; drsPress = pitPress = false;
  hud.dataset.kind = 'gp'; hud.dataset.rules = 'classic'; $('best').textContent = '--';
  $('delta').textContent = ''; $('lights').classList.remove('go'); $('lights').classList.add('hidden'); world.setStartLights(0);
  setRaceRain(def.wet > 0); radio.reset(PLAYER_LIVERY.main); scBanner(''); hideMenu(); state = 'race';
  gpChallengeUi?.render(gpChallenge, gpChallenge.progress(field)); clock.getDelta();
}
const seasonEditor = mountSeasonEditor($('season-editor'));
practiceRun = new PracticeRun(track.length);
practiceUi = mountPracticeUi($('practice-host'), practiceSegments(track), { start: config => { void startPractice(config); }, retry: () => { if (practiceRun?.config) launchPractice(practiceRun.config); }, rewind: rewindPractice, exit: () => { cedarTraining?.cancel();cedarTrainingUi?.render();practiceIntent++; practiceRewind.clear(); practiceRun?.stop(); if (practiceUi) practiceUi.hud.hidden = true; state = 'menu'; sound.engine(0, 0, false); showMenu(false); } });
bindPracticeCancellation(document, window, target => target instanceof Node && $('practice-start').contains(target), () => { practiceIntent++; });
function cedarTrainingContext():CedarTrainingContext{return {circuit:CIRCUIT?.id??'taipei',stamp:trackStamp(track),physics:PHYSICS_VERSION,rules:field.rules,car:'f1',assist:opts.assist,weather:timeKind,length:track.length};}
cedarTraining=new CedarTraining({read:()=>save.cedarTraining,write:value=>{if(getSaveWriterState().phase!=='ready')return false;save.cedarTraining=value;return writeSave();},id:randomUuid});
function applyCedarTask(task:CedarTrainingTask){if(expeditionBusy()||nexusCoop?.active||summitCityRace?.active||summitDuty?.active||nexusWorkshop?.ownsDriving){toast('請先結束目前玩法並還車，再開始訓練。','');return false;}const c=task.context,query=new URLSearchParams(location.search).get('rules');if(c.circuit!==(CIRCUIT?.id??'taipei')||c.stamp!==trackStamp(track)||c.physics!==PHYSICS_VERSION||c.car!=='f1'||query!==null&&query!==c.rules){toast('課題賽道／版本或網址鎖定規則不同；請先切回相同條件。','');return false;}$<HTMLSelectElement>('opt-rules').value=c.rules;opts.assist=c.assist;$<HTMLInputElement>('opt-assist').checked=c.assist;applyOpts();timeKind=c.weather as TimeKind;timeSel.value=timeKind;weather.pick(timeKind,true);applyWeather();return true;}
cedarTrainingUi=mountCedarTraining($('practice-host'),cedarTraining,{context:cedarTrainingContext,retry:task=>{if(!applyCedarTask(task)||!practiceUi?.select(task.config))return;void startPractice(task.config);},verify:task=>{if(!applyCedarTask(task))return;const intent=++cedarVerificationIntent,origin=state,current=()=>intent===cedarVerificationIntent&&state===origin&&!menu.classList.contains('hidden')&&getSaveWriterState().phase==='ready';void(async()=>{try{if(!await startTt(current)||intent!==cedarVerificationIntent)return;if(!cedarTraining?.verify(task.id,cedarTrainingContext()))toast('條件不相同，這圈未列為課題驗證。','');}catch(error){if(intent===cedarVerificationIntent)toast(error instanceof Error?error.message:'計時賽未啟動，可重試。','');}})();}});
bindPracticeCancellation(document,window,target=>target instanceof Element&&!!target.closest('[data-training-action=verify]'),()=>{cedarVerificationIntent++;});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cedarVerificationIntent++;});
addEventListener('pagehide',()=>{cedarTraining?.cancel();cedarTraining?.cancelVerification();});


async function startPractice(config: PracticeConfig) {
  const intent = ++practiceIntent;
  if (!cityReady || !practiceUi?.panel.getClientRects().length) return;
  if(!await userStart())return false;
  if (intent !== practiceIntent || !practiceUi?.panel.getClientRects().length || menu.classList.contains('hidden')) return;
  saveSeasonCheckpoint(); if(taxiOn()||taxiCheckpointPending||save.taxiJob)abandonTaxi(); sr?.cancel(); stopPolice();
  mode = 'race'; raceKind = 'tt'; hideMenu(); beginCountdown(); launchPractice(config);
}
function launchPractice(config: PracticeConfig) {
  if (!practiceRun || !practiceUi) return;
  stopHorizonSession(); practiceRewind.clear();
  const spawn = (config.segment.start - Math.min(150, track.length / 8) + track.length) % track.length;
  car.resetTransient(field.rules === '2026'); car.placeAt(track, Math.floor(spawn / track.ds) % track.N);
  car.v = config.flying ? Math.min(200 / 3.6, track.vTarget[car.pos.i]) : 0;
  lapValid = true; lapTime = 0; camSnap = true; qualiRun = false;
  practiceRun.start(config, car.pos.s, car.v);
  const trainingContext=cedarTrainingContext();cedarTraining?.begin(config,trainingContext,cedarFullTt&&sameCedarTrainingContext(cedarFullTt.context,trainingContext)?cedarFullTt.seconds:null);cedarTrainingUi?.render();
  practiceRewind.capture(0, () => ({ car: car.snapshot(), practice: practiceRun!.snapshot(), lapTime, lapValid })); updatePracticeRewindUi();
  practiceUi.hud.hidden = false; practiceUi.hud.dataset.complete = 'false'; practiceUi.text.textContent = '獨立練習：前往區段起點，不更新正式紀錄';
  $('lights').classList.remove('go'); $('lights').classList.add('hidden'); world.setStartLights(0);
  $('lap').textContent = '練習'; $('best').textContent = '--'; hideMenu(); state = 'race'; clock.getDelta();
}
function updatePracticeRewindUi() {
  if (!practiceUi) return;
  const enabled = !!practiceRun?.running && state === 'race';
  practiceUi.rewind3.disabled = !enabled || !practiceRewind.canRewind(3);
  practiceUi.rewind5.disabled = !enabled || !practiceRewind.canRewind(5);
  practiceUi.rewindStatus.textContent = `倒帶緩衝 ${Math.min(10, practiceRewind.duration).toFixed(1)}／10 秒；只限目前獨立練習`;
}
function rewindPractice(seconds: 3 | 5) {
  if (state !== 'race' || !practiceRun?.active || !practiceRun.running) return;
  const frame = practiceRewind.rewind(seconds); if (!frame) return;
  cedarTraining?.rewind();
  car.restore(frame.car); practiceRun.restore(frame.practice); lapTime = frame.lapTime; lapValid = frame.lapValid;
  input.release(); drsPress = pitPress = false; camSnap = true; clock.getDelta();
  practiceUi!.text.textContent = `已倒帶 ${seconds} 秒，從 ${lapTime.toFixed(2)} 秒重練；正式紀錄不受影響`;
  updatePracticeRewindUi();
}
addEventListener('keydown', event => {
  if (event.defaultPrevented || event.repeat || event.isComposing || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || isInteractiveTarget(event.target)) return;
  if (event.code !== 'KeyZ' && event.code !== 'KeyX') return;
  if (Object.values(input.getControls().keys).some(codes => codes.includes(event.code))) return;
  if (state !== 'race' || !practiceRun?.running) return;
  event.preventDefault(); rewindPractice(event.code === 'KeyZ' ? 3 : 5);
});

// Horizon 週末與正式 GP／TT 結算分開，只保存 horizonRacing。
horizonUi = mountHorizonWeekend({ currentTrack: CIRCUIT?.id ?? 'taipei', tracks: [{ id: 'taipei', name: '台北街道賽' }, ...CIRCUITS.map(c => ({ id: c.id, name: `${c.flag} ${c.name}` }))], read: () => save.horizonRacing,
  create: config => { void createHorizonWeekend(config); }, resume: () => { void launchHorizonWeekend(); }, retry: () => { if (confirm('重跑尚未結算的本節？本節檢查點會清除，先前已結算積分保留。')) { if (save.horizonRacing?.weekend) delete save.horizonRacing.weekend.checkpoint; writeSave(); void launchHorizonWeekend(); } },
  close: () => { stopHorizonSession(); horizonUi?.hide(); state = 'menu'; sound.engine(0, 0, false); showMenu(false); },
  navigate: id => { stopHorizonSession(); location.search = `${id === 'taipei' ? '' : `circuit=${encodeURIComponent(id)}&`}horizon-weekend=1`; },
  abandon: () => { if (!confirm('放棄目前週末？已完成週末歷史保留，此次未完成積分會刪除。')) return; stopHorizonSession(); if (save.horizonRacing) delete save.horizonRacing.weekend; writeSave(); horizonUi?.render(); } });
$('btn-horizon-weekend').addEventListener('click', () => { if (!cityReady) return; if (state === 'race' || state === 'countdown' || state === 'free') pause(); horizonUi?.show(); });
async function createHorizonWeekend(config: Pick<WeekendConfig, 'sprintLaps' | 'raceLaps' | 'difficulty' | 'rules' | 'weather' | 'tyre'>) {
  if (!cityReady || getSaveWriterState().phase !== 'ready') return;
  if (save.horizonRacing?.weekend && !confirm('建立新週末？目前週末會被取代，已完成的十份週末歷史保留。')) return;
  stopHorizonSession();
  const data = save.horizonRacing ??= { version: 1, history: [] };
  data.weekend = newWeekend({ ...config, trackId: CIRCUIT?.id ?? 'taipei', trackV: trackStamp(track) }, field.racers.map(r => r.name), randomUuid(), Date.now());
  writeSave(); await launchHorizonWeekend();
}
function saveHorizonCheckpoint(persist = true) {
  const w = save.horizonRacing?.weekend;
  if (!horizonSession || horizonSession === 'qualifying' || !w || w.stage !== horizonSession || (state !== 'race' && state !== 'paused' && state !== 'settling')) return;
  w.checkpoint = { stage: horizonSession, race: field.snapshot(), aiPolicy: field.aiPolicy,
    player: { lapTime, lapValid, sectorIdx, sectorStart, lastLap } };
  if (persist) writeSave();
}
function stopHorizonSession() {
  if (typeof horizonSession === 'undefined') return;
  saveHorizonCheckpoint(); horizonIntent++; horizonJob?.abort(); horizonJob = null; horizonSession = null;
  horizonRestoreSettings?.(); horizonRestoreSettings = null;
  if (horizonUi) horizonUi.hud.hidden = true;
  horizonUi?.setBusy(false);
}
async function launchHorizonWeekend() {
  const w = save.horizonRacing?.weekend;
  if (!w || w.stage === 'complete' || !cityReady || getSaveWriterState().phase !== 'ready') return;
  if (w.config.trackId !== (CIRCUIT?.id ?? 'taipei')) { location.search = `${w.config.trackId === 'taipei' ? '' : `circuit=${encodeURIComponent(w.config.trackId)}&`}horizon-weekend=1`; return; }
  if (w.config.trackV !== trackStamp(track)) { horizonUi?.message('此週末的賽道版本不同；請明確放棄後建立新週末。'); return; }
  if (w.names.length !== field.racers.length || w.names.some(name => !field.racers.some(racer => racer.name === name))) { horizonUi?.message('此週末車手名單不同；資料已保留，請明確放棄後重建。'); return; }
  stopHorizonSession(); const intent = ++horizonIntent;
  if(!await userStart())return false; if (intent !== horizonIntent || !horizonUi?.visible || getSaveWriterState().phase !== 'ready' || save.horizonRacing?.weekend !== w) return;
  saveSeasonCheckpoint(); stopGpChallenge(); practiceRun?.stop(); practiceRewind.clear(); practiceUi!.hud.hidden = true;
  finishDrift('cancel'); abandonTaxi(); sr?.cancel(); stopPolice(); gpSettlementJob?.abort(); qualiJob?.abort();
  const cfg = w.config, stage = w.stage;
  const restoreField = preserveWeekendField(field), priorRain = rainTarget;
  horizonRestoreSettings = () => { restoreField(); rainTarget = priorRain; field.hide(); };
  horizonSession = stage; horizonFieldOwned = true; mode = 'race'; raceKind = stage === 'qualifying' ? 'tt' : 'gp'; qualiRun = false;
  field.form = {}; field.rules = cfg.rules; field.aiPolicy = 'safe-v1'; field.setDifficulty(cfg.difficulty); field.applyDifficulty();
  field.ttMode = stage === 'qualifying'; car.resetTransient(cfg.rules === '2026'); resetRace();
  lapTime = sectorStart = sectorIdx = 0; lapValid = true; lastLap = null; wrongWay = 0;
  if (stage === 'qualifying') { field.hide(); car.placeAt(track, 1); car.gripMul = 1; }
  else {
    const grid = w.qualifying!.map(q => field.racers.find(r => r.name === q.name)!);
    field.setup(9, cfg.tyre, stage === 'sprint' ? cfg.sprintLaps : cfg.raceLaps, grid, cfg.weather); field.scChance = .6;
    const cp = w.checkpoint;
    if (cp && !field.restore(cp.race)) { horizonSession = null; stopHorizonSession(); state = 'results'; horizonUi.show(); horizonUi.message('無法還原檢查點；資料已保留，可明確選擇重跑本節。'); return; }
    if (cp) { field.aiPolicy = cp.aiPolicy; ({ lapTime, lapValid, sectorIdx, sectorStart, lastLap } = cp.player); }
  }
  input.release(); drsPress = pitPress = false; camSnap = true; settled = null; gpRewarded = true;
  $('delta').textContent = ''; $('best').textContent = '--'; hud.dataset.kind = raceKind; hud.dataset.rules = cfg.rules;
  $('drs').textContent = cfg.rules === '2026' ? '超車' : 'DRS';
  radio.reset(PLAYER_LIVERY.main); scBanner(''); setRaceRain(stage !== 'qualifying' && field.wet > 0);
  horizonUi.hide(); hideMenu(); countdown = litShown = 0; lightsOutAt = 5.4;
  $('lights').classList.remove('hidden', 'go'); world.setStartLights(0);
  state = w.checkpoint ? 'race' : 'countdown'; if (w.checkpoint) $('lights').classList.add('hidden');
  horizonUi.progress(w, stage, stage === 'qualifying' ? lapTime : field.raceTime); clock.getDelta();
  if (stage !== 'qualifying' && (field.me.finish !== null || field.me.dnf)) void completeHorizonRace();
}
function stepHorizonWeekend(dt: number, prevS: number) {
  const w = save.horizonRacing?.weekend, stage = horizonSession;
  if (!w || !stage || w.stage !== stage) return;
  lapTime += dt;
  if (stage !== 'qualifying') {
    const before = field.me.laps;
    field.update(dt, true); field.playerLap(prevS, lapValid, sectorIdx === 2);
    for (const ev of field.events.splice(0)) gpEvent(ev);
    if (field.me.laps > before) { lastLap = before >= 1 ? lapTime : null; lapTime = sectorStart = sectorIdx = 0; lapValid = true; saveHorizonCheckpoint(); }
    if (field.me.finish !== null || field.raceTime >= 900) {
      if (field.me.finish === null) field.me.dnf = true;
      void completeHorizonRace(); return;
    }
  }
  const s = car.pos.s;
  if (sectorIdx < 2 && prevS < bounds[sectorIdx] && s >= bounds[sectorIdx] && s - prevS < 30) { sectorIdx++; sectorStart = lapTime; }
  if (stage === 'qualifying' && (lapTime >= 150 || prevS > track.length - 40 && s < 40 && sectorIdx === 2)) {
    void completeHorizonQualifying(lapTime < 150 && lapValid ? lapTime : null); return;
  }
  horizonUi?.progress(w, stage, stage === 'qualifying' ? lapTime : field.raceTime);
  sound.engine(.25 + Math.min(1, car.v / 80) * .65, .8, true); updateBrakingAssist();
}
async function completeHorizonQualifying(time: number | null) {
  if (horizonJob) return;
  const w = save.horizonRacing?.weekend; if (!w || horizonSession !== 'qualifying') return;
  state = 'qualifying'; sound.engine(0, 0, false); const intent = horizonIntent, job = new AbortController(); horizonJob = job;
  horizonUi?.show(); horizonUi?.setBusy(true); horizonUi?.message('正在以相同車輛物理計算 21 名 AI 排位；回選單可取消，本節不會先行結算。');
  try {
    const times = await field.qualifyAsync((done, total) => horizonUi?.message(`AI 排位 ${done}/${total}…`), job.signal, { attempts: 1 });
    if (job.signal.aborted || intent !== horizonIntent) return;
    times.set(field.me, time);
    if (!weekendQualifying(w, field.racers.map(r => ({ name: r.name, time: times.get(r) ?? null })))) throw Error('排位結果未通過完整性檢查');
    horizonSession = null; state = 'results'; writeSave(); horizonUi?.show();
  } catch (error) { if (!job.signal.aborted) { horizonSession = null; state = 'results'; horizonUi?.show(); horizonUi?.message(`排位未完成，可重新開始排位：${error instanceof Error ? error.message : String(error)}`); } }
  finally { if (horizonJob === job) { horizonJob = null; horizonUi?.setBusy(false); } }
}
async function completeHorizonRace() {
  if (horizonJob) return;
  const w = save.horizonRacing?.weekend, stage = horizonSession; if (!w || !stage || stage === 'qualifying') return;
  state = 'settling'; sound.engine(0, 0, false); saveHorizonCheckpoint();
  const intent = horizonIntent, job = new AbortController(); horizonJob = job;
  horizonUi?.show(); horizonUi?.setBusy(true); horizonUi?.message('正在完成其餘車手的真實比賽；目前檢查點已保存。');
  try {
    await field.finishRemainderAsync({ signal: job.signal, maxSeconds: Math.max(180, track.length / 20), onProgress: p => horizonUi?.message(`其餘車手 ${p.completed}/${p.total} 已結算…`) });
    if (job.signal.aborted || intent !== horizonIntent) return;
    if (!weekendFinish(w, stage, field.standings().map(r => ({ name: r.name, finish: r.dnf ? null : r.finish, dnf: r.dnf || r.finish === null })))) throw Error('比賽結果未通過完整性檢查');
    archiveWeekend(save.horizonRacing!); horizonSession = null; state = 'results'; writeSave(); horizonUi?.show();
  } catch (error) { if (!job.signal.aborted) { saveHorizonCheckpoint(); horizonSession = null; state = 'results'; horizonUi?.show(); horizonUi?.message(`結算中斷；可從已保存的檢查點繼續：${error instanceof Error ? error.message : String(error)}`); } }
  finally { if (horizonJob === job) { horizonJob = null; horizonUi?.setBusy(false); } }
}
cityJobsUi = mountCityJobsUi({
  policeHost: $('police-duty-panel'), tourHost: $('taxi-tour-panel'), getPolice: () => police, getTaxi: () => taxi,
  getPosition: () => fcar, getPoliceCareer: () => save.policeCareer,
  onPoliceCareer: career => { save.policeCareer = career; writeSave(); },
  acceptTour: async (id, isCurrent) => {
    const canAccept = () => isCurrent() && !$('taxi-order-page').classList.contains('hidden');
    if (!canAccept()) return false;
    if(!await userStart())return false;
    if (!canAccept()) return false;
    if (!taxi || !taxi.acceptTour(id, fcar.x, fcar.z, fcar.y)) return false;
    taxiCheckpointPending = false; finishDrift('bank'); stopPolice(); sr?.cancel(); nav = null;
    mode = 'free'; field.hide(); hideMenu(); $('taxi-order-page').classList.add('hidden');
    damage.useVehicle(chosen.id); state = 'free'; camSnap = true; clock.getDelta();
    checkpointTaxi(); writeSave(); updateTaxiResumeUi(); toast('📍 已接觀光單，請先到綠色光柱接客，再依序停靠地標', ''); return true;
  },
});
$('police-duty-panel').hidden = !!CIRCUIT;
evolutionCity = mountEvolutionCity({
  host: $('evolution-city-page'), hud: $('evolution-city-hud'), calendar: $('street-calendar'), car: fcar, scorer: drift, save,
  getCarId: () => chosen.id, getRoutes: () => sr?.challenges ?? [], getRouter: () => router, getLandmarks: () => landmarks,
  prepare: async () => { if(!await userStart())return false; return ensureStreetSystems(); },
  canStart: () => !expeditionBusy() && !CIRCUIT && !streetResultOpen() && !summitDuty?.active && !summitDuty?.busy && !summitCityRace?.active && !summitCityRace?.busy, visible: () => mode === 'free' && state === 'free' && !mapOpen,
  enter: () => { finishDrift('cancel'); abandonTaxi(); sr?.cancel(); stopPolice(); nav = null; practiceRun?.stop(); if (practiceUi) practiceUi.hud.hidden = true; qualiRun = false; mode = 'free'; field.hide(); hideMenu(); $('sr-result').classList.add('hidden'); damage.useVehicle(chosen.id); state = 'free'; camSnap = true; clock.getDelta(); },
  pause, persist: writeSave, earn, notify: text => toast(text, ''),
  navigate: (p, name) => { nav = { x: p.x, z: p.z, y: p.y, nm: name, path: null, ys: null, t: 99 }; },
  startCalendar: async (ids, isCurrent) => {
    if (streetSeries.active || !sr || ids.length < 3 || ids.length > 5 || new Set(ids).size !== ids.length || ids.some(id => !sr!.challenges.some(c => c.def.id === id))) return false;
    const origin = state, token = {}, options = currentStreetOptions(); streetSeriesStartToken = token;
    const current = () => isCurrent() && streetSeriesStartToken === token && state === origin && JSON.stringify(currentStreetOptions()) === JSON.stringify(options) && !$('duel-pick').classList.contains('hidden') && $('street-calendar').getClientRects().length > 0;
    if(!await userStart())return false; if (!current() || !await ensureStreetSystems() || !current() || !sr) return false;
    if (!streetSeries.start(ids, options)) return false;
    save.streetSeries = streetSeries.checkpoint!; writeSave();
    const cp = streetSeries.checkpoint!, c = sr.challenges.find(c => c.def.id === ids[0])!;
    $('duel-pick').classList.add('hidden'); mode = 'free'; field.hide(); hideMenu(); beginFree(); acceptChallenge(c, true, cp, true); updateStreetSeriesUi(); return true;
  },
});
$('btn-city-challenges').hidden = !!CIRCUIT;
let requestedCitySection: string | undefined, cityChallengeOpenResult: Promise<boolean> | null = null;
$('btn-city-challenges').addEventListener('click', () => {
  cityChallengeOpenResult = openCityChallenges(requestedCitySection);
  void cityChallengeOpenResult.catch(() => { toast('城市玩法載入失敗，請稍後重試。', 'bad'); });
});
function requestCityChallenges(sectionId?: string): Promise<boolean> {
  requestedCitySection = sectionId; cityChallengeOpenResult = null;
  // Keep the original capture listeners that leave other modes before entry.
  try { $('btn-city-challenges').click(); return cityChallengeOpenResult ?? Promise.resolve(false); }
  finally { requestedCitySection = undefined; }
}
async function openCityChallenges(sectionId?: string): Promise<boolean> {
  if (CIRCUIT) return false;
  const token = {}; cityChallengeOpenToken = token;
  const origin = state;
  if(!await userStart())return false; if (cityChallengeOpenToken !== token || state !== origin || !await ensureStreetSystems() || cityChallengeOpenToken !== token || state !== origin) return false;
  if (state === 'free' || state === 'race' || state === 'countdown') pause();
  evolutionCity?.refresh(); horizonCity?.refresh(); menu.classList.add('hidden'); $('evolution-city-overlay').classList.remove('hidden');
  if (sectionId) await new Promise<void>(resolve => requestAnimationFrame(() => {
    if (cityChallengeOpenToken === token && !$('evolution-city-overlay').classList.contains('hidden')) {
      const section = document.getElementById(sectionId); section?.scrollIntoView({ block: 'start' });
      if (section) { section.tabIndex = -1; section.focus({ preventScroll: true }); }
    }
    resolve();
  }));
  return cityChallengeOpenToken === token && !$('evolution-city-overlay').classList.contains('hidden');
}
$('evolution-city-page').addEventListener('evolution-back', () => { evolutionCity?.invalidate(); $('evolution-city-overlay').classList.add('hidden'); showMenu(state === 'paused'); });
let cityChallengeOpenToken: object | null = null;
for (const node of document.querySelectorAll('.m-tabs button,#btn-free,#btn-start,#btn-gp,#btn-taxi,#btn-duel')) {
  node.addEventListener('click', () => { cityChallengeOpenToken = null; horizonCity?.invalidate(); }, { capture: true });
}
// ---------------------------------------------------------------- 錢包與車庫
// 錢包就是計程車的收入（save.taxi.money）；街頭對決、正賽拿名次也有獎金
function money() { return taxi ? taxi.money : save.taxi?.money ?? 0; }
function setMoney(n: number, reason = '其他收支') {
  save.ledger = recordTransaction(save, money(), n, reason);
  if (taxi) taxi.money = n;
  save.taxi = { money: n, trips: taxi?.trips ?? save.taxi?.trips ?? 0 };
  writeSave();
  refreshGarage();
}
function earn(n: number, why: string) {
  if (n <= 0) return;
  stats.earned += n;
  setMoney(money() + n, why);
  toast(`💰 ${why} 獎金 NT$ ${n.toLocaleString()}`, '');
}
// 點車款先預覽；使用按鈕才寫入選車。
let preview: Vehicle = chosen;
let pendingPaint: { id: string; color: string } | null = null;
const previewPaintColor = new THREE.Color();
const paintNames: Record<string, string> = { '#f2f2f0': '珍珠白', '#1b1c20': '曜石黑', '#9aa0a6': '銀灰', '#c8102e': '緋紅', '#ff7a00': '橘', '#f5c518': '金黃', '#8cc800': '萊姆綠', '#1f5fa8': '海藍', '#5b1fc0': '紫', '#ff5fa2': '粉紅' };
let garage3d: GaragePreview | null = null;
let garageLoading: Promise<void> | null = null;
function loadGaragePreview() {
  if (garage3d || garageLoading) return;
  const status = $('car-preview-status');
  status.textContent = '載入 3D 預覽…';
  garageLoading = import('./garage3d').then(({ GaragePreview }) => {
    garage3d = new GaragePreview($<HTMLCanvasElement>('car-3d'), id => save.horizonCity?.appearance[id]);
    garage3d?.show(preview);
    status.textContent = '';
  }).catch(() => { status.textContent = '預覽載入失敗，點此重試；仍可比較及選用車款。'; })
    .finally(() => { garageLoading = null; });
}
$('car-preview-status').addEventListener('click', loadGaragePreview);
const fmtNT = (n: number) => `NT$ ${n.toLocaleString()}`;
function refreshGarage() {
  horizonCity?.renderAppearance();
  const list = $('car-list'), have = ownedCars(), m = money();
  $('wallet').textContent = fmtNT(m);
  garage3d?.show(preview);
  for (const b of list.children) {
    const id = (b as HTMLElement).dataset.id!, v = vehicleById(id);
    b.classList.toggle('on', id === preview.id);
    b.classList.toggle('mine', id === chosen.id);
    b.classList.toggle('locked', !have.has(id));
    b.querySelector('small')!.textContent = have.has(id) ? '' : `🔒 ${v.price.toLocaleString()}`;
  }
  // 車子介紹：名稱、說明、四項性能長條（0~100 分）
  const s = preview.spec, kmh = Math.round(s.vmax * 3.6);
  const f01 = (x: number, lo: number, hi: number) => Math.max(0.06, Math.min(1, (x - lo) / (hi - lo)));
  const bar = (label: string, f: number, txt: string) => `<div class="m-stat"><span>${label}</span><i style="--f:${(f * 100).toFixed(0)}%"></i><em>${txt}</em></div>`;
  const score = (f: number) => String(Math.round(f * 100));
  const fa = f01(s.engine, 5, 15), fg = f01(s.grip, 10, 24), fm = f01(s.mass, 0.4, 1.6);
  $('car-note').innerHTML = `<b class="m-cn">${preview.name}</b><span class="m-cd">${preview.note}</span>`
    + bar('速度上限', f01(kmh, 100, 340), `${kmh} km/h`) + bar('加速', fa, score(fa)) + bar('操控', fg, score(fg)) + bar('重量', fm, score(fm));
  const current = chosen.spec;
  const delta = (n: number, digits = 1) => `${n > 0 ? '+' : ''}${n.toFixed(digits)}`;
  $('car-compare').textContent = preview.id === chosen.id ? '這是目前使用的車輛。' :
    `相較目前使用的「${chosen.name}」：速度上限 ${delta((s.vmax - current.vmax) * 3.6, 0)} km/h、引擎 ${delta(s.engine - current.engine)}、抓地 ${delta(s.grip - current.grip)}、重量 ${delta(s.mass - current.mass, 2)}。`;
  const use = $<HTMLButtonElement>('car-use');
  use.textContent = preview.id === chosen.id ? '使用中' : '使用這台車';
  use.disabled = preview.id === chosen.id || !have.has(preview.id);
  const buy = $<HTMLButtonElement>('car-buy');
  const owned = have.has(preview.id);
  buy.style.display = owned ? 'none' : '';
  if (!owned) {
    buy.disabled = m < preview.price;
    buy.textContent = m >= preview.price ? `購買 ${preview.name}（${fmtNT(preview.price)}）` : `${preview.name} ${fmtNT(preview.price)}：還差 ${fmtNT(preview.price - m)}（開計程車、贏比賽賺錢）`;
  }
  // 烤漆：自己的車才能換；小黃是計程車，不換色
  const pl = $('paint-list');
  pl.innerHTML = '';
  pl.style.display = owned && preview.id !== 'taxi' ? '' : 'none';
  if (owned && preview.id !== 'taxi') {
    const pv = playerCars.get(preview.id as VehicleId)!, cur = save.paint?.[preview.id] ?? pv.baseColor, bought = new Set(save.paints?.[preview.id] ?? []);
    const label = document.createElement('span');
    label.textContent = '烤漆';
    pl.appendChild(label);
    for (const c of [pv.baseColor, ...PAINTS.filter((p) => p !== pv.baseColor)]) {
      const sw = document.createElement('button');
      const free = c === pv.baseColor || bought.has(c);
      sw.style.background = c;
      const selected = pendingPaint?.id === preview.id ? pendingPaint.color : cur;
      sw.className = (c === selected ? 'on ' : '') + (free ? '' : 'locked');
      const colorName = c === pv.baseColor ? '原廠色' : paintNames[c] ?? c;
      sw.title = `${colorName}：${free ? '已擁有，點選試色' : `${fmtNT(PAINT_PRICE)}，點選試色`}`;
      sw.setAttribute('aria-label', sw.title);
      sw.setAttribute('aria-pressed', String(c === selected));
      sw.addEventListener('click', () => {
        pendingPaint = { id: preview.id, color: c };
        refreshGarage();
      });
      pl.appendChild(sw);
    }
    const tip = document.createElement('small');
    tip.textContent = `每色 ${fmtNT(PAINT_PRICE)}；先試色，確認購買才扣款`;
    pl.appendChild(tip);
  }
  const pending = pendingPaint?.id === preview.id ? pendingPaint : null;
  const pv = playerCars.get(preview.id as VehicleId);
  const freePaint = !!pending && (pending.color === pv?.baseColor || (save.paints?.[preview.id] ?? []).includes(pending.color));
  const applyPaint = $<HTMLButtonElement>('paint-apply');
  applyPaint.hidden = !pending; $('paint-cancel').hidden = !pending;
  applyPaint.disabled = !pending || (!freePaint && m < PAINT_PRICE);
  applyPaint.textContent = freePaint ? '套用這個顏色' : `購買並套用（${fmtNT(PAINT_PRICE)}）`;
  $('paint-preview-note').textContent = pending ? `試色：${paintNames[pending.color] ?? '原廠色'}。${!freePaint && m < PAINT_PRICE ? `還差 ${fmtNT(PAINT_PRICE - m)}。` : ''}目前尚未套用或扣款。` : '烤漆可先試色，再確認套用。車況依車款分別保存。';
}
{
  const list = $('car-list');
  for (const v of VEHICLES) {
    const b = document.createElement('button');
    b.dataset.id = v.id;
    b.innerHTML = `<i style="background:${v.color}"></i>${v.name}<small></small>`;
    b.addEventListener('click', () => {
      preview = v; pendingPaint = null;
      refreshGarage();
    });
    list.appendChild(b);
  }
  $('car-use').addEventListener('click', () => {
    if (!ownedCars().has(preview.id)) return;
    finishDrift('bank');
    if (preview.id !== 'police' && police?.suspect) { police.endPursuit('cancelled'); syncPoliceCareer(); toast('已換車，巡邏追緝任務結束', ''); }
    chosen = preview; damage.useVehicle(chosen.id); save.car = preview.id; save.damage = damage.snapshot(); writeSave(); refreshGarage();
  });
  $('car-buy').addEventListener('click', () => {
    if (ownedCars().has(preview.id) || money() < preview.price) return;
    finishDrift('bank');
    save.owned = [...(save.owned ?? []), preview.id];
    if (preview.id !== 'police' && police?.suspect) { police.endPursuit('cancelled'); syncPoliceCareer(); toast('已換車，巡邏追緝任務結束', ''); }
    chosen = preview;
    damage.useVehicle(chosen.id); save.damage = damage.snapshot();
    save.car = preview.id;
    setMoney(money() - preview.price, `購車：${preview.name}`);
    toast(`🚗 買下 ${preview.name}！`, '');
  });
  refreshGarage();
}
$('paint-cancel').addEventListener('click', () => { pendingPaint = null; refreshGarage(); });
$('paint-apply').addEventListener('click', () => {
  const p = pendingPaint;
  if (!p || p.id !== preview.id || !ownedCars().has(p.id)) return;
  const pv = playerCars.get(p.id as VehicleId)!;
  const bought = new Set(save.paints?.[p.id] ?? []), free = p.color === pv.baseColor || bought.has(p.color);
  if (!free && money() < PAINT_PRICE) return;
  pendingPaint = null;
  if (!free) { save.paints = { ...save.paints, [p.id]: [...bought, p.color] }; setMoney(money() - PAINT_PRICE, '烤漆購買'); }
  save.paint = { ...save.paint, [p.id]: p.color }; pv.setPaint(p.color); damage.refreshPaint(); writeSave(); refreshGarage();
});
horizonCity = mountHorizonCity({
  cityHost: $('evolution-city-page'), passport: $('passport-page').querySelector('.card')!, garage: $('paint-list').parentElement!, save,
  landmarks: () => landmarks, router: () => router, selectedCar: () => preview.id,
  persist: writeSave, notify: text => toast(text, ''), canOpen: () => !expeditionBusy() && !streetResultOpen() && !document.hidden && !nexusCoop?.active && !nexusCoop?.busy && !summitCityRace?.active && !summitCityRace?.busy && !(typeof summitDuty !== 'undefined' && (summitDuty?.active || summitDuty?.busy)),
  schoolOpen: () => { cityEntryIntent.invalidate(); evolutionCity?.invalidate(); evolutionCity?.suspend(); input.release(); pause(); menu.classList.add('hidden'); $('evolution-city-overlay').classList.add('hidden'); },
  schoolClose: () => { input.release(); $('evolution-city-overlay').classList.remove('hidden'); },
  navigate: async (l, isCurrent) => {
    if (!isCurrent() || taxiOn() || streetRacing() || police?.active || evolutionCity?.active) return false;
    const origin = state; if(!await userStart())return false; if (!isCurrent() || state !== origin) return false;
    if (!await ensureStreetSystems() || !isCurrent() || state !== origin) return false;
    if (state !== 'free') { saveSeasonCheckpoint(); mode = 'free'; field.hide(); hideMenu(); beginFree(); }
    closePassport(); closeMap(); setNav(l.x, l.z, l.nm); return true;
  },
  appearance: (id, value) => { const pv = playerCars.get(id as VehicleId); if (pv) applyAppearance(pv.model, id, value); },
  challengeWon: () => ['pursuit', 'defend', 'rain'].some(id => !!challengeRecords.get(challengeRecordKey(trackStamp(track), id))?.wins),
  controlHint: action => controlHints.label(action),
});
for (const [id, pv] of playerCars) applyAppearance(pv.model, id, save.horizonCity?.appearance[id]);
nexusWorkshop = mountNexusWorkshop({
  isCity: !CIRCUIT, scene, car: fcar, collider:()=>collider, input:()=>input.read(), capture:()=>{renderer.render(scene,camera);return renderer.domElement;}, prepare: async () => { if(!await userStart())return false; return ensureStreetSystems(); },
  city: () => cityDataRef, roads: () => roadNet, landmarks: () => landmarks,
  canEnter: () => !expeditionBusy() && !CIRCUIT && !nexusCoop?.active && !nexusCoop?.busy && !summitCityRace?.active && !summitCityRace?.busy && !summitCityRace?.opened && !(typeof summitDuty !== 'undefined' && (summitDuty?.active || summitDuty?.busy || summitDuty?.opened)) && !nexusCoop?.opened && !horizonCity?.opened && !driftChallenge.active && !streetResultOpen() && !taxiOn() && !streetRacing() && !police?.active && !evolutionCity?.active && !horizonSession && state !== 'race' && state !== 'countdown' && state !== 'settling',
  pause, release: () => input.release(), notify: text => toast(text, ''),
  enter: () => { stopHorizonSession(); practiceRun?.stop(); practiceRewind.clear(); if (practiceUi) practiceUi.hud.hidden = true; cancelPendingStreetSeriesStart(); finishDrift('cancel'); stopPolice(); sr?.cancel(); nav = null; qualiRun = false; mode = 'free'; field.hide(); hideMenu(); closeMap(); $('sr-result').classList.add('hidden'); state = 'free'; camSnap = true; clock.getDelta(); },
  leave: () => { input.release(); navArrows.update(null, 0, 0, 0); camSnap = true; clock.getDelta(); },
  weather: () => timeKind,
  setWeather: value => { timeKind = value as TimeKind; weather.pick(timeKind, true); applyWeather(); },
  visible: () => state === 'free' && !mapOpen,
  vmax: id => vehicleById(id).spec.vmax,
  hints: () => `${controlHints.label('left')}／${controlHints.label('right')} · ${controlHints.label('throttle')} · ${controlHints.label('brake')}`,
  suggestions: () => (sr?.challenges ?? []).map(c => ({ name: c.def.title, path: c.path })),
  online: def => summitCityRace?.open(def),
  drive: (dt, def) => {
    const spec = vehicleById(def.car).spec, wet = def.weather === 'rain' || def.weather === 'rainnight';
    fcar.spec = { ...spec, grip: spec.grip * (wet ? .82 : 1) };
    const controls = input.read(); fcar.drift = !!controls.handbrake && Math.abs(fcar.v) > 8;
    const impact = fcar.update(dt, controls.steer, controls.throttle, controls.brake, collider);
    sound.setEngine(def.car); sound.engine(.15 + .55 * carGear(Math.abs(fcar.v)).rpm, controls.throttle ? 1 : .2, true);
    if (impact > 6 && performance.now() - lastHitSound > 120) { sound.hit(impact * 2, 'wall'); lastHitSound = performance.now(); }
    return impact;
  },
});
for (const id of ['btn-free','btn-taxi','btn-duel','btn-drift-practice','btn-city-challenges','btn-gp','btn-start','btn-season','btn-horizon-weekend','btn-drift-challenge','btn-passport']) $(id).addEventListener('click', () => { nexusWorkshop?.close(); nexusWorkshop?.stop(); }, { capture: true });
$('btn-repair').addEventListener('click', event => { if (nexusWorkshop?.ownsDriving) { event.preventDefault(); event.stopImmediatePropagation(); toast('工坊挑戰不計車損；請離開挑戰後再維修一般車輛。', ''); } }, { capture: true });
if (location.hash.startsWith('#challenge=') || new URLSearchParams(location.search).has('workshop')) { void nexusWorkshop.open(); }
// Cooperation has its own session and results. Entering never converts freight points to the single-player wallet.
let coopReturnPosition: { x: number; z: number; h: number; y: number } | null = null;
nexusCoop = mountNexusCoop({
  scene, host: $('btn-city-challenges').parentElement!, isCity: !CIRCUIT,car:fcar,collider:()=>collider,input:()=>{const c=input.read();return{steer:c.steer,throttle:c.throttle,brake:c.brake,handbrake:!!c.handbrake,active:true};}, roads: () => roadNet, landmarks: () => landmarks,
  canEnter: () => !expeditionBusy() && !CIRCUIT && !summitCityRace?.active && !summitCityRace?.busy && !summitCityRace?.opened && !summitDuty?.active && !summitDuty?.busy && !summitDuty?.opened && !streetResultOpen() && !taxiOn() && !streetRacing() && !police?.active && !evolutionCity?.active && !horizonCity?.opened && !driftChallenge.active && !nexusWorkshop?.busy && !horizonSession && state !== 'race' && state !== 'countdown' && state !== 'settling',
  open: () => { input.release(); if (state === 'free' || state === 'race' || state === 'countdown') pause(); menu.classList.add('hidden'); },
  close: () => { input.release(); if (nexusCoop?.active) { mode = 'free'; state = 'free'; hideMenu(); clock.getDelta(); } else showMenu(state === 'paused'); },
  enter: async (depot, isCurrent) => {
    const origin = state; if(!await userStart())return false; if (!isCurrent() || state !== origin) return false;
    const ready = await ensureStreetSystems(); if (!isCurrent() || !ready || state !== origin) return false;
    if (summitCityRace?.active || summitCityRace?.busy || summitDuty?.active || summitDuty?.busy || taxiOn() || streetRacing() || police?.active || evolutionCity?.active || driftChallenge.active) return false;
    if (!isCurrent()) return false;
    saveSeasonCheckpoint(); coopReturnPosition = { x: fcar.x, z: fcar.z, h: fcar.h, y: fcar.y };
    finishDrift('cancel'); stopPolice(); sr?.cancel(); updateOffer(null); nav = null; mode = 'free'; field.hide(); hideMenu(); if (!isCurrent()) return false; beginFree();
    for (const id of ['dmg', 'btn-repair', 'btn-pursuit', 'drift-hud']) $(id).style.display = 'none'; $('wanted').className = '';
    if (!isCurrent()) return false;
    fcar.place(depot.x, depot.z, depot.h, depot.y); camSnap = true; clock.getDelta(); return true;
  },
  left: () => { if (coopReturnPosition) { const p = coopReturnPosition; coopReturnPosition = null; fcar.place(p.x, p.z, p.h, p.y); } nav = null; camSnap = true; sound.engine(0, 0, false); },
  position: () => ({ x: fcar.x, z: fcar.z, y: fcar.y, h: Math.atan2(Math.sin(fcar.h), Math.cos(fcar.h)), speed: Math.hypot(fcar.vx, fcar.vz), driving: state === 'free' && !mapOpen }),
  vehicle: () => chosen.id,
  relocate: p => { fcar.place(p.x, p.z, p.h, p.y); camSnap = true; },
  isDriving: () => state === 'free' && mode === 'free' && !mapOpen && !document.hidden,
  navigate: station => { setNav(station.x, station.z, station.name); }, notify: text => toast(text, ''),
});
// A new mode explicitly leaves the cooperative room before reusing its car or task systems.
for (const id of ['btn-free', 'btn-taxi', 'btn-duel', 'btn-drift-practice', 'btn-drift-challenge', 'btn-gp', 'btn-start', 'btn-season', 'btn-horizon-weekend', 'btn-city-challenges']) $(id).addEventListener('click', () => {
  const wasActive = !!nexusCoop?.active;
  if (wasActive || nexusCoop?.busy || nexusCoop?.opened) { nexusCoop.leave(); nexusCoop.close(); if (wasActive) toast('已離開城市合作房，未交付貨物退回待領。', ''); }
}, { capture: true });
for (const id of ['car-use', 'car-buy', 'btn-reset']) $(id)?.addEventListener('click', event => {
  if (!nexusCoop?.active) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (id === 'btn-reset') nexusCoop.returnDepot(); else toast('請先離開城市合作房，再更換車款。', '');
}, { capture: true });
for (const id of ['btn-repair', 'btn-passport', 'map-passport']) $(id).addEventListener('click', event => {
  if (!nexusCoop?.active && !nexusCoop?.busy && !summitCityRace?.active && !summitCityRace?.busy && !summitDuty?.active && !summitDuty?.busy) return; event.preventDefault(); event.stopImmediatePropagation(); toast('請先離開目前多人房或結束勤務，再使用單人維修或探索功能。', '');
}, { capture: true });
summitCityRace = mountSummitCityRace({
  scene, host: $('btn-city-challenges').parentElement!, isCity: !CIRCUIT, car: fcar, city: () => cityDataRef, collider: () => collider,
  prepare: async () => { if(!await userStart())return false; return ensureStreetSystems(); },
  canEnter: () => !expeditionBusy() && !CIRCUIT && !summitDuty?.active && !summitDuty?.busy && !summitDuty?.opened && !nexusWorkshop?.busy && !nexusCoop?.active && !nexusCoop?.busy && !nexusCoop?.opened && !horizonCity?.opened && !streetResultOpen() && !taxiOn() && !streetRacing() && !police?.active && !evolutionCity?.active && !driftChallenge.active && !horizonSession && state !== 'race' && state !== 'countdown' && state !== 'settling',
  open: () => { input.release(); if (state === 'free' || state === 'race' || state === 'countdown') pause(); menu.classList.add('hidden'); },
  close: () => { input.release(); if (summitCityRace?.active) { mode = 'free'; state = 'free'; hideMenu(); clock.getDelta(); } else showMenu(state === 'paused'); },
  enter: () => { saveSeasonCheckpoint(); finishDrift('cancel'); stopPolice(); sr?.cancel(); nav = null; mode = 'free'; field.hide(); hideMenu(); beginFree(); camSnap = true; clock.getDelta(); },
  leave: () => { input.release(); nav = null; camSnap = true; sound.engine(0, 0, false); clock.getDelta(); },
  input: () => { const c = input.read(); return { steer: c.steer, throttle: c.throttle, brake: c.brake, handbrake: !!c.handbrake }; },
  visible: () => state === 'free' && !mapOpen, release: () => input.release(), focusDriving: () => renderer.domElement.focus({ preventScroll: true }), notify: text => toast(text, ''),
  weather: () => timeKind, setWeather: value => { timeKind = value as TimeKind; weather.pick(timeKind, true); applyWeather(); },
});
for (const id of ['btn-free','btn-taxi','btn-duel','btn-drift-practice','btn-city-challenges','btn-gp','btn-start','btn-season','btn-horizon-weekend','btn-drift-challenge','btn-passport']) $(id).addEventListener('click', () => { if (summitCityRace?.active || summitCityRace?.busy) summitCityRace.leave(); }, { capture: true });
for (const id of ['car-use','car-buy','btn-reset','btn-repair','map-passport']) $(id)?.addEventListener('click', event => { if (!summitCityRace?.active && !summitCityRace?.busy) return; event.preventDefault(); event.stopImmediatePropagation(); toast('請先離開城市競速房，再更換車款、重置或維修。', ''); }, { capture: true });
if (new URLSearchParams(location.search).has('cityrace')) setTimeout(() => summitCityRace?.open(), 0);
// Summit duties use isolated vehicle geometry and records; no legacy PB/economy mutations.
summitDuty = mountSummitDuty({
  bell: () => sound.beep(880, .18),
  city: () => cityDataRef, collider: () => collider, controls: () => input.read(),
  focusDriving: () => { renderer.domElement.tabIndex = 0; renderer.domElement.setAttribute('aria-label', '城市勤務駕駛畫面'); renderer.domElement.focus({ preventScroll: true }); },
  host: $('btn-city-challenges').parentElement!, scene, car: fcar, isCity: !CIRCUIT, router: () => router,
  canEnter: () => !expeditionBusy() && !CIRCUIT && !summitCityRace?.active && !summitCityRace?.busy && !summitCityRace?.opened && !nexusCoop?.opened && !streetResultOpen() && !taxiOn() && !streetRacing() && !police?.active && !evolutionCity?.active && !horizonCity?.opened && !driftChallenge.active && !horizonSession && !nexusWorkshop?.busy && !nexusWorkshop?.ownsDriving && !nexusCoop?.active && !nexusCoop?.busy && state !== 'race' && state !== 'countdown' && state !== 'settling',
  prepare: async () => { if(!await userStart())return false; return ensureStreetSystems(); },
  enter: () => { saveSeasonCheckpoint(); stopHorizonSession(); practiceRun?.stop(); practiceRewind.clear(); cancelPendingStreetSeriesStart(); finishDrift('cancel'); stopPolice(); sr?.cancel(); nav = null; qualiRun = false; mode = 'free'; field.hide(); hideMenu(); closeMap(); state = 'free'; camView = 'chase'; camSnap = true; for (const id of ['dmg','btn-repair','btn-pursuit','drift-hud','drift-coach']) $(id).style.display = 'none'; $('wanted').className = ''; clock.getDelta(); },
  leave: () => { nav = null; navArrows.update(null, 0, 0, 0); camSnap = true; sound.engine(0, 0, false); clock.getDelta(); },
  panel: open => { if (open) { if (state === 'free') pause(); menu.classList.add('hidden'); } else if (summitDuty?.active) { state = 'free'; mode = 'free'; hideMenu(); clock.getDelta(); } else showMenu(state === 'paused'); },
  driving: () => state === 'free' && !mapOpen && !document.hidden,
  release: () => input.release(), notify: text => toast(text, ''),
  drive: dt => { const c = input.read(); fcar.drift = false; const hit = fcar.update(dt, c.steer, c.throttle, c.brake, collider); sound.setEngine('pickup'); sound.engine(.15 + Math.min(.6, Math.abs(fcar.v) / 35), c.throttle ? 1 : .2, true); if (hit > 4) sound.hit(hit, 'wall'); return hit; },
});
for (const id of ['btn-free','btn-taxi','btn-duel','btn-drift-practice','btn-city-challenges','btn-gp','btn-start','btn-season','btn-horizon-weekend','btn-drift-challenge','btn-passport']) $(id).addEventListener('click', () => { summitDuty?.close(); summitDuty?.stop(); }, { capture: true });
for (const id of ['car-use','car-buy','btn-repair','btn-passport','map-passport']) $(id)?.addEventListener('click', event => { if (!summitDuty?.active && !summitDuty?.busy) return; event.preventDefault(); event.stopImmediatePropagation(); toast('請先結束勤務還車，再使用單人車庫、維修或探索功能。', ''); }, { capture: true });
mountSummitNavigation({ host: document.querySelector<HTMLElement>('#map-page .map-side')!, router: () => router, roads: () => roadNet, landmarks: () => landmarks, position: () => ({ x: fcar.x, z: fcar.z, y: fcar.y, h: fcar.h }), target: () => nav, changed: () => { if (nav) { nav.path = null; nav.ys = null; nav.t = 99; } } });
if (new URLSearchParams(location.search).has('duty')) summitDuty.open();
// Expedition modes borrow a car without writing their position/spec/weather into legacy saves.
type ExpeditionPose={x:number;z:number;y:number;h:number};
let orbitLocalRoads:import('./nexus-workshop').WorkshopRoads|null=null;
let expeditionReturn:{pose:ExpeditionPose;spec:typeof fcar.spec;geometry:typeof fcar.geometry;weather:TimeKind;camera:typeof camView;navigation:NavigationTarget|null}|null=null;
function restoreExpedition(){
 const old=expeditionReturn;expeditionReturn=null;expeditionVehicleId=null;input.release();
 if(!old)return;
 // Returning a borrowed car must not resume the solo simulation behind a room panel.
 state='paused';pausedFrom='free';
 if(old){fcar.spec=old.spec;fcar.geometry=old.geometry;fcar.place(old.pose.x,old.pose.z,old.pose.h,old.pose.y);timeKind=old.weather;timeSel.value=timeKind;weather.pick(timeKind,true);applyWeather();camView=old.camera;}
 nav=old.navigation;navArrows.update(null,0,0,0);camSnap=true;sound.engine(0,0,false);clock.getDelta();
}
const canEnterExpedition=(owner?:'rally'|'practice'|'aster'|CedarOwner|'city-replay'|'aster-replay')=>!CIRCUIT&&!cedarOtherBusy(owner)&&(owner==='aster'||!(asterGames?.active||asterGames?.busy||asterGames?.opened))&&(owner==='rally'||!(frontierRally?.active||frontierRally?.busy||frontierRally?.opened))&&(owner==='practice'||!(frontierTandemPractice?.active||frontierTandemPractice?.busy||frontierTandemPractice?.opened))&&(owner==='city-replay'||!(frontierCityReplay?.active||frontierCityReplay?.busy))&&!nexusCoop?.active&&!nexusCoop?.busy&&!nexusCoop?.opened&&!summitCityRace?.active&&!summitCityRace?.busy&&!summitCityRace?.opened&&!summitDuty?.active&&!summitDuty?.busy&&!summitDuty?.opened&&!nexusWorkshop?.ownsDriving&&!nexusWorkshop?.busy&&!horizonCity?.opened&&!taxiOn()&&!streetRacing()&&!police?.active&&!evolutionCity?.active&&!driftChallenge.active&&!horizonSession&&!streetResultOpen()&&state!=='race'&&state!=='countdown'&&state!=='settling';
async function enterExpedition(p:ExpeditionPose,current:()=>boolean,owner?:'rally'|'practice'|'aster'|CedarOwner|'city-replay'|'aster-replay'){
 const origin=state;if(!await userStart())return false;if(!current()||state!==origin)return false;
 if(!await ensureStreetSystems()||!current()||state!==origin||!canEnterExpedition(owner))return false;
 saveSeasonCheckpoint();expeditionReturn={pose:{x:fcar.x,z:fcar.z,y:fcar.y,h:fcar.h},spec:fcar.spec,geometry:fcar.geometry,weather:timeKind,camera:camView,navigation:nav?structuredClone(nav):null};
 stopHorizonSession();practiceRun?.stop();practiceRewind.clear();if(practiceUi)practiceUi.hud.hidden=true;cancelPendingStreetSeriesStart();finishDrift('cancel');stopPolice();sr?.cancel();updateOffer(null);nav=null;qualiRun=false;mode='free';field.hide();hideMenu();closeMap();beginFree();
 timeKind='day';weather.pick(timeKind,true);applyWeather();
 fcar.place(p.x,p.z,p.h,p.y);camView='chase';camSnap=true;
 for(const id of ['dmg','btn-repair','btn-pursuit','drift-hud','drift-coach'])$(id).style.display='none';$('wanted').className='';input.release();clock.getDelta();return current();
}
const expeditionInput=()=>{const c=input.read();return{steer:c.steer,throttle:c.throttle,brake:c.brake,handbrake:!!c.handbrake,active:true};};
const expeditionOpen=()=>{input.release();if(state==='free'||state==='race'||state==='countdown')pause();menu.classList.add('hidden');};
const expeditionClose=()=>{input.release();if(expeditionOwned()){mode='free';state='free';hideMenu();clock.getDelta();queueMicrotask(()=>{if(!expeditionOwned()||state!=='free')return;installHarborAccessibility().refresh();renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','城市駕駛畫面');renderer.domElement.focus({preventScroll:true});});}else{if(state!=='paused')state='menu';showMenu(state==='paused');}};
const expeditionDriving=()=>state==='free'&&mode==='free'&&!mapOpen&&!document.hidden&&expeditionHud.editor.hidden&&menu.classList.contains('hidden')&&!document.querySelector('.overlay:not(.hidden)');
expeditionSocial=mountExpeditionSocial({scene,camera:()=>camera,host:$('btn-city-challenges').parentElement!,isCity:!CIRCUIT,car:fcar,collider:()=>collider,input:expeditionInput,
 roads:()=>orbitLocalRoads,
 prepare:async()=>{if(!await userStart())return false;if(!await ensureStreetSystems())return false;const data=cityDataRef;if(!data)return false;const {WorkshopRoads}=await import('./nexus-workshop');orbitLocalRoads??=new WorkshopRoads(data);return true;},
 canEnter:()=>canEnterExpedition()&&!expeditionDuty?.active&&!expeditionDuty?.busy&&!expeditionDuty?.opened,
 enter:enterExpedition,open:expeditionOpen,close:expeditionClose,left:restoreExpedition,isDriving:expeditionDriving,notify:text=>toast(text,''),vehicle:()=>chosen.id,
 configure:(id,w)=>{expeditionVehicleId=id;timeKind=w==='dry'?'day':w;weather.pick(timeKind,true);applyWeather();},
 replay:async archive=>{await frontierCityReplay?.open(archive);},
});
expeditionDuty=mountExpeditionDuty({scene,host:$('btn-city-challenges').parentElement!,isCity:!CIRCUIT,car:fcar,city:()=>cityDataRef,collider:()=>collider,input:expeditionInput,
 canEnter:()=>canEnterExpedition()&&!expeditionSocial?.active&&!expeditionSocial?.busy&&!expeditionSocial?.opened,
 enter:enterExpedition,open:expeditionOpen,close:expeditionClose,left:restoreExpedition,isDriving:expeditionDriving,notify:text=>toast(text,''),
 relocate:p=>{fcar.place(p.x,p.z,p.h,p.y);camSnap=true;},navigate:p=>setNav(p.x,p.z,p.name),
 drive:dt=>{const c=input.read();fcar.drift=false;const hit=fcar.update(dt,c.steer,c.throttle,c.brake,collider);sound.setEngine('pickup');sound.engine(.15+Math.min(.6,Math.abs(fcar.v)/35),c.throttle?1:.2,true);return hit;},
 replay:async archive=>{await frontierCityReplay?.open(archive);},
});
const noOtherCityRoom=()=>!(expeditionSocial?.active||expeditionSocial?.busy||expeditionSocial?.opened||expeditionDuty?.active||expeditionDuty?.busy||expeditionDuty?.opened);
frontierRally=mountFrontierRally({scene,host:$('btn-city-challenges').parentElement!,isCity:!CIRCUIT,car:fcar,city:()=>cityDataRef,collider:()=>collider,input:expeditionInput,
 prepare:async()=>{if(!await userStart())return false;return !!await ensureStreetSystems();},canEnter:()=>canEnterExpedition('rally')&&noOtherCityRoom(),
 enter:(_definition,route,current)=>enterExpedition({...route.start,y:route.start.y+ROAD_Y},current,'rally'),leave:restoreExpedition,
 open:expeditionOpen,close:expeditionClose,visible:expeditionDriving,release:()=>input.release(),
 focusDriving:()=>{if(expeditionDriving()){renderer.domElement.tabIndex=0;renderer.domElement.focus({preventScroll:true});}},notify:text=>toast(text,''),weather:()=>timeKind,
 setWeather:value=>{timeKind=['dusk','day','night','rain','rainnight','auto'].includes(value)?value as TimeKind:'day';weather.pick(timeKind,true);applyWeather();},
});
frontierTandemPractice=mountFrontierTandemPractice({scene,host:$('btn-city-challenges').parentElement!,isCity:!CIRCUIT,car:fcar,
 canEnter:()=>canEnterExpedition('practice')&&noOtherCityRoom(),enter:(pose,current)=>enterExpedition(pose,current,'practice'),
 open:expeditionOpen,close:expeditionClose,left:restoreExpedition,isDriving:expeditionDriving,notify:text=>toast(text,''),
 configure:()=>{timeKind='day';weather.pick(timeKind,true);applyWeather();},
 drive:dt=>{const c=input.read();fcar.drift=!!c.handbrake&&Math.abs(fcar.v)>8;const hit=fcar.update(dt,c.steer,c.throttle,c.brake,collider);sound.setEngine('muscle');sound.engine(.15+Math.min(.6,Math.abs(fcar.v)/35),c.throttle?1:.2,true);return hit;},
});
asterGames=mountAsterGames({scene,camera:()=>camera,host:$('btn-city-challenges').parentElement!,isCity:!CIRCUIT,car:fcar,collider:()=>collider,input:expeditionInput,
 roads:()=>orbitLocalRoads,prepare:async()=>{if(!await userStart())return false;return !!await ensureStreetSystems();},
 canEnter:()=>canEnterExpedition('aster')&&noOtherCityRoom(),enter:(pose,current)=>enterExpedition(pose,current,'aster'),
 open:expeditionOpen,close:expeditionClose,left:restoreExpedition,isDriving:expeditionDriving,notify:text=>toast(text,''),vehicle:()=>chosen.id,
 controlsReleased:()=>!input.tilt||input.getTiltState().status!=='ready'||Math.abs(input.tiltRaw-input.tiltZero)<=input.tiltDead,
 registerHud:element=>expeditionHud.register({id:'mission',label:'合作角色／任務',element,group:'mission',active:()=>!!asterGames?.active}),
 openReplay:value=>cedarAsterReplay?.open(value)??Promise.resolve(false),
 openRolePractice:async lesson=>{
  const available=()=>!document.hidden&&!asterGames?.active&&!asterGames?.busy&&!asterGames?.opened&&canEnterExpedition('aster')&&noOtherCityRoom();
  if(!available()||!await requestCityChallenges('horizon-school-entry')||!available())return false;
  const target=document.getElementById('school-open-'+lesson) as HTMLButtonElement|null;
  if(!target||target.disabled||!target.getClientRects().length||target.closest('.hidden'))return false;
  target.click();return !!horizonCity?.opened&&horizonCity.school.id===lesson;
 },
 configure:id=>{expeditionVehicleId=id;timeKind='day';weather.pick(timeKind,true);applyWeather();},
});
function cedarCityHooks(owner:CedarOwner):import('./cedar-city-ui').CedarCityUiOptions{return {scene,camera:()=>camera,host:$('btn-city-challenges').parentElement!,isCity:!CIRCUIT,car:fcar,city:()=>cityDataRef,collider:()=>collider,input:expeditionInput,
 roads:()=>orbitLocalRoads,prepare:async()=>{if(!await userStart())return false;if(!await ensureStreetSystems()||!cityDataRef)return false;const {WorkshopRoads}=await import('./nexus-workshop');orbitLocalRoads??=new WorkshopRoads(cityDataRef);return true;},
 canEnter:()=>canEnterExpedition(owner)&&noOtherCityRoom(),enter:(pose,current)=>enterExpedition(pose,current,owner),open:expeditionOpen,close:expeditionClose,left:restoreExpedition,isDriving:expeditionDriving,notify:text=>toast(text,''),vehicle:()=>chosen.id,
 controlsReleased:()=>!input.tilt||input.getTiltState().status!=='ready'||Math.abs(input.tiltRaw-input.tiltZero)<=input.tiltDead,
 registerHud:(element,id,label)=>expeditionHud.register({element,id,label,group:id,active:()=>id==='practice'?!!cedarDual?.active:id==='battle'?!!cedarEscort?.active:id==='rides'?!!cedarRides?.active:id==='team-orienteer'?!!cedarOrienteer?.active:id==='dawn-hide'?!!dawnHide?.active:id==='dawn-puzzle'?!!dawnPuzzle?.active:id==='dawn-ball'?!!dawnBall?.active:false}),
 configure:id=>{expeditionVehicleId=id;timeKind='day';weather.pick(timeKind,true);applyWeather();},
};}
cedarDual=mountCedarDualPractice(cedarCityHooks('cedar-dual'));
cedarEscort=mountCedarEscortBattle(cedarCityHooks('cedar-escort'));
cedarOrienteer=mountCedarTeamOrienteer(cedarCityHooks('cedar-orienteer'));
cedarRides=mountCedarRides(cedarCityHooks('cedar-rides'));
const dawnIsolation=new DawnSceneIsolation(scene,new Set([world.sun,world.hemi,world.sky,camera]));
let dawnArenaReturn: { surface: typeof FreeCar.surface; mapDisplay: string; cameraPosition: THREE.Vector3; viewDist: number } | null = null;
function isolateDawnArena(active: boolean, arena?: import('../shared/dawn-games').DawnArena) {
  const map = $('minimap');
  if (active) {
    if (!dawnArenaReturn) {
      dawnArenaReturn = { surface: FreeCar.surface, mapDisplay: map.style.display, cameraPosition: camera.position.clone(), viewDist: Q.viewDist };
      cityStream?.suspend();
    }
    const y = arena?.center.y ?? 0;
    FreeCar.surface = (_x, _z, _prior, out) => Object.assign(out ?? { y, seg: null }, { y, seg: null });
    map.style.display = 'none';
    dawnIsolation.set(true);
    return;
  }
  const original = dawnArenaReturn;
  if (!original) return;
  dawnArenaReturn = null;
  dawnIsolation.set(false);
  FreeCar.surface = original.surface;
  map.style.display = original.mapDisplay;
  camera.position.copy(original.cameraPosition);
  cullAcc = 0;
  cityStream?.resume(original.cameraPosition.x, original.cameraPosition.z, original.viewDist);
}
dawnHide=mountDawnHide(cedarCityHooks('dawn-hide'));
dawnPuzzle=mountDawnPuzzle(cedarCityHooks('dawn-puzzle'));
dawnBall=mountDawnBall({...cedarCityHooks('dawn-ball'),isolate:isolateDawnArena});
let dawnMasteryStorage:Storage|null=null;try{dawnMasteryStorage=localStorage;}catch{/* Existing storage protection remains authoritative. */}
const dawnMastery=new DawnMastery({storage:dawnMasteryStorage,canWrite:()=>getSaveWriterState().phase==='ready'});
const dawnMasteryUi=mountDawnMastery($('practice-host'),dawnMastery,{
 openDual:(lesson,role)=>{void(async()=>{if(!await cedarDual?.open())return;await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));const lessonSelect=document.getElementById('cedar-dual-lesson') as HTMLSelectElement|null,roleSelect=document.getElementById('cedar-dual-role') as HTMLSelectElement|null;if(lessonSelect&&!lessonSelect.disabled){lessonSelect.value=lesson;lessonSelect.dispatchEvent(new Event('change',{bubbles:true}));}if(roleSelect&&!roleSelect.disabled){roleSelect.value=role;roleSelect.dispatchEvent(new Event('change',{bubbles:true}));}})();},
 openRides:category=>cedarRides?.open(category==='practice'?'solo':'coop'),
});
let dawnMasteryAt=-Infinity,dawnMasteryPhase='';
function observeDawnMastery(){
 const practice=cedarDual?.practice,local=cedarRides?.local,client=cedarRides?.client,room=client?.room;
 const key=[practice?.phase,practice?.role,local?.phase,room?.runId,room?.phase].join(':'),now=performance.now();if(key===dawnMasteryPhase&&now-dawnMasteryAt<250)return;dawnMasteryPhase=key;dawnMasteryAt=now;
 if(practice)dawnMastery.observeDual(practice.snapshot(),practice);
 if(local)dawnMastery.observeRides(local.snapshot(),{source:'live-local',category:'practice',sessionKey:local,selfSlot:0});
 else if(room&&client?.self)dawnMastery.observeRides(room,{source:'live-server',category:'human',sessionKey:room.runId,selfSlot:client.self.slot});
 dawnMasteryUi.refresh();
}

let frontierReplayReturn:{weather:TimeKind;camera:typeof camView;mode:Mode}|null=null;
frontierCityReplay=mountFrontierCityReplay({scene,canvas:renderer.domElement,capture:()=>{if(frontierCityReplay?.active)camera.copy(frontierCityReplay.camera);if(composer)composer.render();else renderer.render(scene,camera);return renderer.domElement;},host:$('btn-city-challenges').parentElement!,
 canOpen:()=>canEnterExpedition('city-replay')&&noOtherCityRoom(),
 prepare:async current=>{const origin=state;if(!await userStart())return false;if(!current()||origin!==state)return false;return !!await ensureStreetSystems()&&current()&&origin===state&&!expeditionSocial?.active&&!expeditionDuty?.active;},
 begin:archive=>{frontierReplayReturn={weather:timeKind,camera:camView,mode};input.release();state='paused';mode='free';hideMenu();hud.classList.add('hidden');closeMap();timeKind=archive.weather==='dry'?'day':archive.weather;weather.pick(timeKind,true);applyWeather();sound.engine(0,0,false);clock.getDelta();},
 end:()=>{input.release();const old=frontierReplayReturn;frontierReplayReturn=null;if(old){timeKind=old.weather;camView=old.camera;mode=old.mode;weather.pick(timeKind,true);applyWeather();}state='paused';camSnap=true;showMenu(true);clock.getDelta();},notify:text=>toast(text,''),
});
let cedarReplayReturn:{weather:TimeKind;camera:typeof camView;mode:Mode}|null=null;
cedarAsterReplay=mountCedarAsterReplay({scene,host:$('btn-city-challenges').parentElement!,canOpen:()=>canEnterExpedition('aster-replay')&&noOtherCityRoom(),
 prepare:async current=>{const origin=state;if(!await userStart())return false;return current()&&origin===state&&!!await ensureStreetSystems()&&current()&&origin===state;},
 begin:source=>{cedarReplayReturn={weather:timeKind,camera:camView,mode};input.release();state='paused';mode='free';hideMenu();hud.classList.add('hidden');closeMap();if(source.canUseCity){timeKind='day';weather.pick(timeKind,true);applyWeather();}sound.engine(0,0,false);clock.getDelta();},
 end:()=>{input.release();const old=cedarReplayReturn;cedarReplayReturn=null;if(old){timeKind=old.weather;camView=old.camera;mode=old.mode;weather.pick(timeKind,true);applyWeather();}state='paused';camSnap=true;showMenu(true);clock.getDelta();},notify:text=>toast(text,''),
});
// Capture catches lazy buttons created later as well as the original menu entries.
const expeditionTransitions=new Set(['btn-free','btn-taxi','taxi-resume-continue','practice-start','season-continue','btn-duel','btn-drift-practice','btn-city-challenges','btn-gp','btn-start','btn-season','btn-horizon-weekend','btn-drift-challenge','btn-passport','btn-nexus-workshop','btn-nexus-coop','btn-summit-city-race','btn-summit-duty','btn-multiplayer','btn-splitscreen','btn-expedition-daily']);
document.addEventListener('click',event=>{const id=(event.target as Element)?.closest('button,a')?.id;if(!id)return;
 if(id==='btn-dawn-hide'||id==='btn-dawn-puzzle'||id==='btn-dawn-ball'||id==='btn-cedar-dual'||id==='btn-cedar-escort'||id==='btn-cedar-orienteer'||id==='btn-cedar-rides'||id==='btn-aster-games'||expeditionTransitions.has(id)||id==='btn-frontier-rally'||id==='btn-frontier-tandem-practice'){if(id!=='btn-dawn-hide')dawnHide?.stop();if(id!=='btn-dawn-puzzle')dawnPuzzle?.stop();if(id!=='btn-dawn-ball')dawnBall?.stop();if(id!=='btn-cedar-orienteer'){cedarOrienteer?.stop();if(cedarOrienteer?.opened)cedarOrienteer.close();}if(id!=='btn-cedar-rides'){cedarRides?.stop();if(cedarRides?.opened)cedarRides.close();}if(id!=='btn-cedar-dual'){cedarDual?.stop();if(cedarDual?.opened)cedarDual.close();}if(id!=='btn-cedar-escort'){cedarEscort?.stop();if(cedarEscort?.opened)cedarEscort.close();}cedarAsterReplay?.stop();if(id!=='btn-aster-games')asterGames?.stop();frontierCityReplay?.stop();expeditionSocial?.stop();expeditionSocial?.close();expeditionDuty?.stop();if(expeditionDuty?.opened)expeditionDuty.close();if(id!=='btn-frontier-rally'){frontierRally?.leave();if(frontierRally?.opened)frontierRally.close();}if(id!=='btn-frontier-tandem-practice'){frontierTandemPractice?.stop();if(frontierTandemPractice?.opened)frontierTandemPractice.close();}}
 if(['car-use','car-buy','btn-reset','btn-repair','btn-passport','map-passport'].includes(id)&&expeditionOwned()){event.preventDefault();event.stopImmediatePropagation();if(id==='btn-reset'&&expeditionDuty?.active)expeditionDuty.invalidate();else if(id==='btn-reset'&&frontierTandemPractice?.active)frontierTandemPractice.invalidate();else toast('請先離開目前的城市任務並還車。','');}
},{capture:true});
addEventListener('pagehide',()=>{if(ctxLostNow)return;dawnHide?.stop();dawnPuzzle?.stop();dawnBall?.stop();cedarOrienteer?.stop();cedarRides?.stop();cedarDual?.stop();cedarEscort?.stop();cedarAsterReplay?.stop();asterGames?.stop();frontierCityReplay?.stop();expeditionSocial?.stop();expeditionDuty?.stop();frontierRally?.leave();frontierTandemPractice?.stop();});
const expeditionQuery=new URLSearchParams(location.search);
if(expeditionQuery.has('cedarOrienteer'))setTimeout(()=>cedarOrienteer?.open(),0);
if(expeditionQuery.has('cedarRides'))setTimeout(()=>cedarRides?.open(),0);
if(expeditionQuery.has('cedarDual'))setTimeout(()=>cedarDual?.open(),0);
if(expeditionQuery.has('cedarEscort'))setTimeout(()=>cedarEscort?.open(),0);
if(['dual','escort'].includes(expeditionQuery.get('asterGames')??''))setTimeout(()=>asterGames?.open(expeditionQuery.get('asterGames') as 'dual'|'escort'),0);
if(expeditionQuery.has('social'))setTimeout(()=>expeditionSocial?.open(...beaconSocialQuery(expeditionQuery)),0);
if(expeditionQuery.has('crew')||expeditionQuery.has('regularity'))setTimeout(()=>expeditionDuty?.open(expeditionQuery.has('regularity')?'rally':'crew'),0);
if(expeditionQuery.has('rally'))setTimeout(()=>frontierRally?.open(),0);
if(expeditionQuery.has('tandemPractice'))setTimeout(()=>frontierTandemPractice?.open(),0);

// 選單分頁：開始／車庫／設定／紀錄
function menuTab(t: string) {
  if (t === 'records') { updateEconomyUi(); updateLastTaxiTrip(); }
  if (t === 'garage') loadGaragePreview();
  for (const b of document.querySelectorAll<HTMLElement>('.m-tabs button')) b.classList.toggle('on', b.dataset.tab === t);
  for (const p of document.querySelectorAll<HTMLElement>('.m-pane')) p.classList.toggle('on', p.dataset.pane === t);
  document.querySelector('.m-main')?.scrollTo(0, 0);
}
for (const b of document.querySelectorAll<HTMLElement>('.m-tabs button')) b.addEventListener('click', () => menuTab(b.dataset.tab!));
// 賽道：台北信義街道賽＋2026 賽曆 23 站。按「大獎賽」「計時賽」先進選賽道頁：上面是目前這條（直接開始），
// 下面是全部賽道的卡片；換賽道＝帶 ?circuit=…&pick=gp|tt 重新載入，載完直接回到選賽道頁
let pickMode: 'gp' | 'tt' = 'gp';
type CircuitOutlines = Record<string, { d: string; start: [number, number] }>;
let outlines: CircuitOutlines | null = null;
let outlineJob: Promise<CircuitOutlines> | null = null;
function loadOutlines() {
  if (outlines) return Promise.resolve(outlines);
  return outlineJob ??= fetchJsonWithRetry<CircuitOutlines>('/data/circuits/outlines.json', { timeoutMs: 15000, idleTimeoutMs: 6000, retries: 1, label: '賽道縮圖' })
    .then((o) => (outlines = o)).catch(() => ({})).finally(() => { outlineJob = null; });
}
const SVGNS = 'http://www.w3.org/2000/svg';
const elx = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
/** 賽道外型（tools/build-outlines.mjs 產生）：發光底線＋賽道線＋起點 */
function outlineSvg(id: string, cls: string) {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('class', cls);
  const o = outlines?.[id];
  if (o) {
    for (const c of ['glow', 'line']) { const p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', o.d); p.setAttribute('class', c); svg.appendChild(p); }
    const s = document.createElementNS(SVGNS, 'circle');
    s.setAttribute('cx', String(o.start[0])); s.setAttribute('cy', String(o.start[1])); s.setAttribute('r', '3.2');
    svg.appendChild(s);
  }
  return svg;
}
function renderPicker() {
  const cur = CIRCUIT?.id ?? '';
  $('cp-eyebrow').textContent = pickMode === 'gp' ? '大獎賽 · 排位賽＋正賽 · 22 台車' : '計時賽 · 單圈挑戰最快圈';
  // 目前這條賽道：外型大圖＋資料＋開始
  const hero = $('cp-hero');
  hero.innerHTML = '';
  hero.appendChild(outlineSvg(cur || 'taipei', 'cp-map'));
  const box = elx('div', 'cp-info');
  const round = CIRCUIT ? `第 ${String(CIRCUITS.indexOf(CIRCUIT) + 1).padStart(2, '0')} 站 · ${CIRCUIT.flag} ${CIRCUIT.place}` : '🇹🇼 主場 · 台北市信義區';
  box.append(elx('small', 'cp-round', round), elx('h3', '', CIRCUIT ? CIRCUIT.gp : '台北街道賽'), elx('p', 'cp-name', CIRCUIT ? CIRCUIT.name : '信義區真實街道 · 101 腳下'));
  const facts = elx('div', 'cp-facts');
  const fact = (k: string, v: string) => { const d = elx('div'); d.append(elx('small', '', k), elx('b', '', v)); facts.appendChild(d); };
  if (CIRCUIT && circuitData) {
    const f = circuitData.info, rec = f.lapRecord;
    fact('長度', `${(f.lengthKm ?? circuitData.lengthM / 1000).toFixed(3)} km`);
    fact('彎道', f.turns != null ? `${f.turns} 個・${circuitData.direction === 'clockwise' ? '順時針' : '逆時針'}` : '—');
    fact('首屆大獎賽', f.firstGp != null ? String(f.firstGp) : '—');
    if (rec) fact('單圈紀錄', `${rec.time}（${rec.driver}，${rec.year}）`);
    if (f.corners?.length) fact('知名彎道', f.corners.slice(0, 3).join('、'));
  } else {
    fact('長度', `${(track.length / 1000).toFixed(3)} km`);
    fact('特色', '真實街道、高樓夾道');
  }
  const best = bestLapOf(cur), gpBest = gpBestLapOf(cur);
  // 計時賽的最快圈（乾淨的一圈）與大獎賽的最快圈（吃尾流、車陣裡）分開顯示；選的是大獎賽時兩個都列出來
  fact(pickMode === 'gp' ? '計時賽最快圈' : '你的最快圈', best != null ? fmt(best) : '還沒跑過');
  fact('紀錄規則', selectedRecordRules() === '2026' ? '2026' : '經典');
  const legacy = legacyBestLapOf(cur);
  if (legacy != null) fact('舊紀錄（規則未知）', fmt(legacy));
  if (pickMode === 'gp') fact('正賽最快圈', gpBest != null ? fmt(gpBest) : '還沒跑過');
  // 理論最佳：三個分段各自的最佳加起來（同一圈不一定全部跑出來，但代表你已經證明過做得到）
  const secs = save.sectors;
  if (pickMode === 'tt' && best != null && secs.every((s) => s != null)) {
    const ideal = secs.reduce((a, s) => a + (s as number), 0);
    if (ideal < best - 0.0005) fact('理論最佳', `${fmt(ideal)}（分段最佳加總）`);
  }
  box.appendChild(facts);
  // 線上排行榜（只收台北信義街道賽的計時賽）：從選賽道頁就能看，不用跑去「紀錄」分頁
  if (pickMode === 'tt' && !CIRCUIT) {
    const lb = elx('button', 'ghost-btn cp-lb', '🌐 線上排行榜') as HTMLButtonElement;
    lb.addEventListener('click', () => $('btn-lb').click());
    box.appendChild(lb);
  }
  const go = elx('button', 'primary cp-go', !cityReady ? '載入中…' : pickMode === 'gp' ? '▶ 開始大獎賽' : '▶ 開始計時賽') as HTMLButtonElement;
  go.disabled = !cityReady;
  go.addEventListener('click', () => void (pickMode === 'gp' ? startGp() : startTt()));
  box.appendChild(go);
  hero.appendChild(box);
  // 全部賽道
  const grid = $('cp-grid');
  grid.innerHTML = '';
  const card = (id: string, no: string, flag: string, gp: string, name: string) => {
    const b = elx('button', 'cp-card' + (id === cur ? ' on' : '')) as HTMLButtonElement;
    b.appendChild(outlineSvg(id || 'taipei', 'cp-thumb'));
    const t = elx('span', 'cp-txt');
    t.append(elx('small', '', `${no} ${flag}`), elx('b', '', gp), elx('em', '', name));
    const bl = bestLapOf(id);
    if (bl != null) t.appendChild(elx('i', '', `最快 ${fmt(bl)}`));
    b.appendChild(t);
    if (id === cur) b.appendChild(elx('span', 'cp-tag', '目前'));
    b.addEventListener('click', () => {
      if (id === cur) { hero.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      const q = new URLSearchParams();
      if (id) q.set('circuit', id);
      q.set('pick', pickMode);
      location.search = q.toString();
    });
    grid.appendChild(b);
  };
  card('', '主場', '🇹🇼', '台北街道賽', '信義區真實街道');
  CIRCUITS.forEach((c, k) => card(c.id, String(k + 1).padStart(2, '0'), c.flag, c.gp, c.name));
}
function openPicker(m: 'gp' | 'tt') {
  pickMode = m;
  renderPicker();
  void loadOutlines().then(renderPicker);
  menuTab('circuits');
  document.querySelector('.m-tabs button[data-tab="play"]')?.classList.add('on'); // 選賽道頁屬於「開始」
}
$('cp-back').addEventListener('click', () => menuTab('play'));
if (CIRCUIT) document.querySelector('[data-pane="play"] .m-eyebrow')!.textContent = `${CIRCUIT.flag} ${CIRCUIT.gp} · ${CIRCUIT.place}`;
// 各國賽道沒有城市：自由駕駛、計程車、街頭對決改成「回台北」（重新載入台北街景）；要比其他程式的點擊先處理
if (CIRCUIT) for (const id of ['btn-free', 'btn-taxi', 'btn-duel', 'btn-drift-practice']) $(id).addEventListener('click', (e) => { e.stopImmediatePropagation(); location.search = ''; }, { capture: true });
{
  const p = new URLSearchParams(location.search).get('pick');
  if (p === 'gp' || p === 'tt') openPicker(p); // 剛換完賽道：回到選賽道頁
}
if (!BOT) setupInstall($('m-install')); // 「加到主畫面」提示（install.ts）
function showMenu(paused: boolean) {
  if (typeof horizonSession !== 'undefined' && horizonSession) { saveHorizonCheckpoint(); if (!paused) stopHorizonSession(); }
  if (typeof practiceRewind !== 'undefined') { practiceRewind.clear(); updatePracticeRewindUi(); }
  if (horizonUi) horizonUi.hud.hidden = true;
  input.release();
  if (typeof gpChallengeIntent !== 'undefined') gpChallengeIntent++;
  if (typeof ghostShareUi !== 'undefined') ghostShareUi?.invalidate();
  if (!paused && typeof stopGpChallenge === 'function') stopGpChallenge();
  else if (typeof gpChallengeUi !== 'undefined' && gpChallengeUi) gpChallengeUi.hud.hidden = true;
  practiceIntent++; if (practiceUi) practiceUi.hud.hidden = true;
  cityJobsUi?.refreshPolice(); racingTools?.renderTt();
  if (streetResultOpen()) { menu.classList.add('hidden'); return; }
  $<HTMLSelectElement>('opt-rules').disabled = paused && mode === 'race';
  $('menu-best').textContent = save.best != null ? `街道賽最快圈 ${fmt(save.best)}` : '';
  const free = $<HTMLButtonElement>('btn-free'), race = $<HTMLButtonElement>('btn-start');
  free.disabled = race.disabled = !cityReady;
  $('btn-resume').style.display = paused ? '' : 'none';
  $('btn-voyager-photo').style.display = paused ? '' : 'none';
  $('free-label').textContent = !cityReady ? '載入台北街景中…' : '自由駕駛';
  race.style.display = cityReady ? '' : 'none';
  for (const id of ['btn-gp', 'btn-duel', 'btn-taxi']) {
    const b = $<HTMLButtonElement>(id);
    b.disabled = !cityReady;
    b.style.display = cityReady ? '' : 'none';
  }
  $('free-reset').hidden = !!CIRCUIT || !validFreePos(save.freePos) || !cityReady; // 有記住的位置才顯示「從 101 出發」
  $<HTMLButtonElement>('btn-drift-practice').disabled = !cityReady;
  // 各國賽道：沒有城市，自由駕駛、計程車、街頭對決改成「回台北」（按了重新載入台北街景）
  if (CIRCUIT) {
    $('free-label').textContent = '回台北自由駕駛';
    for (const id of ['btn-free', 'btn-taxi', 'btn-duel']) { const b = $<HTMLButtonElement>(id); b.style.display = ''; b.disabled = false; }
  }
  if (document.querySelector('.m-pane.on[data-pane="circuits"]')) renderPicker(); // 載入完成：開始按鈕可以按了
  $('menu-best').textContent = `${selectedRecordRules() === '2026' ? '2026' : '經典'}規則` + (save.best != null ? ` · ${CIRCUIT ? CIRCUIT.name : '街道賽'}最快圈 ${fmt(save.best)}` : ' · 尚無計時紀錄');
  const legacy = legacyBestLapOf(CIRCUIT?.id ?? '');
  $('legacy-record-note').textContent = legacy == null ? '' : `舊紀錄 ${fmt(legacy)}（規則未知，已保留；不混入目前規則與新排行榜）。`;
  updateLastTaxiTrip();
  updateEconomyUi();
  updateSeasonUi();
  updateTaxiResumeUi(); renderProfileTools(); updatePinnedTargets();
  menu.classList.remove('hidden');
  hud.classList.add('hidden');
}
function hideMenu() {
  input.release();
  ghostShareUi?.invalidate();
  if (gpChallenge.active && (mode !== 'race' || raceKind !== 'gp')) stopGpChallenge();
  if (gpChallenge.active && gpChallengeUi) gpChallengeUi.hud.hidden = false;
  menu.classList.add('hidden');
  hud.classList.remove('hidden');
  hud.dataset.mode = mode;
  if (practiceUi && practiceRun?.active) practiceUi.hud.hidden = false;
  if (horizonSession && save.horizonRacing?.weekend) horizonUi?.progress(save.horizonRacing.weekend, horizonSession, horizonSession === 'qualifying' ? lapTime : field.raceTime);
}
async function userStart() {
  sound.start();
  if (steerMode === 'tilt') {
    const ok = await input.enableTilt();
    if (!ok) toast('無法使用陀螺儀，改用觸控轉向', '');
  }
  const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
  try {
    if (!document.fullscreenElement && el.requestFullscreen && TOUCH) {
      await el.requestFullscreen();
      await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape');
    }
  } catch { /* iPhone 沒有全螢幕 API，略過 */ }
  const ticket=++dawnEntryTicket,origin=state;
  const ready=await dawnCityScene.request(()=>ticket===dawnEntryTicket&&state===origin&&!document.hidden&&!ctxLostNow);
  return ready;
}
const cityEntryIntent = new CityEntryIntent();
bindCityEntryCancellation(cityEntryIntent, document, window);
function beginCityEntry(button: HTMLButtonElement, page: string, list: HTMLElement) {
  const originState = state, originMode = mode;
  return cityEntryIntent.begin(button, () => state === originState && mode === originMode
    && !$<HTMLElement>(page).classList.contains('hidden') && button.isConnected && list.contains(button));
}
async function startTt(current:()=>boolean=()=>true):Promise<boolean> {
  if (typeof stopGpChallenge === 'function') stopGpChallenge();
  if(!await userStart())return false;
  if(!current()||document.hidden||ctxLostNow)return false;
  finishDrift('bank');
  saveSeasonCheckpoint();
  abandonTaxi();
  sr?.cancel(); // 街頭對決進行到一半從暫停選單跑去計時賽：對決要結束，不然回自由駕駛時還在背景跑
  mode = 'race';
  raceKind = 'tt';
  hideMenu();
  beginCountdown();
  return true;
}
$('btn-start').addEventListener('click', () => openPicker('tt'));
async function startGp() {
  if (typeof stopGpChallenge === 'function') stopGpChallenge();
  if(!await userStart())return false;
  if (resumeSeasonRound()) return;
  finishDrift('bank');
  abandonTaxi();
  sr?.cancel(); // 同上：街頭對決要結束
  mode = 'race';
  lastGrid = null;
  if (opts.quali || inSeasonRound()) { startQuali(); return; } // 賽季那一站一定先排位
  raceKind = 'gp';
  hideMenu();
  beginCountdown();
}
$('btn-gp').addEventListener('click', () => openPicker('gp'));

// ---------------------------------------------------------------- 賽季模式（season.ts）
const SEASON = new URLSearchParams(location.search).has('season');
const teamOf = (name: string) => field.racers.find((r) => r.name === name)?.team ?? '';
const seasonDone = () => !!save.season && save.season.round >= seasonLength(save.season);
let seasonGrid: string[] = []; // 這一站的發車順序（記進結果）
/** 現在這個頁面是不是賽季目前要跑的那一站 */
const inSeasonRound = () => SEASON && !!CIRCUIT && !!save.season && seasonCircuitId(save.season) === CIRCUIT.id;
if (BOT && SEASON && CIRCUIT && !save.season) {
  save.season = defaultSeason(+(new URLSearchParams(location.search).get('laps') ?? 3), 'normal', 'classic', 1);
  save.season.round = CIRCUITS.indexOf(CIRCUIT); // 測試：直接從這一站開始賽季
}
// 舊存檔相容：沒有固定圈數／難度／規則／種子的賽季，補上預設值
if (save.season) {
  const ss0 = save.season;
  ss0.laps ??= 3; ss0.diff ??= 'normal'; ss0.rules ??= 'classic'; ss0.form ??= {}; ss0.no ??= (save.seasonHistory?.length ?? 0) + 1;
  ss0.seed ??= (ss0.results.length * 2654435761 + 12345) >>> 0;
  // 未完賽舊季採公開的新決勝規則；已結算舊季與既有歷史／獎金不重算。
  if (!ss0.paid && ss0.round < seasonLength(ss0)) ss0.tieBreak ??= 'recent-finish-v1';
}
const goSeasonRound = () => { const id = save.season && seasonCircuitId(save.season); if (id) location.search = `?circuit=${id}&season=1`; };
/** 賽季這一站：把設定頁裡「比賽」的幾個選項鎖起來，顯示賽季固定的值 */
function lockSeasonOptions() {
  const ss = save.season;
  const on = inSeasonRound() && !!ss;
  for (const [id, v] of [['opt-laps', String(ss?.laps ?? 3)], ['opt-diff', ss?.diff ?? 'normal'], ['opt-rules', ss?.rules ?? 'classic']] as const) {
    const el = $<HTMLSelectElement>(id);
    if (on) { el.value = v; el.disabled = true; el.title = '賽季中整季固定'; } else { el.disabled = false; el.title = ''; }
  }
  const q = $<HTMLInputElement>('opt-quali');
  q.disabled = on; if (on) q.checked = true;
  const attempts = $<HTMLSelectElement>('opt-quali-attempts');
  attempts.disabled = on;
  attempts.title = on ? '賽季中玩家與 AI 固定各一次排位機會' : '';
  if (on) attempts.value = '1';
}
function updateSeasonUi() {
  const ss = save.season;
  $('season-sub').textContent = !ss ? '可選 3／6／12／23 站 · 累積車手與車隊積分' : seasonDone() ? `${seasonLength(ss)} 站賽季完成！再開新的一季` : `繼續：${roundName(ss.round, ss)}`;
  const banner = $('season-banner');
  banner.hidden = !inSeasonRound();
  if (inSeasonRound()) {
    const rows = driverStandings(ss!, teamOf), k = rows.findIndex((r) => r.name === '你');
    banner.innerHTML = '';
    const b = document.createElement('b');
    b.textContent = `🏆 2026 賽季 第 ${ss!.round + 1} / ${seasonLength(ss!)} 站 · ${ss!.laps} 圈`;
    banner.append(b, document.createTextNode(k >= 0 ? `　你目前第 ${k + 1} 名、${rows[k].pts} 分。` : ''));
    banner.append(document.createTextNode(ss!.pending?.checkpoint ? '已有續賽檢查點，按「賽季模式」繼續；回放從檢查點起記錄。' : '每圈與暫停會保存檢查點；中斷後可續賽。'));
  }
  lockSeasonOptions();
}
/** 開新賽季：先問圈數／難度／規則（整季固定） */
function openNewSeason() {
  seasonEditor.reset(23);
  $<HTMLSelectElement>('sn-length').value = '23';
  $<HTMLSelectElement>('sn-laps').value = '3';
  $<HTMLSelectElement>('sn-diff').value = $<HTMLSelectElement>('opt-diff').value;
  $<HTMLSelectElement>('sn-rules').value = $<HTMLSelectElement>('opt-rules').value;
  $('season-new').classList.remove('hidden');
  updateSeasonStartLabel();
}
function updateSeasonStartLabel() {
  const choice = seasonEditor.readCalendar(+$<HTMLSelectElement>('sn-length').value);
  const first = choice.ok ? (typeof choice.calendar === 'number' ? seasonCalendar(defaultSeason(3, 'normal', 'classic', 1, choice.calendar))[0] : choice.calendar[0]) : null;
  $('sn-go').textContent = first ? `開始：第 1 站 ${CIRCUITS.find(c => c.id === first)?.gp ?? first}` : '開始自訂賽季（請先選擇賽道）';
}
$('season-editor').addEventListener('change', updateSeasonStartLabel);
$('season-editor').addEventListener('click', updateSeasonStartLabel);
$('sn-length').addEventListener('change', updateSeasonStartLabel);
$('sn-cancel').addEventListener('click', () => $('season-new').classList.add('hidden'));
$('sn-go').addEventListener('click', () => {
  const choice = seasonEditor.readCalendar(+$<HTMLSelectElement>('sn-length').value);
  if (!choice.ok) { toast(choice.error, 'bad'); return; }
  $('season-new').classList.add('hidden');
  const no = (save.seasonHistory?.length ?? 0) + 1;
  save.season = defaultSeason(+$<HTMLSelectElement>('sn-laps').value, $<HTMLSelectElement>('sn-diff').value, $<HTMLSelectElement>('sn-rules').value, no, choice.calendar);
  writeSave();
  goSeasonRound();
});
/**
 * 賽季這一站：開始。暫停中的賽季站（排位或正賽進行到一半）按下去是「回到那場比賽」，不是重開——
 * 以前一律 startGp()：從排位重來，而且 beginCountdown 會用新的 pending 蓋掉舊的，原本那場連棄賽都不算。
 * 反過來也等於撞車了就暫停、按賽季模式重比，可以無限重來，跟「賽季中同一站不能重比」互相矛盾
 */
const resumeSeasonRound = () => {
  if (inSeasonRound() && save.season?.pending?.checkpoint && state !== 'paused') {
    void restoreSeasonCheckpoint(); return true;
  }
  if (state !== 'paused' || mode !== 'race' || (pausedFrom !== 'race' && pausedFrom !== 'countdown')) return false;
  if (!inSeasonRound() || !(raceKind === 'gp' || qualiRun)) return false; // 暫停前真的在這一站的排位／正賽裡
  $('btn-resume').click();
  return true;
};
/** 保存可完整還原的全場檢查點；不保存大量回放座標，避免超過瀏覽器容量。 */
function saveSeasonCheckpoint(persist = true) {
  if (typeof horizonSession !== 'undefined' && horizonSession) { saveHorizonCheckpoint(persist); return; }
  if (typeof horizonFieldOwned !== 'undefined' && horizonFieldOwned) return;
  if (typeof gpChallenge !== 'undefined' && gpChallenge.active) return;
  if (BOT || mode !== 'race' || raceKind !== 'gp' || !inSeasonRound() || field.ttMode) return;
  const p = save.season?.pending;
  if (!p || p.id !== CIRCUIT!.id) return;
  p.elapsed = field.raceTime;
  p.checkpoint = { trackV: trackStamp(track), race: field.snapshot(), savedAt: Date.now(),
    player: { lap, lapTime, lastLap, sectorIdx, sectorStart, lapValid, lapSectors: [...lapSectors] } };
  if (persist) writeSave();
}
let restoringSeason = false;
async function restoreSeasonCheckpoint() {
  if (typeof stopGpChallenge === 'function') stopGpChallenge();
  if (restoringSeason) return;
  const p = save.season?.pending, cp = p?.checkpoint;
  if (!cp || !inSeasonRound()) return;
  restoringSeason = true;
  try {
    if(!await userStart())return false;
    if (cp.trackV !== trackStamp(track) || !field.restore(cp.race)) {
      toast('續賽資料與目前賽道不符；可在賽季頁明確選擇放棄本站。', 'bad'); return;
    }
    finishDrift('bank'); abandonTaxi(); sr?.cancel(); stopPolice();
    mode = 'race'; raceKind = 'gp'; qualiRun = false; field.ttMode = false;
    selectRecordRules(field.rules);
    checkTrackStamp(trackStamp(track));
    ({ lap, lapTime, lastLap, sectorIdx, sectorStart } = cp.player);
    lapValid = cp.player.lapValid ?? true;
    // 舊檢查點沒有分段，保留未知值；不可沿用進入續賽前的場次或捏造分段。
    lapSectors = cp.player.lapSectors ? [...cp.player.lapSectors] : [null, null, null];
    sessionLaps.clear(); renderSessionLaps();
    dawnGpInitial=null;dawnGpChanged=false;dawnGpId=dawnNewGpId();racingTools?.resetRace({ resumed: true }); racingTools?.observeRace(field, lapValid);
    deltaAcc = deltaHoldUntil = clearSectorsAt = 0;
    $('delta').textContent = '';
    for (let s = 0; s < 3; s++) $('s' + s).className = '';
    seasonGrid = [...p.grid]; settled = null; gpRewarded = p.rewarded ?? false;
    hud.dataset.kind = 'gp'; hud.dataset.rules = field.rules;
    $('last').textContent = fmt(lastLap);
    $('best').textContent = fmt(save.gpBest ?? null);
    $('season-page').classList.add('hidden');
    hideMenu(); state = 'race'; camSnap = true; clock.getDelta();
    updateBrakingAssist(true);
    radio.reset(PLAYER_LIVERY.main); setRaceRain(field.wet > 0);
    toast(`已從 ${fmt(field.raceTime)} 的檢查點續賽；回放與本場圈表從此處開始記錄。`, '');
    if (field.me.finish != null) void completeGpResults();
  } finally { restoringSeason = false; }
}
$('btn-season').addEventListener('click', () => {
  if (!save.season || seasonDone()) { openNewSeason(); return; }
  if (resumeSeasonRound()) return;
  if (inSeasonRound()) void startGp(); else goSeasonRound();
});
// ---- 賽季總覽頁
const LINE_COLORS = ['#ff4d4d', '#ffb02e', '#4dd2ff', '#9b7bff', '#4dff9a', '#ffffff'];
function drawSeasonChart(ss: SeasonSave) {
  const cv = $<HTMLCanvasElement>('season-chart'), g = cv.getContext('2d')!;
  const W = cv.width, H = cv.height, L = 34, R = 10, T = 12, B = 22;
  g.clearRect(0, 0, W, H);
  const trend = pointsAfterEachRound(ss);
  const rows = driverStandings(ss, teamOf);
  const pick = rows.slice(0, 5).map((r) => r.name);
  if (!pick.includes('你') && trend.has('你')) pick.push('你');
  const n = Math.max(ss.results.length, 2);
  let mx = 10;
  for (const name of pick) for (const v of trend.get(name) ?? []) mx = Math.max(mx, v);
  mx = Math.ceil(mx / 25) * 25;
  const X = (i: number) => L + ((W - L - R) * i) / (n - 1), Y = (v: number) => H - B - ((H - T - B) * v) / mx;
  g.font = '11px sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'right';
  g.strokeStyle = 'rgba(255,255,255,0.1)'; g.fillStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1;
  for (let v = 0; v <= mx; v += mx / 4) { g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(W - R, Y(v)); g.stroke(); g.fillText(String(Math.round(v)), L - 4, Y(v)); }
  g.textAlign = 'center'; g.textBaseline = 'top';
  for (let i = 0; i < n; i += Math.max(1, Math.round(n / 8))) g.fillText(String(i + 1), X(i), H - B + 5);
  const legend = $('season-legend'); legend.innerHTML = '';
  pick.forEach((name, k) => {
    const col = name === '你' ? '#ff3b30' : LINE_COLORS[k % LINE_COLORS.length], a = trend.get(name) ?? [];
    g.strokeStyle = col; g.lineWidth = name === '你' ? 3.2 : 1.8; g.beginPath();
    a.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v))));
    g.stroke();
    if (a.length) { g.fillStyle = col; g.beginPath(); g.arc(X(a.length - 1), Y(a[a.length - 1]), 3.5, 0, 7); g.fill(); }
    const li = document.createElement('span'), dot = document.createElement('i');
    dot.style.background = col; li.append(dot, document.createTextNode(`${name} ${a[a.length - 1] ?? 0}`));
    legend.appendChild(li);
  });
}
function renderSeasonFight(ss: SeasonSave, rows: ReturnType<typeof driverStandings>) {
  const box = $('season-fight'), left = seasonLength(ss) - ss.round;
  const tf = titleFight(rows, '你', left, ss.round);
  box.innerHTML = '';
  const add = (html: string) => { const d = document.createElement('div'); d.innerHTML = html; box.appendChild(d); };
  if (!tf) { add('還沒有比賽結果。跑完第一站，這裡會顯示你的冠軍之路。'); return; }
  if (left <= 0) { add(`<b>賽季結束</b>　你第 <b>${tf.rank}</b> 名，${tf.pts} 分`); return; }
  add(`目前 <b>第 ${tf.rank} 名</b>　${tf.pts} 分　${tf.rank === 1 ? '（領先群）' : `落後 ${tf.leader} <b>${tf.gap}</b> 分`}`);
  add(`還剩 <b>${left}</b> 站，每站最多 ${POINTS[0] + FASTEST_LAP_POINT} 分 → 你最多還能拿 <b>${tf.max}</b> 分`);
  add(tf.clinched ? '<span class="ok">🏆 你已經確定拿下年度冠軍！</span>' : tf.canWin ? `<span class="ok">還有機會奪冠</span>　照目前的得分速度，還在爭冠的有 ${tf.contenders} 位` : '<span class="no">車手冠軍已經追不上了；車隊積分、單站勝利還是有意義</span>');
}
function renderSeasonRounds(ss: SeasonSave) {
  const tb = $('season-rounds');
  tb.innerHTML = '<tr><th>站</th><th>大獎賽</th><th>冠軍</th><th>發車→名次</th><th>得分</th></tr>';
  ss.results.forEach((r, i) => {
    const c = CIRCUITS.find((x) => x.id === r.id), pts = roundPoints(r).get('你') ?? 0, dnf = (r.dnf ?? []).includes('你');
    const tr = document.createElement('tr');
    if (dnf) tr.className = 'dnf';
    const you = r.you ? `${r.you.grid} → ${dnf ? '棄賽' : r.you.finish}` : `→ ${dnf ? '棄賽' : r.order.indexOf('你') + 1}`;
    for (const v of [String(i + 1), `${c?.flag ?? ''} ${c?.gp ?? r.id}`, r.order[0] + (r.fl ? '' : ''), you, `+${pts}`]) { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); }
    tb.appendChild(tr);
  });
  seasonCalendar(ss).slice(ss.round).forEach((id, offset) => {
    const c = CIRCUITS.find((c) => c.id === id), tr = document.createElement('tr');
    for (const value of [String(ss.round + offset + 1), `${c?.flag ?? ''} ${c?.gp ?? id}`, offset === 0 ? '下一站' : '未開賽', '—', '—']) { const td = document.createElement('td'); td.textContent = value; tr.appendChild(td); }
    tb.appendChild(tr);
  });
}
function renderSeasonHistory() {
  const tb = $('season-hist'), h = save.seasonHistory ?? [];
  tb.innerHTML = '<tr><th>季</th><th>你的名次</th><th>積分</th><th>勝場</th><th>年度冠軍</th></tr>';
  for (const r of [...h].reverse()) {
    const tr = document.createElement('tr');
    if (r.rank === 1) tr.className = 'me';
    for (const v of [`第 ${r.no} 季（${r.custom ? '自訂、' : ''}${r.rounds ?? CIRCUITS.length} 站${r.laps === 6 ? '、6 圈' : ''}）`, `第 ${r.rank} 名`, String(r.pts), String(r.wins), r.champion]) { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); }
    tb.appendChild(tr);
  }
  if (!h.length) tb.innerHTML = '<tr><td>還沒有跑完的賽季</td></tr>';
}
function showSeasonPage() {
  const ss = save.season ?? defaultSeason();
  const rows = driverStandings(ss, teamOf);
  const rule = document.querySelector<HTMLElement>('.season-countback');
  if (rule) rule.textContent = ss.tieBreak ? '同分依冠軍、亞軍等名次次數；仍相同則從最後一站往前比較分類名次（含棄賽排序）。車隊同樣比較當站兩車由前到後的名次。此規則決定冠軍、獎金與成就。' : '已結算舊季保留原歷史規則：同分比各名次次數，完全相同保留原順序；不追溯更改獎金與成就。';
  $('season-title').textContent = seasonDone() ? `🏆 2026 年度冠軍：${rows[0]?.name ?? ''}` : `2026 賽季（第 ${ss.no ?? 1} 季）`;
  $('season-page-sub').textContent = !save.season ? '按「賽季模式」選擇 3／6／12／23 站賽曆；短季獎金按站數比例，完整季成就需跑滿 23 站。' : seasonDone() ? `${seasonLength(ss)} 站全部比完。你是第 ${rows.findIndex((r) => r.name === '你') + 1} 名` : `已比完 ${ss.round} / ${seasonLength(ss)} 站，下一站：${roundName(ss.round, ss)}　· 每站 ${ss.laps} 圈`;
  $('season-drivers').innerHTML = standingsHtml(rows, '你', 99, ss.form);
  $('season-teams').innerHTML = '<tr><th>名次</th><th>車隊</th><th></th><th>積分</th></tr>' + teamStandings(rows).map((t, k) => `<tr><td>${k + 1}</td><td>${t.team}</td><td></td><td>${t.pts}</td></tr>`).join('');
  renderSeasonFight(ss, rows);
  drawSeasonChart(ss);
  renderSeasonRounds(ss);
  renderSeasonHistory();
  $('season-continue').style.display = save.season && !seasonDone() ? '' : 'none';
  $('season-abandon').hidden = !save.season?.pending;
  $('season-page').classList.remove('hidden');
}
document.querySelectorAll<HTMLButtonElement>('#season-tabs button').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('#season-tabs button').forEach((x) => x.classList.toggle('on', x === b));
  document.querySelectorAll('#season-page .stab').forEach((x) => x.classList.toggle('on', (x as HTMLElement).dataset.tab === b.dataset.tab));
}));
$('btn-season-table').addEventListener('click', showSeasonPage);
$('season-close').addEventListener('click', () => $('season-page').classList.add('hidden'));
$('season-continue').addEventListener('click', () => { $('season-page').classList.add('hidden'); if (resumeSeasonRound()) return; if (inSeasonRound()) void startGp(); else goSeasonRound(); });
$('season-reset').addEventListener('click', () => { if (!confirm('重新開始賽季？目前的積分會清掉')) return; $('season-page').classList.add('hidden'); openNewSeason(); });
$('season-abandon').addEventListener('click', () => {
  const ss = save.season, p = ss?.pending;
  if (!ss || !p || !confirm('放棄這一站並以棄賽結算？續賽檢查點將清除。')) return;
  const order = [...p.grid.filter((n) => n !== '你'), '你'];
  finishRound(ss, { id: p.id, order, grid: p.grid, dnf: ['你'], you: { grid: p.grid.indexOf('你') + 1, finish: order.length, pts: 0 } });
  showSeasonPage();
});
$('btn-next-round').addEventListener('click', () => { if (seasonDone()) location.search = '?showseason=1'; else goSeasonRound(); });
if (new URLSearchParams(location.search).has('showseason')) setTimeout(showSeasonPage, 300);
if (!BOT) settleAbandoned(); // 頁面載入時：上次賽季那一站開跑了沒比完 → 棄賽（測試用的 bot 會連跑多站，不處理）

/**
 * 賽季那一站「開跑了但沒有正常結束」就算棄賽：開跑時寫入 save.season.pending，正常結束時清掉。
 * 所以任何離開的方式（回主選單、切到別的模式、關頁面、重新整理）下一次載入時都會留下 pending，在這裡一次處理。
 * 例外：頁面剛載入、玩家還在同一站的選單等著按「開始」，pending 也是空的（沒開跑過就沒有標記）。
 */
function settleAbandoned() {
  const ss = save.season;
  if (!ss || !ss.pending || seasonDone()) return;
  const pend = ss.pending, c = CIRCUITS.find((c) => c.id === seasonCircuitId(ss));
  if (pend.checkpoint && c?.id === pend.id) return; // 重載保留檢查點，等待玩家按繼續。
  ss.pending = undefined;
  if (!c || c.id !== pend.id) { writeSave(); return; } // 標記對不上目前的站：清掉就好
  // 開跑不到 20 秒就離開／重整（誤觸、切 App 回來）不算棄賽
  if ((pend.elapsed ?? 0) < 20) { writeSave(); return; }
  // 棄賽排在最後、其他車手照發車順序（沒有這一站的比賽進度可用）
  const order = [...(pend.grid ?? []).filter((n) => n !== '你'), '你'];
  finishRound(ss, { id: c.id, order, dnf: ['你'], grid: pend.grid, you: { grid: pend.grid ? pend.grid.indexOf('你') + 1 : 0, finish: order.length, pts: 0 } });
  toast(`🏳️ 上次的「${c.gp}」沒有比完，算棄賽（0 分）`, 'bad');
}
/** 一站結束（正常完賽或棄賽）：寫入結果、更新車手狀態、跳到下一站；賽季跑完就發獎金、記歷屆 */
function finishRound(ss: SeasonSave, r: RoundResult) {
  ss.results.push(r);
  ss.round++;
  ss.pending = undefined;
  // 下一站的車手狀態：所有 AI 隨機漫步一點（種子固定＝同一季重載頁面結果一致）
  ss.form = nextForm(ss.form ?? {}, field.racers.filter((x) => !x.isPlayer).map((x) => x.name), ss.seed ?? 1, ss.round);
  if (ss.round >= seasonLength(ss)) settleSeason(ss);
  writeSave();
}
/** 賽季跑完：獎金、歷屆紀錄、成就統計（只會做一次） */
function settleSeason(ss: SeasonSave) {
  if (ss.paid) return;
  ss.paid = true;
  const rows = driverStandings(ss, teamOf), mi = rows.findIndex((r) => r.name === '你');
  const teams = teamStandings(rows), myTeam = teamOf('你');
  const rank = mi + 1, teamRank = teams.findIndex((t) => t.team === myTeam) + 1;
  const wins = rows[mi]?.wins ?? 0;
  const prize = seasonPrize(rank, teamRank, seasonLength(ss), ss.custom === true);
  (save.seasonHistory ??= []).push({ no: ss.no ?? 1, rank, pts: rows[mi]?.pts ?? 0, wins, champion: rows[0].name, team: rows[0].team, teamRank, laps: ss.laps ?? 3, rounds: seasonLength(ss), ...(ss.custom ? { custom: true } : {}) });
  if (isFullSeason(ss)) {
    stats.seasonsDone++;
    if (rank === 1) stats.seasonTitles++;
    if (teamRank === 1) stats.teamTitles++;
    stats.seasonWins = Math.max(stats.seasonWins, wins);
    if (wins >= seasonLength(ss)) stats.perfectSeason++;
  }
  earn(prize.cash, `賽季結算（${prize.parts.join('、')}）`);
  seasonPrizeText = prize.parts.join('　');
  checkAchievements(); // 結算發生在成績表（tickStats 只在開車時跑），要自己檢查成就
}
let seasonPrizeText = '';
/** 正賽結束：記下這一站的名次、更新積分榜、成績表下面顯示積分與「下一站」 */
function recordSeason(st: Racer[]) {
  const box = $('season-res'), next = $<HTMLButtonElement>('btn-next-round'), again = $('btn-again');
  if (!(inSeasonRound() && raceKind === 'gp')) { box.hidden = true; next.style.display = 'none'; again.style.display = ''; return; }
  const ss = save.season!;
  const me = st.findIndex((r) => r.isPlayer);
  // 最快圈：所有車手裡最快的一圈（沒完賽的也算，F1 規則是名次前十才加分，roundPoints 會處理）
  const fl = st.filter((r) => r.bestLap != null).sort((a, b) => a.bestLap! - b.bestLap!)[0];
  const result: RoundResult = { id: CIRCUIT!.id, order: st.map((r) => r.name), dnf: st.filter((r) => r.dnf).map((r) => r.name), fl: fl?.name, grid: seasonGrid.length ? seasonGrid : undefined, you: { grid: seasonGrid.indexOf('你') + 1, finish: me + 1, pts: 0 } };
  result.you!.pts = roundPoints(result).get('你') ?? 0;
  finishRound(ss, result);
  const rows = driverStandings(ss, teamOf);
  const flNote = fl ? `　⏱ 最快圈 ${fl.name} ${fmt(fl.bestLap)}${(result.order.indexOf(fl.name) < POINTS.length) ? ' +1' : '（名次不在前十，沒有加分）'}` : '';
  $('season-res-title').textContent = seasonDone() ? `🏆 ${seasonLength(ss)} 站賽季結束！冠軍 ${rows[0].name}（${rows[0].team}）` : `這一站 +${result.you!.pts} 分　車手積分榜（${ss.round} / ${seasonLength(ss)} 站）${flNote}`;
  $('season-res-table').innerHTML = standingsHtml(rows, '你', 10, ss.form);
  if (seasonDone() && seasonPrizeText) { const p = document.createElement('p'); p.className = 'sub'; p.textContent = '🎁 ' + seasonPrizeText; $('season-res').appendChild(p); }
  box.hidden = false;
  again.style.display = 'none'; // 賽季中同一站不能重比
  next.style.display = '';
  next.textContent = seasonDone() ? '看完整積分榜 ›' : `下一站：${roundName(ss.round, ss)} ›`;
}
$('btn-again').addEventListener('click', async () => {
  if(!await userStart())return false;
  $('results').classList.add('hidden');
  hideMenu();
  beginCountdown();
});
$('btn-menu').addEventListener('click', () => {
  $('results').classList.add('hidden');
  state = 'menu';
  setRaceRain(false);
  sound.engine(0, 0, false);
  sound.sirenAt(0, 0);
  showMenu(false);
});

// ---------------------------------------------------------------- 排位賽、安全車、無線電、天氣、頒獎台
const QUALI_TEST = new URLSearchParams(location.search).has('quali');
const SC_AT = new URLSearchParams(location.search).get('scat') != null ? +new URLSearchParams(location.search).get('scat')! : null;
let qualiRun = false, qualiGrid: Racer[] | null = null, lastGrid: Racer[] | null = null, QUALI_POS: number | null = null;
let qualiJob: AbortController | null = null;
let qualifyingAttempts = new QualifyingAttempts(1), qualiAttemptTime = 0;
const radio = new TeamRadio($('radio'));
radio.onSay = () => sound.beep(1500, 0.05);
let lastPos = -1, radioAcc = 0;
// 安全車：超跑造型、銀色，車頂兩顆輪流閃的黃燈
const scCar = buildPlayerVehicle(vehicleById('super'));
scCar.setPaint('#d9dde2');
const scLights = [new THREE.MeshBasicMaterial({ color: '#ffb000', toneMapped: false }), new THREE.MeshBasicMaterial({ color: '#3a2600', toneMapped: false })];
{
  const geo = new THREE.BoxGeometry(0.45, 0.14, 0.24);
  const a = new THREE.Mesh(geo, scLights[0]), b = new THREE.Mesh(geo, scLights[1]);
  a.position.set(-0.28, 1.32, -0.2); b.position.set(0.28, 1.32, -0.2);
  scCar.model.body.add(a, b);
  scCar.model.root.visible = false;
  scene.add(scCar.model.root);
}
let podium: Podium | null = null, podiumT = 0;

function startQuali() {
  qualiJob?.abort();
  qualiJob = null;
  const count = BOT || inSeasonRound() ? 1 : +$<HTMLSelectElement>('opt-quali-attempts').value;
  qualifyingAttempts = new QualifyingAttempts(count);
  qualiAttemptTime = 0;
  // 賽季：排位賽就吃本站的車手狀態（狀態好的排位快、發車位置也前面）
  if (inSeasonRound() && save.season) { field.form = save.season.form ?? {}; field.setDifficulty(save.season.diff as Difficulty); field.applyDifficulty(); }
  raceKind = 'tt';
  hideMenu();
  beginCountdown(true);
  qualiRun = true; // 要在 beginCountdown 之後：它一開頭會把 qualiRun 清掉
  setRaceRain(false);
  toast(`🏁 排位賽：玩家與 AI 各 ${qualifyingAttempts.limit} 次，取最佳有效圈（每次 150 秒）`, 'purple');
}
function finishQualifyingAttempt(time: number | null) {
  const result = qualifyingAttempts.add(time);
  if (result.done) { finishQuali(result.best); return; }
  car.resetTransient(field.rules === '2026');
  resetRace();
  car.gripMul = 1;
  car.r26 = field.rules === '2026';
  car.energy = 1;
  qualiAttemptTime = 0;
  toast(`${time === null ? '本次無有效圈' : `本次 ${fmt(time)}`}；第 ${result.completed + 1}/${qualifyingAttempts.limit} 次，最佳 ${fmt(result.best)}`, '');
}
/** 車手名字後面加個性圖示（🔥 激進、🛡️ 防守…；均衡的不加） */
const withPersona = (r: Racer, quali = false) => {
  const f = inSeasonRound() && (raceKind !== 'tt' || quali) ? formTag(save.season?.form?.[r.name] ?? 0) : ''; // 賽季：狀態好 ↑、差 ↓
  return `${r.name}${r.persona.icon ? ' ' + r.persona.icon : ''}${f ? ' ' + f : ''}`;
};
/** 排位賽跑完：AI 用同一套物理各跑一圈，大家照圈速排發車格 */
function finishQuali(t: number | null) {
  qualiRun = false;
  sound.engine(0, 0, false);
  if (BOT) { state = 'results'; showQualiResults(t, field.qualify()); return; } // 同步回歸不等待事件迴圈
  state = 'qualifying';
  qualiGrid = null;
  const job = new AbortController();
  qualiJob = job;
  $('quali-title').textContent = '排位計算中';
  $('quali-table').replaceChildren();
  $('quali-legend').textContent = '';
  $('quali-go').style.display = 'none';
  $('quali-again').style.display = 'none';
  $('quali-res').setAttribute('aria-busy', 'true');
  $('quali-res').classList.remove('hidden');
  const progress = $<HTMLProgressElement>('quali-progress');
  progress.hidden = false;
  void field.qualifyAsync((completed, total) => {
    progress.max = total;
    progress.value = completed;
    $('quali-sub').textContent = `正在計算對手圈速 ${completed}/${total}，可按「回選單」取消。`;
  }, job.signal, { attempts: qualifyingAttempts.limit }).then((times) => {
    if (qualiJob !== job || job.signal.aborted) return;
    qualiJob = null;
    state = 'results';
    showQualiResults(t, times);
  }).catch((error: unknown) => {
    if (qualiJob !== job || job.signal.aborted) return;
    qualiJob = null;
    state = 'results';
    progress.hidden = true;
    $('quali-res').removeAttribute('aria-busy');
    $('quali-title').textContent = '排位計算未完成';
    $('quali-sub').textContent = '請重跑排位，或返回選單。';
    $('quali-again').style.display = '';
    console.error(error);
  });
}
function showQualiResults(t: number | null, times: Map<Racer, number | null>) {
  $('quali-progress').hidden = true;
  $('quali-res').removeAttribute('aria-busy');
  $('quali-go').style.display = '';
  $('quali-again').style.display = '';
  times.set(field.me, t);
  const grid = [...field.racers].sort((a, b) => {
    const ta = times.get(a) ?? Infinity, tb = times.get(b) ?? Infinity;
    return ta === tb ? 0 : ta - tb; // 無有效圈排最後，同圈速／同為無有效圈保留原順序
  });
  qualiGrid = grid;
  const pos = grid.indexOf(field.me) + 1, pole = times.get(grid[0]) ?? null;
  QUALI_POS = pos;
  const tb = $('quali-table');
  tb.innerHTML = '<tr><th>位置</th><th>車手</th><th>車隊</th><th>圈速</th><th>差距</th></tr>';
  grid.forEach((r, k) => {
    const tr = document.createElement('tr');
    if (r.isPlayer) tr.className = 'me';
    if (k === 0) tr.className += ' pole';
    const time = times.get(r);
    for (const v of [String(k + 1), withPersona(r, true), r.team, time == null ? '無有效圈' : fmt(time), k && time != null && pole != null ? `+${(time - pole).toFixed(3)}` : '']) {
      const td = document.createElement('td');
      td.textContent = v;
      tr.appendChild(td);
    }
    tb.appendChild(tr);
  });
  $('quali-title').textContent = pos === 1 ? '🏁 竿位！' : `排位賽：第 ${pos} 位發車`;
  $('quali-legend').textContent = Object.values(PERSONAS).filter((p) => p.icon).map((p) => `${p.icon} ${p.tag}`).join('　');
  const invalid = grid.filter((r) => times.get(r) == null).length;
  if (invalid) $('quali-legend').textContent += `　${invalid} 位車手無有效圈，依原順序排在有效成績之後。`;
  $('quali-sub').textContent = `各 ${qualifyingAttempts.limit} 次取最佳。你的圈速 ${t === null ? '無有效圈' : fmt(t)}${pos > 1 && t !== null && pole !== null ? `，落後竿位 ${(t - pole).toFixed(3)} 秒` : ''}${field.difficulty !== 'normal' ? `（AI 難度：${DIFFICULTY[field.difficulty].name}）` : ''}`;
  if (BOT && !new URLSearchParams(location.search).has('qualistop')) { startGpAfterQuali(); return; } // 測試：&qualistop 停在排位成績表（截圖用）
  $('quali-res').classList.remove('hidden');
}
function startGpAfterQuali() {
  $('quali-res').classList.add('hidden');
  raceKind = 'gp';
  mode = 'race';
  hideMenu();
  beginCountdown();
}
$('quali-go').addEventListener('click', async () => { if(!await userStart())return false; startGpAfterQuali(); });
$('quali-again').addEventListener('click', async () => { if(!await userStart())return false; $('quali-res').classList.add('hidden'); startQuali(); });
function leaveQuali() {
  qualiJob?.abort();
  qualiJob = null;
  $('quali-res').classList.add('hidden');
  $('quali-res').removeAttribute('aria-busy');
  qualiGrid = null;
  state = 'menu';
  showMenu(false);
}
$('quali-menu').addEventListener('click', leaveQuali);

/**
 * 正賽的雨強度 0~1，只看 raceTime／rainAt／wet（純函式，同步模擬、截圖測試也一樣）：
 *   預兆：rainAt 前 25 秒開始天色變暗、霧變近（0 → 0.3），這段賽道還是乾的、也還沒有雨絲
 *   下雨：rainAt 之後跟著賽道變濕的 wet（40 秒 0 → 1）一路下到全雨（0.3 → 1），畫面、雨聲、抓地力一起慢慢變
 *   雨戰（rainAt < 0）一開始就是全雨；不下雨的場次（rainAt = Infinity）恆為 0
 */
const RAIN_OMEN = 25;
function raceRainLevel(raceTime = field.raceTime, wet = field.wet, ra = field.rainAt) {
  if (!isFinite(ra)) return 0;
  if (ra < 0) return wet;
  if (wet > 0) return 0.3 + 0.7 * wet;
  const len = Math.min(RAIN_OMEN, Math.max(ra, 0.001)); // rainAt 小於 25 秒（測試參數 &rainat=）時預兆縮短，開賽那一刻仍是 0
  return Math.max(0, Math.min(1, (raceTime - (ra - len)) / len)) * 0.3;
}
let rainTarget = 0, rainAcc = 0;
/** 每格：正賽的雨強度跟著比賽進度走，變化夠大才重套天氣（約 4 Hz，跟自動日夜循環一樣） */
function tickRain(dt: number) {
  if ((state === 'race' || state === 'countdown') && raceKind === 'gp') rainTarget = raceRainLevel();
  else if (state === 'menu' || state === 'free') rainTarget = 0; // 不管從哪條路離開大獎賽，回到選單／自由駕駛雨強度都歸零（設定選的雨天由 weather.pick 管，不在這裡）
  rainAcc += dt;
  const d = Math.abs(rainTarget - weather.rainLevel);
  if ((d > 0.004 || (d > 0 && (rainTarget <= 0 || rainTarget >= 1))) && rainAcc > 0.25) { rainAcc = 0; weather.rainLevel = rainTarget; applyWeather(); }
}
/** 開賽、回選單時直接到位（不漸變）；比賽中下雨靠 tickRain 跟著進度慢慢變 */
function setRaceRain(on: boolean) {
  rainTarget = on ? raceRainLevel() : 0;
  weather.rainLevel = rainTarget;
  applyWeather();
}
function scBanner(text: string, green = false) {
  const el = $('sc-banner');
  el.textContent = text;
  el.className = text ? (green ? 'show green' : 'show') : '';
}
function gpEvent(ev: string) {
  if (ev === 'pit-in') { toast(`🚧 進維修區 · 限速 ${Math.round((field.pitlane?.speed ?? 22.2) * 3.6)} km/h（自動駕駛）`, ''); return; }
  if (ev.startsWith('stop:')) {
    const [, sec, nx, slow] = ev.split(':');
    toast(`🔧 停站 ${sec} 秒 · 換上${TYRES[+nx].name}`, +slow >= 0 ? 'bad' : 'purple');
    if (+slow >= 0) radio.say('slowstop', `${['左前', '右前', '左後', '右後'][+slow]}輪卡住了，抱歉！損失了幾秒`, Infinity);
    else if (+sec < 2.3) radio.say('faststop', `漂亮的停站，${sec} 秒！`, 20);
    return;
  }
  if (ev === 'sc-out') { scBanner('🟡 安全車'); radio.say('sc', '安全車出動！保持車距、不要超車，DRS 關閉', Infinity); sound.beep(660, 0.3); }
  else if (ev === 'sc-in') { scBanner('🟡 安全車本圈進站'); radio.say('sc-in', '安全車這圈進站，準備重新起跑', Infinity); }
  else if (ev === 'green') { scBanner('🟢 綠旗！', true); setTimeout(() => scBanner(''), 3000); radio.say('green', '綠旗！衝！', Infinity); }
  else if (ev === 'rain') { toast('🌧️ 開始下雨了', ''); radio.say('rain', '開始下雨了，賽道會越來越濕——準備進站換雨胎', Infinity, 1); } // 畫面早在預兆期就慢慢暗下來了，由 tickRain 推進
}
/** 車隊無線電：每 0.5 秒看一次狀況，有事就說（同一件事有冷卻時間） */
function radioTick(dt: number) {
  radioAcc += dt;
  if (radioAcc < 0.5) return;
  radioAcc = 0;
  const st = field.standings(), k = st.findIndex((r) => r.isPlayer), me = st[k];
  if (me.finish != null) return;
  if (field.raceTime < 4) radio.say('start', '燈號熄滅！第一個彎小心，別跟人擠', Infinity);
  if (me.laps === field.laps && field.laps > 1) radio.say('last', '最後一圈！全力推！', Infinity);
  if (!me.pit && me.wear > 0.62 && !me.pitReq && field.laps - me.laps >= 1) radio.say('tyre', `輪胎剩 ${Math.round((1 - me.wear) * 100)}%，考慮這圈進站（按「進站」）`, Infinity, 1);
  if (me.wear < 0.1) radio.rearm('tyre');
  const ahead = st[k - 1], behind = st[k + 1];
  if (ahead && ahead.wear > 0.7 && field.progress(ahead) - field.progress(me) < 80) radio.say('ahead-tyre', `前車 ${ahead.name} 的輪胎快不行了，準備攻擊！`, 40);
  // 對手的個性：追到防守型要用假動作、被激進型追要小心晚煞車
  if (ahead && field.sc.phase === 'off' && field.raceTime > 15 && field.progress(ahead) - field.progress(me) < Math.max(15, car.v) && ahead.persona.tag === '防守') radio.say('ahead-def', `${ahead.name} 很會卡位，先假裝走一邊、等他換線再從另一邊過`, 60);
  if (behind && field.sc.phase === 'off' && field.raceTime > 15 && field.progress(me) - field.progress(behind) < Math.max(15, car.v)) {
    const p = behind.persona.tag;
    const hint = p === '激進' ? '，他很敢晚煞車，進彎前守好內線' : p === '雨戰' && field.wet > 0.3 ? '，他雨天特別快，別犯錯' : '，守住內線';
    radio.say('behind', `後面的 ${behind.name} 在 1 秒內${hint}`, 35);
  }
  if (car.r26 && car.energy < 0.2) radio.say('batt', '電量剩 20%，先別開超車，煞車多回收一點', Infinity, 2);
  if (car.energy > 0.5) radio.rearm('batt');
  if (field.wet > 0.35 && me.compound !== RAIN && !me.pitReq && !me.pit && field.laps - me.laps >= 1) radio.say('wet', '路面已經很濕了，這圈進站換雨胎！', 45, 2);
  // 預報：快要下雨了（天色開始變暗的時候說；只有會下雨的場次才有，晴天的場次 rainAt = Infinity 不會進來）
  if (isFinite(field.rainAt) && field.rainAt > 0 && field.wet === 0 && field.rainAt - field.raceTime < RAIN_OMEN - 3) radio.say('rain-soon', '天色變暗了，雷達顯示快要下雨——先別急著換胎，等路面濕了再進站', Infinity, 1);
  // 名次創新高才報（在兩個名次之間跳來跳去不要一直說）；掉了兩名以上之後重新算
  if (lastPos < 0) lastPos = k;
  if (k < lastPos && field.raceTime > 5) { radio.say('gain', `漂亮！上到第 ${k + 1} 名`, 12); lastPos = k; circuitEnv?.crowd.cheer(0.8); }
  else if (k > lastPos + 1) lastPos = k;
}
/** 頒獎典禮：前三名站上台、噴香檳；12 秒後（或按「查看成績」）看成績表 */
function startPodium() {
  settleRace(); // 衝線這一刻就結算（發獎金、記賽季、存檔）：頒獎典禮這 12 秒內離開也不會被判棄賽
  state = 'podium';
  podiumT = 0;
  sound.engine(0, 0, false);
  radio.hide();
  scBanner('');
  hud.classList.add('hidden');
  podium ??= CIRCUIT ? new Podium(scene, track, CIRCUIT.gp, `${CIRCUIT.banner[0] ?? CIRCUIT.name} GP`) : new Podium(scene, track);
  field.hide(); // 頒獎台搭在賽道上：賽車先收起來
  const st = field.standings().slice(0, 3);
  const helmetOf = (r: Racer) => (r.isPlayer ? PLAYER_LIVERY.helmet : TEAMS.find((t) => t.team === r.team)?.livery.helmet ?? '#ffffff');
  podium.show(st.map((r) => ({ suit: r.color, helmet: helmetOf(r) })));
  const ol = $('podium-names');
  ol.innerHTML = '';
  // 名牌的順序要跟台子一樣：從正面看亞軍在左、冠軍在中間、季軍在右（以前照 P1 P2 P3 排，最左邊寫冠軍、台子上站的卻是亞軍）。
  // 名牌上的色條與 CSS 的第 2、3 個金銀銅顏色是照「第幾個 li」上的，所以 b 的顏色要改成跟名次綁定（data-pos）
  const order = [1, 0, 2].filter((k) => k < st.length);
  for (const k of order) {
    const r = st[k], li = document.createElement('li');
    if (r.isPlayer) li.className = 'me';
    li.dataset.pos = String(k + 1);
    li.style.setProperty('--c', r.color);
    const b = document.createElement('b'), n = document.createElement('span'), t = document.createElement('small');
    b.textContent = `P${k + 1}`; n.textContent = r.name; t.textContent = r.team;
    li.append(b, n, t);
    ol.appendChild(li);
  }
  $('podium-ui').classList.remove('hidden');
  [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => sound.beep(f, 0.18), k * 160)); // 小小的勝利號角
}
function endPodium() {
  if (state !== 'podium') return;
  podium?.hide();
  $('podium-ui').classList.add('hidden');
  hud.classList.remove('hidden');
  showResults();
}
function podiumFrame(dt: number) {
  podiumT += dt;
  carModel.root.visible = false; // updateVisuals 每格會把玩家的車打開
  podium!.frame(dt, camera);
  sound.ambience({ crowd: 1, excite: 1 }, true); // 頒獎台：滿場歡呼（沒有引擎在跑，所以用 alive 維持環境音）
  world.sky.position.copy(camera.position);
  world.mountains.position.y = -camera.position.y;
  if (podiumT > 12) endPodium();
}
$('podium-skip').addEventListener('click', endPodium);

// ---------------------------------------------------------------- 正賽：名次、排行榜、成績表
let boardAcc = 0;
let strategyWet = 0;
const pitCalibration = new PitCalibration((() => { try { return localStorage; } catch { return undefined; } })());
const pitCalibrationTrack = `${CIRCUIT?.id ?? 'taipei'}:${trackStamp(track)}`;
const pitCalibrationKey = () => `${pitCalibrationTrack}:${field.rules}:${field.wet > .3 ? 'wet' : 'dry'}`;
let pitCalibrationBasis: { baseline: number; racingTime: number } | undefined;
function observePitCalibration() {
  const me = field.me, speed = field.pitlane?.speed ?? 80 / 3.6;
  if (!pitCalibrationBasis) {
    pitCalibrationBasis = { baseline: 0, racingTime: 0 };
    for (let sd = PIT.IN; sd < PIT.OUT; sd += 2) {
      const i = ((Math.round(sd / track.ds) % track.N) + track.N) % track.N;
      pitCalibrationBasis.baseline += Math.min(2, PIT.OUT - sd) / Math.max(1, track.vTarget[i]);
    }
    for (let sd = PIT.LIM_IN; sd < PIT.LIM_OUT; sd += 2) {
      const i = ((Math.round(sd / track.ds) % track.N) + track.N) % track.N;
      pitCalibrationBasis.racingTime += Math.min(2, PIT.LIM_OUT - sd) / Math.max(1, track.vTarget[i]);
    }
  }
  const estimate = estimatePitStrategy({ laneLength: PIT.LIM_OUT - PIT.LIM_IN, limit: speed, racingTime: pitCalibrationBasis.racingTime, lapTime: 60, wear: 0, lapsRemaining: 1, safetyCar: field.sc.phase !== 'off', queueSeconds: field.racers.some(r => !r.isPlayer && r.team === me.team && r.pit?.ph === 'box') ? 4 : 0 });
  if (estimate) pitCalibration.observe({ key: pitCalibrationKey(), time: field.raceTime, pit: me.pit ? { ph: me.pit.ph, sd: me.pit.sd } : null, pits: me.pits, entry: PIT.IN, wet: field.wet, safetyCar: field.sc.phase !== 'off', predicted: (estimate.currentLap.loss.min + estimate.currentLap.loss.max) / 2, baseline: pitCalibrationBasis.baseline, valid: lapValid });
}
let strategyLoss: number | null | undefined;
let strategySample: { racer: Racer; compound: number; pits: number; progress: number; wear: number; wet: number; at: number } | null = null;
let strategyObservedWear: number | undefined;
function auroraStrategyContext():AuroraStrategyContext|null {
  const racing=mode==='race'&&raceKind==='gp'&&!qualiRun&&['race','paused','countdown','results','settling','podium'].includes(state),me=field.me;
  const reference=(racing?me.bestLap:null)??save.gpBest??save.best;
  const lapSeconds=reference??track.ds*track.vTarget.reduce((sum,v)=>sum+1/Math.max(1,v),0);
  let racingTime=0;for(let sd=PIT.LIM_IN;sd<PIT.LIM_OUT;sd+=2){const i=((Math.round(sd/track.ds)%track.N)+track.N)%track.N;racingTime+=Math.min(2,PIT.LIM_OUT-sd)/Math.max(1,track.vTarget[i]);}
  const estimate=estimatePitStrategy({laneLength:PIT.LIM_OUT-PIT.LIM_IN,limit:field.pitlane?.speed??80/3.6,racingTime,lapTime:lapSeconds,wear:0,lapsRemaining:1});
  const source=document.getElementById('aurora-strategy-reference');if(source)source.textContent=reference===null?'參考圈速來自賽道建議速度模型；完成有效圈後會改用已觀察圈速。':'參考圈速來自本場或本機保存的有效圈；不同車陣與操控仍會影響實績。';
  if(!estimate)return null;
  return {trackId:CIRCUIT?.id??'taipei',trackStamp:trackStamp(track),rules:racing?field.rules:$<HTMLSelectElement>('opt-rules').value,laps:racing?field.laps:Number($<HTMLSelectElement>('opt-laps').value),lapSeconds,wetness:racing?field.wet:$<HTMLSelectElement>('opt-gpwx').value==='wet'?1:0,startCompound:AURORA_COMPOUNDS[racing?me.compound:Number($<HTMLSelectElement>('opt-tyre').value)]??'medium',startWear:racing?me.wear:0,pitLoss:estimate.currentLap.loss,tyres:Object.fromEntries(AURORA_COMPOUNDS.map((name,i)=>[name,{grip:TYRES[i].grip,wearPerLap:TYRES[i].wear,rain:i===RAIN}])) as AuroraStrategyContext['tyres']};
}
const auroraStrategyHost=document.createElement('div');auroraStrategyHost.className='racing-tools';const auroraStrategyReference=document.createElement('p');auroraStrategyReference.id='aurora-strategy-reference';auroraStrategyHost.append(auroraStrategyReference);$('opt-laps').closest('fieldset')!.append(auroraStrategyHost);
const auroraStrategy=mountAuroraStrategy(auroraStrategyHost,{context:auroraStrategyContext,notify:text=>toast(text,'')});
async function dawnPlayFromReport(open:()=>Promise<boolean>){
 const result=$('results'),wasVisible=!result.classList.contains('hidden');let opened=false;
 result.classList.add('hidden');
 try{opened=await open();return opened;}
 finally{if(!opened&&wasVisible&&state==='results')result.classList.remove('hidden');}
}
const dawnDebrief=mountDawnDebrief($('race-analysis-host'),{
 latestGp:()=>dawnLatestGpReport,storage:dawnMasteryStorage,canWrite:()=>getSaveWriterState().phase==='ready',expectedCityStamp:()=>COOP_CITY_STAMP,
 canOpen:()=>!expeditionBusy()&&!nexusCoop?.active&&!summitCityRace?.active&&['menu','paused','results'].includes(state)&&!ctxLostNow,
 playCity:value=>dawnPlayFromReport(()=>frontierCityReplay?.open(value)??Promise.resolve(false)),playAster:value=>dawnPlayFromReport(()=>cedarAsterReplay?.open(value)??Promise.resolve(false)),playDawn:(_mode,value)=>dawnPlayFromReport(()=>dawnBall?.openReplay(value)??Promise.resolve(false)),
 routeToRacingLibrary:value=>{void(async()=>{if(value){const bridge=await import('./dawn-replay-transfer');let storage:Storage|null=null;try{storage=sessionStorage;}catch{}if(!bridge.stageDawnRacingReplay(value,storage)){toast('回放無法暫存轉交；請先下載，於多人頁明確匯入。','bad');return;}}location.href='/multiplayer.html?replay=1';})();},
});
const dawnResultButton=document.createElement('button');dawnResultButton.id='dawn-result-report';dawnResultButton.type='button';dawnResultButton.className='ghost-btn';dawnResultButton.textContent='本場報告與跨場比較';dawnResultButton.onclick=()=>{void dawnDebrief.open(dawnLatestGpReport??undefined);};document.querySelector('#results > .card')?.append(dawnResultButton);

function updateStrategy() {
  const wet = field.wet, previousWet = strategyWet, trend = wetTrend(previousWet, wet);
  strategyWet = wet;
  const me = field.me, left = Math.max(0, field.laps - Math.max(1, me.laps));
  const progress = me.laps + me.car.pos.s / track.length;
  const sample = () => ({ racer: me, compound: me.compound, pits: me.pits, progress, wear: me.wear, wet, at: field.raceTime });
  if (!strategySample || strategySample.racer !== me || strategySample.compound !== me.compound || strategySample.pits !== me.pits
    || me.pit || field.raceTime < strategySample.at || progress < strategySample.progress || me.wear < strategySample.wear
    || Math.abs(wet - strategySample.wet) > 0.05) {
    strategySample = sample(); strategyObservedWear = undefined;
  } else if (progress - strategySample.progress >= 0.12 - 1e-9) {
    const travelled = progress - strategySample.progress, observed = (me.wear - strategySample.wear) / travelled;
    strategyObservedWear = travelled <= 0.5 && me.wear < 0.98 && Number.isFinite(observed) ? observed : undefined;
    strategySample = sample();
  }
  const advice = me.pit ? '維修區作業中，依鎖定胎種執行' : left < 1 ? '最後一圈，避免不必要的進站' : wet > 0.3 && me.compound !== RAIN ? '路面濕滑，建議換雨胎' : me.wear > 0.6 ? '輪胎磨耗偏高，考慮進站' : '胎況可用，依交通與天氣決定';
  $('strategy-advice').textContent = advice;
  if (!$<HTMLDetailsElement>('gp-strategy').open) return;
  if (me.pit) {
    const phase = me.pit.ph === 'in' ? '進站限速行駛中' : me.pit.ph === 'box' ? '停站換胎中' : '出站中';
    $('strategy-detail').textContent = `${phase}，本次鎖定換上${TYRES[me.pit.next].name}。當下濕度 ${Math.round(wet * 100)}%・${trend}。匯回賽道後恢復進站方案比較；本次實際停站結果以完成作業為準。`;
    return;
  }
  if (strategyLoss === undefined) {
    let racingTime = 0;
    for (let sd = PIT.LIM_IN; sd < PIT.LIM_OUT; sd += 2) {
      const i = ((Math.round(sd / track.ds) % track.N) + track.N) % track.N;
      racingTime += Math.min(2, PIT.LIM_OUT - sd) / Math.max(1, track.vTarget[i]);
    }
    strategyLoss = pitBaselineLoss(PIT.LIM_OUT - PIT.LIM_IN, field.pitlane?.speed ?? 80 / 3.6, racingTime);
  }
  const nextCompound = me.pitTyre >= 0 ? me.pitTyre : field.suggestTyre(me);
  const suggested = TYRES[field.suggestTyre(me)].short, nextTyre = TYRES[nextCompound];
  const tyreInput = (compound: number) => ({ label: TYRES[compound].name, grip: TYRES[compound].grip, wearPerLap: TYRES[compound].wear, rain: compound === RAIN });
  const queue = field.racers.some(r => !r.isPlayer && r.team === me.team && r.pit?.ph === 'box');
  const speed = field.pitlane?.speed ?? 80 / 3.6, length = PIT.LIM_OUT - PIT.LIM_IN;
  const ordered = field.standings(), myRank = ordered.indexOf(me);
  const calibration = pitCalibration.summary(pitCalibrationKey());
  const estimate = estimatePitStrategy({ laneLength: length, limit: speed,
    racingTime: strategyLoss === null ? 0 : Math.max(0, length / speed + 2.5 - (strategyLoss ?? 0)),
    lapTime: me.bestLap ?? track.ds * track.vTarget.reduce((total, v) => total + 1 / Math.max(1, v), 0),
    wear: me.wear, wearPerLap: TYRES[me.compound].wear, lapsRemaining: left + 1,
    tyres: { current: tyreInput(me.compound), next: tyreInput(nextCompound) }, wetness: wet, previousWetness: previousWet,
    observedWearPerLap: strategyObservedWear,
    calibration: calibration.ready ? { correction: calibration.correction, spread: calibration.spread } : undefined,
    safetyCar: field.sc.phase !== 'off', queueSeconds: queue ? 4 : 0,
    rivals: ordered.filter((r) => r !== me && !r.dnf).map((r) => {
      const ahead = ordered.indexOf(r) < myRank, gap = ahead ? field.timingGap(r, me) : field.timingGap(me, r);
      return { gap: gap === null ? null : ahead ? -gap : gap };
    }) });
  const range = (r: { min: number; max: number }) => `${r.min.toFixed(1)}～${r.max.toFixed(1)} 秒`;
  const rejoin = estimate?.currentLap.rejoin;
  $('strategy-detail').textContent = `目前${TYRES[me.compound].short}胎 ${Math.round((1 - me.wear) * 100)}%${car.r26 ? `、電量 ${Math.round(car.energy * 100)}%` : ''}。濕度 ${Math.round(wet * 100)}%・${trend}。含本圈尚餘 ${left + 1} 圈，建議${suggested}胎；本次估計換上${nextTyre.name}${me.pitTyre >= 0 ? '（你指定）' : '（車隊建議）'}。${queue ? '隊友正在停站，估計額外排隊 4 秒。' : ''}${estimate ? `本圈進站完整損失 ${range(estimate.currentLap.loss)}，估計出站 P${rejoin?.best ?? '—'}～P${rejoin?.worst ?? '—'}；扣除後續新胎收益後，全程淨代價 ${range(estimate.currentLap.net)}。${estimate.nextLap ? `下圈進站淨代價 ${range(estimate.nextLap.net)}。` : '已無下圈進站機會。'}${estimate.assumptions.join('。')}。` : '目前資料不足，暫不提供進站估計。'}`;
  $('strategy-detail').append(document.createTextNode(` 校準：${pitCalibration.describe(pitCalibrationKey())}`));
}
function updateGpHud() {
  boardAcc += 1;
  if (boardAcc % 6) return; // 每 6 幀更新一次就夠了
  updateStrategy();
  const st = field.standings();
  const me = st.findIndex((r) => r.isPlayer);
  const mine = st[me];
  $('pos').textContent = `P${me + 1}`;
  $('pos').dataset.of = `/${st.length}`;
  $('lap').textContent = `${Math.min(field.laps, Math.max(1, mine.laps))}/${field.laps}`;
  // 胎況：胎種＋剩幾成
  const ty = TYRES[mine.compound], tyEl = $('tyre');
  const pp = mine.pit;
  tyEl.textContent = pp?.ph === 'box' ? `🔧 停站 ${pp.t.toFixed(1)} s` : pp?.ph === 'out' && pp.sd > 150 ? '🚀 出站' : pp ? `🚧 限速 ${Math.round((field.pitlane?.speed ?? 22.2) * 3.6)} km/h` : `${ty.short}胎 ${Math.round((1 - mine.wear) * 100)}%`;
  updatePitTyre(mine);
  tyEl.style.borderColor = pp?.ph === 'box' ? TYRES[pp.next].color : ty.color; // 停站時邊框換成要裝上的新胎顏色
  // 停站進度條：T 在進站口就決定了，所以可以照 t / T 畫（被快車道的車擋住、時間到還沒放行時停在滿格）
  tyEl.style.background = pp?.ph === 'box' ? `linear-gradient(90deg, ${TYRES[pp.next].color}55 ${Math.min(100, (pp.t / pp.T) * 100).toFixed(0)}%, var(--panel) 0)` : '';
  tyEl.classList.toggle('worn', mine.wear > 0.6);
  $('pit').classList.toggle('on', mine.pitReq);
  $('pit').textContent = mine.pitReq ? '進站 ✓' : '進站';
  const ol = $('board');
  // 排行榜的 <li> 重用：台數沒變就只改文字、顏色和 class（原本每 6 格清空重建約 66 個節點）
  if (ol.children.length !== st.length) {
    ol.innerHTML = '';
    for (let k = 0; k < st.length; k++) {
      const li = document.createElement('li');
      li.append(document.createElement('i'), document.createElement('span'), document.createElement('em'));
      ol.appendChild(li);
    }
  }
  st.forEach((r, k) => {
    const li = ol.children[k] as HTMLElement;
    let cls = '';
    if (r.isPlayer) cls = 'me';
    else if (k !== 0 && Math.abs(k - me) > 1) cls = k > 2 && Math.abs(k - me) > 2 ? 'far hide' : 'far'; // 矮螢幕只列領先者、前後一名；22 台時大螢幕也只列前三名＋前後兩名（style.css）
    if (li.className !== cls) li.className = cls;
    const [sw, nm, gap] = li.children as unknown as HTMLElement[];
    if (sw.dataset.c !== r.color) { sw.style.background = r.color; sw.dataset.c = r.color; }
    const name = `${k + 1} ${r.name}`;
    if (nm.textContent !== name) nm.textContent = name;
    const interval = k === 0 ? null : field.timingGap(st[0], r);
    const g = k === 0 ? (r.finish != null ? '完賽' : '領先') : interval == null ? '計時中' : `+${interval.toFixed(1)}`;
    if (gap.textContent !== g) gap.textContent = g;
  });
}
/**
 * 結算＋成績頁。分兩個階段：
 *   settle（衝線那一刻）：算名次、發獎金、記賽季（finishRound 會清掉 pending 並存檔）。頒獎典禮播的這 12 秒內玩家把頁面關掉、
 *     返回、被系統回收，賽季那一站都已經結算完了，不會下次打開被判棄賽、獎金也不會憑空消失
 *   show（頒獎典禮結束或按「查看成績」）：把表格畫出來、顯示成績頁
 * 測試用的 bot 沒有頒獎典禮，兩個階段一次做完
 */
let settled: { st: Racer[]; winner: number; me: number } | null = null;
let gpSettlementJob: AbortController | null = null;
let gpRewarded = false;
function rewardGpFinish(st = field.standings()) {
  if (raceKind !== 'gp') return;
  const me = st.findIndex((r) => r.isPlayer) + 1;
  const prize = ([1500, 1000, 700, 400, 300, 250, 200, 150][me - 1] ?? 100) * (field.laps >= 6 ? 2 : 1);
  prizeNote = `　💰 +${fmtNT(prize)}`;
  if (gpRewarded) return;
  gpRewarded = true;
  if (inSeasonRound() && save.season?.pending) save.season.pending.rewarded = true;
  if (me === 1) stats.gpWins++;
  earn(prize, `正賽第 ${me} 名`);
  saveSeasonCheckpoint();
}
async function completeGpResults() {
  if (gpSettlementJob) return;
  state = 'settling'; sound.engine(0, 0, false);
  rewardGpFinish();
  const job = new AbortController(); gpSettlementJob = job;
  const overlay = $('gp-settling'), progress = $('gp-settle-progress');
  overlay.classList.remove('hidden'); $('gp-settle-retry').hidden = true;
  $('gp-settle-exit').textContent = inSeasonRound() ? '回選單保留進度' : '回選單（保留最快圈與獎金）';
  progress.textContent = '你的完賽已保存，正在計算其他車手…';
  try {
    await field.finishRemainderAsync({ signal: job.signal, maxSeconds: Math.max(180, track.length / 20),
      onProgress: (p) => { racingTools?.observeRace(field, lapValid); progress.textContent = `其他車手 ${p.completed}/${p.total} 已結算`; } });
    racingTools?.observeRace(field, lapValid);
    if (job.signal.aborted || gpSettlementJob !== job) return;
    saveSeasonCheckpoint();
    overlay.classList.add('hidden');
    startPodium();
  } catch (e) {
    if (job.signal.aborted) return;
    saveSeasonCheckpoint();
    progress.textContent = '其餘車手結算中斷。你的完賽仍保留，可重試；賽季亦可稍後續算。';
    $('gp-settle-retry').hidden = false;
    console.error('GP 結算失敗', e);
  } finally { if (gpSettlementJob === job) gpSettlementJob = null; }
}
$('gp-settle-retry').addEventListener('click', () => void completeGpResults());
$('gp-settle-exit').addEventListener('click', () => {
  gpSettlementJob?.abort(); saveSeasonCheckpoint();
  $('gp-settling').classList.add('hidden'); state = 'menu'; showMenu(false);
});
function settleRace() {
  if (settled) return settled; // 只結算一次（重複呼叫不會重複發獎金、重複記賽季）
  const st = field.standings();
  const me = st.findIndex((r) => r.isPlayer) + 1;
  rewardGpFinish(st);
  recordSeason(st);
  writeSave();
  return (settled = { st, winner: st[0].finish ?? field.raceTime, me });
}
let prizeNote = '';
function showResults() {
  auroraStrategy.finish();
  racingTools?.observeRace(field, lapValid); racingTools?.renderRace();
  const { st, winner, me } = settleRace();
  if(raceKind==='gp'){observeDawnGpConditions();dawnLatestGpReport=createDawnGpReport(dawnGpContext(),racingTools?.race.all()??[],auroraStrategy.session.report(),dawnGpId||(dawnGpId=dawnNewGpId()));if(dawnLatestGpReport)dawnLatestGpReport.conditionStatus=dawnGpChanged?'changed':dawnGpInitial?'stable':'unknown';dawnDebrief.refresh();}
  dawnResultButton.hidden=raceKind!=='gp';
  state = 'results';
  sound.engine(0, 0, false);
  sound.sirenAt(0, 0);
  const tb = $('res-table');
  tb.innerHTML = '<tr><th>名次</th><th>車手</th><th>車隊</th><th>成績</th><th>最快圈</th><th>進站</th></tr>';
  const lead = field.progress(st[0]);
  st.forEach((r, k) => {
    const tr = document.createElement('tr');
    if (r.isPlayer) tr.className = 'me';
    // 有實際完賽時間才顯示秒差；逾時與尚未完成分開標示。
    const behind = lead - field.progress(r), laps = Math.floor(behind / track.length);
    const time = r.dnf ? 'DNF' : r.finish != null ? (k === 0 ? fmt(r.finish) : `+${(r.finish - winner).toFixed(3)}`) : laps >= 1 ? `+${laps} 圈（未完賽）` : '未完賽';
    for (const v of [String(k + 1), withPersona(r), r.team, time, fmt(r.bestLap), `${r.pits} 次`]) {
      const td = document.createElement('td');
      td.textContent = v;
      tr.appendChild(td);
    }
    tb.appendChild(tr);
  });
  $('res-title').textContent = (me === 1 ? '🏆 冠軍！' : me <= 3 ? `第 ${me} 名，上頒獎台！` : `第 ${me} 名`) + (raceKind === 'gp' ? prizeNote : '');
  $('results').classList.remove('hidden');
  if (BOT) document.title = `GP P${me} ${st.map((r) => r.name + ':' + (r.finish?.toFixed(1) ?? '-') + (r.pits ? `(進${r.pits} ${r.lastStop.toFixed(1)}s)` : '')).join(' ')} DRS區${field.drsZones.length} 回放${field.replayLength.toFixed(0)}s 安全車${field.sc.used ? `有（第 ${field.scAt.toFixed(0)} 秒）` : '無'} 濕${field.wet.toFixed(2)} 雨胎${field.racers.filter((r) => r.compound === RAIN).length}台 無線電${radio.count}則（${radio.log.join('／')}）${QUALI_POS != null ? ` 排位P${QUALI_POS}` : ''}${save.season ? ` 賽季已比${save.season.round}站 你${driverStandings(save.season, teamOf).find((r) => r.name === '你')?.pts ?? 0}分 領先${driverStandings(save.season, teamOf)[0]?.name}${driverStandings(save.season, teamOf)[0]?.pts}分` : ''}`;
}
// ---------------------------------------------------------------- 回放：轉播機位（賽道外側每 220 m 一台）與追車鏡頭輪流
let replayT = 0, replaySpeed = 1, camCut = 0, camMode: 'tv' | 'chase' | 'heli' = 'tv';
let replayPaused = false, replaySeeking = false;
const replayWheelIndices = new Map<Racer, Float64Array>();
const tvCams: THREE.Vector3[] = [];
{
  const stepN = Math.round(220 / track.ds);
  for (let i = 0, k = 0; i < track.N; i += stepN, k++) {
    // 就架在護牆外 2 m、10 m 高：比行道樹更靠賽道，往下拍不會被樹擋住
    const off = (k % 2 ? 1 : -1) * (WALL_OFF + 2);
    tvCams.push(new THREE.Vector3(track.px[i] - track.tz[i] * off, 10 + track.py[i], track.pz[i] + track.tx[i] * off));
  }
}
function startReplay() {
  pulseReplayGate.request();
  state = 'replay';
  updateBrakingAssist();
  replayT = 0;
  replaySpeed = 1;
  replayPaused = false;
  replaySeeking = true;
  replayWheelIndices.clear();
  const drivers = $<HTMLSelectElement>('replay-driver');
  drivers.replaceChildren();
  for (const r of field.racers) {
    const option = document.createElement('option'); option.value = r.name; option.textContent = r.name; drivers.appendChild(option);
    replayWheelIndices.set(r, makeReplayWheelIndex(r.rec, 0.05, 0.36, field.replaySampleTimes));
  }
  drivers.value = field.me.name;
  $<HTMLSelectElement>('replay-camera').value = 'auto';
  $('replay-pause').textContent = '暫停';
  const seek = $<HTMLInputElement>('replay-seek'); seek.max = String(clampReplayTime(field.replayLength, field.replayLength)); seek.value = '0';
  const events = $('replay-events'); events.replaceChildren();
  for (const event of field.replayEvents) {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = `${fmt(event.time)} ${replayEventLabel(event.type)}`;
    button.addEventListener('click', () => seekReplay(event.time)); events.appendChild(button);
  }
  camCut = 0;
  $('results').classList.add('hidden');
  hud.classList.add('hidden');
  $('replay-ui').classList.remove('hidden');
  $('replay-speed').textContent = '2×';
  ghostModel.root.visible = false;
  replayLoc.clear();
}
function endReplay() {
  state = 'results';
  for (const r of field.racers) {
    const model = r.isPlayer ? carModel : r.model;
    if (!model) continue;
    setTyre(model, TYRES[r.compound].color);
    for (const w of model.spin) w.scale.setScalar(1);
  }
  field.pitlane?.seek(new Map());
  scCar.model.root.visible = false;
  setRaceRain(true);
  $('replay-ui').classList.add('hidden');
  $('results').classList.remove('hidden');
  replayWheelIndices.clear();
}
const replayLoc = new Map<unknown, Locate>();
function seekReplay(time: number) {
  if (state !== 'replay') return;
  pulseReplayGate.request();
  replayT = clampReplayTime(time, field.replayLength);
  replaySeeking = true;
  replayLoc.clear();
  replayFrame(0);
}
function replayFrame(dt: number) {
  const len = field.replayLength;
  // 回放的是街道賽：護牆在、車流行人紅綠燈都不在
  world.race.visible = true;
  if (traffic) { traffic.visible = false; traffic.signalsVisible = false; }
  if (peds) peds.visible = false;
  for (const p of playerCars.values()) p.model.root.visible = false;
  for (const o of raceHide) { o.userData.off = true; o.visible = false; }
  const elapsed = replayPaused ? 0 : dt * replaySpeed;
  replayT += elapsed;
  if (replayT >= Math.max(0, len - 0.05)) { replayT = clampReplayTime(replayT, len); replayPaused = true; $('replay-pause').textContent = '播放'; }
  const replayState = field.replayStateAt(replayT);
  if (replayState) {
    rainTarget = raceRainLevel(replayState.raceTime, replayState.wet, replayState.rainAt ?? Infinity);
    if (Math.abs(weather.rainLevel - rainTarget) > 0.004) { weather.rainLevel = rainTarget; applyWeather(); }
    for (const r of field.racers) {
      const state = replayState.cars.find((c) => c.name === r.name), model = r.isPlayer ? carModel : r.model;
      if (state && model) {
        for (const w of model.spin) w.scale.setScalar(1);
        const tyre = state.pit?.ph === 'box' && state.pit.t >= mountedAt(state.pit.T) ? state.pit.next : state.compound;
        setTyre(model, TYRES[tyre].color);
      }
    }
    const sc = replayState.sc;
    scCar.model.root.visible = sc.phase !== 'off';
    if (sc.phase !== 'off') {
      const i = ((Math.floor(sc.s / track.ds) % track.N) + track.N) % track.N;
      scCar.model.root.position.set(track.px[i], track.py[i], track.pz[i]);
      scCar.model.root.rotation.set(-Math.atan(track.grade[i]), Math.atan2(track.tx[i], track.tz[i]), 0, 'YXZ');
      const on = Math.floor(replayState.raceTime * 4) % 2 === 0;
      scLights[0].color.set(on ? '#ffb000' : '#3a2600'); scLights[1].color.set(on ? '#3a2600' : '#ffb000');
    }
  }
  field.replayAt(replayT, (r, x, z, h, steer, v) => {
    const m = r.isPlayer ? carModel : r.model!;
    m.root.visible = true;
    // 高低起伏：回放只記了平面位置，找回賽道上的點拿高度（每台車記住上次的點，搜尋很快）
    let loc = replayLoc.get(r);
    if (!loc) replayLoc.set(r, (loc = { i: 0, lat: 0, s: 0 }));
    locate(track, x, z, loc);
    const lift = replayState?.cars.find((c) => c.name === r.name)?.lift ?? 0;
    m.root.position.set(x, surfaceY(track, loc.i, loc.lat) + lift, z);
    m.root.rotation.set(-Math.atan(track.grade[loc.i]), h, bankRoll(track, loc.i, loc.lat), 'YXZ');
    for (const w of m.steer) w.rotation.y = -steer * 0.35;
    const index = replayWheelIndices.get(r);
    for (const w of m.spin) w.rotation.x = index ? replayWheelAngle(index, replayT, 0.05, field.replaySampleTimes) : 0;
  });
  const stops = field.replayStopsAt(replayT);
  if (replaySeeking) { field.pitlane?.seek(stops); replaySeeking = false; }
  else field.pitlane?.update(elapsed, stops);
  const followed = field.racers.find((r) => r.name === $<HTMLSelectElement>('replay-driver').value) ?? field.me;
  const followedModel = followed.isPlayer ? carModel : followed.model ?? carModel;
  const p = followedModel.root.position, h = followedModel.root.rotation.y;
  // 每 7 秒換一種鏡頭：轉播機位 → 追車 → 空拍
  const requested = $<HTMLSelectElement>('replay-camera').value;
  if (requested !== 'auto') camMode = requested === 'chase' || requested === 'heli' ? requested : 'tv';
  else if (camCut < 90) camMode = (['tv', 'chase', 'heli'] as const)[Math.floor(replayT / 7) % 3];
  if (camMode === 'tv') {
    let best = tvCams[0], bd = Infinity;
    for (const c of tvCams) { const d = c.distanceTo(p); if (d < bd) { bd = d; best = c; } }
    camera.position.copy(best);
    camera.lookAt(p.x, 0.8 + p.y, p.z);
    camera.fov = Math.max(18, Math.min(55, 900 / Math.max(bd, 10))); // 遠的時候拉近（長焦）
  } else if (camMode === 'chase') {
    camera.position.set(p.x - Math.sin(h) * 7, 2.4 + p.y, p.z - Math.cos(h) * 7);
    camera.lookAt(p.x + Math.sin(h) * 8, 1 + p.y, p.z + Math.cos(h) * 8);
    camera.fov = 65;
  } else {
    camera.position.set(p.x - Math.sin(h) * 25 + 10, 38 + p.y, p.z - Math.cos(h) * 25);
    camera.lookAt(p.x, p.y, p.z);
    camera.fov = 50;
  }
  camera.updateProjectionMatrix();
  world.sky.position.copy(camera.position);
  world.mountains.position.y = -camera.position.y;
  $<HTMLInputElement>('replay-seek').value = String(replayT);
  $('replay-time').textContent = `${replayPaused ? 'Ⅱ' : '▶'} 回放 ${fmt(replayT)} / ${fmt(len)} · ${followed.name}` + (field.replayStartTime > 0 ? `（由續賽 ${fmt(field.replayStartTime)} 起）` : '');
}
$('btn-replay').addEventListener('click', startReplay);
$('replay-end').addEventListener('click', endReplay);
$('replay-pause').addEventListener('click', () => {
  if (replayPaused && replayT >= field.replayLength - 0.05) seekReplay(0);
  replayPaused = !replayPaused; $('replay-pause').textContent = replayPaused ? '播放' : '暫停';
});
$('replay-back').addEventListener('click', () => seekReplay(replayT - 5));
$('replay-forward').addEventListener('click', () => seekReplay(replayT + 5));
$('replay-seek').addEventListener('input', () => seekReplay(+$<HTMLInputElement>('replay-seek').value));
$('replay-driver').addEventListener('change', () => {pulseReplayGate.request();replayFrame(0);});
$('replay-camera').addEventListener('change', () => {pulseReplayGate.request();camCut = 0; replayFrame(0);});
$('replay-speed').addEventListener('click', () => {
  replaySpeed = replaySpeed === 1 ? 2 : replaySpeed === 2 ? 4 : 1;
  $('replay-speed').textContent = replaySpeed === 4 ? '1×' : `${replaySpeed * 2}×`;
});
for(const type of ['click','input','change','keydown','visibilitychange'])document.addEventListener(type,()=>{pulseReplayGate.request();frontierCityReplay?.invalidate();cedarAsterReplay?.invalidate();},{capture:true});
const voyagerPhoto = new VoyagerPhoto({
  camera,
  canOpen: () => !expeditionBusy() && (state === 'paused' || state === 'replay') && !summitCityRace?.active && !nexusCoop?.active && !ctxLostNow,
  subject: () => { if (state === 'replay') { const r = field.racers.find(r => r.name === $<HTMLSelectElement>('replay-driver').value) ?? field.me, m = r.isPlayer ? carModel : r.model ?? carModel; return { ...m.root.position, h:m.root.rotation.y }; } const c = mode === 'free' ? fcar : car; return {x:c.x,z:c.z,y:mode==='free'?fcar.y:surfaceY(track,car.pos.i,car.pos.lat),h:c.h}; },
  begin: () => { input.release(); const was = replayPaused; if(state==='replay')replayPaused=true; return () => {if(state==='replay')replayPaused=was;input.release();clock.getDelta();}; },
  capture: () => {if(composer)composer.render();else renderer.render(scene,camera);return renderer.domElement;},
  notify: text => toast(text,''),
});
$('btn-voyager-photo').onclick=()=>{voyagerPhoto.open();};
const voyagerReplayPhoto=document.createElement('button');voyagerReplayPhoto.type='button';voyagerReplayPhoto.id='voyager-replay-photo';voyagerReplayPhoto.textContent='照片模式';$('replay-end').before(voyagerReplayPhoto);voyagerReplayPhoto.onclick=()=>{voyagerPhoto.open();};
mountResultCard($('results').querySelector('.card')!,()=>{
  if(state!=='results'&&state!=='replay')return null;
  const cells=[...$('res-table').querySelectorAll('tr.me td')].map(e=>e.textContent?.trim()??''),top=[...$('res-table').querySelectorAll('tr')].slice(1,4).map(r=>r.querySelectorAll('td')[1]?.textContent??'');
  return {title:$('res-title').textContent??'比賽結果',map:CIRCUIT?.name??'台北街道賽',lines:cells.length>=6?['名次：'+cells[0],'車手：'+cells[1]+' · '+cells[2],'完賽成績：'+cells[3],'最快圈：'+cells[4],'進站：'+cells[5],'前三名：'+top.join('／')]:[...$('res-table').querySelectorAll('tr')].slice(0,8).map(r=>[...r.querySelectorAll('th,td')].map(c=>c.textContent??'').join(' · '))};
});
// DRS、進站按鈕（電腦：Ctrl 或 E 開 DRS、B 進站）
let drsPress = false, pitPress = false;
/** 進站要換的胎：進站按鈕旁邊的四顆（要求進站之後才出現；亮的是車隊建議或你選的） */
const pitTyreEl = $('pit-tyre');
TYRES.forEach((ty, k) => {
  const b = document.createElement('button');
  b.textContent = ty.short;
  b.style.setProperty('--c', ty.color);
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); field.me.pitTyre = k; });
  pitTyreEl.appendChild(b);
});
function updatePitTyre(me: typeof field.me) {
  const show = me.pitReq && !me.pit;
  pitTyreEl.classList.toggle('on', show);
  if (!show) return;
  // 擺在進站按鈕正上方（按鈕位置會隨觸控設定縮放、左右對調，照它實際的位置放）
  const pr = $('pit').getBoundingClientRect();
  const margin = 8, width = pitTyreEl.getBoundingClientRect().width;
  const aligned = document.documentElement.classList.contains('tc-swap') ? pr.left : pr.right;
  const center = Math.max(margin + width / 2, Math.min(innerWidth - margin - width / 2, aligned));
  pitTyreEl.style.left = `${center}px`;
  pitTyreEl.style.top = `${Math.max(margin, pr.top - 54)}px`;
  const pick = me.pitTyre >= 0 ? me.pitTyre : field.suggestTyre(me);
  [...pitTyreEl.children].forEach((b, k) => b.classList.toggle('sel', k === pick));
}
$('drs').addEventListener('pointerdown', (e) => { e.preventDefault(); drsPress = true; });
$('pit').addEventListener('pointerdown', (e) => { e.preventDefault(); pitPress = true; });
addEventListener('keydown', (e) => {
  if (state !== 'race' || !gameShortcut(e, true)) return;
  // 比賽中按著 Ctrl 再按 S／D／A 會觸發瀏覽器的存檔、加書籤、全選，擋掉（Ctrl+W 關分頁瀏覽器不讓擋，街道賽油門自動不用按 W）
  if (e.ctrlKey && /^Key[SDAPF]$/.test(e.code)) e.preventDefault();
  if (e.repeat) return; // 按住不放不會一直重複觸發
  if (e.code === 'KeyE' || e.code === 'ControlLeft' || e.code === 'ControlRight') drsPress = true;
  if (e.code === 'KeyB') pitPress = true;
  if (/^Digit[1-4]$/.test(e.code) && field.me.pitReq && !field.me.pit) field.me.pitTyre = +e.code.slice(5) - 1; // 選要換的胎
});
let drsWasOn = false;
function updateDrsButton() {
  const el = $('drs'), zone = field.drsZoneAt(car.pos.s) >= 0;
  const ready = zone && (raceKind === 'tt' || field.me.drsOk) && (!car.r26 || car.energy > 0.1);
  const on = car.drs || car.ovt, r26 = field.rules === '2026';
  // 三種樣子：灰（不能開）、閃綠框（這段可以開，按吧）、亮綠發光（開著）；開的那一下按鈕彈一下＋震動＋提示音
  const cls = on ? 'on' : ready ? 'ready' : '';
  if (el.className !== cls) el.className = cls;
  const label = r26 ? (on ? '⚡ 超車中' : '超車') : on ? 'DRS 開' : 'DRS';
  if (el.textContent !== label) el.textContent = label;
  // 手指會蓋住按鈕：時速表上方另外亮一個提示
  const ind = $('drs-ind');
  ind.classList.toggle('show', on);
  if (on && !drsWasOn) {
    ind.textContent = r26 ? '⚡ 超車模式' : 'DRS 開啟';
    navigator.vibrate?.(25);
    sound.beep(1320, 0.05);
  }
  drsWasOn = on;
  // 2026：電池電量
  const b = $('batt');
  b.style.display = car.r26 ? '' : 'none';
  if (car.r26) {
    const pct = Math.round(car.energy * 100);
    b.textContent = `${car.ovt ? '⚡' : '🔋'} ${pct}%`;
    b.className = pct < 15 ? 'low' : car.ovt ? 'boost' : '';
    b.style.setProperty('--e', `${pct}%`);
  }
}

// ---------------------------------------------------------------- 計程車任務
let rerouteAcc = 0;
function updateTaxiHud() {
  const el = $('taxi-hud');
  if (!taxi || !taxiOn() || !taxi.target) { el.classList.add('hidden'); return; }
  // 每 5 秒照目前位置重算一次路線（開錯路也會導回來）
  rerouteAcc += 0.25;
  if (rerouteAcc > 5) { rerouteAcc = 0; taxi.reroute(fcar.x, fcar.z, fcar.y); }
  const tour = taxi.tourProgress;
  $('taxi-title').textContent = `${tour ? `📍 觀光 ${Math.min(tour.completed + 1, tour.total)}/${tour.total} 站 · ` : ''}${taxi.phase === 'seek' ? '🙋 載客：' : '🚕 → '}${taxi.target.nm}`;
  $('taxi-distance').textContent = `道路剩餘 ${Math.round(taxi.remaining)} m`;
  $('taxi-time').textContent = taxi.phase === 'ride' ? taxi.relaxed ? '休閒不限時' : `⏱ ${Math.ceil(taxi.timeLeft)} 秒` : '';
  $('taxi-time').className = !taxi.relaxed && taxi.phase === 'ride' && taxi.timeLeft < 15 ? 'bad' : 'good';
  $('taxi-wallet').textContent = `💰 NT$ ${taxi.money.toLocaleString()}`;
  const trip = taxi.tripSummary;
  $('taxi-trip-text').textContent = trip ? taxiTripText(trip) : '請在綠色光柱同層停穩接客。載客後會顯示道路長度、時限組成及預估收益。';
  updateLastTaxiTrip();
  el.classList.remove('hidden');
}
function taxiTripText(t: NonNullable<TaxiJob['tripSummary']>) {
  if (t.tour) return `${t.from} → ${t.to}｜觀光 ${t.tour.completed}/${t.tour.total} 站，計畫道路 ${(t.distance / 1000).toFixed(2)} km。固定車資 NT$ ${t.fare}＋行程獎金 ${t.tour.completionBonus}＝全部完成實收 NT$ ${t.status === 'riding' ? t.fare + t.tour.completionBonus : t.total}；不限時，全部完成才結算，無小費或連單獎勵。`;
  return `${t.from} → ${t.to}｜道路 ${(t.distance / 1000).toFixed(2)} km、已開 ${(t.driven / 1000).toFixed(2)} km。` +
    (t.relaxed ? '休閒不限時，沒有小費與連單獎勵。' : `時限 ${t.timeLimit} s＝車況行駛 ${t.driveSeconds} s＋${t.junctions} 個路口緩衝 ${t.waitSeconds} s＋15 s（非即時燈號預測）。`) +
    `車資 NT$ ${t.fare}＋小費 ${t.tipBeforeDeduction}－碰撞 ${t.hits} 次扣 ${t.collisionDeduction}＋連送 ${t.bonus}＝${t.status === 'timeout' ? '超時，實收 0' : `${t.status === 'riding' ? '預估' : '實收'} NT$ ${t.total}`}。`;
}
function updateLastTaxiTrip() {
  $('taxi-last-trip').textContent = taxi?.lastTrip ? `上趟行程：${taxiTripText(taxi.lastTrip)}` : '';
}
function updateTaxiResumeUi() {
  const cp = save.taxiJob;
  $('taxi-resume-panel').hidden = !cp;
  if (cp) $('taxi-resume-description').textContent = `未完成${cp.tour ? `觀光（已停靠 ${cp.tour.next}/${cp.tour.stops.length} 站）` : '載客'}：${cp.from} → ${cp.destination?.nm ?? cp.target.nm}。${cp.phase === 'seek' ? '等待接客' : cp.relaxed ? '休閒不限時' : `剩餘 ${Math.ceil(cp.timeLeft)} 秒`}；離線期間暫停計時。`;
}
function initStreetProgress() {
  taxi?.setSettledIds(save.taxiSettled ?? []);
  if (!streetProgressInitialized) {
    police?.setDutyCareer(save.policeCareer);
    taxiCheckpointPending = !!save.taxiJob;
    if (save.streetSeries) streetSeries.restore(save.streetSeries, sr?.challenges.map((c) => c.def.id));
    streetProgressInitialized = true;
  }
  updateTaxiResumeUi(); updateStreetSeriesUi();
}
/** 舊行程尚待玩家選擇時保留原checkpoint；行程與錢包/結算ID一併寫入。 */
function checkpointTaxi() {
  if (police) save.policeCareer = police.dutyCareer;
  if (!taxi || taxiCheckpointPending) return;
  const cp = taxi.checkpoint(fcar);
  if (cp) save.taxiJob = cp; else delete save.taxiJob;
  save.taxiSettled = taxi.settledIds;
  save.taxi = { money: taxi.money, trips: taxi.trips };
}
function abandonTaxi() {
  taxi?.abandon(); taxiCheckpointPending = false; delete save.taxiJob;
  if (taxi) { save.taxiSettled = taxi.settledIds; save.taxi = { money: taxi.money, trips: taxi.trips }; }
  updateTaxiResumeUi(); writeSave();
}
function renderTaxiOrders() {
  cityEntryIntent.invalidate();
  const list = $('taxi-orders'); list.replaceChildren();
  if (!taxi) return;
  taxi.setCondition(damage.speedMul);
  const orders = taxi.previewOrders(fcar.x, fcar.z, fcar.y), relaxed = $<HTMLInputElement>('taxi-relaxed').checked;
  for (const order of orders) {
    const b = document.createElement('button'); b.className = 'ghost-btn'; b.type = 'button';
    b.textContent = `${order.from} → ${order.to}｜接客 ${Math.round(order.pickupDistance)} m／載客 ${(order.distance / 1000).toFixed(2)} km｜${relaxed ? `不限時，預估車資 NT$ ${order.estimatedFare}` : `限時 ${order.timeLimit} s，預估車資 NT$ ${order.estimatedFare}＋小費 0～${order.timeLimit * 2}（需實際準時送達）`}`;
    b.addEventListener('click', async () => {
      const intent = beginCityEntry(b, 'taxi-order-page', list); if (!intent) return;
      b.disabled = true;
      try {
      if(!await userStart())return false; if (!intent.current()) return;
      if (!taxi || !taxi.acceptOrder(order.id, fcar.x, fcar.z, fcar.y, $<HTMLInputElement>('taxi-relaxed').checked)) { toast('訂單已失效，請更新訂單後重選', 'bad'); return; }
      taxiCheckpointPending = false; finishDrift('bank'); stopPolice(); sr?.cancel(); nav = null;
      mode = 'free'; field.hide(); hideMenu(); $('taxi-order-page').classList.add('hidden');
      // 接單位置沿用預覽位置；beginFree會傳送到舊存檔，故此處直接開始自由駕駛。
      damage.useVehicle(chosen.id); state = 'free'; camSnap = true; clock.getDelta();
      checkpointTaxi(); writeSave(); updateTaxiResumeUi(); toast('🚕 已接單，請到綠色光柱同層停穩接客', '');
      } catch { if (intent.current()) toast('暫時無法接單，請再試一次', 'bad'); }
      finally { intent.release(); b.disabled = false; }
    });
    list.appendChild(b);
  }
  if (!orders.length) list.textContent = taxi.phase === 'ride' ? '目前正在載客，請先繼續或放棄目前行程。' : '附近暫時沒有可行訂單，請更新或換個位置。';
  cityJobsUi?.renderTours();
}
$('taxi-refresh-orders').addEventListener('click', renderTaxiOrders);
$('taxi-relaxed').addEventListener('change', renderTaxiOrders);
$('taxi-order-back').addEventListener('click', () => { cityEntryIntent.invalidate(); $('taxi-order-page').classList.add('hidden'); showMenu(state === 'paused'); });
$('taxi-resume-abandon').addEventListener('click', () => { abandonTaxi(); toast('已放棄未完成訂單，沒有收入或罰款', ''); });
$('taxi-resume-continue').addEventListener('click', async () => {
  if(!await userStart())return false; if (!await ensureStreetSystems() || !taxi || !save.taxiJob) return;
  const cp = save.taxiJob;
  finishDrift('cancel'); sr?.cancel(); stopPolice(); nav = null;
  fcar.place(cp.position.x, cp.position.z, cp.position.h ?? 0, cp.position.y);
  const resumed = taxi.resume(cp, fcar, save.taxiSettled ?? []);
  if (!resumed.ok) { toast(resumed.error, 'bad'); return; }
  taxiCheckpointPending = false; mode = 'free'; field.hide(); hideMenu(); damage.useVehicle(chosen.id);
  state = 'free'; camSnap = true; clock.getDelta(); checkpointTaxi(); writeSave(); updateTaxiResumeUi();
  toast('🚕 已續接原行程，離線期間未扣時', '');
});
function updateEconomyUi() {
  const totals = summarizeTransactions(save.ledger), summary = $('economy-summary'), list = $('economy-list');
  summary.replaceChildren(); list.replaceChildren();
  const line = document.createElement('p');
  line.textContent = totals.count ? `最近 ${totals.count} 筆：收入 NT$ ${totals.income.toLocaleString()}、支出 NT$ ${totals.expense.toLocaleString()}、淨額 NT$ ${totals.net.toLocaleString()}` : '尚無本版收支紀錄。';
  summary.appendChild(line);
  for (const row of totals.byReason) {
    const p = document.createElement('p');
    p.textContent = `${row.reason}：${row.count} 次，收入 ${row.income.toLocaleString()}／支出 ${row.expense.toLocaleString()}，平均每次淨額 NT$ ${Math.round(row.net / row.count).toLocaleString()}`;
    summary.appendChild(p);
  }
  for (const row of [...(save.ledger ?? [])].reverse()) {
    const li = document.createElement('li');
    li.textContent = `${new Date(row.at).toLocaleString('zh-TW')}｜${row.reason}｜${row.amount >= 0 ? '+' : ''}${row.amount.toLocaleString()}｜餘額 ${row.balance.toLocaleString()}`;
    list.appendChild(li);
  }
}
$('btn-taxi').addEventListener('click', async () => {
  if(!await userStart())return false;
  if (!await ensureStreetSystems()) return;
  if (taxi?.phase === 'ride') { toast('目前有乘客，請先續接或放棄這張訂單', ''); return; }
  if (state === 'free' || state === 'race' || state === 'countdown') pause();
  if (!validFreePos(save.freePos)) fcar.place(track.px[1], track.pz[1], Math.atan2(track.tx[1], track.tz[1]));
  else if (state !== 'paused' || pausedFrom !== 'free') { const p = save.freePos!; fcar.place(p.x, p.z, p.h, p.y); }
  menu.classList.add('hidden'); renderTaxiOrders(); $('taxi-order-page').classList.remove('hidden');
});

$('free-reset').addEventListener('click', async () => {
  delete save.freePos;
  writeSave();
  $('free-reset').hidden = true;
  $('btn-free').click();
});
$('btn-free').addEventListener('click', async () => {
  if(!await userStart())return false;
  if (!await ensureStreetSystems()) return;
  if (!save.tutDone && !BOT) showTut(0);
  abandonTaxi();
  sr?.cancel(); // 從暫停選單進來時，上一場街頭對決還在跑（倒數／比賽中）：不取消的話玩家被傳走、比賽留在背景繼續，光柱要等對手跑完才回來
  $('sr-result').classList.add('hidden');
  mode = 'free';
  field.hide();
  hideMenu();
  beginFree();
});
$('btn-drift-practice').addEventListener('click', async () => {
  if(!await userStart())return false; if (!await ensureStreetSystems()) return; abandonTaxi(); sr?.cancel(); stopPolice();
  $('sr-result').classList.add('hidden'); mode = 'free'; field.hide(); hideMenu(); beginFree(true);
  toast('甩尾練習：依提示達標，放開 2 秒完成入帳', '');
});
$('btn-resume').addEventListener('click', async () => {
  if (streetResultOpen()) return;
  if (practiceRun?.active && !practiceRun.running && practiceRun.config) { launchPractice(practiceRun.config); return; }
  if(!await userStart())return false;
  if (streetResultOpen()) return;
  hideMenu();
  state = pausedFrom;
  clock.getDelta();
});
let pausedFrom: State = 'race';
function pause() {
  if (state !== 'race' && state !== 'countdown' && state !== 'free') return;
  if (state === 'free') saveFreePos();
  saveSeasonCheckpoint();
  pausedFrom = state;
  state = 'paused';
  nexusWorkshop?.refreshHud();
  sound.engine(0, 0, false);
  sound.sirenAt(0, 0);
  showMenu(true);
}
$('btn-pause').addEventListener('click', pause);
// Persist only supported checkpoints. Reload navigation never represents a live-race checkpoint.
onCtxLost = () => {
  expeditionPerformance.stop();
  const dawn=[dawnHide,dawnPuzzle,dawnBall].find(game=>game?.active||game?.busy||game?.opened),dawnOnline=!!(dawn?.client?.room&&dawn.client.room.phase!=='finished'&&!dawn.replaying);
  for(const game of[dawnHide,dawnPuzzle,dawnBall]){if(game?.client?.room&&!game.replaying){game.client.release();game.client.disconnect(false);}else game?.stop();}
  cedarDual?.stop();cedarEscort?.client?.disconnect(false);cedarOrienteer?.client?.disconnect(false);cedarRides?.client?.disconnect(false);cedarRides?.local?.pause();cedarAsterReplay?.stop();voyagerPhoto.close();cedarTraining?.cancel();cedarTraining?.cancelVerification();
  input.release();
  const social=expeditionSocial?.active||expeditionSocial?.opened,games=asterGames?.active||asterGames?.opened, online=dawnOnline||!!(games&&asterGames?.client?.room||social&&expeditionSocial?.client?.room&&!expeditionSocial.client.offline);
  const target=dawn?dawn.mode:games?'games':social?'social':expeditionDuty?.active?'duty':frontierRally?.active?'rally':frontierTandemPractice?.active?'practice':nexusCoop?.active?'coop':summitCityRace?.active?'city-race':nexusWorkshop?.ownsDriving?'workshop':horizonSession?'weekend':inSeasonRound()?'season':mode==='free'?(taxiOn()?'taxi':streetRacing()?'street':'free'):'menu';
  const message=dawn?'本場未保存為跨程序續局；原房仍在且原15秒期限未過時，可從剛才的玩法面板手動續接，仍須全員放開並確認操控。':target==='season'||target==='weekend'?'已嘗試保存支援的全場檢查點；請在原模式確認續賽資料。未完成的排位必須重跑。':target==='games'?'雙控／護送本場未跨重載保存；原席期限內可手動續接，必須全員重新確認角色與操控。':target==='social'?'城市本場即時車況不支援跨重載保存；僅保留既有本瀏覽器原席憑證。':target==='free'||target==='taxi'?'已嘗試保存自由位置與可續行程；請在模式面板確認進度。':'已保存的成績與設定保留；這個玩法未完成的本場不支援精確續接，請在模式面板確認狀態。';
  // Transport closes without sending leave; the server retains its original 15-second deadline.
  if(games)asterGames?.client?.disconnect(false);
  if(social)expeditionSocial?.client?.disconnect(false);
  pause();
  saveSeasonCheckpoint();writeSave();
  const at=Date.now(),hint:AsterRecovery={version:1,path:location.pathname,target,message,at,...online?{seatDeadline:at+15000}:{}};
  const stored=writeAsterRecovery(hint);
  sound.engine(0, 0, false);
  const text=$('ctx-lost').querySelector('p');if(text)text.textContent=asterRecoveryMessage(hint)+(stored?'':' 導回提示無法存入本分頁，請記下目前模式；重載後可從主選單手動開啟。');
  $('ctx-lost').classList.remove('hidden');
  installHarborAccessibility().refresh();
  $('ctx-reload').focus();
};
if(ctxLostNow)onCtxLost();
$('btn-reset').addEventListener('click', () => {
  if (typeof summitDuty !== 'undefined' && summitDuty?.active) { summitDuty.invalidate(); return; }
  if (nexusWorkshop?.ownsDriving) { nexusWorkshop.invalidate(); return; }
  if (state === 'race') { car.placeAt(track, car.pos.i); lapValid = false; }
  if (state === 'free') unstick();
});
/**
 * 「返回」：關掉最上面那一層。回傳有沒有處理到（沒處理到 = 沒有東西可以關，交給呼叫的人決定）。
 * 順序由上到下：教學卡 → 排行榜／成就／賽季頁 → 大地圖 → 選賽道子頁 → 回放／頒獎台 → 成績頁 → 遊戲中就暫停。
 * 只關「純瀏覽」的覆蓋層；有按鈕要玩家做決定的（結算、排位結果、開始賽季確認）不亂關，免得跳過該有的步驟——
 * 但也不能放行：成績頁／排位結果按返回如果回傳 false，popstate 會 history.back() 把整個遊戲關掉（以前就是這樣）。
 * 所以那兩頁回傳 true（吃掉這一次返回，什麼都不做）。回放按返回 = 結束回放；頒獎台按返回 = 跳過頒獎典禮
 */
const BACK_LAYERS = ['tut', 'lb-page', 'ach-page', 'season-page', 'duel-pick'] as const;
function goBack(): boolean {
  if(!$('street-loading').classList.contains('hidden')){dawnEntryTicket++;$('street-loading').classList.add('hidden');input.release();return true;}
  if(dawnDebrief.opened||dawnDebrief.loading){dawnDebrief.close();return true;}
  if(dawnBall?.replaying){dawnBall.stop();return true;}
  if(!expeditionHud.editor.hidden){expeditionHud.editor.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return true;}
  if(cedarAsterReplay?.opened||cedarAsterReplay?.busy){cedarAsterReplay.stop();return true;}
  for(const game of[dawnHide,dawnPuzzle,dawnBall])if(game?.opened){game.close();return true;}
  if(cedarOrienteer?.opened){cedarOrienteer.close();return true;}
  if(cedarRides?.opened){cedarRides.close();return true;}
  if(cedarDual?.opened){cedarDual.close();return true;}
  if(cedarEscort?.opened){cedarEscort.close();return true;}
  if(asterGames?.opened){asterGames.close();return true;}
  if(expeditionSocial?.opened){expeditionSocial.close();return true;}
  if(expeditionDuty?.opened){expeditionDuty.close();return true;}
  if(frontierRally?.opened){frontierRally.close();return true;}
  if(frontierTandemPractice?.opened){frontierTandemPractice.close();return true;}
  if (voyagerPhoto.active) { voyagerPhoto.close(); return true; }
  if (typeof summitCityRace !== 'undefined' && summitCityRace?.opened) { summitCityRace.close(); return true; }
  if (typeof summitDuty !== 'undefined' && summitDuty?.close()) return true;
  if (nexusWorkshop?.close()) return true;
  if (nexusCoop?.opened) { nexusCoop.close(); return true; }
  if (horizonUi?.visible) { stopHorizonSession(); horizonUi.hide(); state = 'menu'; showMenu(false); return true; }
  cityEntryIntent.invalidate();
  if (horizonCity?.closeSchool()) return true;
  horizonCity?.invalidate();
  cityChallengeOpenToken = null; evolutionCity?.invalidate();
  if (!$('evolution-city-overlay').classList.contains('hidden')) { $('evolution-city-overlay').classList.add('hidden'); showMenu(state === 'paused'); return true; }
  if (!$('ctx-lost').classList.contains('hidden')) return true; // 畫面中斷：唯一的出路是重新載入，返回鍵什麼都不做
  if (!$('street-loading').classList.contains('hidden')) return true;
  if (streetResultOpen()) return true; // 成績仍待玩家選擇，返回不穿透到暫停選單或瀏覽器。
  if (!$('passport-page').classList.contains('hidden')) { closePassport(); return true; }
  if (!$('taxi-order-page').classList.contains('hidden')) { $('taxi-order-page').classList.add('hidden'); showMenu(state === 'paused'); return true; }
  if (!$('drift-challenge-result').classList.contains('hidden')) { $('drift-result-close').click(); return true; }
  if (state === 'settling') return true;
  for (const id of BACK_LAYERS) {
    const el = $(id);
    if (el.classList.contains('hidden')) continue;
    if (id === 'lb-page') cancelLeaderboardRequests();
    if (id === 'tut') closeTut(); else if (id === 'duel-pick') { el.classList.add('hidden'); showMenu(false); } else el.classList.add('hidden');
    return true;
  }
  if (mapOpen) { closeMap(); return true; }
  if (!menu.classList.contains('hidden') && document.querySelector('.m-pane.on[data-pane="circuits"]')) { menuTab('play'); return true; }
  if (state === 'replay') { endReplay(); return true; }
  if (state === 'podium') { endPodium(); return true; }
  if (state === 'qualifying') { leaveQuali(); return true; }
  if (state === 'results') return true; // 成績頁、排位結果：有該由玩家決定的按鈕（下一站、再比一次、開始正賽），返回鍵不替他選，但也不能讓遊戲退出
  if (state === 'race' || state === 'countdown' || state === 'free') { pause(); return true; }
  return false;
}
addEventListener('keydown', (e) => { if (e.code === 'Escape' && !e.isComposing && !goBack()) pause(); else if (gameShortcut(e) && e.code === 'KeyP') pause(); });
// Android 返回鍵／手勢返回：瀏覽器會「退一步歷史」，單頁遊戲沒有上一頁，整個遊戲就被關掉了。
// 先放一筆佔位的歷史，返回鍵就變成退到這一筆（觸發 popstate）：有東西可以關／在遊戲中就處理掉，並且馬上補回佔位；
// 什麼都沒得關（在主選單、沒有覆蓋層）才真的放行，玩家按兩次返回才會離開——不會被困住。
// 加到主畫面（standalone）的 App 返回鍵也是同一套機制
if (!BOT) {
  if (history.state === null) {
    history.replaceState({ gp: 0 }, '');
    history.pushState({ gp: 1 }, '');
  }
  addEventListener('popstate', () => {
    if (goBack()) history.pushState({ gp: 1 }, ''); // 處理掉了：補回佔位，下一次返回還能再處理
    else history.back(); // 沒東西可處理：放行（再退一步就是離開遊戲）
  });
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveSeasonCheckpoint(); pause(); } else sound.unlock(); });
setBeforeSaveWriterRelease(() => { saveSeasonCheckpoint(); if (mode === 'free') saveFreePos(); });
// 手機的聲音被系統停掉（切 App、鎖螢幕、來電）之後，下一次碰螢幕或按鍵就叫醒
for (const ev of ['pointerdown', 'touchend', 'keydown'] as const) addEventListener(ev, () => sound.unlock(), { capture: true, passive: true });
document.addEventListener('contextmenu', (e) => e.preventDefault());
// ---- 備份存檔：複製／下載／貼上還原（紀錄頁）。還原是整份覆蓋，所以先顯示差異、玩家確認才套用，套用前還會把目前的存檔留一份在另一個鍵
{
  const bkText = $<HTMLTextAreaElement>('bk-text'), bkConfirm = $('bk-confirm'), bkMsg = $('bk-msg');
  let pending: Save | null = null;
  let importGeneration = 0;
  const money = (s: Pick<Save, 'taxi'>) => `NT$ ${(s.taxi?.money ?? 0).toLocaleString()}`;
  const brief = (s: Save) => `分類紀錄 ${Object.keys(s.records ?? {}).length} 組、舊最快圈 ${s.best != null ? fmt(s.best) : '--'}、${money(s)}、收支 ${(s.ledger ?? []).length} 筆、成就 ${(s.ach ?? []).length} 個、車庫 ${(s.owned ?? []).length} 台、賽季 ${s.season ? `已完成 ${s.season.round} 站${s.season.pending?.checkpoint ? '（有續賽進度）' : ''}` : '無'}、賽季歷史 ${s.seasonHistory?.length ?? 0} 份、自由位置 ${s.freePos ? '有' : '無'}、設定 ${Object.keys(s.opts ?? {}).length} 項`;
  const fieldName = (key: string) => (({ horizonCity: '駕校／探索徽章／車輛外觀', horizonRacing: 'GP 衝刺週末進度與歷史', season: '賽季進度', seasonHistory: '歷屆成績', freePos: '自由駕駛位置', records: '分類圈速', damage: '各車車況', playerId: '排行榜玩家識別', ledger: '收支明細', ghost: '影子車', 'opts.opt-rules': '比賽規則', 'opts.opt-laps': '正賽圈數', 'opts.opt-diff': 'AI 難度' } as Record<string, string>)[key] ?? (key.startsWith('records.') ? '分類圈速' : key));
  const invalidateImport = () => { importGeneration++; pending = null; bkConfirm.hidden = true; };
  const resetUi = () => { invalidateImport(); bkText.hidden = true; bkText.value = ''; };
  const stage = (text: string) => {
    invalidateImport();
    const r = parseSaveFile(text);
    if (!r.ok) { toast(`❌ 還原不了：${r.why}`, 'bad'); return; }
    const prepared = prepareImportedSave(r.save, r.dropped);
    pending = prepared.save;
    const now = JSON.parse(exportSave()).save as Save;
    bkMsg.textContent = `套用後：${brief(pending)}。\n目前：${brief(now)}。\n還原前會先備份目前存檔，備份失敗就不套用。${prepared.preserved.length ? `\n備份缺少或損壞，會保留目前的：${prepared.preserved.map(fieldName).join('、')}。` : ''}${r.dropped.length ? `\n無效欄位已排除：${r.dropped.map(fieldName).join('、')}（僅上述列出的欄位保留目前值）。` : ''}`;
    bkMsg.style.whiteSpace = 'pre-line';
    bkConfirm.hidden = false;
  };
  $('bk-copy').addEventListener('click', async () => {
    const text = exportSave();
    try { await navigator.clipboard.writeText(text); toast(`✅ 已複製備份（${Math.ceil(text.length / 1024)} KB），貼到記事本或訊息裡存起來`, 'purple'); }
    catch { bkText.hidden = false; bkText.value = text; bkText.focus(); bkText.select(); toast('已把備份放在下面的文字框，請手動全選複製', ''); } // 剪貼簿被擋：改成顯示文字讓玩家自己複製
  });
  $('bk-save').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportSave()], { type: 'application/json' }));
    a.download = `taipei-gp-save-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('已下載備份檔；如果沒有反應，請改用「複製備份」', '');
  });
  $('bk-load').addEventListener('click', () => { resetUi(); bkText.hidden = false; bkText.placeholder = '把備份的文字貼在這裡，貼完會自動檢查；或按下面選檔案'; $('bk-file').click(); });
  $('bk-undo').addEventListener('click', () => {
    resetUi();
    try { const previous = localStorage.getItem(KEY + '-before-restore'); if (previous) stage(previous); else toast('還沒有還原前的備份', ''); }
    catch { toast('❌ 讀不到瀏覽器儲存空間', 'bad'); }
  });
  $('bk-file').addEventListener('change', async (e) => {
    invalidateImport(); const generation = importGeneration;
    const f = (e.target as HTMLInputElement).files?.[0];
    (e.target as HTMLInputElement).value = '';
    if (!f) return;
    if (f.size > 8_000_000) { toast('❌ 檔案太大，不像是存檔', 'bad'); return; }
    try { const text = await f.text(); if (generation === importGeneration) stage(text); }
    catch { if (generation === importGeneration) toast('❌ 讀不到備份檔，請重新選擇', 'bad'); }
  });
  bkText.addEventListener('input', () => { invalidateImport(); if (bkText.value.trim().length > 20) stage(bkText.value.trim()); });
  $('bk-cancel').addEventListener('click', resetUi);
  $('bk-apply').addEventListener('click', () => {
    if (!pending) return;
    if (!writeImported(pending)) { toast('❌ 備份或寫入失敗，未套用還原（儲存空間滿了或被封鎖）', 'bad'); return; }
    invalidateImport();
    toast('✅ 已還原，重新載入…', 'purple');
    setTimeout(() => location.reload(), 600);
  });
  // 持久儲存的狀態（紀錄頁顯示一行說明）
  void (async () => {
    const el = $('bk-persist');
    try {
      if (!navigator.storage?.persisted) { el.textContent = ''; return; }
      el.textContent = (await navigator.storage.persisted()) ? '🔒 瀏覽器已承諾保留這份存檔（不會在空間不夠時被自動清掉）。' : '⚠️ 瀏覽器沒有承諾保留這份存檔：空間不夠時可能被清掉，建議定期「複製備份」。';
    } catch { el.textContent = ''; }
  })();
}
$('btn-reset-best').addEventListener('click', () => {
  if (!confirm(`確定要清除目前賽道「${selectedRecordRules() === '2026' ? '2026' : '經典'}」的最快圈、分段和影子車？`)) return;
  save.best = null;
  save.sectors = [null, null, null];
  save.ghost = null;
  save.gpBest = null;
  writeSave();
  showMenu(state === 'paused');
});

// ---------------------------------------------------------------- 街頭飆車
let srShown = false, bigUntil = 0, offerFor: Challenge | null = null;
function bigMsg(text: string) {
  const el = $('big');
  el.textContent = text;
  el.className = 'show';
  bigUntil = performance.now() + (text.length <= 3 ? 900 : 1800);
}
function updateOffer(c: Challenge | null) {
  if (c === offerFor) return;
  offerFor = c;
  const el = $('sr-offer');
  if (!c) { el.classList.add('hidden'); return; }
  const options = currentStreetOptions(), best = save.streetChallenge?.[streetChallengeKey(c.def.id, false, options)]?.best;
  $('sr-offer-title').textContent = `🏁 ${c.def.title}`;
  $('sr-offer-sub').textContent = `對手：${c.def.rival} ｜ 約 ${(c.length / 1000).toFixed(1)} km ｜ ${c.checkpoints.length} 個檢查點` + (best ? ` ｜ 分類最佳 ${fmt(best)}` : '')
    + ` ｜ ${STREET_DIFFICULTY[options.difficulty].label}／${options.carId === 'street-f1' ? '統一街賽車' : vehicleById(options.carId).name}`;
  $('sr-offer-sub').textContent += ` ｜ ${routeHint(c)}`;
  $('sr-offer-route').replaceChildren(streetRouteSvg(c));
  el.classList.remove('hidden');
}
const routeBendCache = new WeakMap<Challenge, ReturnType<typeof routeBends>>();
function bendsOf(c: Challenge) {
  let bends = routeBendCache.get(c);
  if (!bends) { bends = routeBends(c.path, c.cum); routeBendCache.set(c, bends); }
  return bends;
}
function routeHint(c: Challenge) {
  const bends = bendsOf(c), hairpins = bends.filter((b) => b.hairpin).length;
  return `${bends.length} 處急彎${hairpins ? `（含 ${hairpins} 處折返）` : ''}；綠點起跑、紅點終點`;
}
function streetRouteSvg(c: Challenge) {
  const preview = routePreview(c.path), ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 160 80'); svg.setAttribute('class', 'street-preview'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${c.def.title} 路線預覽，${routeHint(c)}`);
  const line = document.createElementNS(ns, 'polyline'); line.setAttribute('points', preview.points); svg.appendChild(line);
  for (const [point, color, radius] of [[preview.start, '#4dff9a', 4], [preview.end, '#ff6b6b', 3]] as const) {
    const circle = document.createElementNS(ns, 'circle'); circle.setAttribute('cx', String(point[0])); circle.setAttribute('cy', String(point[1])); circle.setAttribute('r', String(radius)); circle.setAttribute('fill', color); svg.appendChild(circle);
  }
  return svg;
}
function currentStreetOptions(): StreetRaceOptions {
  const difficulty = $<HTMLSelectElement>('duel-difficulty').value;
  return { difficulty: difficulty === 'easy' || difficulty === 'hard' ? difficulty : 'standard',
    carId: !BOT && $<HTMLSelectElement>('duel-car-mode').value === 'selected' ? chosen.id : 'street-f1',
    rules: (NO_TRAFFIC ? 'clear' : 'traffic') + (!BOT && $<HTMLSelectElement>('duel-opponents').value === 'class' ? '-class-v1' : '') };
}
function streetRulesLabel(options: StreetRaceOptions) {
  return `${baseStreetRule(options.rules) === 'clear' ? '無車流' : '一般車流'}／${isClassStreetRule(options.rules)
    ? `同級性能 ${streetPerformance(options.carId === 'street-f1' ? DEFAULT_SPEC : vehicleById(options.carId).spec).level} 級（v1）` : '原版對手'}`;
}
function acceptChallenge(c: Challenge, duel = false, options: StreetRaceOptions = currentStreetOptions(), forSeries = false) {
  if (!sr) return;
  cancelPendingStreetSeriesStart();
  finishDrift('bank'); abandonTaxi(); stopPolice(); nav = null;
  damage.resetVehicle('__street__'); damage.useVehicle('__street__');
  updateOffer(null);
  srShown = false;
  seriesRace = forSeries;
  sr.begin(c, (x, z, h) => fcar.place(x, z, h), duel, options);
  camSnap = true;
}
$('sr-accept').addEventListener('click', () => { if (offerFor) acceptChallenge(offerFor); });
addEventListener('keydown', (e) => { if (gameShortcut(e) && !e.repeat && e.code === 'Enter' && offerFor && state === 'free') acceptChallenge(offerFor); });
function updateSrHud() {
  const el = $('sr-hud');
  if (!sr || !sr.active || (sr.phase !== 'race' && sr.phase !== 'count')) { el.classList.add('hidden'); $('sr-quit').style.display = 'none'; return; }
  const lead = sr.lead(fcar.x, fcar.z);
  el.innerHTML = '';
  const add = (t: string, cls = '') => { const s = document.createElement('span'); s.textContent = t; if (cls) s.className = cls; el.appendChild(s); };
  if (sr.duel) {
    const st = sr.standings();
    add(`P${st.findIndex((r) => r.isPlayer) + 1}/${st.length}`, 'pos');
  } else add(`vs ${sr.active.def.rival}`);
  add(`檢查點 ${Math.min(sr.next + 1, sr.active.checkpoints.length)}/${sr.active.checkpoints.length}`);
  add(fmt(sr.time));
  const routeIndex = routeIndexNear(sr.active, sr.next, fcar.x, fcar.z);
  const progress = sr.active.cum[Math.max(0, routeIndex)], bend = bendsOf(sr.active).find((b) => b.at > progress && b.at - progress < 120);
  if (bend) add(`${Math.round(bend.at - progress)} m 後${bend.hairpin ? '折返' : '急彎'}，提早減速`, 'warn');
  const anyDone = sr.rivals.some((r) => r.done != null);
  add(anyDone ? '已有對手到終點' : lead >= 0 ? `領先 ${lead.toFixed(0)} m` : `落後第一名 ${(-lead).toFixed(0)} m`, lead >= 0 ? 'good' : 'bad');
  // 放棄鈕：這個 HUD 每格都重建內容，按鈕放在裡面的話，按下去的瞬間就被換掉、按不到，所以固定在 index.html，這裡只管顯示
  $('sr-quit').style.display = '';
  el.classList.remove('hidden');
}
/** 放棄街頭比賽：比賽結束、回到自由駕駛（沒有獎金、不算名次）。以前只能開到終點，或等對手全到之後 30 秒 */
function abandonStreetRace() {
  if (!sr?.active || (sr.phase !== 'race' && sr.phase !== 'count')) return;
  finishDrift('cancel'); sr.cancel(); damage.useVehicle(chosen.id);
  srShown = false;
  $('sr-hud').classList.add('hidden');
  $('sr-quit').style.display = 'none';
  bigMsg('放棄比賽');
  sound.beep(330, 0.2);
}
$('sr-quit').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); abandonStreetRace(); });
// 通緝星數／追緝嫌犯的狀態，與「追緝」按鈕（開巡邏車時）
const policeEscapeWarning = new PoliceEscapeWarning();
function updateWantedHud() {
  cityJobsUi?.refreshPolice();
  const el = $('wanted'), btn = $('btn-pursuit');
  const canPursue = canStartPursuit();
  const warning = policeEscapeWarning.update(!!police?.suspect, police?.suspectDistance ?? 0, police?.escapeIn ?? 0);
  btn.style.display = canPursue ? '' : 'none';
  if (police?.wanted) {
    const st = police.stars;
    let t = '★'.repeat(st) + '☆'.repeat(5 - st);
    if (police.bustT > 0.3) t += `　被包圍 ${Math.max(0, 3 - police.bustT).toFixed(1)}`;
    else if (police.lostT > 0.5) t += `　甩開中 ${Math.ceil(LOSE_TIME - police.lostT)} s`;
    el.textContent = t;
    el.className = 'show' + (police.bustT > 0.3 ? ' bust' : '');
  } else if (police?.suspect) {
    el.textContent = `🎯 嫌犯 ${Math.round(police.suspectDistance)} m　耐久 ${Math.round(police.suspectHp)}/${police.dutySummary.hp}　逮捕 ${Math.round(police.arrestProgress * 100)}%　剩 ${Math.ceil(police.pursuitT)} s`;
    if (warning) el.textContent += `\n⚠ ${warning.text}`;
    el.className = 'show cop' + (warning ? warning.urgent ? ' escape-urgent' : ' escape-warn' : '');
    if (warning?.beep && save.opts['city-pursuit-sound'] === true && state === 'free') sound.beep(warning.urgent ? 1040 : 780, 0.07);
  } else el.className = '';
}
// 喇叭：電腦 H、手機喇叭鍵；前面的車會讓路或回按
function playerHorn() {
  if (state !== 'free') return;
  if (expeditionOwned() || (typeof summitDuty !== 'undefined' && summitDuty?.active) || nexusWorkshop?.ownsDriving || nexusCoop?.active || nexusCoop?.busy || summitCityRace?.active || summitCityRace?.busy) { sound.horn(1, 1, .4); return; }
  stats.honks++;
  const id = streetUsesF1() ? 'f1' : streetVehicle().id;
  sound.horn(1, id === 'pickup' ? 0.8 : id === 'f1' || id === 'super' ? 1.15 : 1, 0.4);
  traffic?.honk(fcar.x, fcar.z, fcar.h);
  peds?.honked(fcar.x, fcar.z); // 路人轉頭看
}
$('btn-horn').addEventListener('pointerdown', (e) => { e.preventDefault(); playerHorn(); });
addEventListener('keydown', (e) => { if (gameShortcut(e) && e.code === 'KeyH' && !e.repeat) playerHorn(); });
/** 路人的尖叫：照距離決定音量 */
function playScreams() {
  if (!peds?.screams.length) return;
  for (const s of peds.screams.splice(0)) {
    const vol = Math.max(0, 1 - Math.hypot(s.x - fcar.x, s.z - fcar.z) / 45);
    sound.scream(vol, 0.8 + Math.random() * 0.5);
  }
}
/** 車流按的喇叭：照距離決定音量，音高每台不太一樣 */
function playTrafficHonks() {
  if (!traffic?.honks.length) return;
  for (const h of traffic.honks.splice(0)) {
    const d = Math.hypot(h.x - fcar.x, h.z - fcar.z), vol = Math.max(0, 1 - d / 110) * (h.angry ? 0.7 : 0.5);
    sound.horn(vol, 0.82 + Math.random() * 0.35, h.angry ? 0.5 : 0.25 + Math.random() * 0.2);
  }
}
// 車況與修車：車損 30% 以上、車子停住時出現修車鍵（NT$100，沒錢免費）
function updateDriftHud() {
  const el = $('drift-hud');
  if (drift.active && mode === 'free') { el.style.display = ''; el.textContent = `🌀 ${drift.total.toLocaleString()} ×${drift.mult}　${drift.qualifying ? `倍率進度 ${Math.round(drift.multProgress * 100)}%` : `${drift.bankIn.toFixed(1)} s 後入帳`}`; }
  else el.style.display = 'none';
  $('drift-challenge-hud').classList.toggle('hidden', !driftChallenge.active || mode !== 'free');
  $('drift-challenge-cancel').classList.toggle('hidden', !driftChallenge.active || mode !== 'free');
  if (driftChallenge.active) $('drift-challenge-hud').textContent = `🌀 挑戰剩 ${Math.ceil(driftChallenge.remaining)} s｜已入帳 ${driftChallenge.score.toLocaleString()} 分｜到時未入帳連擊取消`;
  $('drift-coach').classList.toggle('hidden', !driftPractice || mode !== 'free');
  if (driftPractice) {
    const speed = Math.hypot(fcar.vx, fcar.vz), angle = fcar.slip * 180 / Math.PI;
    $('coach-status').textContent = `${speed > 9 ? '✓' : '○'} 速度 ${Math.round(speed * 3.6)} km/h（需超過 33）\n${angle > 12.6 && angle < 80.2 ? '✓' : '○'} 側滑角 ${angle.toFixed(0)}°（需約 13–80°）\n按住 ${controlHints.label('handbrake')} 配合轉彎；達標累積後放開，維持 2 秒不撞擊即可入帳。${driftPracticeNote ? `\n${driftPracticeNote}` : ''}`;
  }
}
function bankDrift(points: number) {
  const cash = Math.floor(points / 100);
  stats.bestDrift = Math.max(stats.bestDrift, points);
  stats.totalDrift += points;
  if (cash) { setMoney(money() + cash, '甩尾入帳'); stats.earned += cash; }
  toast(`🌀 甩尾 +${points.toLocaleString()} 分${cash ? `（NT$ ${cash}）` : ''}`, 'purple');
  if (driftPractice) driftPracticeNote = `✓ 練習完成！已入帳 ${points} 分；可繼續練習或結束提示。`;
}
function finishDrift(action: 'bank' | 'cancel') {
  if (evolutionCity?.active) { evolutionCity.suspend(); action = 'cancel'; }
  if (driftChallenge.active) { driftChallenge.cancel(); action = 'cancel'; }
  const result = drift.finish(action);
  if (result.banked) bankDrift(result.banked);
  driftPractice = false; $('drift-coach').classList.add('hidden');
  $('drift-challenge-hud').classList.add('hidden'); $('drift-challenge-cancel').classList.add('hidden');
  $('drift-challenge-result').classList.add('hidden');
}
$('btn-drift-challenge').addEventListener('click', async () => {
  if(!await userStart())return false; if (!await ensureStreetSystems()) return;
  abandonTaxi(); sr?.cancel(); stopPolice(); nav = null;
  mode = 'free'; field.hide(); hideMenu(); $('sr-result').classList.add('hidden'); beginFree();
  const duration: DriftDuration = $<HTMLSelectElement>('drift-duration').value === '90' ? 90 : 60;
  save.driftChallenge ??= {}; driftChallenge.start(duration, chosen.id, save.driftChallenge); updateDriftHud();
  toast(`🌀 ${duration} 秒挑戰開始！只計已入帳分數，至少留 2 秒收尾`, '');
});
function showDriftChallengeResult(result: DriftChallengeResult) {
  const medal = ({ none: '完成挑戰', bronze: '🥉 銅牌', silver: '🥈 銀牌', gold: '🥇 金牌' })[result.medal];
  $('drift-result-title').textContent = medal;
  $('drift-result-detail').textContent = `${vehicleById(result.carId).name}｜${result.duration} 秒｜已入帳 ${result.score.toLocaleString()} 分${result.personalBest ? '，新個人最佳！' : ''}。金／銀／銅門檻 ${18000 * result.duration / 60}／${9000 * result.duration / 60}／${3000 * result.duration / 60}；未入帳連擊已取消。獎金已隨每次入帳發放。`;
  pausedFrom = 'free'; state = 'paused'; sound.engine(0, 0, false); saveFreePos();
  $('drift-challenge-hud').classList.add('hidden'); $('drift-challenge-cancel').classList.add('hidden');
  $('drift-challenge-result').classList.remove('hidden'); writeSave();
}
$('drift-challenge-cancel').addEventListener('click', () => { finishDrift('cancel'); toast('已結束甩尾挑戰；已入帳的分數與獎金保留', ''); });
$('drift-result-close').addEventListener('click', () => { $('drift-challenge-result').classList.add('hidden'); state = 'free'; clock.getDelta(); });
$('drift-result-again').addEventListener('click', () => { $('drift-challenge-result').classList.add('hidden'); $('btn-drift-challenge').click(); });
$('coach-exit').addEventListener('click', () => { driftPractice = false; $('drift-coach').classList.add('hidden'); });
function updateDamageHud() {
  const el = $('dmg'), btn = $('btn-repair'), d = damage.value;
  const show = mode === 'free' && d > 0.05;
  el.style.display = show ? '' : 'none';
  if (show) { el.textContent = `🔧 車況 ${Math.round((1 - d) * 100)}%`; el.className = d > 0.75 ? 'bad' : d > 0.45 ? 'warn' : ''; }
  btn.style.display = mode === 'free' && d > 0.3 && Math.abs(fcar.v) < 1 && state === 'free' ? '' : 'none';
}
$('btn-repair').addEventListener('click', () => {
  const cost = money() >= 100 ? 100 : 0;
  if (cost) setMoney(money() - cost, '車輛維修');
  damage.repair();
  save.damage = damage.snapshot(); writeSave();
  toast(cost ? '🔧 修好了（NT$ 100）' : '🔧 修好了（這次免費）', '');
});
function canStartPursuit() { return !expeditionBusy() && !!police && !police.active && chosen.id === 'police' && mode === 'free' && state === 'free' && !taxiOn() && !streetRacing() && !evolutionCity?.active && !nexusCoop?.active && !nexusCoop?.busy && !summitCityRace?.active && !summitCityRace?.busy && !(typeof summitDuty !== 'undefined' && (summitDuty?.active || summitDuty?.busy)) && !nexusWorkshop?.ownsDriving; }
function startPursuit() {
  if (!canStartPursuit() || !police) return;
  finishDrift('bank'); nav = null;
  const m = police.startPursuit(fcar);
  if (m) toast(m, '');
}
function syncPoliceCareer() {
  if (police?.consumeDutyResult()) { save.policeCareer = police.dutyCareer; writeSave(); cityJobsUi?.refreshPolice(); }
}
function stopPolice() { police?.hide(); syncPoliceCareer(); }
$('btn-pursuit').addEventListener('pointerdown', (e) => { e.preventDefault(); startPursuit(); });
addEventListener('keydown', (e) => { if (gameShortcut(e) && e.code === 'KeyG' && !e.repeat) startPursuit(); });

function streetResultOpen() { return !$('sr-result').classList.contains('hidden'); }
let streetSeriesStartToken: object | null = null;
function cancelPendingStreetSeriesStart() { streetSeriesStartToken = null; }
function resumeStreetResult() {
  if (!streetResultOpen()) return false;
  cancelPendingStreetSeriesStart();
  $('sr-result').classList.add('hidden');
  hideMenu();
  pausedFrom = 'free'; state = 'free'; clock.getDelta();
  return true;
}
function showStreetResult() {
  if (!sr?.active || srShown) return;
  srShown = true;
  const c = sr.active, me = sr.playerDone, rv = sr.rivalDone;
  const st = sr.standings(), place = st.findIndex((r) => r.isPlayer) + 1;
  const win = me != null && isFinite(me) && (sr.duel ? place === 1 : rv == null || me < rv);
  const tb = $('sr-res-table');
  tb.innerHTML = '';
  $('sr-again').style.display = ''; // 單挑也能再來一場（以前只有多人對決有）
  if (sr.duel) {
    tb.innerHTML = '<tr><th>名次</th><th>車手</th><th>成績</th></tr>';
    const first = st[0].done;
    st.forEach((r, k) => {
      const tr = document.createElement('tr');
      if (r.isPlayer) tr.className = 'me';
      const fin = r.done != null && isFinite(r.done);
      const time = fin ? (k === 0 ? fmt(r.done) : `+${(r.done! - (first ?? 0)).toFixed(2)}`) : r.status === 'estimated' ? `預估 ${fmt(r.estimatedTime)}` : r.status === 'dnf' ? 'DNF' : '比賽中';
      for (const v of [String(k + 1), r.name, time]) { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); }
      tb.appendChild(tr);
    });
  }
  if (BOT) document.title = `DUEL ${c.def.title} P${place} ` + st.map((r) => `${r.name}:${r.done != null && isFinite(r.done) ? r.done.toFixed(1) : '-'}`).join(' ') + ` 檢查點${sr.next}/${c.checkpoints.length} 車${fcar.x.toFixed(0)},${fcar.z.toFixed(0)}`;
  const recordId = sr.scopedRecordKey!, previousBest = save.streetChallenge?.[recordId]?.best, result = sr.result;
  if (sr.validFinish && me != null && Number.isFinite(me)) {
    save.streetChallenge ??= {};
    if (result) recordStreetResult(save.streetChallenge, result);
  }
  if (seriesRace && result && streetSeries.finish(result)) save.streetSeries = streetSeries.checkpoint!;
  updateStreetSeriesUi();
  $('sr-series-next').hidden = !seriesRace || !streetSeries.active;
  $('sr-again').style.display = seriesRace ? 'none' : '';
  $('sr-res-title').textContent = sr.duel ? (place === 1 ? '🏆 街頭之王！' : `第 ${place} 名`) : win ? `🏆 你贏了 ${c.def.rival}！` : `${c.def.rival} 贏了`;
  const prize = me != null && isFinite(me) ? (sr.duel ? [600, 350, 200, 100, 50][place - 1] ?? 0 : win ? 300 : 0) : 0;
  if (prize) { $('sr-res-title').textContent += `　💰 +${fmtNT(prize)}`; earn(prize, sr.duel ? `街頭對決第 ${place} 名` : '街頭飆車獲勝'); }
  if (sr.duel ? place === 1 && me != null && isFinite(me) : win) stats.streetWins++;
  $('sr-res-sub').textContent = (sr.duel ? `${c.def.title} ｜ 你 ${me != null && isFinite(me) ? fmt(me) : '未完成'}` : `你 ${me != null && isFinite(me) ? fmt(me) : '未完成'} ｜ ${c.def.rival} ${rv != null ? fmt(rv) : '仍在後方（預估名次）'}`)
    + ` ｜ ${STREET_DIFFICULTY[sr.difficulty].label}／${sr.options.carId === 'street-f1' ? '統一街賽車' : vehicleById(sr.options.carId).name}／${streetRulesLabel(sr.options)}`
    + (save.streetChallenge?.[recordId] ? ` ｜ 分類最佳 ${fmt(save.streetChallenge[recordId].best)} ｜ ${({ none: '無獎牌', bronze: '🥉', silver: '🥈', gold: '🥇' })[result?.medal ?? 'none']}` : '');
  if (sr.validFinish && me != null && previousBest != null) $('sr-res-sub').textContent += ` ｜ 比賽前最佳 ${fmtDelta(me - previousBest)}`;
  pausedFrom = 'free'; state = 'paused';
  sound.engine(0, 0, false); sound.sirenAt(0, 0);
  menu.classList.add('hidden');
  $('sr-result').classList.remove('hidden');
  saveFreePos(); writeSave();
}
$('sr-ok').addEventListener('click', () => { if (!resumeStreetResult()) return; finishDrift('bank'); sr?.cancel(); damage.useVehicle(chosen.id); });
$('sr-again').addEventListener('click', () => {
  const c = sr?.active;
  if (!resumeStreetResult()) return;
  if (c) { const duel = sr!.duel, options = { ...sr!.options }; sr!.cancel(); acceptChallenge(c, duel, options); }
});
// 選單的「街頭對決」：先選路線
function updateStreetSeriesUi() {
  const cp = streetSeries.checkpoint;
  const thresholds = streetSeries.medalThresholds;
  const text = cp ? `自訂系列：${cp.next}/${cp.routeIds.length} 站，${streetSeries.points} 分${streetSeries.complete ? `，${({ none: '完成', bronze: '🥉銅牌', silver: '🥈銀牌', gold: '🥇金牌' })[streetSeries.medal]}` : `；下一站 ${sr?.challenges.find((c) => c.def.id === streetSeries.nextRouteId)?.def.title ?? streetSeries.nextRouteId}`}。固定 ${cp.carId === 'street-f1' ? '統一街賽車' : vehicleById(cp.carId).name}／${STREET_DIFFICULTY[cp.difficulty].label}；名次積分10/6/4/2/1，總分${thresholds.gold}/${thresholds.silver}/${thresholds.bronze}獲金/銀/銅。` : '3～5站系列固定車款、規則與難度；完成一站即保存，離開後可重跑未完成站。';
  const description = text + (cp ? ` ${streetRulesLabel(cp)}。` : '');
  $('street-series-status').textContent = description; $('sr-series-status').textContent = seriesRace ? description : '';
  $('street-series-next').hidden = !streetSeries.active; $('street-series-abandon').hidden = !cp && !save.streetSeries;
  if (!cp && save.streetSeries) $('street-series-status').textContent = '原系列的路線已變更，請放棄舊系列後重新選三站。';
}
async function startStreetSeriesNext() {
  if (streetSeriesStartToken) return;
  const token = streetSeriesStartToken = {};
  const originState = state, originMode = mode, originResult = streetResultOpen(), originRace = sr?.active ?? null,
    originSeries = streetSeries.checkpoint?.id;
  const current = () => streetSeriesStartToken === token && state === originState && mode === originMode
    && streetResultOpen() === originResult && (sr?.active ?? null) === originRace && streetSeries.checkpoint?.id === originSeries;
  try {
    if(!await userStart())return false; if (!current()) return;
    if (!await ensureStreetSystems() || !current() || !sr) return;
    const cp = streetSeries.checkpoint, c = sr.challenges.find((q) => q.def.id === streetSeries.nextRouteId);
    if (!cp || !c || baseStreetRule(cp.rules) !== (NO_TRAFFIC ? 'clear' : 'traffic')) { toast('系列路線或規則已變更，請放棄舊系列後重開', 'bad'); return; }
    $('duel-pick').classList.add('hidden'); $('sr-result').classList.add('hidden'); mode = 'free'; field.hide(); hideMenu();
    beginFree(); acceptChallenge(c, true, cp, true); clock.getDelta();
  } catch { if (current()) toast('暫時無法開始下一站，請再試一次', 'bad'); }
  finally { if (streetSeriesStartToken === token) streetSeriesStartToken = null; }
}
$('street-series-next').addEventListener('click', startStreetSeriesNext);
$('sr-series-next').addEventListener('click', startStreetSeriesNext);
$('street-series-abandon').addEventListener('click', () => { streetSeries.abandon(); delete save.streetSeries; seriesRace = false; updateStreetSeriesUi(); writeSave(); });
function renderDuelRoutes() {
  cityEntryIntent.invalidate();
  evolutionCity?.invalidate();
  if (!sr) return;
  const list = $('duel-list');
  evolutionCity?.renderCalendar();
  list.innerHTML = '';
  for (const c of sr.challenges) {
    const b = document.createElement('button');
    b.className = 'ghost-btn';
    const options = currentStreetOptions(), best = save.streetChallenge?.[streetChallengeKey(c.def.id, true, options)]?.best;
    b.innerHTML = '';
    const t = document.createElement('b');
    t.textContent = c.def.title;
    const s = document.createElement('small');
    s.textContent = `${(c.length / 1000).toFixed(1)} km ｜ ${c.checkpoints.length} 個檢查點` + (best ? ` ｜ 最佳 ${fmt(best)}` : '');
    s.textContent += ` ｜ ${streetRulesLabel(options)}`;
    s.textContent += ` ｜ ${routeHint(c)}${save.street?.[streetRecordKey(c.def.id, true)] ? ` ｜ 舊版紀錄 ${fmt(save.street[streetRecordKey(c.def.id, true)])}（未分類）` : ''}`;
    b.append(t, streetRouteSvg(c), s);
    b.addEventListener('click', async () => {
      const intent = beginCityEntry(b, 'duel-pick', list); if (!intent) return;
      b.disabled = true;
      try {
      if(!await userStart())return false; if (!intent.current()) return;
      if (!await ensureStreetSystems() || !intent.current() || !sr) return;
      const options = currentStreetOptions(), series = $<HTMLInputElement>('duel-series').checked;
      if (series) {
        if (streetSeries.active) { toast('已有未完成系列，請先繼續或放棄目前系列', ''); return; }
        const index = sr.challenges.indexOf(c), ids = Array.from({ length: 3 }, (_, k) => sr!.challenges[(index + k) % sr!.challenges.length].def.id);
        if (!streetSeries.start(ids, options)) { toast('至少需要三條可行路線才能開始系列', 'bad'); return; }
        save.streetSeries = streetSeries.checkpoint!;
      }
      $('duel-pick').classList.add('hidden');
      abandonTaxi();
      mode = 'free';
      field.hide();
      hideMenu();
      beginFree();
      acceptChallenge(c, true, options, series);
      } catch { if (intent.current()) toast('暫時無法開始街賽，請再試一次', 'bad'); }
      finally { intent.release(); b.disabled = false; }
    });
    list.appendChild(b);
  }
  updateStreetSeriesUi();
}
$('btn-duel').addEventListener('click', async () => {
  if(!await userStart())return false; if (!await ensureStreetSystems()) return;
  if (state === 'free' || state === 'race' || state === 'countdown') pause();
  renderDuelRoutes(); menu.classList.add('hidden'); $('duel-pick').classList.remove('hidden');
});
$('duel-difficulty').addEventListener('change', renderDuelRoutes);
$('duel-car-mode').addEventListener('change', renderDuelRoutes);
$('duel-opponents').addEventListener('change', renderDuelRoutes);
$('duel-back').addEventListener('click', () => { cityEntryIntent.invalidate(); $('duel-pick').classList.add('hidden'); showMenu(false); });
/** 測試用：玩家照挑戰路線開（純追蹤，最高約 80 km/h） */
let srBotS = -1; // 測試駕駛上一次在路線上的位置（-1 = 還沒開始）
function srBot() {
  const c = sr?.active;
  if (!c || sr!.phase !== 'race') { srBotS = -1; return { steer: 0, brake: true, throttle: false }; }
  // ?ram：測撞擊——油門全開衝向最近的對手
  if (new URLSearchParams(location.search).has('ram')) {
    let tgt: { x: number; z: number } | null = null, td = Infinity;
    for (const r of sr!.rivals) { const d = Math.hypot(r.pos.x - fcar.x, r.pos.z - fcar.z); if (r.done == null && d < td) { td = d; tgt = r.pos; } }
    if (tgt) {
      let e = Math.atan2(tgt.x - fcar.x, tgt.z - fcar.z) - fcar.h;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      return { steer: Math.max(-1, Math.min(1, -e * 3)), brake: false, throttle: true };
    }
  }
  // 只在下一個檢查點前後找最近的點（去回同一條路的信義大環線，整條找會被拉回去程、永遠跑不完）；折返點用上一次的位置當提示
  const bi = routeIndexNear(c, sr!.next, fcar.x, fcar.z, srBotS >= 0 ? srBotS : undefined);
  srBotS = c.cum[bi];
  const target = c.cum[bi] + 9 + Math.abs(fcar.v) * 0.5;
  const j = Math.max(0, c.cum.findIndex((q) => q >= target));
  const p = c.path[j < 0 ? c.path.length - 1 : j], q = c.path[Math.min(c.path.length - 1, (j < 0 ? c.path.length - 1 : j) + 1)];
  const th = Math.atan2(q[0] - p[0], q[1] - p[1]), off = c.twoWay ? 1.8 : 0; // 走右側車道
  let err = Math.atan2(p[0] - Math.cos(th) * off - fcar.x, p[1] + Math.sin(th) * off - fcar.z) - fcar.h;
  err = Math.atan2(Math.sin(err), Math.cos(err));
  let want = Math.min(22, c.vmax[bi] * 0.95);
  // 前面有車就停（測試用的駕駛不會鑽車縫）
  const fx = Math.sin(fcar.h), fz = Math.cos(fcar.h);
  for (const o of traffic?.near(fcar.x, fcar.z, 20) ?? []) {
    const dx = o.x - fcar.x, dz = o.z - fcar.z, ahead = dx * fx + dz * fz;
    if (ahead > 0 && ahead < 12 && Math.abs(-dx * fz + dz * fx) < 1.8) want = Math.min(want, o.v);
  }
  return { steer: Math.max(-1, Math.min(1, -err * 2)), brake: fcar.v > want + 1, throttle: fcar.v < want };
}

// ---------------------------------------------------------------- 自由駕駛
let roadAcc = 0, roadShown = '', lmAcc = 0, lmLast = '', lmAt = 0;
function beginFree(practice = false) {
  if(typeof auroraStrategy!=='undefined'&&auroraStrategy.session.report()?.actual.length)auroraStrategy.finish();
  stopHorizonSession(); practiceRewind.clear();
  practiceRun?.stop(); if (practiceUi) practiceUi.hud.hidden = true;
  cancelPendingStreetSeriesStart();
  finishDrift('bank');
  damage.useVehicle(chosen.id);
  qualiRun = false; // 排位跑到一半放棄、改去自由駕駛：之後再開計時賽，第一圈不能被當成排位
  // 從上次停的地方出發（沒有就從 101 前的信義路）；測試一律從起點，結果才可重現
  const p = !BOT && validFreePos(save.freePos) ? save.freePos! : null;
  if (p) fcar.place(p.x, p.z, p.h, p.y); else fcar.place(track.px[1], track.pz[1], Math.atan2(track.tx[1], track.tz[1]));
  unstick(); // 對齊到真實車道中心（在高架上就對齊橋面）
  if (p && roadNet) { const w = roadNet.nearestNamed(fcar.x, fcar.z, 60); toast(`📍 從上次的位置出發${w?.nm ? `：${w.nm}` : ''}`, ''); }
  camSnap = true;
  state = 'free';
  driftPractice = practice; driftPracticeNote = '';
  $('drift-coach').classList.toggle('hidden', !practice);
  $<HTMLDetailsElement>('drift-coach').open = practice;
  if (practice) updateDriftHud();
  roadShown = '';
  lmLast = '';
}
/** 卡住時：移到最近道路的中心，車頭順著道路 */
function unstick() {
  drift.reset();
  if (driftPractice) driftPracticeNote = '已扶正，連擊清除。請重新達標後再入帳。';
  if (!roadNet) return;
  // 在高架上：放回最近的橋面中央（同一層）
  if (surface && !onGround()) {
    const s = surface.nearestDeck(fcar.x, fcar.z, fcar.y);
    if (s) {
      const t = Math.max(0, Math.min(1, ((fcar.x - s.ax) * s.ux + (fcar.z - s.az) * s.uz) / s.len));
      let h = Math.atan2(s.ux, s.uz);
      if (s.way.o === -1) h += Math.PI; else if (!s.way.o && Math.cos(h - fcar.h) < 0) h += Math.PI;
      fcar.place(s.ax + (s.bx - s.ax) * t, s.az + (s.bz - s.az) * t, h, s.ya + (s.yb - s.ya) * t);
      taxi?.rebasePosition(fcar);
      return;
    }
  }
  let best: { x: number; z: number; h: number } | null = null, bd = Infinity;
  for (const s of roadNet.segGrid.query(fcar.x, fcar.z, 60)) {
    if (s.way.c > 3) continue;
    const dx = s.x2 - s.x1, dz = s.z2 - s.z1, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((fcar.x - s.x1) * dx + (fcar.z - s.z1) * dz) / l2));
    const x = s.x1 + dx * t, z = s.z1 + dz * t, d = Math.hypot(fcar.x - x, fcar.z - z);
    if (d >= bd) continue;
    bd = d;
    let h = Math.atan2(dx, dz);
    if (s.way.o === -1) h += Math.PI;
    else if (!s.way.o && Math.cos(h - fcar.h) < 0) h += Math.PI; // 雙向道就照原本大致的方向
    best = { x, z, h };
  }
  if (best) fcar.place(best.x, best.z, best.h);
  taxi?.rebasePosition(fcar);
}
const CAR_GEARS = [0, 7, 14, 22, 31];
function carGear(v: number) {
  // 檔位照這台車的極速等比例放大（跑車、F1 換檔的速度比較高）
  const k = fcar.spec.vmax / CAR_VMAX;
  v /= k;
  let g = 0;
  while (g < CAR_GEARS.length - 1 && v >= CAR_GEARS[g + 1]) g++;
  const lo = CAR_GEARS[g], hi = g === CAR_GEARS.length - 1 ? CAR_VMAX : CAR_GEARS[g + 1];
  return { n: g + 1, rpm: Math.min(1, (v - lo) / (hi - lo)) };
}
let heavyAcc = 0, heliAcc = 0;
/** 街頭比賽進行中（倒數、比賽、剛結束）：開 F1、用原本調好的性能（對手的強度是照這個調的） */
function streetRacing() {
  return mode === 'free' && !!sr?.active && sr.phase !== 'idle' && sr.phase !== 'offer';
}
function streetUsesF1() { return streetRacing() && sr?.options.carId === 'street-f1'; }
function streetVehicle() { if(cedarDriving())return vehicleById('sedan');if(frontierRally?.active)return vehicleById('sedan');if(frontierTandemPractice?.active)return vehicleById('muscle'); if(expeditionVehicleId&&(expeditionSocial?.active||asterGames?.active))return vehicleById(expeditionVehicleId); if (summitCityRace?.active && summitCityRace.vehicleId) return vehicleById(summitCityRace.vehicleId); if (nexusWorkshop?.ownsDriving && nexusWorkshop.vehicleId) return vehicleById(nexusWorkshop.vehicleId); return streetRacing() && sr?.options.carId !== 'street-f1' ? vehicleById(sr!.options.carId) : chosen; }
let posSaveAcc = 0;
/** 記下自由駕駛的位置（下次從這裡出發） */
/** 車子在地面（不在高架上） */
function onGround() { return !surface || Math.abs(fcar.y - surface.groundY(fcar.x, fcar.z)) < 1.5; } // 高架上、隧道裡都不算
function saveFreePos() {
  if(expeditionOwned()) return;
  if (typeof summitDuty !== 'undefined' && summitDuty?.active) return;
  if (nexusWorkshop?.ownsDriving) return;
  if (nexusCoop?.active || nexusCoop?.busy || summitCityRace?.active || summitCityRace?.busy) return;
  evolutionCity?.checkpoint();
  if (BOT || CIRCUIT || mode !== 'free' || !Number.isFinite(fcar.x)) return;
  save.freePos = { x: Math.round(fcar.x * 10) / 10, z: Math.round(fcar.z * 10) / 10, h: Math.round(fcar.h * 1000) / 1000, y: Math.round(fcar.y * 10) / 10 };
  save.damage = damage.snapshot();
  checkpointTaxi();
  writeSave();
}
function freeStep(dt: number) {
  if(frontierTandemPractice?.active){frontierTandemPractice.step(dt);return;}
  if(cedarDriving()){cedarDriving()!.step(dt);return;}
  if(asterGames?.active){asterGames.step(dt);return;}
  if(expeditionSocial?.active){expeditionSocial.step(dt);return;}
  if(expeditionDuty?.active){expeditionDuty.step(dt);return;}
  if(expeditionOwned()) return;
  if (summitCityRace?.active || summitCityRace?.busy) { return; }
  if (typeof summitDuty !== 'undefined' && summitDuty?.active) { summitDuty.step(dt); return; }
  if (nexusWorkshop?.ownsDriving) { nexusWorkshop.step(dt); return; }
  if (nexusCoop?.active || nexusCoop?.busy) {
    // Shared freight uses isolated driving: no local job, damage, drift reward, police or save mutations.
    if (!nexusCoop.active || nexusCoop.client.status !== 'connected' || nexusCoop.client.room?.phase !== 'running') { fcar.vx = fcar.vz = fcar.w = 0; return; }
    const control = input.read(); // Atlas cooperation owns fixed-step prediction and authoritative reconciliation in its frame().
    sound.setEngine(chosen.id); sound.engine(.15 + .55 * carGear(Math.abs(fcar.v)).rpm, control.throttle ? 1 : .2, true); return;
  }
  if (streetResultOpen()) return;
  const evolutionOwned = evolutionCity?.active ?? false;
  damage.useVehicle(streetRacing() ? '__street__' : chosen.id);
  posSaveAcc += dt;
  if (posSaveAcc > 5) { posSaveAcc = 0; saveFreePos(); }
  const currentVehicle = streetVehicle();
  fcar.spec = streetUsesF1() ? DEFAULT_SPEC : damage.speedMul < 1 ? { ...currentVehicle.spec, vmax: currentVehicle.spec.vmax * damage.speedMul } : currentVehicle.spec;
  if (PURSUIT_TEST && police && !police.suspect && policeLog.length === 0) startPursuit();
  if (HONK_TEST && traffic && FREE_SIM) {
    honkT += dt;
    // 3 秒後把玩家放到一台行駛中的車前面 15 m（同車道、同方向），後面的車就會被擋住
    if (!honkPlaced && honkT > 3) {
      const a = traffic.agents.find((b) => b.alive && b.v > 6 && b.kind !== 3 && b.kind !== 2);
      if (a) { honkPlaced = true; fcar.place(a.x + Math.sin(a.h) * 15, a.z + Math.cos(a.h) * 15, a.h); honkT = 0; }
    }
    if (honkPlaced && honkT > 2) { honkT = 0; honkYield += traffic.honk(fcar.x, fcar.z, fcar.h, fcar.y); }
    honkBack += traffic.honks.splice(0).length;
  }
  let inp = FREE_SIM ? (DECK_TEST != null ? deckBot() : TAXI_TEST ? taxiBot() : SR_TEST ? srBot() : PURSUIT_TEST ? chaseBot() : { steer: 0, brake: false, throttle: !IDLE }) : input.read();
  if (sr?.phase === 'count') { inp = { steer: 0, brake: false, throttle: false }; fcar.vx = fcar.vz = fcar.w = 0; } // 倒數時原地不動（按煞車會變倒車）
  const hb = !!(inp as { handbrake?: boolean }).handbrake;
  fcar.drift = hb && Math.abs(fcar.v) > 8; // 按住甩尾鍵：車尾甩出去
  if (hb && !inp.brake) inp = { ...inp, throttle: true }; // 甩尾時自動給油（手機右手大拇指只要按住 🌀）
  let impact = fcar.update(dt, inp.steer, inp.throttle, inp.brake, collider);
  lastImpact = impact;
  let carHit = 0; // 撞到別的車（車流、街頭對手）：金屬聲
  if (FREE_SIM && impact > 6 && hitLog.length < 6) hitLog.push(`${fcar.x.toFixed(0)},${fcar.z.toFixed(0)} y${fcar.y.toFixed(1)} 撞${impact.toFixed(0)}${fcar.landed > 4 ? "（落地）" : ""}${fcar.deck ? "（橋上）" : ""}`);
  const grounded = onGround(); // 在高架上：不會撞到地面的樹、路燈、車流、行人
  const knockHit = breakables && grounded ? breakables.hit(fcar) : 0; // 樹、路燈：撞倒過去
  const hardHit = impact;
  impact = Math.max(impact, knockHit);
  let streetResultPending = false;
  if (sr) {
    const msg = sr.update(dt, fcar, traffic);
    if (msg) {
      bigMsg(msg);
      if (msg.length <= 3) sound.beep(msg === 'GO!' ? 880 : 520, 0.25); // 倒數 3、2、1、GO!
      else if (msg.startsWith('檢查點')) sound.beep(1320, 0.1); // 過檢查點：短促的高音
      else if (msg.startsWith('🏁')) [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => sound.beep(f, 0.14), k * 120)); // 過終點：跟頒獎一樣的小號角
    }
    const srHit = sr.collide(fcar);
    carHit = Math.max(carHit, srHit);
    impact = Math.max(impact, srHit);
    streetResultPending = sr.phase === 'done' && !srShown;
    if (sr.phase === 'idle' || sr.phase === 'offer') updateOffer(taxiOn() || evolutionOwned || police?.suspect ? null : sr.checkOffer(fcar.x, fcar.z, fcar.v, fcar.y));
  }
  let trafficHit = 0, pedHit = false;
  if (!streetResultPending) {
    heavyAcc += dt;
    const heavy = heavyAcc >= 1 / 60; // 車流、行人每秒更新 60 次就夠（玩家的車照樣每步都算）
    if (traffic && !NO_TRAFFIC && heavy) {
      traffic.update(heavyAcc, fcar, [...(sr?.obstacle() ?? []), ...(peds?.crossers() ?? []), ...(police?.units.map((u) => u.car) ?? []), ...(police?.suspect ? [police.suspect.car] : [])]); // 車流會讓對手、過馬路的行人、警車、嫌犯車
      trafficHit = traffic.collidePlayer(fcar); // 只撞同一層的車（traffic.ts 比高度）
    }
    if (traffic && !NO_TRAFFIC && !heavy) trafficHit = traffic.collidePlayer(fcar);
    impact = Math.max(impact, trafficHit);
    carHit = Math.max(carHit, trafficHit);
    if (peds && heavy && peds.update(heavyAcc, grounded ? fcar : { x: fcar.x, z: fcar.z, h: fcar.h, v: 0 }, traffic)) {
      fcar.v *= 0.7; // 碰到行人：車子也被擋一下
      sound.hit(6, 'soft');
      pedHit = true;
    }
    if (heavy) heavyAcc = 0;
    // 警察：街頭比賽中、自己開巡邏車時不算犯規
    if (police) {
      const crimesOn = !evolutionOwned && !streetRacing() && chosen.id !== 'police' && (!FREE_SIM || WANTED_TEST); // 自動測試（同步模擬）時不算，除非 ?wanted
      const say = (m: string | null) => { if (m) toast(m, 'bad'); };
      if (crimesOn && trafficHit > 6) say(police.crime(0.35, '撞車'));
      if (crimesOn && pedHit) say(police.crime(1, '撞到行人'));
      const starsBefore = police.stars;
      const r = police.update(dt, fcar, collider, NO_TRAFFIC ? null : traffic, crimesOn, impact);
      impact = Math.max(impact, r.playerImpact);
      carHit = Math.max(carHit, r.playerImpact);
      if (r.msg?.startsWith('😎')) { stats.escapes++; stats.maxEscaped = Math.max(stats.maxEscaped, starsBefore); }
      if (r.msg?.startsWith('🚔')) stats.busted++;
      if (r.msg?.startsWith('✅')) { stats.arrests++; stats.earned += r.money; }
      if (r.msg) policeLog.push(r.msg.replace(/[^\p{L}\p{N}$ ]/gu, '').trim());
      if (r.msg) {
        const paid = Math.min(money(), -r.money);
        const message = r.money < 0 && r.msg.startsWith('🚔')
          ? `🚔 被逮捕了！應罰 NT$ ${(-r.money).toLocaleString()}／本次實扣 NT$ ${paid.toLocaleString()}` : r.msg;
        toast(message, r.money > 0 ? 'purple' : r.money < 0 || r.msg.startsWith('🚨') ? 'bad' : '');
        if (r.msg.startsWith('🚨')) sound.beep(660, 0.25);
      }
      if (r.money) setMoney(Math.max(0, money() + r.money), r.money > 0 ? '巡邏追緝獎金' : '通緝罰款');
      syncPoliceCareer();
    }

    // 行人徒步區：開進去提醒；開太快路人會停下來瞪你，再快就算違規
    if (pedzones) {
      const zn = pedzones.at(fcar.x, fcar.z), kmh = Math.abs(fcar.v) * 3.6;
      if (zn && !zoneIn) { toast(`🚶 ${zn.nm ? zn.nm + '：' : ''}行人徒步區，請慢慢開`, ''); zoneStare = false; zoneT = 0; }
      zoneIn = !!zn;
      if (zn) {
        zoneT += dt;
        if (kmh > 25 && zoneT > 1.5) {
          zoneT = 0;
          peds?.honked(fcar.x, fcar.z); // 附近的人停下來轉頭看你
          if (!zoneStare) { zoneStare = true; toast('😠 路人都在瞪你，徒步區請慢行', 'bad'); }
          if (!evolutionOwned && kmh > 40 && police && !streetRacing() && chosen.id !== 'police' && (!FREE_SIM || WANTED_TEST)) { const m = police.crime(0.3, '徒步區飆車'); if (m) toast(m, 'bad'); }
        }
      }
    }
  }
  if (impact && performance.now() - lastHitSound > 120) {
    // 哪一種撞得最大力就用哪一種聲音：撞車 → 金屬、撞樹／路燈 → 木頭與鐵桿、其他 → 撞牆
    sound.hit(impact * 2.5, carHit >= impact * 0.9 ? 'car' : knockHit >= impact * 0.9 && hardHit < knockHit ? 'soft' : 'wall');
    lastHitSound = performance.now();
  }
  // 貼著牆刮（接觸中、沒有大力撞擊）：持續的摩擦聲，音量跟車速
  sound.scrape(fcar.touch && Math.abs(fcar.v) > 3 && grounded ? Math.min(1, Math.abs(fcar.v) / 22) : 0);
  // 輪胎嘯叫：側滑角過了甩尾計分的門檻（約 12°）、而且夠快才叫；角度越大、越快越大聲（只是聲音，不影響物理與計分）
  {
    const sp = Math.hypot(fcar.vx, fcar.vz), sl = fcar.slip;
    sound.squeal(grounded && sp > 8 && sl > 0.18 && sl < 1.45 ? Math.min(1, ((sl - 0.18) / 0.5) * Math.min(1, (sp - 8) / 14)) : 0, sl);
  }
  // 甩尾計分：入帳時換成一點錢（每 100 分 NT$1）
  {
    const r: { banked?: number; lost?: boolean; finished?: DriftChallengeResult } = evolutionOwned ? (evolutionCity!.update(dt, impact), {}) : driftChallenge.active ? driftChallenge.update(dt, fcar, impact) : drift.update(dt, fcar, impact);
    if (r.banked) bankDrift(r.banked);
    if (r.lost) { toast('💥 撞到了，甩尾分數歸零', 'bad'); if (driftPractice) driftPracticeNote = '撞擊過大，這段連擊歸零；保持車速與側滑角重新開始。'; }
    if (r.finished) showDriftChallengeResult(r.finished);
  }
  // 車損：撞牆、撞車照實算；撞倒行道樹、路燈這種一撞就倒的只算 35%
  const dmgHit = Math.max(hardHit, carHit, knockHit * 0.35, impact === knockHit ? 0 : impact);
  if (dmgHit) damage.hit(dmgHit, fcar.x + Math.sin(fcar.h) * 2.2, 0.5, fcar.z + Math.cos(fcar.h) * 2.2);
  // 衝線同一步已發生的撞擊先結算，之後才凍結，避免免車損或保留撞毀的甩尾連擊。
  if (streetResultPending) { showStreetResult(); return; }
  if (taxi && taxiOn()) {
    taxi.setCondition(damage.speedMul);
    if (impact) taxi.onHit(impact);
    const moneyBefore = taxi.money;
    const msg = taxi.update(dt, fcar);
    const settlement = taxi.consumeSettlement();
    if (taxi.money > moneyBefore) { stats.earned += taxi.money - moneyBefore; save.ledger = recordTransaction(save, moneyBefore, taxi.money, '計程車載客'); }
    stats.trips = Math.max(stats.trips, taxi.trips);
    if (msg) {
      toast(msg, msg.startsWith('💰') ? 'purple' : '');
      if (msg.startsWith('💰')) { refreshGarage(); sound.beep(990, 0.3); }
    }
    if (settlement) {
      checkpointTaxi(); writeSave(); updateTaxiResumeUi();
      if (taxi.phase === 'off') {
        pause(); renderTaxiOrders(); menu.classList.add('hidden'); $('taxi-order-page').classList.remove('hidden');
      }
    }
  }
  sound.setEngine(streetUsesF1() ? 'f1' : streetVehicle().id); // 引擎與實際街賽車款一致
  if (state === 'free') sound.engine(0.15 + 0.55 * carGear(Math.abs(fcar.v)).rpm, inp.throttle ? 1 : 0.2, true);
  freeAudio(dt);
  // 警笛：被通緝時照最近那台警車的距離；自己開巡邏車追嫌犯時自己的警笛
  let siren = 0;
  if (police) {
    for (const u of police.units) siren = Math.max(siren, 1 - Math.hypot(u.car.x - fcar.x, u.car.z - fcar.z) / 260);
    if (police.suspect) siren = 0.75;
  }
  sound.sirenAt(Math.max(0, siren), performance.now() / 1000);
  // 直升機旋翼聲
  if (police?.heli.on) { heliAcc += dt; if (heliAcc > 0.12) { heliAcc = 0; sound.thump(police.heliVol); } }
}
type Heard = { key: string; voice: string; x: number; z: number; vx: number; vz: number; rpm: number; load: number; d: number };
const cedarHeard = new CedarHeardPool();
const cedarNearTraffic: Traffic['agents'] = [];
/** 自由駕駛：其他車的引擎聲（最近的幾台，含車流、警車、嫌犯、街頭對手）、城市環境音、雨、隧道殘響 */
let audioAcc = 0;
function freeAudio(dt: number) {
  if (!sound.started) return; // 還沒點過畫面（含自動測試）：不用白算
  audioAcc += dt;
  if (audioAcc < 1 / 30) return; // 一秒更新 30 次就夠
  audioAcc = 0;
  cedarHeard.reset();
  const dist = (x: number, z: number) => Math.hypot(x - fcar.x, z - fcar.z);
  if (traffic && !NO_TRAFFIC) for (const a of traffic.near(fcar.x, fcar.z, 150, cedarNearTraffic)) {
    if (Math.abs(a.y - fcar.y) > 8) continue; // 高架上下層的車：隔著橋面聽不太到
    const voice = a.kind === 2 ? 'bus' : a.kind === 3 ? 'scooter' : 'traffic';
    // 轉速：停著 = 怠速、開起來隨車速；公車、機車的檔位比較少所以拉得開一點
    cedarHeard.add('t' + traffic.agents.indexOf(a), voice, a.x, a.z, Math.sin(a.h) * a.v, Math.cos(a.h) * a.v, 0.04 + 0.5 * Math.min(1, a.v / 20), a.v > 0.5 ? 0.55 : 0.1, dist(a.x, a.z));
  }
  // 警車、嫌犯、街頭對手：比車流更值得聽（距離打六折，排序時優先）
  const add = (key: string, voice: string, c: { x: number; z: number; v: number; h: number }, vmax: number) =>
    cedarHeard.add(key, voice, c.x, c.z, Math.sin(c.h) * c.v, Math.cos(c.h) * c.v, Math.min(1, 0.15 + (Math.abs(c.v) / vmax) * 0.85), Math.abs(c.v) > 2 ? 0.85 : 0.2, dist(c.x, c.z) * 0.6);
  police?.units.forEach((u, k) => add('p' + k, 'police', { x: u.car.x, z: u.car.z, v: u.car.v, h: u.car.h }, 40));
  if (police?.suspect) { const c = police.suspect.car; add('s', 'super', { x: c.x, z: c.z, v: c.v, h: c.h }, 50); }
  if (sr?.active && sr.phase !== 'idle' && sr.phase !== 'offer') sr.rivals.forEach((r, k) => { if (r.done == null) add('r' + k, 'f1', r.pos, 60); });
  sound.otherEngines(cedarHeard.audible(), fcar.x, fcar.z, fcar.vx, fcar.vz, fcar.h);
  const inTunnel = fcar.deck?.way.e === 2 && !!surface && surface.groundY(fcar.x, fcar.z) - fcar.y > CEIL;
  const rl = weather.rain01; // 風：跟大獎賽同一條曲線（預兆期起風、下雨後剩一半）；隧道裡沒有風
  sound.ambience({ city: CIRCUIT ? 0 : inTunnel ? 0.3 : 1, rain: inTunnel ? 0 : Math.max(0, (rl - 0.3) / 0.7), wind: inTunnel ? 0 : rl < 0.3 ? rl / 0.3 : 1 - 0.5 * Math.min(1, (rl - 0.3) / 0.7), tunnel: inTunnel ? 1 : 0 });
}
function updateFreeHud(dt: number) {
  if (dawnIsolation.active) {
    $('speed').textContent = String(Math.round(Math.abs(fcar.v) * 3.6));
    $('gear').textContent = fcar.v < -.3 ? 'R' : Math.abs(fcar.v) < .3 ? 'N' : 'D';
    return;
  }
  if(expeditionOwned()){$('speed').textContent=String(Math.round(Math.abs(fcar.v)*3.6));$('gear').textContent=fcar.v<-.3?'R':Math.abs(fcar.v)<.3?'N':'D';const route=cedarDriving()?.navInfo()??asterGames?.navInfo()??expeditionSocial?.navInfo()??expeditionDuty?.navInfo()??frontierRally?.navInfo();minimap?.draw(fcar.x,fcar.z,fcar.h,{route:route?.path??null,next:route?.next??null,rivals:[],flags:[],friends:expeditionSocial?.radarInfo()??[],tactical:expeditionSocial?.tacticalInfo()??[]});updateNav(dt);return;}
  if (summitCityRace?.active) { $('speed').textContent = String(Math.round(Math.abs(fcar.v) * 3.6)); $('gear').textContent = fcar.v < -.3 ? 'R' : Math.abs(fcar.v) < .3 ? 'N' : String(carGear(Math.abs(fcar.v)).n); const route = summitCityRace.navInfo(); minimap?.draw(fcar.x, fcar.z, fcar.h, { route: route?.path ?? null, next: route?.next ?? null, rivals: [], flags: [] }); updateNav(dt); return; }
  if (typeof summitDuty !== 'undefined' && summitDuty?.active) { $('speed').textContent = String(Math.round(Math.abs(fcar.v) * 3.6)); $('gear').textContent = fcar.v < -.3 ? 'R' : Math.abs(fcar.v) < .3 ? 'N' : 'D'; const route = summitDuty.navInfo(); minimap?.draw(fcar.x, fcar.z, fcar.h, { route: route?.path ?? null, next: route?.next ?? null, rivals: [], flags: [] }); updateNav(dt); return; }
  nexusWorkshop?.refreshHud();
  if (nexusWorkshop?.ownsDriving) {
    $('speed').textContent = String(Math.round(Math.abs(fcar.v) * 3.6));
    $('gear').textContent = fcar.v < -.3 ? 'R' : Math.abs(fcar.v) < .3 ? 'N' : String(carGear(Math.abs(fcar.v)).n);
    const route = nexusWorkshop.navInfo();
    minimap?.draw(fcar.x, fcar.z, fcar.h, { route: route?.path ?? null, next: route?.next ?? null, rivals: [], flags: [] });
    updateNav(dt); return;
  }
  if (nexusCoop?.active || nexusCoop?.busy) {
    $('speed').textContent = String(Math.round(Math.abs(fcar.v) * 3.6)); $('gear').textContent = fcar.v < -.3 ? 'R' : Math.abs(fcar.v) < .3 ? 'N' : String(carGear(Math.abs(fcar.v)).n);
    updateNav(dt); minimap?.draw(fcar.x, fcar.z, fcar.h, nav?.path ? { route: nav.path, next: [nav.x, nav.z], rivals: [], flags: [] } : undefined); return;
  }
  evolutionCity?.refreshHud();
  const v = fcar.v;
  $('speed').textContent = String(Math.round(Math.abs(v) * 3.6));
  $('gear').textContent = v < -0.3 ? 'R' : Math.abs(v) < 0.3 ? 'N' : String(carGear(Math.abs(v)).n);
  const now = performance.now();
  if (toastUntil && now > toastUntil) { $('toast').className = ''; toastUntil = 0; }
  if (bigUntil && now > bigUntil) { $('big').className = ''; bigUntil = 0; }
  roadAcc += dt;
  if (roadAcc > 0.25 && roadNet) {
    const hudDt = roadAcc; // 導航計時使用整段HUD間隔，不能只加觸發這次更新的單幀dt。
    roadAcc = 0;
    const w = !onGround() && fcar.deck?.way.nm ? fcar.deck.way : roadNet.nearestNamed(fcar.x, fcar.z); // 在高架上顯示高架的名字
    const key = w ? w.nm + '|' + (w.en || '') : '';
    if (key !== roadShown) {
      roadShown = key;
      const el = $('road');
      el.innerHTML = '';
      if (w?.nm) {
        const b = document.createElement('b');
        b.textContent = w.nm;
        el.appendChild(b);
        if (w.en) { const sm = document.createElement('small'); sm.textContent = shortEn(w.en); el.appendChild(sm); }
      }
      el.className = w ? 'show' : '';
    }
    const navInfo = nav?.path && !taxiOn() && !streetRacing() ? { route: nav.path, next: [nav.x, nav.z] as [number, number], rivals: [], flags: [] } : undefined;
    const base = streetRacing() ? sr?.mapInfo : taxiOn() ? { ...taxi!.mapInfo, rivals: [], flags: [] } : navInfo ?? sr?.mapInfo;
    const cops = police?.mapDots ?? [];
    minimap?.draw(fcar.x, fcar.z, fcar.h, cops.length ? { route: null, next: null, flags: [], ...base, rivals: [...(base?.rivals ?? []), ...cops] } : base);
    updateWantedHud();
    updateDamageHud();
    updateDriftHud();
    updateNav(hudDt);
    playTrafficHonks();
    playScreams();
    updateTaxiHud();
    updateSrHud();
  }
  // 接近地標時跳出名稱（同一個地標 60 秒內不重複）
  lmAcc += dt;
  if (lmAcc > 0.5) {
    lmAcc = 0;
    const added = visitLandmarks(playerProgress, landmarks, fcar);
    if (added.length) { if (bigmap) bigmap.visited = new Set(playerProgress.visited); writeSave(); toast(`📍 探索護照 +${added.length}：${added[0].nm}`, 'purple'); }
    for (const l of landmarks) {
      if (Math.hypot(l.x - fcar.x, l.z - fcar.z) > l.r + 30) continue;
      if (!sameRoadLevel(fcar, l)) continue;
      if (l.nm === lmLast && now - lmAt < 60000) break;
      lmLast = l.nm;
      lmAt = now;
      toast('📍 ' + l.nm, '');
      break;
    }
  }
}

// ---------------------------------------------------------------- 畫質：選單設定、自動調整（只在選「自動」時）
// 比賽、自由駕駛中每 4 秒量一次平均 FPS：連兩次低於 30 → 降一級（光暈、陰影、解析度、可視距離、霧、賽道的樹與旗子，不用重新載入）；
// 已經是「低」還是卡 → 再降渲染解析度（最低 0.7 倍）；很順（55 以上）就慢慢把解析度加回這一級的上限
let fpsT = 0, fpsN = 0, slowWin = 0, dynRatio = 1;
const updatePixelRatio = () => {
  renderer.setPixelRatio(Math.min(devicePixelRatio, Q.pixelRatio) * (performanceScale??dynRatio));
  composer?.setPixelRatio(renderer.getPixelRatio());
};
/** 賽道場景的細節跟著畫質（函式裡才不會被 TS 當成「一定是 null」） */
function circuitDetail(lv: Level) { circuitEnv?.setDetail(lv); }
const showQualityNow = () => { $('quality-now').textContent = `目前：${LEVEL_NAME[level]}${dynRatio < 1 ? `（解析度 ${Math.round(dynRatio * 100)}%）` : ''}`; };
function watchFps() {
  // 用真實時間量（每格的 dt 有上限，很卡的時候加起來會比實際短，量出來的 FPS 會太樂觀）
  const now = performance.now();
  if (BOT || mapOpen || performanceScale!==null || qPref !== 'auto' || (state !== 'free' && state !== 'race')) { fpsT = fpsN = 0; return; }
  if (!fpsT) { fpsT = now; fpsN = 0; return; }
  fpsN++;
  if (now - fpsT < 4000) return;
  const fps = (fpsN * 1000) / (now - fpsT);
  fpsT = now; fpsN = 0;
  const lowCap = frameCapPref === '30';
  slowWin = fps < (lowCap ? 24 : 30) ? slowWin + 1 : 0;
  if (slowWin >= 2) {
    slowWin = 0;
    if (level !== 'low') {
      level = LOWER[level];
      Object.assign(Q, qualityFor(level));
      if (!Q.bloom) { disposeComposer(composer); composer = null; bloom = null; gradePass = null; }
      else if (bloom) setBloomScale(bloom, Q.bloomScale);
      if (!Q.shadows) { world.sun.castShadow = false; renderer.shadowMap.enabled = false; }
      circuitDetail(level);
      applyWeather(); // 霧的距離跟著新的畫質
      updatePixelRatio();
      try { localStorage.setItem(KEY + '-auto-level', level); localStorage.setItem(KEY + '-auto-at', String(Date.now())); localStorage.removeItem(KEY + '-auto-up'); } catch { /* 不重要 */ }
      smoothSecs = 0;
      toast(`畫面有點卡（${fps.toFixed(0)} fps），已自動調成「${LEVEL_NAME[level]}」畫質`, '');
    } else if (dynRatio > 0.7) {
      dynRatio = Math.max(0.7, +(dynRatio - 0.1).toFixed(2));
      updatePixelRatio();
    }
  } else if (fps > (lowCap ? 28 : 55) && dynRatio < 1) {
    dynRatio = Math.min(1, +(dynRatio + 0.05).toFixed(2));
    updatePixelRatio();
  }
  // 很順就記一筆：自動降過級、而且之後連續 5 分鐘都在 50 fps 以上，下次開遊戲就往上試一級（以前一降就永遠回不去）。
  // 只在這次跑的就是降級後的那一級時才算（剛好卡一下降了、其實手機跑得動的，會慢慢升回來）
  if (fps >= (lowCap ? 28 : 50)) smoothSecs += 4; else smoothSecs = 0;
  if (smoothSecs >= 300 && autoLevelSaved()) {
    smoothSecs = 0;
    try { localStorage.setItem(KEY + '-auto-up', '1'); } catch { /* 不重要 */ }
  }
  showQualityNow();
}
let smoothSecs = 0;
const autoLevelSaved = () => { try { return !!localStorage.getItem(KEY + '-auto-level'); } catch { return false; } };
{
  // 上次自動降過級就沿用；但如果降級之後一直很順（上面 watchFps 記的 auto-up），或已經降級超過 7 天，這次先往上試一級
  // （這一級還是卡的話，watchFps 會再降回來）
  try {
    let autoLv = localStorage.getItem(KEY + '-auto-level') as Level | null;
    const at = +(localStorage.getItem(KEY + '-auto-at') ?? 0);
    const up = localStorage.getItem(KEY + '-auto-up') === '1' || (at > 0 && Date.now() - at > 7 * 24 * 3600 * 1000);
    if (qPref === 'auto' && autoLv && up && ['high', 'medium', 'low'].includes(autoLv)) {
      const higher: Record<Level, Level | null> = { low: 'medium', medium: 'high', high: null };
      const next = higher[autoLv];
      const def = defaultLevel(MOBILE);
      const order0: Level[] = ['high', 'medium', 'low'];
      // 升到預設那一級（或更高）就等於沒有降級了：把紀錄清掉
      if (!next || order0.indexOf(next) <= order0.indexOf(def)) { localStorage.removeItem(KEY + '-auto-level'); localStorage.removeItem(KEY + '-auto-at'); autoLv = null; }
      else { localStorage.setItem(KEY + '-auto-level', next); localStorage.setItem(KEY + '-auto-at', String(Date.now())); autoLv = next; }
      localStorage.removeItem(KEY + '-auto-up');
    }
    if (qPref === 'auto' && autoLv && autoLv !== level && ['high', 'medium', 'low'].includes(autoLv)) {
      const order: Level[] = ['high', 'medium', 'low'];
      if (order.indexOf(autoLv) > order.indexOf(level)) {
        level = autoLv;
        const nq = qualityFor(level);
        Object.assign(Q, nq);
        renderer.setPixelRatio(Math.min(devicePixelRatio, nq.pixelRatio));
        renderer.shadowMap.enabled = nq.shadows;
        world.sun.castShadow = nq.shadows;
        (scene.fog as THREE.Fog).far = nq.fogFar;
        circuitDetail(level);
      }
    }
  } catch { /* 不重要 */ }
}
if (Q.bloom) setupBloom();
const qSel = $<HTMLSelectElement>('opt-quality');
qSel.value = qPref;
showQualityNow();
qSel.addEventListener('change', () => {
  save.quality = qSel.value as Level | 'auto';
  try { for (const k of ['-auto-level', '-auto-at', '-auto-up']) localStorage.removeItem(KEY + k); } catch { /* 不重要 */ }
  writeSave();
  location.reload(); // 陰影、車流數量要重新建立，直接重新載入最單純
});

// ---------------------------------------------------------------- 主迴圈
const clock = new THREE.Clock();
let cullAcc = 1, lastVisualRender: number | null = null;
let acc = 0; // （保留給同步模擬用）
void acc;
car.placeAt(track, 1);
showMenu(false);
// ?phys：汽車物理測試（加速、轉彎半徑、撞牆後能不能脫困），結果寫在標題
if (new URLSearchParams(location.search).has('phys')) void ensureStreetSystems().then((ready) => { if (!ready) return; mode = 'free'; hideMenu(); beginFree(); document.title = physicsTest(fcar, collider, traffic, breakables); });
if (new URLSearchParams(location.search).has('passport')) void dawnCityScene.request().then(ready=>{if(ready)void openPassport();});

// ?free：直接進自由駕駛（加 &bot&sim=N 會油門全開直行 N 秒，測碰撞用）
const FREE = new URLSearchParams(location.search).has('free');
const FREE_SIM = FREE && BOT;
const IDLE = new URLSearchParams(location.search).has('idle'); // 測車流：玩家停在原地
const NO_TRAFFIC = new URLSearchParams(location.search).has('notraffic'); // 測路線用：關掉車流
const SR_TEST = new URLSearchParams(location.search).get('sr');
const TAXI_TEST = new URLSearchParams(location.search).has('taxi'); // ?free&bot&taxi&sim=N：自動跑計程車任務
// ?free&bot&deck[=名稱]&sim=N：測立體路面——從一條「地面接上高架」的上匝道腳出發，沿著橋面一路開；title 回報最高高度、撞擊、卡住
const DECK_TEST = new URLSearchParams(location.search).get('deck');
let deckMinY = 999, deckPath: [number, number][] = [], deckMaxY = -9, deckHits = 0, deckStuck = 0, deckIdx = 0, deckName = '';
function setupDeckTest(d: import('./citydata').CityData) {
  const N = d.net.nodes, Y = d.net.y ?? [], decks = d.net.decks ?? []; // 高架與隧道都算
  const g = (i: number) => surface?.groundY(N[i * 2], N[i * 2 + 1]) ?? -0.25;
  const fromNode = new Map<number, typeof decks>();
  for (const w of decks) { const a = w.o === -1 ? w.n[w.n.length - 1] : w.n[0]; if (!fromNode.has(a)) fromNode.set(a, []); fromNode.get(a)!.push(w); }
  const nodesOf = (w: (typeof decks)[number]) => (w.o === -1 ? [...w.n].reverse() : w.n);
  // 上匝道：起點貼地、終點離地 6 m 以上；名字符合（有指定的話）
  // 上匝道（終點離地 6 m 以上）或往下進隧道（終點比地面低 3 m 以上）
  const ramp = decks.find((w) => { const n = nodesOf(w), e = Y[n[n.length - 1]] - g(n[n.length - 1]); return Math.abs(Y[n[0]] - g(n[0])) < 0.5 && (e > 6 || e < -3) && (!DECK_TEST || (w.nm ?? '').includes(DECK_TEST)); });
  if (!ramp) return;
  let w: (typeof decks)[number] | undefined = ramp, len = 0;
  const seen = new Set<(typeof decks)[number]>();
  while (w && len < 3500 && !seen.has(w)) {
    seen.add(w);
    const n = nodesOf(w);
    for (const i of n) { const p: [number, number] = [N[i * 2], N[i * 2 + 1]]; if (deckPath.length) len += Math.hypot(p[0] - deckPath[deckPath.length - 1][0], p[1] - deckPath[deckPath.length - 1][1]); deckPath.push(p); }
    const nexts: typeof decks = (fromNode.get(n[n.length - 1]) ?? []).filter((o) => !seen.has(o));
    w = nexts.sort((p, q) => (q.nm === w!.nm ? 1 : 0) - (p.nm === w!.nm ? 1 : 0))[0];
  }
  deckName = ramp.nm ?? '';
  const [x0, z0] = deckPath[0], [x1, z1] = deckPath[1];
  fcar.place(x0, z0, Math.atan2(x1 - x0, z1 - z0));
}
function deckBot() {
  if (deckPath.length < 2) return { steer: 0, brake: true, throttle: false };
  // 沿路線往前找最近點（只往前走），看前面 12 m
  for (let k = deckIdx; k < Math.min(deckPath.length, deckIdx + 40); k++) if ((deckPath[k][0] - fcar.x) ** 2 + (deckPath[k][1] - fcar.z) ** 2 < (deckPath[deckIdx][0] - fcar.x) ** 2 + (deckPath[deckIdx][1] - fcar.z) ** 2) deckIdx = k;
  let j = deckIdx, acc = 0;
  while (j < deckPath.length - 1 && acc < 12) { acc += Math.hypot(deckPath[j + 1][0] - deckPath[j][0], deckPath[j + 1][1] - deckPath[j][1]); j++; }
  let e = Math.atan2(deckPath[j][0] - fcar.x, deckPath[j][1] - fcar.z) - fcar.h;
  e = Math.atan2(Math.sin(e), Math.cos(e));
  const want = j >= deckPath.length - 1 ? 0 : Math.abs(e) > 0.4 ? 12 : 24;
  deckMaxY = Math.max(deckMaxY, fcar.y);
  deckMinY = Math.min(deckMinY, fcar.y);
  deckStuck = Math.abs(fcar.v) < 1 && want > 0 ? deckStuck + STEP : 0;
  return { steer: Math.max(-1, Math.min(1, -e * 2.2)), brake: fcar.v > want + 1, throttle: fcar.v < want };
}
/** 測試用：照計程車導航路線開，快到目標就減速停下 */
/** 測試用：開巡邏車直接衝向嫌犯 */
function chaseBot() {
  const s = police?.suspect?.car;
  if (!s) return { steer: 0, brake: true, throttle: false };
  let e = Math.atan2(s.x + s.vx * 0.5 - fcar.x, s.z + s.vz * 0.5 - fcar.z) - fcar.h;
  e = Math.atan2(Math.sin(e), Math.cos(e));
  const back = Math.abs(e) > 2.2 && Math.hypot(s.x - fcar.x, s.z - fcar.z) < 15;
  return { steer: Math.max(-1, Math.min(1, (back ? 1 : -1) * e * 2.2)), brake: back, throttle: !back };
}
function taxiBot() {
  const path = taxi?.route, tg = taxi?.target;
  if (!path || !tg || path.length < 2) return { steer: 0, brake: true, throttle: false };
  let bi = 0, bd = Infinity;
  for (let i = 0; i < path.length; i++) { const d = (path[i][0] - fcar.x) ** 2 + (path[i][1] - fcar.z) ** 2; if (d < bd) { bd = d; bi = i; } }
  const j = Math.min(path.length - 1, bi + 4 + Math.round(Math.abs(fcar.v) * 0.25));
  let e = Math.atan2(path[j][0] - fcar.x, path[j][1] - fcar.z) - fcar.h;
  e = Math.atan2(Math.sin(e), Math.cos(e));
  const dist = Math.hypot(tg.x - fcar.x, tg.z - fcar.z);
  const want = dist < 7 ? 0 : Math.min(16, 3 + dist * 0.25) * (Math.abs(e) > 0.6 ? 0.5 : 1);
  return { steer: Math.max(-1, Math.min(1, -e * 2.2)), brake: fcar.v > want + 1, throttle: fcar.v < want };
} // 測街頭飆車：?free&bot&sr=0&sim=N 自動接受第 0 個挑戰，玩家照路線開
if (BOT && !FREE) void dawnCityScene.request().then(ready=>{
  if(!ready)return;
  mode = 'race';
  raceKind = new URLSearchParams(location.search).has('gp') ? 'gp' : 'tt';
  const lapQ = new URLSearchParams(location.search).get('laps'); // 測試：?bot&gp&laps=6
  if (lapQ) $<HTMLSelectElement>('opt-laps').value = lapQ;
  hideMenu();
  if (raceKind === 'gp' && QUALI_TEST) startQuali(); else beginCountdown(); // ?bot&gp&quali：先跑排位賽
  runSim();
});
if (FREE) void ensureStreetSystems().then((ready) => {
  if (!ready) return;
  mode = 'free';
  hideMenu();
  beginFree();
  if (FREE_SIM) {
    if (TAXI_TEST) taxi?.start(fcar.x, fcar.z);
    if (DECK_TEST != null && cityDataRef) {
      setupDeckTest(cityDataRef);
      for (let n = 0; n < SIM / STEP; n++) { freeStep(STEP); if (lastImpact > 2) deckHits++; }
      const lastOn = !onGround() && fcar.deck ? fcar.deck.way.nm ?? '(無名)' : '地面';
      document.title = `DECK ${deckName} 路線${deckPath.length}點 走到${deckIdx} 最高y=${deckMaxY.toFixed(1)} 最低y=${deckMinY.toFixed(1)} 現在y=${fcar.y.toFixed(1)} 在：${lastOn} 撞${deckHits} 卡住${deckStuck.toFixed(1)}s 速${(fcar.v * 3.6).toFixed(0)}`;
      return;
    }
    if (SR_TEST != null && sr?.challenges[+SR_TEST]) acceptChallenge(sr.challenges[+SR_TEST], new URLSearchParams(location.search).has('duel'));
    for (let n = 0; n < SIM / STEP; n++) freeStep(STEP);
    if (TAXI_TEST && taxi) { roadAcc = lmAcc = 1; updateFreeHud(0); document.title = `TAXI 趟數${taxi.trips} 收入${taxi.money} 狀態${taxi.phase} 目標${taxi.target?.nm} 剩${Math.round(taxi.timeLeft)}s 地點數${(taxi as unknown as { places: unknown[] }).places.length} 車${fcar.x.toFixed(0)},${fcar.z.toFixed(0)} 速${(fcar.v * 3.6).toFixed(0)} 路線${taxi.route?.length ?? 0}點 距目標${taxi.target ? Math.hypot(taxi.target.x - fcar.x, taxi.target.z - fcar.z).toFixed(0) : "-"}m`; return; }
    if (SR_TEST != null && sr) { if (!document.title.startsWith('DUEL')) document.title = `SR ${sr.active?.def.title} 長${sr.active?.length.toFixed(0)}m 檢查點${sr.next}/${sr.active?.checkpoints.length} 玩家${sr.playerDone?.toFixed(1)} 對手${sr.rivalDone?.toFixed(1)} 對手進度${sr.rivalS.toFixed(0)} 挑戰數${sr.challenges.length} 對手最大被撞開${sr.maxKnock.toFixed(1)}m`; return; }
    breakables?.update(1, fcar.x, fcar.z); // 同步模擬沒有跑畫面，把倒下動畫直接推到底，截圖才看得到
    roadAcc = lmAcc = 1;
    updateFreeHud(0);
    if (HONK_TEST) { document.title = `HONK 讓路${honkYield}台 按喇叭${honkBack}次 被擋${traffic?.agents.filter((a) => a.blockT > 0).length} 玩家前後40m同向${traffic?.agents.filter((a) => a.alive && Math.hypot(a.x - fcar.x, a.z - fcar.z) < 40 && Math.cos(a.h - fcar.h) > 0.6).length} 車頭${fcar.h.toFixed(2)}`; return; }
    if (WANTED_TEST || PURSUIT_TEST) { document.title = `POLICE 星${police?.stars} 警車${police?.units.length} 路障${police?.blocks.length} 直升機${police?.heli.on ? "有" : "無"} 嫌犯${police?.suspect ? Math.round(police.suspectHp) + '%' : '-'} 嫌犯撞車${police?.suspectBumps} 疊住${police?.suspectOverlap} 錢${money()} ｜ ${policeLog.join(' / ')}`; return; }
    document.title = `FREE 重撞[${hitLog.join(" / ")}] 積水${rainfx?.count}灘 水花${rainfx?.splashes} 尖叫${peds?.screamCount} 列車${trains?.count} 車損${Math.round(damage.value * 100)}% x=${fcar.x.toFixed(0)} z=${fcar.z.toFixed(0)} v=${(fcar.v * 3.6).toFixed(0)}km/h traffic=${traffic?.stats()} 行人${peds?.count}（人行道${peds?.sidewalks}段 斑馬線${peds?.crossingCount} 正在過${peds?.crossingNow} 等紅燈${peds?.waitingNow}）`;
  }
});
// ?bot&sim=N：不等畫面，直接同步模擬 N 秒（無頭瀏覽器測一圈用），結果寫在 document.title
const SIM = Number(new URLSearchParams(location.search).get('sim')) || 0;
function runSim() {
  if (!SIM) return;
  state = 'race';
  // ?bot&gp&solo：只留第一台 AI 在賽道上（其他車移走），量它自己一個人的圈速
  if (raceKind === 'gp' && new URLSearchParams(location.search).has('solo')) {
    field.racers.forEach((r, k) => { if (k > 0) { r.car.x = 1e5 + k * 100; r.car.z = 1e5; } });
    for (let n = 0; n < SIM / STEP; n++) field.update(STEP, true);
    const r0 = field.racers[0];
    const pr = r0.profile!;
    let pmin = Infinity, tmin = Infinity;
    for (let i = 0; i < pr.length; i++) { pmin = Math.min(pmin, pr[i]); tmin = Math.min(tmin, track.vTarget[i]); }
    document.title = `SOLO ${r0.name} 圈${r0.laps} 最快${r0.bestLap?.toFixed(2)} 撞牆${field.aiHits} 曲線最低${(pmin * 3.6).toFixed(0)} 建議最低${(tmin * 3.6).toFixed(0)} 曲線長${pr.length}/${track.N}`;
    return;
  }
  for (let n = 0; n < SIM / STEP; n++) {
    if ((state as State) === 'countdown') state = 'race'; // 排位賽跑完接正賽：測試不等五燈
    if ((state as State) !== 'race') break; // 完賽就停（不然計時賽的計圈會覆寫結果）
    step(STEP);
    if ((state as State) === 'race' && raceKind === 'gp') { radioTick(STEP); radio.update(STEP); }
  }
  // ?…&replay=秒數：直接進回放並停在那一刻（截圖檢查回放鏡頭）
  const rq = new URLSearchParams(location.search).get('replay');
  if (rq && (state as State) === 'results') { startReplay(); replaySpeed = 0; replayT = +rq; camMode = (new URLSearchParams(location.search).get('cam2') as 'tv' | 'chase' | 'heli') ?? 'tv'; camCut = 99; replayFrame(0); }
  if (raceKind === 'gp' && !document.title.startsWith('GP')) {
    // 正賽還沒跑完：印出每台車跑了幾圈、最快圈，方便找問題
    document.title = 'GP-RUN ' + field.standings().map((r) => `${r.name}:${r.laps}圈/${r.bestLap?.toFixed(1) ?? '-'}`).join(' ') + ` hits=${botHits}`;
  } else if (!/^(BOT|GP)/.test(document.title)) document.title = `BOT no lap; s=${car.pos.s.toFixed(0)} v=${car.v.toFixed(1)} hits=${botHits}`;
}
renderer.setAnimationLoop(() => {
  const dawnCpu=expeditionPerformance.meter.phaseCpu;
  dawnCpu.startFrame(!document.hidden&&!mapOpen&&!holdRender&&['race','free'].includes(state));
  try {
  if (ctxLostNow) { clock.getDelta(); return; } // 畫面中斷：不推物理、不畫（畫了每格都丟例外），等玩家按重新載入
  const rawDelta = clock.getDelta();
  let dt = Math.min(rawDelta, 0.1);
  const renderNow = performance.now();
  const idle = state === 'menu' || state === 'paused' || mapOpen;
  expeditionHud.focus.update(!idle&&['race','free','countdown'].includes(state)&&!document.hidden,mode==='free'?fcar.v:car.v);
  const renderLimit = BOT ? 0 : idle ? 30 : frameCapPref === 'unlimited' ? 0 : Number(frameCapPref);
  const drawFrame = framePacer.due(renderNow, renderLimit);
  const drawDt = lastVisualRender == null ? dt : Math.min((renderNow - lastVisualRender) / 1000, 0.1);
  if (drawFrame) lastVisualRender = renderNow;
  // 大地圖：有點導航就畫導航；開計程車（沒點導航）就畫乘客／目的地的路線
  if (drawFrame && mapOpen && bigmap) {
    const raceRoute = streetRacing() ? sr?.mapInfo : null;
    const tx = !raceRoute && taxiOn() ? taxi?.target ?? null : null;
    const target = raceRoute?.next ? { x: raceRoute.next[0], z: raceRoute.next[1], nm: '街頭檢查點' } : tx ?? nav;
    bigmap.draw(fcar.x, fcar.z, fcar.h, target, raceRoute?.route ?? (tx ? taxi!.route : nav?.path ?? null));
  }
  if ((state === 'race' || state === 'free') && dt > 0 && !mapOpen) {
    // 每一幀剛好把物理推進到這一幀的時間：切成 n 小步（每步 ≤ 1/120 秒）。
    // 之前固定 1/120 秒一步、剩下的留到下一幀，幀率不是 60/120 時每幀步數忽多忽少，畫面會一頓一頓。
    const n = Math.max(1, Math.ceil(dt / STEP - 1e-6)), sub = dt / n;
    dawnCpu.measure('physics',()=>{for (let k = 0; k < n; k++) { if (state === 'race') step(sub); else if (state === 'free') freeStep(sub); }});
  } else {
    if (state === 'countdown') updateCountdown(dt);
  }
  if (streetResultOpen()) dt = 0; // 結算同一幀起凍結列車、輪胎、天氣與城市動畫，仍持續繪製結果。
  if (dt === 0) visualWorkClock.reset();
  const visualDt = visualWorkClock.sample(dt, drawFrame && !holdRender);
  tickRain(dt); // 正賽的雨強度跟著 raceTime／rainAt／wet 慢慢推（先於 updateVisuals，雨絲、雨聲、座艙吃到的是這一格的值）
  weather.stepPicked(dt, applyWeather); // 設定選了雨天／雨夜：雨慢慢下大，不是一選就整組換
  summitCityRace?.frame(renderNow, rawDelta);
  frontierRally?.frame(renderNow,rawDelta);
  cedarDual?.frame(dt);cedarEscort?.frame(dt);cedarOrienteer?.frame(dt);cedarRides?.frame(dt);
  dawnHide?.frame(dt);dawnPuzzle?.frame(dt);dawnBall?.frame(dt);observeDawnMastery();
  asterGames?.frame(dt);
  const gpReplayDraw=state!=='replay'||(drawFrame?pulseReplayGate.sample({playing:!replayPaused,cameraMoving:voyagerPhoto.active,transient:weather.rainLevel>0||timeKind==='auto'}):!replayPaused);
  if(state!=='replay')pulseReplayGate.request();
  dawnCpu.measure('presentation',()=>{if (state === 'replay') {if(gpReplayDraw)replayFrame(dt);} else updateVisuals(dt, visualDt);});
  nexusCoop?.frame(renderNow, dt);
  summitDuty?.frame(dt);
  expeditionSocial?.frame(dt);
  expeditionDuty?.frame(dt);
  frontierTandemPractice?.frame(dt);
  const cedarReplayDraw=cedarAsterReplay?.frame(dt)??false;
  if(cedarReplayDraw&&!drawFrame)cedarAsterReplay?.invalidate();
  if(cedarAsterReplay?.active&&cedarAsterReplay.camera){camera.copy(cedarAsterReplay.camera);world.sky.position.copy(camera.position);world.mountains.position.y=-camera.position.y;}
  const cityReplayDraw=frontierCityReplay?.frame(dt)??false;
  if(cityReplayDraw&&!drawFrame)frontierCityReplay?.invalidate();
  if(frontierCityReplay?.active){camera.copy(frontierCityReplay.camera);world.sky.position.copy(camera.position);world.mountains.position.y=-camera.position.y;const picked=frontierCityReplay.weather==='dry'?'day':frontierCityReplay.weather;if(picked!==timeKind){timeKind=picked;weather.pick(timeKind,true);applyWeather();}}
  if (state === 'podium') { podiumFrame(dt); circuitEnv?.crowd.cheer(1); }
  if (visualDt !== null) circuitEnv?.crowd.tick(visualDt, camera.position.x, camera.position.z); // 純畫面隨繪圖上限更新。
  if (state === 'race' && raceKind === 'gp' && !SIM) { radioTick(dt); radio.update(dt); }
  if (visualDt !== null && !dawnIsolation.active) dawnCpu.measure('stream',()=>cityStream?.tick(visualDt)); // 新載入的城市區塊長起來
  // 車庫分頁看得到時才畫 3D 預覽；烤漆照遊戲裡那台
  garage3d?.frame(drawDt, drawFrame && !menu.classList.contains('hidden') && !!document.querySelector('.m-pane.on[data-pane="garage"]'), pendingPaint?.id === preview.id ? previewPaintColor.set(pendingPaint.color) : (playerCars.get(preview.id as VehicleId)?.model.root.userData.paint as THREE.MeshStandardMaterial | undefined)?.color ?? null);
  // FPS 顯示（選單可開）：每 0.5 秒更新一次平均幀率與每幀毫秒數
  if (!dawnIsolation.active) cullAcc += dt;
  if (!dawnIsolation.active && cullAcc > 0.4 && cityCull) {
    cullAcc = 0;
    cityCull(camera.position.x, camera.position.z, Q.viewDist); // 遠的城市區塊不畫
    if (cityReady) { const v = veh(); cityStream?.update(camera.position.x, camera.position.z, Q.viewDist, mode === 'free' && state === 'free' ? v.h : undefined, mode === 'free' && state === 'free' ? v.v : undefined); }
  }
  $('fps').style.display = opts.fps ? '' : 'none';
  if (state === 'race' || state === 'countdown') updateDrsButton();
  if (visualDt !== null) weather.update(visualDt, camera.position);
  if (cityReady&&!dawnIsolation.active&&!frontierCityReplay?.active&&!cedarAsterReplay?.active) tickCycle(dt);
  // 在隧道裡（頭頂有天花板）：太陽、天空光漸漸調暗，只剩隧道燈
  {
    const inTun = !dawnIsolation.active && mode === 'free' && !!surface && fcar.deck?.way.e === 2 && surface.groundY(fcar.x, fcar.z) - fcar.y > CEIL;
    tunDim += ((inTun ? 1 : 0) - tunDim) * Math.min(1, dt * 3);
    // 隧道西段比全圖那片平的地面還低：在隧道裡就把它收起來（不然從上面蓋住隧道路面）
    // 只在狀態改變時才動（各國賽道 circuitenv 已經把它關掉，不能每格又打開）
    const hideG = mode === 'free' && fcar.deck?.way.e === 2 && fcar.y < world.ground.position.y + 1;
    if (hideG !== groundHid) { groundHid = hideG; world.ground.visible = !hideG && !CIRCUIT; }
    if (tunDim > 0.002 || tunWas) {
      world.sun.intensity = weather.sunI * (1 - 0.85 * tunDim);
      world.hemi.intensity = weather.hemiI * (1 - 0.7 * tunDim);
      tunWas = tunDim > 0.002;
    }
  }
  dawnCpu.measure('hud',()=>tickStats(dt));
  dawnIsolation.enforce();observeDawnGpConditions();
  const performanceActive=document.hidden?'hidden' as const:mapOpen?'map' as const:!menu.classList.contains('hidden')?'menu' as const:holdRender||state!=='race'&&state!=='free'?'inactive' as const:true;
  if (holdRender || !drawFrame || state==='replay'&&!gpReplayDraw || frontierCityReplay?.active&&!cityReplayDraw&&weather.rainLevel<=0||cedarAsterReplay?.active&&!cedarReplayDraw&&weather.rainLevel<=0) {expeditionPerformance.sample(rawDelta,false,performanceActive,renderer.info);return;}
  voyagerPhoto.frame();
  if (voyagerPhoto.active) {world.sky.position.copy(camera.position);world.mountains.position.y=-camera.position.y;}
  // Include all postprocessing passes in this frame's counters. This measures
  // CPU submission around render(), not asynchronous GPU completion time.
  const renderStarted=performance.now(),infoAutoReset=renderer.info.autoReset;
  renderer.info.autoReset=false;renderer.info.reset();
  try{dawnCpu.measure('render',()=>{if (composer) composer.render(); else renderer.render(scene, camera);});if(state==='race'||state==='free')dawnStartup.mark('first-drive');}
  finally{renderer.info.autoReset=infoAutoReset;}
  if (dawnIsolation.active) dawnBall.lobbyFrameDrawn();
  expeditionPerformance.sample(rawDelta,true,performanceActive,renderer.info,{renderCpuMs:performance.now()-renderStarted});
  const measured = renderMeter.sample(performance.now());
  if (opts.fps && measured) $('fps').textContent = `${Math.round(measured.fps)} FPS · ${measured.ms.toFixed(1)} ms · ${LEVEL_NAME[level]}`;
  watchFps();
  } finally {dawnCpu.finishFrame();}
});

// 所有同步初始化已完成後才訂閱，避免衝突回呼碰到尚未建立的遊戲狀態。
const stopForSaveConflict = () => {
  if (getSaveWriterState().phase !== 'blocked') return;
  dawnHide?.stop();dawnPuzzle?.stop();dawnBall?.stop();cedarDual?.stop();cedarEscort?.stop();cedarOrienteer?.stop();cedarRides?.stop();cedarAsterReplay?.stop();cedarTraining?.cancel();
  frontierCityReplay?.stop();expeditionSocial?.stop();expeditionDuty?.stop();frontierRally?.leave();frontierTandemPractice?.stop();
  summitDuty?.invalidate();
  gpSettlementJob?.abort(); gpSettlementJob = null;
  if (state === 'qualifying') leaveQuali(); else pause();
  sound.engine(0, 0, false); sound.sirenAt(0, 0);
  renderer.setAnimationLoop(null);
  showSaveWriterConflict();
};
subscribeSaveWriter(stopForSaveConflict);
stopForSaveConflict(); // 也涵蓋下載場景期間已收到的跨頁變更。

// 離線快取：只在正式版註冊（npm run dev 時不要，否則改了程式碼看不到）
// 新版提示：加到主畫面的 App 常常一直留在背景，不會重新開啟，所以：
//   回到前景時檢查一次 sw.js 有沒有變（reg.update）；sw.js 的版本號是全部檔案的雜湊，有部署新版就會變。
//   新的 Service Worker 會 skipWaiting＋clients.claim 立刻接手（sw-template.js）→ 這邊收到 controllerchange，
//   就在選單顯示「有新版本」，玩家自己點了才重新載入（比賽、開車中不會被打斷）
if (import.meta.env.PROD && 'serviceWorker' in navigator && !BOT) {
  const setupOffline = () => {
    const hadController = !!navigator.serviceWorker.controller; // 第一次安裝（原本沒有）接手不算「新版本」
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      document.addEventListener('visibilitychange', () => { if (!document.hidden) void reg.update().catch(() => {}); });
    }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) return;
      const b = $('m-update');
      b.hidden = false;
      if (state === 'menu') toast('🔄 有新版本，在選單點「有新版本」更新', '');
    });
  };
  // top-level await 讀資料時，load 可能已經發生。
  if (document.readyState === 'complete') setupOffline();
  else addEventListener('load', setupOffline, { once: true });
  $('m-update').addEventListener('click', () => location.reload());
}

// 讓 Chrome 截圖測試或除錯時可以從外部看狀態
(window as unknown as { __gp: unknown }).__gp = { car, track, renderer, scene, input, damage, fcar, get trains() { return trains; }, get peds() { return peds; }, get stream() { return cityStream; }, sound, get weather() { return weather; }, applyWeather: () => applyWeather(), field, get composer() { return composer; }, get pedzones() { return pedzones; }, camera, get breakables() { return breakables; }, get collider() { return collider; }, drift, step: (dt: number) => step(dt), get state() { return state; }, get qualiRun() { return qualiRun; }, get surface() { return surface; }, get deckPath() { return deckPath; }, get cityData() { return cityDataRef; }, get traffic() { return traffic; }, get police() { return police; }, get sr() { return sr; }, get nav() { return nav; }, setNav: (x: number, z: number, nm?: string) => setNav(x, z, nm), get router() { return router; }, freeStep, updateFreeHud, checkpointTaxi, streetUsesF1, streetVehicle, get taxi() { return taxi; }, driftChallenge, streetSeries, get evolutionCity() { return evolutionCity; }, get horizonCity() { return horizonCity; }, get streetSystemsReady() { return streetSystemsReady; }, sessionLaps, save, playerProgress, get lapTime() { return lapTime; }, get lapValid() { return lapValid; }, get replayT() { return replayT; }, get replayPaused() { return replayPaused; }, pulseReplayGate, pulseNight, get asterGames(){return asterGames;}, get savePerformance(){return getSavePerformanceStats();}, get mapOpen() { return mapOpen; } };
Object.defineProperties((window as unknown as { __gp: object }).__gp, { gpChallenge: { value: gpChallenge }, activeGhost: { get: () => ghostShareUi?.active ?? save.ghost } });
Object.defineProperties((window as unknown as { __gp: object }).__gp, { cedarTraining:{get:()=>cedarTraining},cedarTrainingUi:{get:()=>cedarTrainingUi}, practiceRun: { get: () => practiceRun }, practiceRewind: { value: practiceRewind }, horizonSession: { get: () => horizonSession } });
Object.defineProperty((window as unknown as { __gp: object }).__gp, 'summitDuty', { get: () => summitDuty });
Object.defineProperty((window as unknown as { __gp: object }).__gp, 'lanternPerformance', { get: () => ({ visualCallbacks: visualWorkClock.callbacks, visualDraws: visualWorkClock.draws, workYields: cityStream?.workYields ?? 0, cancelled: cityStream?.cancelled ?? 0 }) });
Object.defineProperty((window as unknown as { __gp: object }).__gp, 'meridianTelemetry', { get: () => meridianTelemetry });
Object.defineProperty((window as unknown as { __gp: object }).__gp, 'auroraStrategy', { get: () => auroraStrategy });
Object.defineProperty((window as unknown as { __gp: object }).__gp, 'auroraTouch', { get: () => auroraTouch });
Object.defineProperties((window as unknown as { __gp: object }).__gp, { nexusCoop: { get: () => nexusCoop } });
if (new URLSearchParams(location.search).has('horizon-weekend')) horizonUi?.show();
Object.defineProperty((window as unknown as { __gp: object }).__gp, 'nexusWorkshop', { get: () => nexusWorkshop });
Object.defineProperty((window as unknown as { __gp: object }).__gp, 'summitCityRace', { get: () => summitCityRace });
Object.defineProperty((window as unknown as {__gp:object}).__gp,'frontierCityReplay',{get:()=>frontierCityReplay});
Object.defineProperties((window as unknown as {__gp:object}).__gp,{frontierRally:{get:()=>frontierRally},frontierTandemPractice:{get:()=>frontierTandemPractice},expeditionSocial:{get:()=>expeditionSocial},expeditionDuty:{get:()=>expeditionDuty},expeditionPerformance:{value:expeditionPerformance},expeditionHud:{value:expeditionHud},expeditionDaily:{value:expeditionDaily},racingTools:{get:()=>racingTools}});
if (new URLSearchParams(location.search).has('coop')) nexusCoop?.open();
mountAtlasPlatform({
 flush:writeSave,parseMain:parseSaveFile,beginRestore:beginStorageRestore,openCityChallenges:requestCityChallenges,
 schoolProgress:()=>({brake:!!save.horizonCity?.school.brake,slalom:!!save.horizonCity?.school.slalom}),
 openPractice:()=>{
  if(!practiceUi)return false;
  if(state==='replay')endReplay();
  if(state==='results')$('btn-menu').click();
  if(menu.classList.contains('hidden'))return false;
  menuTab(practiceUi.panel.closest<HTMLElement>('[data-pane]')?.dataset.pane??'records');
  for(let e:HTMLElement|null=practiceUi.panel;e;e=e.parentElement)if(e instanceof HTMLDetailsElement)e.open=true;
  practiceUi.panel.tabIndex=-1;practiceUi.panel.scrollIntoView({block:'start'});practiceUi.panel.focus({preventScroll:true});
  return true;
 },
});
mountLanternWeeklyRun(text=>toast(text,'purple'));
mountAsterRecovery(readAsterRecovery(location.pathname),target=>{
 const id:Record<string,string>={season:'btn-season',weekend:'btn-horizon-weekend',social:'btn-expedition-social',duty:'btn-expedition-duty',rally:'btn-frontier-rally',practice:'btn-frontier-tandem-practice',coop:'btn-nexus-coop','city-race':'btn-summit-city-race',workshop:'btn-nexus-workshop',games:'btn-aster-games','dawn-hide':'btn-dawn-hide','dawn-puzzle':'btn-dawn-puzzle','dawn-ball':'btn-dawn-ball'};
 if(id[target])document.getElementById(id[target])?.click();
 else toast(target==='taxi'?'請按計程車，確認已保存行程後再繼續。':target==='street'?'請按街頭比賽確認站間系列進度；未完本場需重跑。':target==='free'?'請按自由駕駛，從已保存位置繼續。':'請從主選單選擇模式。','');
});

Object.defineProperties((window as unknown as {__gp:object}).__gp,{cedarDual:{get:()=>cedarDual},cedarEscort:{get:()=>cedarEscort},cedarAsterReplay:{get:()=>cedarAsterReplay},cedarOrienteer:{get:()=>cedarOrienteer},cedarRides:{get:()=>cedarRides}});

// Normal home is usable before a city is requested; eager diagnostics keep their
// existing complete-scene contract. A cancelled intent never starts a later game.
const dawnCancel=document.createElement('button');dawnCancel.id='dawn-entry-cancel';dawnCancel.type='button';dawnCancel.className='ghost-btn';dawnCancel.textContent='取消進入，返回選單';dawnCancel.style.minHeight='44px';
dawnCancel.onclick=()=>{dawnEntryTicket++;input.release();$('street-loading').classList.add('hidden');toast('已取消進入；正在準備的共用場景可供稍後使用。','');};$('street-loading').append(dawnCancel);
document.addEventListener('click',event=>{const target=event.target;if(dawnCityScene.loading&&target instanceof Element&&target.closest('button')&&!target.closest('#street-loading'))dawnEntryTicket++;},true);
addEventListener('pagehide',()=>{dawnEntryTicket++;},{once:true});
Object.defineProperties((window as unknown as {__gp:object}).__gp,{dawnStartup:{value:dawnStartup},dawnScene:{value:dawnCityScene}});
if(DAWN_EAGER_SCENE)void dawnCityScene.request();else{cityReady=true;holdRender=false;dawnHomeInteractive=true;$('load-bar').parentElement!.style.display='none';showMenu(false);bootDone();dawnStartup.mark('home-interactive');}

Object.defineProperties((window as unknown as {__gp:object}).__gp,{dawnHide:{get:()=>dawnHide},dawnPuzzle:{get:()=>dawnPuzzle},dawnBall:{get:()=>dawnBall},dawnIsolation:{value:dawnIsolation},dawnMastery:{value:dawnMastery},dawnMasteryUi:{value:dawnMasteryUi}});

Object.defineProperties((window as unknown as {__gp:object}).__gp,{dawnDebrief:{value:dawnDebrief},dawnLatestGpReport:{get:()=>dawnLatestGpReport}});

const removeDawnTaskProbe=setDawnTaskProbe((kind,work)=>expeditionPerformance.meter.phaseCpu.measureTask(kind,!document.hidden&&(!mapOpen&&!holdRender&&menu.classList.contains('hidden')&&['race','free'].includes(state)),work));
addEventListener('pagehide',removeDawnTaskProbe,{once:true});
