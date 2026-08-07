export const CARD_CAPACITIES_GB = [32, 64, 128, 256, 512, 1000, 2000];
const PHOTO_FORMATS = ['raw', 'jpeg', 'heif', 'raw-jpeg', 'raw-heif', 'custom'];
const MODES = ['photo', 'video', 'both'];

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

export function clampNumber(value, min, max, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

export function photoSizeFromInputs(format, singleSizeMB, firstSizeMB, secondSizeMB) {
  return format === 'raw-jpeg' || format === 'raw-heif'
    ? Number(firstSizeMB) + Number(secondSizeMB)
    : Number(singleSizeMB);
}

export function photoDataMB(sizeMB, shots, days = 1) {
  return finiteNumberInRange(sizeMB, 0.1, 500, 0) * finiteNumberInRange(shots, 1, 1000000, 0) * finiteNumberInRange(days, 1, 365, 0);
}

export function videoDataMB(bitrateMbps, hours, minutes, days = 1) {
  const seconds = (finiteNumberInRange(hours, 0, 99, 0) * 3600) + (finiteNumberInRange(minutes, 0, 59, 0) * 60);
  return (finiteNumberInRange(bitrateMbps, 1, 5000, 0) * seconds / 8) * finiteNumberInRange(days, 1, 365, 0);
}

export function calculateStorage(state) {
  const photosMB = state.mode === 'video' ? 0 : photoDataMB(state.photoSize, state.shots, state.photoDays);
  const videosMB = state.mode === 'photo' ? 0 : videoDataMB(state.bitrate, state.hours, state.minutes, state.videoDays);
  const baseGB = (photosMB + videosMB) / 1000;
  const marginGB = baseGB * clampNumber(state.margin, 0, 500, 0) / 100;
  return { photosMB, videosMB, baseGB, marginGB, requiredGB: baseGB + marginGB };
}

export function recommendationFor(requiredGB) {
  const required = Number(requiredGB);
  return Number.isFinite(required) && required > 0 ? CARD_CAPACITIES_GB.find((capacity) => capacity >= required) ?? null : null;
}

export function cardCount(requiredGB, cardGB) {
  const required = Number(requiredGB);
  const capacity = Number(cardGB);
  return Number.isFinite(required) && Number.isFinite(capacity) && required > 0 && capacity > 0 ? Math.ceil(required / capacity) : 0;
}

export function photoCountForCard(cardGB, photoSizeMB) {
  const capacity = Number(cardGB);
  const size = Number(photoSizeMB);
  return Number.isFinite(capacity) && Number.isFinite(size) && capacity > 0 && size > 0 ? Math.floor(capacity * 1000 / size) : 0;
}

export function videoSecondsForCard(cardGB, bitrateMbps) {
  const capacity = Number(cardGB);
  const bitrate = Number(bitrateMbps);
  return Number.isFinite(capacity) && Number.isFinite(bitrate) && capacity > 0 && bitrate > 0 ? capacity * 1000 * 8 / bitrate : 0;
}

export function parseSharedState(search) {
  const params = new URLSearchParams(search);
  const map = { mode:'mode', format:'photoFormat', photoSize:'photoSize', photoSizeA:'photoSizeA', photoSizeB:'photoSizeB', shots:'shots', photoDays:'photoDays', bitrate:'bitrate', hours:'hours', minutes:'minutes', videoDays:'videoDays', margin:'margin', card:'selectedCard' };
  const state = {};
  for (const [key, field] of Object.entries(map)) {
    if (!params.has(key)) continue;
    const value = params.get(key);
    if (key === 'mode' && MODES.includes(value)) state[field] = value;
    else if (key === 'format' && PHOTO_FORMATS.includes(value)) state[field] = value;
    else if (key === 'card' && CARD_CAPACITIES_GB.includes(Number(value))) state[field] = Number(value);
    else if (key === 'photoSize' || key === 'photoSizeA' || key === 'photoSizeB') { if (isFiniteRange(value, .1, 500)) state[field] = Number(value); }
    else if (key === 'shots') { if (isFiniteIntegerRange(value, 1, 1000000)) state[field] = Number(value); }
    else if (key === 'photoDays' || key === 'videoDays') { if (isFiniteIntegerRange(value, 1, 365)) state[field] = Number(value); }
    else if (key === 'bitrate') { if (isFiniteRange(value, 1, 5000)) state[field] = Number(value); }
    else if (key === 'hours') { if (isFiniteIntegerRange(value, 0, 99)) state[field] = Number(value); }
    else if (key === 'minutes') { if (isFiniteIntegerRange(value, 0, 59)) state[field] = Number(value); }
    else if (key === 'margin') { if (isFiniteRange(value, 0, 500)) state[field] = Number(value); }
  }
  return state;
}

export function modeSectionVisibility(mode) {
  return { photo: mode !== 'video', video: mode !== 'photo' };
}

export function formatGB(value) {
  if (value >= 1000) return `${trim(value / 1000)}TB`;
  return `${trim(value)}GB`;
}

export function formatMB(value) {
  return value >= 1000 ? formatGB(value / 1000) : `${trim(value)}MB`;
}

export function formatTime(totalSeconds) {
  const seconds = Number.isFinite(Number(totalSeconds)) ? Math.max(0, Math.floor(totalSeconds)) : 0;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours ? `約${hours}時間${minutes}分` : `約${minutes}分`;
}

function trim(number) {
  return Number(number.toFixed(number >= 100 ? 0 : number >= 10 ? 1 : 2)).toLocaleString('ja-JP');
}

function finiteNumberInRange(value, min, max, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? number : fallback;
}

function formatInteger(number) { return Math.floor(number).toLocaleString('ja-JP'); }

function currentState() {
  const mode = $('input[name="mode"]:checked').value;
  const format = $('#photo-format').value;
  const size = photoSizeFromInputs(format, $('#photo-size').value, $('#photo-size-a').value, $('#photo-size-b').value);
  const marginValue = $('#margin').value;
  return {
    mode, photoFormat: format, photoSize: size, photoSizeA: Number($('#photo-size-a').value), photoSizeB: Number($('#photo-size-b').value), shots: Number($('#shots').value), photoDays: Number($('#photo-days').value),
    bitrate: Number($('#bitrate').value), hours: Number($('#hours').value), minutes: Number($('#minutes').value), videoDays: Number($('#video-days').value),
    margin: marginValue === 'custom' ? Number($('#custom-margin').value) : Number(marginValue), selectedCard: Number($('#selected-card').value)
  };
}

function setMode(mode) {
  const visibility = modeSectionVisibility(mode);
  $('.mode-photo').hidden = !visibility.photo;
  $('.mode-video').hidden = !visibility.video;
}

function setPairFields(format) {
  const pair = format === 'raw-jpeg' || format === 'raw-heif';
  $('.size-single').hidden = pair;
  $('.size-part-a').hidden = !pair;
  $('.size-part-b').hidden = !pair;
  $('.component-name-b').textContent = format === 'raw-heif' ? 'HEIF' : 'JPEG';
}

function makeSummary(state, result) {
  const cards = [];
  if (state.mode !== 'video') cards.push(['写真（全日程）', formatMB(result.photosMB)]);
  if (state.mode !== 'photo') cards.push(['動画（全日程）', formatMB(result.videosMB)]);
  if (state.mode !== 'video') cards.push(['写真（1日あたり）', formatMB(result.photosMB / state.photoDays)]);
  if (state.mode !== 'photo') {
    cards.push(['動画（1分あたり）', formatMB(state.bitrate * 60 / 8)]);
    cards.push(['動画（1時間あたり）', formatMB(state.bitrate * 3600 / 8)]);
    cards.push(['動画（記録時間）', formatMB(result.videosMB / state.videoDays)]);
    cards.push(['動画（全日程）', formatMB(result.videosMB)]);
  }
  cards.push(['安全マージン', `${state.margin}%（${formatGB(result.marginGB)}）`]);
  $('#summary-cards').innerHTML = cards.map(([label, value]) => `<div class="summary-card"><span>${label}</span><strong>${value}</strong></div>`).join('');
}

function makeStorageVisual(result, recommendation) {
  const capacity = recommendation || result.requiredGB;
  const parts = [
    ['photo', '写真', result.photosMB / 1000], ['video', '動画', result.videosMB / 1000], ['margin', '余裕', result.marginGB]
  ].filter(([, , value]) => value > 0);
  const used = parts.reduce((sum, [, , value]) => sum + value, 0);
  if (capacity > used) parts.push(['unused', '未使用', capacity - used]);
  $('#storage-total-label').textContent = recommendation ? `${formatGB(recommendation)}カードの場合` : '複数枚のカードが必要な場合';
  $('#storage-bar').innerHTML = parts.map(([kind, label, value]) => `<div class="storage-part ${kind}" style="width:${Math.max(1, value / capacity * 100)}%">${value / capacity > .13 ? label : ''}</div>`).join('');
  $('#storage-bar').setAttribute('aria-label', parts.map(([, label, value]) => `${label} ${formatGB(value)}`).join('、'));
  $('#storage-legend').innerHTML = parts.map(([kind, label, value]) => `<span style="--legend-color:var(--${kind === 'margin' ? 'margin' : kind === 'unused' ? 'unused' : kind})">${label} ${formatGB(value)}</span>`).join('');
}

function makeSplitResult(state, result) {
  const count = cardCount(result.requiredGB, state.selectedCard);
  const total = count * state.selectedCard;
  const perPhoto = photoCountForCard(state.selectedCard, state.photoSize);
  const perVideoSeconds = videoSecondsForCard(state.selectedCard, state.bitrate);
  $('#split-result').innerHTML = `<div class="split-item"><span>必要枚数</span><strong>${count}枚</strong></div><div class="split-item"><span>総容量／余剰容量</span><strong>${formatGB(total)}／${formatGB(Math.max(0, total - result.requiredGB))}</strong></div><div class="split-item"><span>1枚あたりの目安</span><strong>${state.mode === 'video' ? formatTime(perVideoSeconds) : state.mode === 'photo' ? `${formatInteger(perPhoto)}枚` : `${formatInteger(perPhoto)}枚 / ${formatTime(perVideoSeconds)}`}</strong></div>`;
}

function makeComparison(state, result, recommendation) {
  const perPhoto = (size) => photoCountForCard(size, state.photoSize);
  const perVideo = (size) => formatTime(videoSecondsForCard(size, state.bitrate));
  $('#comparison-body').innerHTML = CARD_CAPACITIES_GB.map((capacity) => `<tr class="${capacity === recommendation ? 'recommended-row' : ''}"><td>${formatGB(capacity)}${capacity === recommendation ? '（推奨）' : ''}</td><td>${state.mode === 'video' ? '—' : `${formatInteger(perPhoto(capacity))}枚`}</td><td>${state.mode === 'photo' ? '—' : perVideo(capacity)}</td><td>${cardCount(result.requiredGB, capacity)}枚</td></tr>`).join('');
}

export function validateState(state) {
  const photoIsValid = state.photoFormat === 'raw-jpeg' || state.photoFormat === 'raw-heif'
    ? isFiniteRange(state.photoSizeA, .1, 500) && isFiniteRange(state.photoSizeB, .1, 500)
    : isFiniteRange(state.photoSize, .1, 500);
  const photosAreValid = photoIsValid && isFiniteIntegerRange(state.shots, 1, 1000000) && isFiniteIntegerRange(state.photoDays, 1, 365);
  const videosAreValid = isFiniteRange(state.bitrate, 1, 5000) && isFiniteIntegerRange(state.hours, 0, 99) && isFiniteIntegerRange(state.minutes, 0, 59) && state.hours * 60 + state.minutes >= 1 && isFiniteIntegerRange(state.videoDays, 1, 365);
  if (!MODES.includes(state.mode) || (state.mode !== 'video' && !photosAreValid) || (state.mode !== 'photo' && !videosAreValid) || !isFiniteRange(state.margin, 0, 500)) return '入力値を確認してください。動画の記録時間は1分以上、写真は1枚以上で入力します。';
  return '';
}

function isFiniteRange(value, min, max) { const number = Number(value); return Number.isFinite(number) && number >= min && number <= max; }
function isFiniteIntegerRange(value, min, max) { return Number.isInteger(Number(value)) && isFiniteRange(value, min, max); }

function update() {
  const state = currentState();
  const error = validateState(state);
  $('#validation-message').hidden = !error;
  $('#validation-message').textContent = error;
  if (error) return;
  const result = calculateStorage(state);
  const recommendation = recommendationFor(result.requiredGB);
  $('#recommendation').textContent = recommendation ? formatGB(recommendation) : '2TB超';
  $('#recommendation-detail').textContent = `理論上必要：${formatGB(result.baseGB)}　→　${state.margin}%余裕込み：${formatGB(result.requiredGB)}`;
  $('#recommendation-note').textContent = recommendation ? `この撮影プランには${formatGB(recommendation)}以上を推奨します。` : '複数枚のカードまたは外部ストレージが必要です。';
  makeSummary(state, result); makeStorageVisual(result, recommendation); makeSplitResult(state, result); makeComparison(state, result, recommendation);
  try { localStorage.setItem('storage-calculator-state', JSON.stringify(state)); } catch { /* Browser storage may be unavailable. */ }
}

function restore(state) {
  const valid = state && typeof state === 'object' ? state : {};
  const fields = ['photoFormat','photoSize','photoSizeA','photoSizeB','shots','photoDays','bitrate','hours','minutes','videoDays','selectedCard'];
  fields.forEach((field) => { if (valid[field] !== undefined && $(`[name="${field}"]`)) $(`[name="${field}"]`).value = valid[field]; });
  if (['photo','video','both'].includes(valid.mode)) $(`input[name="mode"][value="${valid.mode}"]`).checked = true;
  const margin = Number(valid.margin);
  if ([0,10,20,30].includes(margin)) $('#margin').value = margin;
  else if (valid.margin !== undefined) { $('#margin').value = 'custom'; $('#custom-margin').value = clampNumber(valid.margin, 0, 500, 20); }
  setMode($('input[name="mode"]:checked').value); setPairFields($('#photo-format').value); $('#custom-margin-wrap').hidden = $('#margin').value !== 'custom';
}

function urlState() { return location.search ? parseSharedState(location.search) : null; }

async function share() {
  const state = currentState();
  const keys = { mode:state.mode, format:state.photoFormat, photoSize:state.photoSize, photoSizeA:state.photoSizeA, photoSizeB:state.photoSizeB, shots:state.shots, photoDays:state.photoDays, bitrate:state.bitrate, hours:state.hours, minutes:state.minutes, videoDays:state.videoDays, margin:state.margin, card:state.selectedCard };
  const url = `${location.origin}${location.pathname}?${new URLSearchParams(keys)}`;
  const message = $('#share-message');
  try { await navigator.clipboard.writeText(url); message.textContent = '条件を含むURLをコピーしました。'; }
  catch { message.textContent = `このURLをコピーしてください： ${url}`; }
  message.hidden = false;
}

function init() {
  let saved = null; try { saved = JSON.parse(localStorage.getItem('storage-calculator-state')); } catch { /* Ignore invalid saved data. */ }
  restore(urlState() || saved);
  $$('input[name="mode"]').forEach((input) => input.addEventListener('change', (event) => { setMode(event.target.value); update(); }));
  $('#calculator-form').addEventListener('input', update);
  $('#calculator-form').addEventListener('change', (event) => { if (event.target.id === 'photo-format') setPairFields(event.target.value); if (event.target.id === 'margin') $('#custom-margin-wrap').hidden = event.target.value !== 'custom'; update(); });
  $$('.preset-row button').forEach((button) => button.addEventListener('click', () => { $('#bitrate').value = button.dataset.bitrate; update(); }));
  $('#selected-card').addEventListener('change', update); $('#share-button').addEventListener('click', share); update();
}

if (typeof document !== 'undefined') init();
