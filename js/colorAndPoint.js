/* ==========================================================================
   PixDex — colorAndPoint.js
   Modul 4 (Konversi Warna & Biner Manual),
   Modul 5 (Operasi Titik: Brightness, Contrast, Invers),
   dan tambahan silabus: Sampling/Resampling & Kuantisasi Intensitas.
   Seluruh fungsi bersifat non-destruktif (mengembalikan ImageData baru).
   ========================================================================== */
(function () {
  'use strict';
  window.PixDex = window.PixDex || {};

  function clamp(v) {
    return v < 0 ? 0 : v > 255 ? 255 : v;
  }

  /**
   * Menghitung nilai keabuan satu piksel sesuai metode standar.
   * Standar default: ITU-R BT.601 (0.299*R + 0.587*G + 0.114*B).
   */
  function toGrayValue(r, g, b, method) {
    if (method === 'average') {
      // Rata-rata aritmatika sederhana
      return (r + g + b) / 3;
    }
    if (method === 'rec709') {
      // Luminance HDTV ITU-R BT.709 / Rec. 709
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    if (method === 'desaturation') {
      // Rata-rata nilai kanal tertinggi dan terendah
      return (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
    }
    // Standar default: Luminance ITU-R BT.601
    return 0.299 * r + 0.587 * g + 0.114 * b;
  }

  /**
   * Modul 4: Konversi citra berwarna menjadi Grayscale.
   */
  function applyGrayscale(src, method) {
    var out = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
    var d = out.data;
    var mode = method || 'bt601';

    for (var i = 0; i < d.length; i += 4) {
      var gray = Math.round(clamp(toGrayValue(d[i], d[i + 1], d[i + 2], mode)));
      d[i] = gray;
      d[i + 1] = gray;
      d[i + 2] = gray;
    }
    return out;
  }

  /**
   * Modul 4: Binerisasi manual dengan ambang batas threshold 0–255.
   * Rumus: if gray >= T -> 255, else 0.
   */
  function applyManualBinary(src, threshold) {
    var T = typeof threshold === 'number' ? threshold : 128;
    var out = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
    var d = out.data;

    for (var i = 0; i < d.length; i += 4) {
      var gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      var val = gray >= T ? 255 : 0;
      d[i] = val;
      d[i + 1] = val;
      d[i + 2] = val;
    }
    return out;
  }

  /**
   * Modul 5: Brightness (penambahan konstanta beta -100 s.d. +100).
   * Rumus: P' = clamp(P + beta)
   */
  function applyBrightness(src, beta) {
    var b = Number(beta) || 0;
    var out = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
    var d = out.data;

    for (var i = 0; i < d.length; i += 4) {
      d[i] = clamp(d[i] + b);
      d[i + 1] = clamp(d[i + 1] + b);
      d[i + 2] = clamp(d[i + 2] + b);
    }
    return out;
  }

  /**
   * Modul 5: Contrast dengan faktor standar berbasis rentang -100 s.d. +100.
   * Rumus: factor = (259 * (c + 255)) / (255 * (259 - c))
   *        P' = clamp(128 + factor * (P - 128))
   */
  function applyContrast(src, contrastLevel) {
    var c = Math.max(-100, Math.min(100, Number(contrastLevel) || 0));
    var factor = (259 * (c * 2.55 + 255)) / (255 * (259 - c * 2.55));
    var out = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
    var d = out.data;

    for (var i = 0; i < d.length; i += 4) {
      d[i] = clamp(128 + factor * (d[i] - 128));
      d[i + 1] = clamp(128 + factor * (d[i + 1] - 128));
      d[i + 2] = clamp(128 + factor * (d[i + 2] - 128));
    }
    return out;
  }

  /**
   * Modul 5: Invers / Negatif citra.
   * Rumus: P' = 255 - P untuk setiap kanal R, G, B.
   */
  function applyNegative(src) {
    var out = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
    var d = out.data;

    for (var i = 0; i < d.length; i += 4) {
      d[i] = 255 - d[i];
      d[i + 1] = 255 - d[i + 1];
      d[i + 2] = 255 - d[i + 2];
    }
    return out;
  }

  /**
   * Silabus: Sampling / Resampling spasial (efek ukuran piksel blok 1x s.d. 16x).
   * Mengambil sampel satu titik perwakilan untuk setiap blok berukuran faktor x faktor.
   */
  function applyResampling(src, blockFactor) {
    var step = Math.max(1, Math.min(16, Math.round(Number(blockFactor) || 1)));
    if (step === 1) {
      return new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
    }

    var W = src.width;
    var H = src.height;
    var s = src.data;
    var out = new ImageData(W, H);
    var d = out.data;

    for (var y = 0; y < H; y += step) {
      var sampleY = Math.min(H - 1, y + Math.floor(step / 2));
      for (var x = 0; x < W; x += step) {
        var sampleX = Math.min(W - 1, x + Math.floor(step / 2));
        var sIdx = (sampleY * W + sampleX) * 4;
        var r = s[sIdx];
        var g = s[sIdx + 1];
        var b = s[sIdx + 2];
        var a = s[sIdx + 3];

        for (var by = 0; by < step && y + by < H; by++) {
          for (var bx = 0; bx < step && x + bx < W; bx++) {
            var dIdx = ((y + by) * W + (x + bx)) * 4;
            d[dIdx] = r;
            d[dIdx + 1] = g;
            d[dIdx + 2] = b;
            d[dIdx + 3] = a;
          }
        }
      }
    }
    return out;
  }

  /**
   * Silabus: Kuantisasi level intensitas/warna (2, 4, 8, 16, 32, 256 level).
   * Rumus: P' = round((P / 255) * (L - 1)) * (255 / (L - 1))
   */
  function applyQuantization(src, levels) {
    var L = Math.max(2, Math.min(256, Math.round(Number(levels) || 256)));
    if (L >= 256) {
      return new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
    }

    var out = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
    var d = out.data;
    var scale = L - 1;
    var step = 255 / scale;

    for (var i = 0; i < d.length; i += 4) {
      d[i] = clamp(Math.round(Math.round((d[i] / 255) * scale) * step));
      d[i + 1] = clamp(Math.round(Math.round((d[i + 1] / 255) * scale) * step));
      d[i + 2] = clamp(Math.round(Math.round((d[i + 2] / 255) * scale) * step));
    }
    return out;
  }

  /**
   * Ringkasan label metode grayscale untuk UI.
   */
  var GRAY_LABELS = {
    bt601: 'ITU-R BT.601',
    average: 'Average',
    rec709: 'Rec. 709',
    desaturation: 'Desaturation'
  };

  window.PixDex.colorAndPoint = {
    toGrayValue: toGrayValue,
    applyGrayscale: applyGrayscale,
    applyManualBinary: applyManualBinary,
    applyBrightness: applyBrightness,
    applyContrast: applyContrast,
    applyNegative: applyNegative,
    applyResampling: applyResampling,
    applyQuantization: applyQuantization,
    GRAY_LABELS: GRAY_LABELS
  };
})();
