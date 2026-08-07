import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateStorage,
  cardCount,
  formatTime,
  modeSectionVisibility,
  parseSharedState,
  photoCountForCard,
  photoDataMB,
  photoSizeFromInputs,
  recommendationFor,
  validateState,
  videoDataMB,
  videoSecondsForCard,
} from '../script.js';

const photoState = {
  mode: 'photo', photoFormat: 'raw', photoSize: 40, photoSizeA: 40, photoSizeB: 10,
  shots: 3000, photoDays: 1, bitrate: 100, hours: 1, minutes: 0, videoDays: 1, margin: 20,
};

const videoState = { ...photoState, mode: 'video' };

test('40MB × 3000枚の写真容量は120,000MB（120GB）', () => {
  assert.equal(photoDataMB(40, 3000), 120000);
  assert.equal(calculateStorage(photoState).baseGB, 120);
});

test('RAW + JPEGは各ファイルサイズを合算して計算できる', () => {
  const size = photoSizeFromInputs('raw-jpeg', 0, 40, 10);
  assert.equal(size, 50);
  assert.equal(photoDataMB(size, 3000), 150000);
});

test('写真容量には撮影日数を掛ける', () => {
  assert.equal(photoDataMB(40, 3000, 3), 360000);
});

test('写真容量は1GB = 1000MBの10進法でGBへ換算する', () => {
  const result = calculateStorage({ ...photoState, margin: 0 });
  assert.equal(result.photosMB / 1000, 120);
  assert.notEqual(result.photosMB / 1024, result.baseGB);
});

test('安全マージン20%を理論容量へ加算する', () => {
  const result = calculateStorage(photoState);
  assert.equal(result.marginGB, 24);
  assert.equal(result.requiredGB, 144);
});

test('100Mbps × 1時間の動画容量は45,000MB', () => {
  assert.equal(videoDataMB(100, 1, 0), 45000);
});

test('動画のMbpsを8で割ってMBへ換算し、日数を掛ける', () => {
  assert.equal(videoDataMB(100, 0, 1), 750);
  assert.equal(videoDataMB(100, 1, 0, 2), 90000);
});

test('写真と動画を合算して安全マージンを計算する', () => {
  const result = calculateStorage({ ...photoState, mode: 'both' });
  assert.deepEqual(result, { photosMB: 120000, videosMB: 45000, baseGB: 165, marginGB: 33, requiredGB: 198 });
});

test('推奨容量は必要容量以上の最小標準カードへ切り上げる', () => {
  assert.equal(recommendationFor(128), 128);
  assert.equal(recommendationFor(128.001), 256);
  assert.equal(recommendationFor(198), 256);
});

test('2TBを超える必要容量に標準カードの推奨値はない', () => {
  assert.equal(recommendationFor(2000), 2000);
  assert.equal(recommendationFor(2000.001), null);
});

test('必要カード枚数は小数を切り上げる', () => {
  assert.equal(cardCount(174, 128), 2);
  assert.equal(cardCount(256, 128), 2);
  assert.equal(cardCount(257, 128), 3);
});

test('カードごとの写真撮影可能枚数を計算する', () => {
  assert.equal(photoCountForCard(128, 40), 3200);
  assert.equal(photoCountForCard(64, 50), 1280);
});

test('カードごとの動画撮影可能時間を計算する', () => {
  assert.equal(videoSecondsForCard(128, 100), 10240);
  assert.equal(formatTime(videoSecondsForCard(128, 100)), '約2時間50分');
});

test('0と負数は入力検証で拒否され、計算関数も容量を作らない', () => {
  assert.notEqual(validateState({ ...photoState, photoSize: 0 }), '');
  assert.notEqual(validateState({ ...photoState, shots: -1 }), '');
  assert.notEqual(validateState({ ...videoState, bitrate: 0 }), '');
  assert.equal(photoDataMB(0, 3000), 0);
  assert.equal(videoDataMB(-100, 1, 0), 0);
});

test('NaNは入力検証で拒否され、計算結果をNaNにしない', () => {
  assert.notEqual(validateState({ ...photoState, shots: Number.NaN }), '');
  assert.equal(photoDataMB(Number.NaN, 3000), 0);
  assert.equal(videoDataMB(Number.NaN, 1, 0), 0);
});

test('Infinityは入力検証で拒否され、計算結果をInfinityにしない', () => {
  assert.notEqual(validateState({ ...photoState, photoSize: Infinity }), '');
  assert.equal(photoDataMB(Infinity, 3000), 0);
  assert.equal(videoDataMB(Infinity, 1, 0), 0);
});

test('仕様外の極端に大きい値は拒否する', () => {
  assert.notEqual(validateState({ ...photoState, shots: 1000001 }), '');
  assert.notEqual(validateState({ ...photoState, photoSize: 501 }), '');
  assert.notEqual(validateState({ ...videoState, bitrate: 5001 }), '');
  assert.equal(photoDataMB(501, 1), 0);
});

test('不正なURLパラメータは破棄し、正当な条件だけを復元する', () => {
  const state = parseSharedState('?mode=both&photoSize=NaN&shots=-1&bitrate=100&hours=1&minutes=0&margin=20&card=128&format=raw-jpeg&photoSizeA=40&photoSizeB=10');
  assert.deepEqual(state, { mode: 'both', bitrate: 100, hours: 1, minutes: 0, margin: 20, selectedCard: 128, photoFormat: 'raw-jpeg', photoSizeA: 40, photoSizeB: 10 });
  assert.deepEqual(parseSharedState('?mode=invalid&card=999&margin=Infinity'), {});
});

test('モードに応じて写真と動画の条件欄を切り替える', () => {
  assert.deepEqual(modeSectionVisibility('photo'), { photo: true, video: false });
  assert.deepEqual(modeSectionVisibility('video'), { photo: false, video: true });
  assert.deepEqual(modeSectionVisibility('both'), { photo: true, video: true });
});
