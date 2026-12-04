// Renders the social preview card (docs/og-preview.png, 1200 x 630) with headless Chrome.
// Node stdlib only. Usage: node scripts/og-preview.mjs
// Env: CHROME_PATH points at a Chrome or Chromium binary when it is not in the default location.
// On macOS, keep the render off the foreground:
//   taskpolicy -c background nice -n 15 node scripts/og-preview.mjs
//
// The card markup below is served on 127.0.0.1, captured at 2x device scale and box filtered
// down to 1200 x 630, so the PNG depends only on this file, the installed fonts and the Chrome
// build. A throwaway Chrome profile in one temp folder is removed on exit, together with the
// local server, whether the run succeeds or fails.

import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { inflateSync, deflateSync } from 'node:zlib';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUTPUT = join(ROOT, 'docs', 'og-preview.png');
const WIDTH = 1200;
const HEIGHT = 630;
const SCALE = 2;

const CARD = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>PeakShift preview card</title>
<style>
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  body { background: #07110d; color: #eef7ea; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
  .art { position: absolute; inset: 0; width: 1200px; height: 630px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
  .card { position: relative; box-sizing: border-box; width: 1200px; height: 630px; padding: 68px 72px 60px; display: flex; flex-direction: column; }
  h1 { margin: 0; font-size: 72px; line-height: 1.05; font-weight: 800; letter-spacing: -0.03em; }
  h1 em { font-style: normal; color: #70e000; }
  .lede { margin: 24px 0 0; max-width: 600px; font-size: 28px; line-height: 1.45; color: #b9cdb9; }
  .chips { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; max-width: 620px; }
  .chip { padding: 9px 18px; border: 1.5px solid #3f624d; border-radius: 999px; background: #0d1c15; font-size: 19px; font-weight: 600; }
  .brand { display: flex; align-items: center; gap: 16px; margin-top: auto; }
  .brand svg { display: block; }
  .brand .name { font-size: 34px; font-weight: 800; letter-spacing: -0.01em; }
  .url { margin-left: auto; font: 500 22px ui-monospace, "SF Mono", Menlo, Consolas, monospace; color: #8ba58c; }
  .mono { font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; }
</style>
</head>
<body>
<svg class="art" viewBox="0 0 1200 630" aria-hidden="true">
  <rect x="716" y="84" width="412" height="430" rx="14" fill="#0d1c15" stroke="#284233" stroke-width="2"/>
  <text class="mono" x="740" y="120" font-size="16" fill="#8ba58c">Solar-heavy synthetic grid day</text>
  <rect x="740.0" y="253" width="11" height="147" rx="3" fill="#ffb703"/>
  <rect x="756.2" y="261" width="11" height="139" rx="3" fill="#48cae4"/>
  <rect x="772.3" y="269" width="11" height="131" rx="3" fill="#48cae4"/>
  <rect x="788.5" y="275" width="11" height="125" rx="3" fill="#48cae4"/>
  <rect x="804.7" y="277" width="11" height="123" rx="3" fill="#48cae4"/>
  <rect x="820.9" y="271" width="11" height="129" rx="3" fill="#48cae4"/>
  <rect x="837.0" y="260" width="11" height="140" rx="3" fill="#48cae4"/>
  <rect x="853.2" y="277" width="11" height="123" rx="3" fill="#48cae4"/>
  <rect x="869.4" y="302" width="11" height="98" rx="3" fill="#48cae4"/>
  <rect x="885.5" y="327" width="11" height="73" rx="3" fill="#48cae4"/>
  <rect x="901.7" y="347" width="11" height="53" rx="3" fill="#70e000"/>
  <rect x="917.9" y="360" width="11" height="40" rx="3" fill="#70e000"/>
  <rect x="934.0" y="367" width="11" height="33" rx="3" fill="#70e000"/>
  <rect x="950.2" y="368" width="11" height="32" rx="3" fill="#70e000"/>
  <rect x="966.4" y="366" width="11" height="34" rx="3" fill="#70e000"/>
  <rect x="982.5" y="356" width="11" height="44" rx="3" fill="#70e000"/>
  <rect x="998.7" y="333" width="11" height="67" rx="3" fill="#70e000"/>
  <rect x="1014.9" y="291" width="11" height="109" rx="3" fill="#48cae4"/>
  <rect x="1031.1" y="224" width="11" height="176" rx="3" fill="#ffb703"/>
  <rect x="1047.2" y="179" width="11" height="221" rx="3" fill="#ffb703"/>
  <rect x="1063.4" y="170" width="11" height="230" rx="3" fill="#ffb703"/>
  <rect x="1079.6" y="189" width="11" height="211" rx="3" fill="#ffb703"/>
  <rect x="1095.7" y="213" width="11" height="187" rx="3" fill="#ffb703"/>
  <rect x="1111.9" y="237" width="11" height="163" rx="3" fill="#ffb703"/>
  <line x1="736" y1="400.5" x2="1128" y2="400.5" stroke="#284233" stroke-width="2"/>
  <text class="mono" x="745.5" y="424" text-anchor="middle" font-size="15" fill="#8ba58c">0h</text>
  <text class="mono" x="842.5" y="424" text-anchor="middle" font-size="15" fill="#8ba58c">6h</text>
  <text class="mono" x="939.5" y="424" text-anchor="middle" font-size="15" fill="#8ba58c">12h</text>
  <text class="mono" x="1036.6" y="424" text-anchor="middle" font-size="15" fill="#8ba58c">18h</text>
  <line x1="736" y1="443.5" x2="1128" y2="443.5" stroke="#284233" stroke-width="1"/>
  <rect x="917.9" y="433" width="97" height="21" rx="5" fill="#70e000"/>
  <line x1="736" y1="469.5" x2="1128" y2="469.5" stroke="#284233" stroke-width="1"/>
  <rect x="934" y="459" width="48.5" height="21" rx="5" fill="#48cae4"/>
  <rect x="740" y="492" width="14" height="14" rx="3" fill="#70e000"/>
  <text x="762" y="504" font-size="16" fill="#b9cdb9">EV charging</text>
  <rect x="872" y="492" width="14" height="14" rx="3" fill="#48cae4"/>
  <text x="894" y="504" font-size="16" fill="#b9cdb9">Laundry</text>
  <rect x="972" y="492" width="14" height="14" rx="3" fill="#ffb703"/>
  <text x="994" y="504" font-size="16" fill="#b9cdb9">Evening peak</text>
</svg>
<main class="card">
  <h1>Offline<br>carbon-aware<br><em>load shifting</em></h1>
  <p class="lede">Flexible household appliances, scheduled against synthetic hourly grid carbon intensity by an exact solver, fully offline.</p>
  <div class="chips">
    <span class="chip">Exact solver</span>
    <span class="chip">Hard deadlines</span>
    <span class="chip">Synthetic data</span>
  </div>
  <div class="brand">
    <svg viewBox="0 0 32 32" width="40" height="40" aria-hidden="true"><path d="M4 22 L10 12 L15 18 L21 6 L28 22" fill="none" stroke="#70e000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 26 H28" fill="none" stroke="#70e000" stroke-width="2" stroke-linecap="round" opacity=".55"/></svg>
    <span class="name">PeakShift</span>
    <span class="url">aariv.xyz/peakshift</span>
  </div>
</main>
</body>
</html>`;

/* ---------- PNG codec (8 bit RGB and RGBA, no interlacing) ---------- */

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function decodePng(buf) {
  if (!buf.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG file');
  let width = 0;
  let height = 0;
  let channels = 0;
  const idat = [];
  for (let offset = 8; offset + 12 <= buf.length;) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + length);
    if (crc32(buf.subarray(offset + 4, offset + 8 + length)) !== buf.readUInt32BE(offset + 8 + length)) {
      throw new Error(`corrupt ${type} chunk`);
    }
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      const depth = data[8];
      const colorType = data[9];
      if (depth !== 8 || (colorType !== 2 && colorType !== 6)) throw new Error(`unsupported PNG format: depth ${depth}, type ${colorType}`);
      if (data[10] !== 0 || data[11] !== 0 || data[12] !== 0) throw new Error('unsupported PNG compression, filter or interlace');
      channels = colorType === 2 ? 3 : 4;
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = Buffer.alloc(height * stride);
  let pos = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[pos];
    pos += 1;
    const row = pixels.subarray(y * stride, (y + 1) * stride);
    const prior = y ? pixels.subarray((y - 1) * stride, y * stride) : null;
    raw.copy(row, 0, pos, pos + stride);
    pos += stride;
    for (let x = 0; x < stride; x += 1) {
      const left = x >= channels ? row[x - channels] : 0;
      const up = prior ? prior[x] : 0;
      const corner = prior && x >= channels ? prior[x - channels] : 0;
      if (filter === 1) row[x] = (row[x] + left) & 0xff;
      else if (filter === 2) row[x] = (row[x] + up) & 0xff;
      else if (filter === 3) row[x] = (row[x] + ((left + up) >> 1)) & 0xff;
      else if (filter === 4) row[x] = (row[x] + paeth(left, up, corner)) & 0xff;
      else if (filter !== 0) throw new Error(`unsupported PNG filter ${filter}`);
    }
  }
  return { width, height, channels, pixels };
}

function encodePng({ width, height, channels, pixels }) {
  const stride = width * channels;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = channels === 3 ? 2 : 6;
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* Averages each SCALE x SCALE block. Colors are weighted by alpha so transparent edges stay clean. */
function downsample(image) {
  const { channels, pixels } = image;
  const width = image.width / SCALE;
  const height = image.height / SCALE;
  const opaque = channels === 3 || !pixels.some((v, i) => i % 4 === 3 && v !== 255);
  const outChannels = opaque ? 3 : 4;
  const out = Buffer.alloc(width * height * outChannels);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let dy = 0; dy < SCALE; dy += 1) {
        for (let dx = 0; dx < SCALE; dx += 1) {
          const i = ((y * SCALE + dy) * image.width + x * SCALE + dx) * channels;
          const alpha = channels === 4 ? pixels[i + 3] : 255;
          r += pixels[i] * alpha;
          g += pixels[i + 1] * alpha;
          b += pixels[i + 2] * alpha;
          a += alpha;
        }
      }
      const o = (y * width + x) * outChannels;
      out[o] = Math.round(r / a);
      out[o + 1] = Math.round(g / a);
      out[o + 2] = Math.round(b / a);
      if (outChannels === 4) out[o + 3] = Math.round(a / (SCALE * SCALE));
    }
  }
  return { width, height, channels: outChannels, pixels: out };
}

/* ---------- Capture ---------- */

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error('Chrome not found; set CHROME_PATH to a Chrome or Chromium binary');
  return found;
}

function serveCard(html) {
  const body = Buffer.from(html, 'utf8');
  const server = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-length': body.length });
    res.end(body);
  });
  return new Promise((resolvePromise, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolvePromise({ server, url: `http://127.0.0.1:${server.address().port}/` }));
  });
}

function capture(url, workDir) {
  const shot = join(workDir, 'capture.png');
  const args = [
    '--headless=new',
    `--user-data-dir=${join(workDir, 'profile')}`,
    `--screenshot=${shot}`,
    `--window-size=${WIDTH},${HEIGHT}`,
    `--force-device-scale-factor=${SCALE}`,
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-sync',
    '--disable-background-networking',
    '--disable-component-update',
    '--metrics-recording-only',
    '--mute-audio',
    '--lang=en-US',
    '--virtual-time-budget=2000',
    '--run-all-compositor-stages-before-draw',
    url,
  ];
  return new Promise((resolvePromise, reject) => {
    const chrome = spawn(findChrome(), args, { stdio: 'ignore' });
    const timer = setTimeout(() => {
      chrome.kill('SIGKILL');
      reject(new Error('Chrome capture timed out'));
    }, 60000);
    chrome.once('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    chrome.once('exit', (code) => {
      clearTimeout(timer);
      if (code === 0 && existsSync(shot)) resolvePromise(readFileSync(shot));
      else reject(new Error(`Chrome capture failed (exit ${code})`));
    });
  });
}

async function main() {
  const workDir = mkdtempSync(join(tmpdir(), 'og-preview-'));
  let handle = null;
  try {
    handle = await serveCard(CARD);
    const shot = await capture(handle.url, workDir);
    const image = decodePng(shot);
    if (image.width !== WIDTH * SCALE || image.height !== HEIGHT * SCALE) {
      throw new Error(`captured ${image.width}x${image.height}, expected ${WIDTH * SCALE}x${HEIGHT * SCALE}`);
    }
    const png = encodePng(downsample(image));
    mkdirSync(dirname(OUTPUT), { recursive: true });
    writeFileSync(OUTPUT, png);
    console.log(`${OUTPUT} ${WIDTH}x${HEIGHT} ${png.length} bytes sha256 ${createHash('sha256').update(png).digest('hex')}`);
  } finally {
    if (handle) {
      handle.server.closeAllConnections();
      await new Promise((done) => handle.server.close(done));
    }
    rmSync(workDir, { recursive: true, force: true });
  }
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => process.exit(130));
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
