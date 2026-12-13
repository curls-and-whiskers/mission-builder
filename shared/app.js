// Shared code for every Mission Builder page.
(() => {
// Each page sets window.MISSION_CONFIG before loading this file (see averys-crew/index.html).
const CONFIG = window.MISSION_CONFIG || {};
const PRESET_PHOTOS = CONFIG.vips || [];
const PINNED_LAST = CONFIG.pinnedLast || [];
const $id = id => document.getElementById(id);
const FLAME = new URL('flame-heart.png', document.currentScript.src).href;

document.body.innerHTML = `
<header>
  <div class="group" id="group" hidden></div>
  <h1>Mission Builder</h1>
  <p>Fill in the fields to generate a mission. Screenshot and send to someone who needs a nudge!</p>
</header>

<canvas id="card" width="1376" height="530"></canvas>

<form id="form">
  <label>Who's the mission for? <input type="text" id="name" placeholder="Name"></label>
  <label>Mission Title <input type="text" id="title" placeholder="e.g. Pick up beer"></label>
  <label>Mission Notes <textarea id="notes" placeholder="e.g. The fridge won't fill itself."></textarea></label>
  <div>
    <label>Hearts</label>
    <div class="row hearts" id="hearts">
      <button type="button" data-n="1" class="on">1 ♥</button>
      <button type="button" data-n="2">2 ♥</button>
      <button type="button" data-n="3">3 ♥</button>
      <button type="button" data-n="fire" aria-label="Flaming heart"><img src="${FLAME}" alt="" style="height:20px;vertical-align:middle"></button>
    </div>
  </div>
  <label id="vipBlock">Select a VIP photo
    <div class="row">
      <select id="preset" style="flex:1"></select>
      <img id="presetPreview" alt="" hidden>
    </div>
  </label>
  <div>
    <label id="uploadLabel">Or upload a photo</label>
    <div class="row">
      <button type="button" class="btn" id="uploadBtn">Upload photo</button>
      <input type="file" id="file" accept="image/*">
    </div>
  </div>
  <div class="row"><button type="button" class="btn primary" id="download">Download full resolution image</button></div>
  <div id="out" hidden>
    <p>Long-press (or right-click) the image to save it.</p>
    <img id="outImg" alt="Mission card">
  </div>
</form>
`;
if (CONFIG.group) { $id('group').textContent = CONFIG.group; $id('group').hidden = false; }
if (!PRESET_PHOTOS.length) {
  document.getElementById('vipBlock').hidden = true;
  document.getElementById('uploadLabel').textContent = 'Upload a photo';
}

const W = 688, H = 265, S = 2;           // original screenshot size, drawn at 2x
const PAD = 24, AX = 24, AY = 66, A = 72; // padding and icon square
const C = { bg: '#2f354b', pink: '#ea9ebf', heart: '#e173a3', ink: '#1b1f33', white: '#ffffff' };
const HEART = new Path2D('M12 21.5 10.3 20C4.2 14.5 0 10.7 0 6.2 0 2.7 2.7 0 6.2 0c2 0 3.8.9 5.8 3 2-2.1 3.8-3 5.8-3C21.3 0 24 2.7 24 6.2c0 4.5-4.2 8.3-10.3 13.8z');

const $ = id => document.getElementById(id);
const flameImg = new Image();
flameImg.onload = () => draw();
flameImg.src = FLAME;
const canvas = $('card'), ctx = canvas.getContext('2d');
let hearts = 1, photo = null, photoImg = null, pngFile = null;

// Shrink a font until the text fits the given width.
function fit(text, weight, size, family, maxW, min = 12) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${family}`; } while (ctx.measureText(text).width > maxW && --s > min);
  return s;
}

async function loadFonts() {
  await Promise.all([
    document.fonts.load('700 46px "Barlow Condensed"'),
    document.fonts.load('400 25px Rubik'),
    document.fonts.load('500 18px Rubik'),
  ]).catch(() => {});
}

function draw() {
  const title = ($('title').value.trim() || 'Pick up beer').toUpperCase(); // example until filled in
  const name = $('name').value.trim();
  const notes = ($('notes').value.trim() || "The fridge won't fill itself.").replace(/\s*\n\s*/g, ' ');

  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

  // small pink label
  ctx.fillStyle = C.pink; ctx.letterSpacing = '2.4px';
  fit(title, 700, 20, '"Barlow Condensed"', W - PAD * 2);
  ctx.fillText(title, PAD, 48);
  ctx.letterSpacing = '0px';

  // icon square
  ctx.fillStyle = C.pink; ctx.fillRect(AX, AY, A, A);
  if (photoImg) {
    const s = Math.min(photoImg.naturalWidth, photoImg.naturalHeight);
    ctx.drawImage(photoImg, (photoImg.naturalWidth - s) / 2, (photoImg.naturalHeight - s) / 2, s, s, AX, AY, A, A);
  } else if (name) {
    ctx.fillStyle = C.ink; ctx.font = '700 30px "Barlow Condensed"'; ctx.textAlign = 'center';
    ctx.fillText(name[0].toUpperCase(), AX + A / 2, AY + A / 2 + 11);
    ctx.textAlign = 'left';
  }

  // big white title
  ctx.fillStyle = C.white;
  const tx = AX + A + 22;
  const ts = fit(title, 700, 46, '"Barlow Condensed"', W - tx - PAD, 20);
  ctx.fillText(title, tx, AY + A / 2 + ts * 0.35);

  // + hearts and "<name> will appreciate this"
  let x = PAD; const y = 178;
  ctx.fillStyle = C.heart; ctx.font = '500 18px Rubik'; ctx.fillText('+', x, y + 6); x += 14;
  if (hearts === 'fire') {
    if (flameImg.complete && flameImg.naturalWidth) ctx.drawImage(flameImg, x, y - 14, 31, 30);
    x += 37;
  } else for (let i = 0; i < hearts; i++) {
    ctx.save(); ctx.translate(x, y - 11); ctx.scale(26 / 24, 24 / 22); ctx.fill(HEART); ctx.restore();
    x += 32;
  }
  ctx.fillStyle = C.white; x += 8;
  const line = `${name || 'Someone'} will appreciate this`;
  fit(line, 400, 25, 'Rubik', W - x - PAD);
  ctx.fillText(line, x, y + 9);

  // notes (one line, shrinks to fit)
  fit(notes, 400, 25, 'Rubik', W - PAD * 2);
  ctx.fillText(notes, PAD, 240);

  refreshPng();
}

// Pre-render the PNG after every change, so the share sheet can open right on tap.
let timer;
function refreshPng() {
  pngFile = null; $('out').hidden = true; clearTimeout(timer);
  timer = setTimeout(() => canvas.toBlob(b => {
    const title = $('title').value || 'mission';
    pngFile = new File([b], (title.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'mission') + '.png', { type: 'image/png' });
  }, 'image/png'), 150);
}

function setPhoto(src) {
  photo = src;
  if (!src) { photoImg = null; draw(); return; }
  const img = new Image();
  img.onload = () => { if (photo === src) { photoImg = img; draw(); } };
  img.src = src;
}

// ---- form wiring ----
$('form').addEventListener('submit', e => e.preventDefault());
['title', 'name', 'notes'].forEach(id => $(id).addEventListener('input', draw));

$('hearts').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  hearts = b.dataset.n === 'fire' ? 'fire' : +b.dataset.n;
  [...$('hearts').children].forEach(x => x.classList.toggle('on', x === b));
  draw();
});

$('preset').innerHTML = '<option value="">None</option>' +
  [...PRESET_PHOTOS].sort((a, b) => {
    const pa = PINNED_LAST.indexOf(a.label), pb = PINNED_LAST.indexOf(b.label);
    if (pa !== pb) return pa - pb; // -1 (not pinned) sorts before pinned ones
    return a.label.localeCompare(b.label);
  }).map(p => `<option value="${p.src}">${p.label}</option>`).join('');
$('preset').addEventListener('change', e => {
  const src = e.target.value;
  if (src === 'upload') return;
  $('preset').querySelector('[value=upload]')?.remove();
  $('presetPreview').hidden = !src; if (src) $('presetPreview').src = src;
  $('file').value = '';
  setPhoto(src || null);
});

$('uploadBtn').onclick = () => $('file').click();
$('file').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    let opt = $('preset').querySelector('[value=upload]');
    if (!opt) { opt = new Option('Uploaded photo', 'upload'); $('preset').add(opt, 1); }
    $('preset').value = 'upload';
    $('presetPreview').src = r.result; $('presetPreview').hidden = false;
    setPhoto(r.result);
  };
  r.readAsDataURL(f);
};

const canShareFiles = () => {
  try { return !!navigator.canShare && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] }); }
  catch { return false; }
};

$('download').onclick = async () => {
  const file = pngFile || await new Promise(r => canvas.toBlob(b => r(new File([b], 'mission.png', { type: 'image/png' }))));
  if (canShareFiles()) {
    try { await navigator.share({ files: [file] }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file);
  try { const a = document.createElement('a'); a.download = file.name; a.href = url; a.click(); } catch {}
  // Also show the image: some browsers block downloads.
  $('outImg').src = url; $('out').hidden = false;
  $('out').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};

draw();
loadFonts().then(draw);
})();
