/* ==========================================================================
   PixDex — samples.js
   Generator gambar sampel built-in via HTML5 Canvas dan generator file
   BMP 24-bit asli (ArrayBuffer + Blob) agar selalu berjalan offline.
   ========================================================================== */
(function () {
  'use strict';
  window.PixDex = window.PixDex || {};

  /**
   * Membuat canvas berukuran w x h dan mengembalikan ImageData ilustrasi
   * pemandangan geometris cerah (siluet menara, langit gradien, bukit, blok warna).
   */
  function createColorIllustration(width, height) {
    var W = width || 560;
    var H = height || 400;
    var c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    var ctx = c.getContext('2d');

    // Langit gradien hangat ke biru pastel
    var sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
    sky.addColorStop(0, '#4E82C6');
    sky.addColorStop(0.55, '#9EC9EA');
    sky.addColorStop(1, '#FBE0BE');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Matahari dengan cincin halo geometris
    ctx.fillStyle = 'rgba(255, 241, 189, 0.35)';
    ctx.beginPath();
    ctx.arc(W * 0.76, H * 0.25, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE27A';
    ctx.beginPath();
    ctx.arc(W * 0.76, H * 0.25, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#26211D';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Awan kapsul retro
    function drawCloud(cx, cy, s) {
      ctx.fillStyle = '#FFFDF7';
      ctx.strokeStyle = '#26211D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx - 22 * s, cy, 18 * s, 0, Math.PI * 2);
      ctx.arc(cx, cy - 10 * s, 24 * s, 0, Math.PI * 2);
      ctx.arc(cx + 24 * s, cy, 17 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(cx - 38 * s, cy, 78 * s, 18 * s, 9 * s);
      ctx.fill();
      ctx.stroke();
    }
    drawCloud(W * 0.2, H * 0.2, 0.95);
    drawCloud(W * 0.52, H * 0.16, 0.7);

    // Gunung/bukit berlapis
    ctx.fillStyle = '#7AA88C';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.74);
    ctx.lineTo(W * 0.18, H * 0.48);
    ctx.lineTo(W * 0.38, H * 0.68);
    ctx.lineTo(W * 0.6, H * 0.42);
    ctx.lineTo(W * 0.85, H * 0.66);
    ctx.lineTo(W, H * 0.5);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Bukit depan hangat
    ctx.fillStyle = '#538B6A';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.72);
    ctx.quadraticCurveTo(W * 0.28, H * 0.58, W * 0.56, H * 0.73);
    ctx.quadraticCurveTo(W * 0.82, H * 0.84, W, H * 0.68);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Danau / jalur air di bawah
    var water = ctx.createLinearGradient(0, H * 0.78, 0, H);
    water.addColorStop(0, '#589BC7');
    water.addColorStop(1, '#366891');
    ctx.fillStyle = water;
    ctx.fillRect(0, H * 0.8, W, H * 0.2);

    // Pantulan garis matahari
    ctx.fillStyle = 'rgba(255, 226, 122, 0.7)';
    ctx.fillRect(W * 0.71, H * 0.83, 56, 6);
    ctx.fillRect(W * 0.73, H * 0.87, 36, 5);
    ctx.fillRect(W * 0.745, H * 0.91, 20, 4);

    // Jembatan / tanah pijakan
    ctx.fillStyle = '#E8C59B';
    ctx.strokeStyle = '#26211D';
    ctx.lineWidth = 2.5;
    ctx.fillRect(0, H * 0.74, W, H * 0.08);
    ctx.beginPath();
    ctx.moveTo(0, H * 0.74);
    ctx.lineTo(W, H * 0.74);
    ctx.moveTo(0, H * 0.82);
    ctx.lineTo(W, H * 0.82);
    ctx.stroke();

    // Menara geometris ikonik di kiri-tengah
    var tx = W * 0.28;
    var ty = H * 0.74;
    // Badan menara bawah
    ctx.fillStyle = '#E06A4E';
    ctx.fillRect(tx - 34, ty - 148, 68, 148);
    ctx.strokeRect(tx - 34, ty - 148, 68, 148);
    // Garis belang krem
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(tx - 34, ty - 108, 68, 22);
    ctx.fillRect(tx - 34, ty - 58, 68, 22);
    ctx.strokeRect(tx - 34, ty - 108, 68, 22);
    ctx.strokeRect(tx - 34, ty - 58, 68, 22);
    // Dek observasi
    ctx.fillStyle = '#F9E9B8';
    ctx.fillRect(tx - 44, ty - 166, 88, 18);
    ctx.strokeRect(tx - 44, ty - 166, 88, 18);
    // Kubah & antena
    ctx.fillStyle = '#26211D';
    ctx.beginPath();
    ctx.moveTo(tx - 30, ty - 166);
    ctx.lineTo(tx, ty - 208);
    ctx.lineTo(tx + 30, ty - 166);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx, ty - 208);
    ctx.lineTo(tx, ty - 228);
    ctx.stroke();
    ctx.fillStyle = '#E06A4E';
    ctx.beginPath();
    ctx.arc(tx, ty - 231, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pintu & jendela menara
    ctx.fillStyle = '#26211D';
    ctx.beginPath();
    ctx.roundRect(tx - 12, ty - 30, 24, 30, [10, 10, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#CBE3F5';
    ctx.beginPath();
    ctx.arc(tx, ty - 128, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();

    // Blok bangunan warna-warni di kanan untuk menguji tepi & warna
    var blocks = [
      { x: W * 0.56, y: H * 0.57, w: 46, h: 68, color: '#F59E7A' },
      { x: W * 0.64, y: H * 0.61, w: 54, h: 52, color: '#C1B0EA' },
      { x: W * 0.45, y: H * 0.64, w: 40, h: 40, color: '#F9E9B8' }
    ];
    blocks.forEach(function (b) {
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = '#26211D';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = '#26211D';
      ctx.fillRect(b.x + 8, b.y + 10, 10, 10);
      ctx.fillRect(b.x + b.w - 18, b.y + 10, 10, 10);
    });

    // Pohon geometris segitiga & bulat
    function drawPine(x, baseY, h) {
      ctx.fillStyle = '#6D4C3D';
      ctx.fillRect(x - 5, baseY - 18, 10, 18);
      ctx.fillStyle = '#2F7A4D';
      ctx.strokeStyle = '#26211D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - h * 0.34, baseY - 16);
      ctx.lineTo(x, baseY - h);
      ctx.lineTo(x + h * 0.34, baseY - 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    drawPine(W * 0.11, H * 0.74, 82);
    drawPine(W * 0.17, H * 0.74, 62);
    drawPine(W * 0.87, H * 0.74, 78);

    // Strip swatch warna kecil di sudut kanan atas (berguna saat demo RGB & kuantisasi)
    var swatches = ['#E03A2D', '#2FB056', '#2B6CE6', '#F4C93B'];
    swatches.forEach(function (col, idx) {
      var sx = 16 + idx * 24;
      ctx.fillStyle = col;
      ctx.fillRect(sx, 14, 18, 18);
      ctx.strokeStyle = '#26211D';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(sx, 14, 18, 18);
    });

    return ctx.getImageData(0, 0, W, H);
  }

  /**
   * Membuat sampel "Scan Teks Berbintik": kertas agak krem dengan gradien
   * pencahayaan ringan, teks gelap kontras, noise bintik (salt-and-pepper),
   * serta sedikit lubang putih pada blok gelap untuk uji Otsu + Invers + Opening/Closing.
   */
  function createNoisyTextScan(width, height) {
    var W = width || 560;
    var H = height || 400;
    var c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    var ctx = c.getContext('2d');

    // Gradien pencahayaan kertas scan (tidak rata di sudut)
    var paperGrad = ctx.createLinearGradient(0, 0, W, H);
    paperGrad.addColorStop(0, '#EFECE3');
    paperGrad.addColorStop(0.55, '#E4DFD4');
    paperGrad.addColorStop(1, '#CDC6B8');
    ctx.fillStyle = paperGrad;
    ctx.fillRect(0, 0, W, H);

    // Bingkai dokumen tipis
    ctx.strokeStyle = '#2F2A26';
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 24, W - 52, H - 48);
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 32, W - 68, H - 64);

    // Teks header dokumen
    ctx.fillStyle = '#1E1B18';
    ctx.textAlign = 'center';
    ctx.font = 'bold 42px "Trebuchet MS", Georgia, serif';
    ctx.fillText('PIXDEX PCD 2026', W / 2, 108);

    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText('UNILA PSDKU WAY KANAN • KEL. 4', W / 2, 146);

    // Garis pemisah
    ctx.fillRect(68, 166, W - 136, 5);

    // Isi teks kontras
    ctx.textAlign = 'left';
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.fillText('Laporan Uji Segmentasi', 68, 214);

    ctx.font = 'bold 19px "Courier New", monospace';
    ctx.fillText('1. Grayscale BT.601', 68, 254);
    ctx.fillText('2. Otsu Auto Threshold', 68, 286);
    ctx.fillText('3. Opening -> Closing', 68, 318);

    // Kotak stempel gelap di kanan (bagus untuk melihat efek Closing menutup lubang)
    ctx.fillStyle = '#221E1B';
    ctx.fillRect(364, 198, 130, 128);
    ctx.fillStyle = '#E8E3D8';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText('LULUS', 429, 256);
    ctx.fillText('MOD 11', 429, 286);

    // Ambil buffer piksel untuk menyuntikkan noise bintik deterministik
    var img = ctx.getImageData(0, 0, W, H);
    var d = img.data;
    var seed = 202604;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    for (var i = 0; i < d.length; i += 4) {
      // Variasi tekstur kertas halus
      var grain = Math.round((rand() - 0.5) * 18);
      var r = d[i] + grain;
      var g = d[i + 1] + grain;
      var b = d[i + 2] + grain;

      var lum = 0.299 * r + 0.587 * g + 0.114 * b;
      var roll = rand();

      // Pepper noise (bintik hitam) pada latar terang -> akan dibersihkan Opening
      if (lum > 140 && roll < 0.014) {
        r = g = b = 15;
      } else if (lum < 90 && roll < 0.025) {
        // Salt noise (lubang putih kecil) pada objek gelap -> akan ditutup Closing
        r = g = b = 238;
      }

      d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }

    // Tambahkan beberapa noda bundar kecil 3x3 di latar agar efek Opening terlihat nyata
    var specks = [
      [82, 58], [134, 64], [442, 54], [488, 92], [58, 178],
      [212, 344], [308, 348], [116, 352], [492, 348]
    ];
    specks.forEach(function (pt) {
      for (var dy = -1; dy <= 1; dy++) {
        for (var dx = -1; dx <= 1; dx++) {
          var px = pt[0] + dx;
          var py = pt[1] + dy;
          if (px >= 0 && px < W && py >= 0 && py < H) {
            var idx = (py * W + px) * 4;
            d[idx] = d[idx + 1] = d[idx + 2] = 18;
          }
        }
      }
    });

    return img;
  }

  /**
   * Membangun file BMP 24-bit asli (uncompressed BI_RGB) sebagai ArrayBuffer & Blob.
   * Mengikuti spesifikasi header 54 byte:
   * - 0x00..0x01: Signature 'BM' (0x42 0x4D)
   * - 0x0A..0x0D: Pixel Data Offset = 54 (36 00 00 00 little-endian)
   * - 0x12..0x15: Width (little-endian int32)
   * - 0x16..0x19: Height (little-endian int32, positif = baris bottom-up)
   * - 0x1C..0x1D: Bits Per Pixel = 24
   * - 0x36..end : Payload B-G-R + padding baris agar kelipatan 4 byte.
   */
  function createAuthenticBmp24Bit(size) {
    var W = size || 32;
    var H = size || 32;
    var rowStride = Math.floor((W * 3 + 3) / 4) * 4; // Kelipatan 4 byte
    var pixelDataSize = rowStride * H;
    var fileSize = 54 + pixelDataSize;

    var buffer = new ArrayBuffer(fileSize);
    var view = new DataView(buffer);

    // ---- BITMAPFILEHEADER (14 byte) ----
    view.setUint8(0x00, 0x42); // 'B'
    view.setUint8(0x01, 0x4D); // 'M'
    view.setUint32(0x02, fileSize, true);
    view.setUint16(0x06, 0, true);
    view.setUint16(0x08, 0, true);
    view.setUint32(0x0A, 54, true); // Offset awal piksel: 0x36 = 54

    // ---- BITMAPINFOHEADER (40 byte) ----
    view.setUint32(0x0E, 40, true); // Ukuran header DIB
    view.setInt32(0x12, W, true);   // Lebar
    view.setInt32(0x16, H, true);   // Tinggi (positif -> bottom-up)
    view.setUint16(0x1A, 1, true);  // Planes
    view.setUint16(0x1C, 24, true); // Bit depth = 24 bpp (B, G, R)
    view.setUint32(0x1E, 0, true);  // BI_RGB (tanpa kompresi)
    view.setUint32(0x22, pixelDataSize, true);
    view.setInt32(0x26, 2835, true); // X ppm (~72 DPI)
    view.setInt32(0x2A, 2835, true); // Y ppm (~72 DPI)
    view.setUint32(0x2E, 0, true);
    view.setUint32(0x32, 0, true);

    // ---- Pixel Array (urutan baris bottom-up, urutan kanal B-G-R) ----
    var halfW = Math.floor(W / 2);
    var halfH = Math.floor(H / 2);

    for (var y = 0; y < H; y++) {
      // Baris di file BMP disimpan dari bawah (y = H - 1) ke atas (y = 0)
      var bmpRow = H - 1 - y;
      var rowOffset = 54 + bmpRow * rowStride;

      for (var x = 0; x < W; x++) {
        var r = 255, g = 255, b = 255;

        // Bingkai tepi arang hangat
        if (x === 0 || y === 0 || x === W - 1 || y === H - 1) {
          r = 38; g = 33; b = 29;
        } else if (Math.abs(x - halfW) <= 1 && Math.abs(y - halfH) <= 1) {
          // Titik putih & aksen di tengah
          r = 255; g = 246; b = 214;
        } else if (y < halfH && x < halfW) {
          // Kuadran kiri atas: Merah cerah
          r = 229; g = 67; b = 56;
        } else if (y < halfH && x >= halfW) {
          // Kuadran kanan atas: Hijau cerah
          r = 46; g = 174; b = 96;
        } else if (y >= halfH && x < halfW) {
          // Kuadran kiri bawah: Biru cerah
          r = 46; g = 117; b = 218;
        } else {
          // Kuadran kanan bawah: Putih krem dengan kotak checkerboard kecil
          var checker = ((Math.floor(x / 4) + Math.floor(y / 4)) % 2) === 0;
          r = checker ? 255 : 230;
          g = checker ? 253 : 224;
          b = checker ? 248 : 210;
        }

        var pxOffset = rowOffset + x * 3;
        view.setUint8(pxOffset, b);     // Kanal B dulu!
        view.setUint8(pxOffset + 1, g); // Kanal G
        view.setUint8(pxOffset + 2, r); // Kanal R
      }
    }

    var blob = new Blob([buffer], { type: 'image/bmp' });
    return {
      arrayBuffer: buffer,
      blob: blob,
      width: W,
      height: H,
      filename: 'uji-rgb-' + W + 'x' + H + '.bmp'
    };
  }

  /**
   * Membuat versi resolusi tampil lebih besar (upscaled crisp nearest-neighbor)
   * dari sampel BMP 32x32? Tidak — kita biarkan kanvas asli 32x32 atau upscaled
   * lewat Zoom agar inspektor piksel benar-benar menunjukkan indeks asli BMP!
   */
  window.PixDex.samples = {
    createColorIllustration: createColorIllustration,
    createNoisyTextScan: createNoisyTextScan,
    createAuthenticBmp24Bit: createAuthenticBmp24Bit
  };
})();
