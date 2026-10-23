import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function createPng(width, height, color = [16, 185, 129, 255], isMaskable = false) {
  // Minimal valid PNG generator with raw RGBA data
  const rawRows = [];
  const cx = width / 2;
  const cy = height / 2;
  const r = width * 0.38;

  for (let y = 0; y < height; y++) {
    const row = [0]; // filter byte 0 (None)
    for (let x = 0; x < width; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Background
      let rVal = 15;
      let gVal = 23;
      let bVal = 42;
      let aVal = 255;

      if (!isMaskable) {
        // Rounded corner aesthetic for standard icons
        const cornerR = width * 0.22;
        const inCornerX = x < cornerR || x > width - cornerR;
        const inCornerY = y < cornerR || y > height - cornerR;
        if (inCornerX && inCornerY) {
          const cornerCx = x < cornerR ? cornerR : width - cornerR;
          const cornerCy = y < cornerR ? cornerR : height - cornerR;
          const cDist = Math.hypot(x - cornerCx, y - cornerCy);
          if (cDist > cornerR) {
            aVal = 0;
          }
        }
      }

      if (aVal > 0) {
        // Enso ring drawing
        if (dist >= r - width * 0.06 && dist <= r + width * 0.06) {
          const angle = Math.atan2(dy, dx);
          if (angle < 2.0) {
            rVal = 16;
            gVal = 185;
            bVal = 129; // Emerald
          } else {
            rVal = 6;
            gVal = 182;
            bVal = 212; // Cyan
          }
        } else if (dist < r * 0.35) {
          // Center core
          rVal = 255;
          gVal = 255;
          bVal = 255;
        }
      }

      row.push(rVal, gVal, bVal, aVal);
    }
    rawRows.push(Buffer.from(row));
  }

  const uncompressed = Buffer.concat(rawRows);
  const compressed = zlib.deflateSync(uncompressed);

  // PNG Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // color type RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type);
    const body = Buffer.concat([typeBuf, data]);
    const crcVal = crc32(body);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crcVal >>> 0, 0);
    return Buffer.concat([len, body, crcBuf]);
  }

  const ihdrChunk = makeChunk('IHDR', ihdrData);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// CRC32 table
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return c ^ 0xffffffff;
}

const outDir = path.resolve('public');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), createPng(192, 192, false));
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), createPng(512, 512, false));
fs.writeFileSync(path.join(outDir, 'pwa-maskable-512x512.png'), createPng(512, 512, true));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), createPng(180, 180, false));
fs.writeFileSync(path.join(outDir, 'favicon.ico'), createPng(32, 32, false));
console.log('PNG assets generated successfully in public/');
