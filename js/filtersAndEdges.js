/* ==========================================================================
   PixDex — filtersAndEdges.js
   Modul 8: Penyaringan Spasial / Konvolusi 2D (clamp-to-edge border)
   Modul 9: Deteksi Tepi (Roberts Cross 2x2, Prewitt 3x3, Sobel 3x3, Laplacian 3x3)
   ========================================================================== */
(function () {
  'use strict';
  window.PixDex = window.PixDex || {};

  function clamp(v) {
    return v < 0 ? 0 : v > 255 ? 255 : v;
  }

  function clampCoord(v, max) {
    if (v < 0) return 0;
    if (v > max) return max;
    return v;
  }

  // Definisi Kernel Konvolusi 3x3 (Modul 8)
  var CONV_KERNELS = {
    box: {
      name: 'Box Blur 3×3',
      kernel: [1, 1, 1, 1, 1, 1, 1, 1, 1],
      divisor: 9,
      formula: 'g(x,y) = (1/9) · Σ I(x+i, y+j)\nBorder: clamp-to-edge'
    },
    gaussian: {
      name: 'Gaussian Blur 3×3',
      kernel: [1, 2, 1, 2, 4, 2, 1, 2, 1],
      divisor: 16,
      formula: 'g(x,y) = (1/16) · Σ [K(i,j) · I(x+i, y+j)]\nBobot pusat tertinggi (4/16)'
    },
    sharpen: {
      name: 'Sharpening 3×3',
      kernel: [0, -1, 0, -1, 5, -1, 0, -1, 0],
      divisor: 1,
      formula: 'g(x,y) = 5·I(x,y) - (atas+bawah+kiri+kanan)\nMempertegas detail tepi'
    },
    laplacian: {
      name: 'Laplacian 3×3',
      kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0],
      divisor: 1,
      formula: '∇²I = I(x±1,y) + I(x,y±1) - 4·I(x,y)\nTurunan kedua isotropik'
    }
  };

  /**
   * Modul 8: Konvolusi 2D 3x3 dengan penanganan tepi clamp-to-edge,
   * iterasi berulang, dan kekuatan blend campuran terhadap citra masukan.
   */
  function applyConvolution(src, params) {
    var p = params || {};
    var type = CONV_KERNELS[p.kernelType] ? p.kernelType : 'gaussian';
    var def = CONV_KERNELS[type];
    var kernel = def.kernel;
    var divisor = def.divisor || 1;
    var iterations = Math.max(1, Math.min(3, Math.round(Number(p.iterations) || 1)));
    var strength = p.strength !== undefined ? Math.max(0, Math.min(1, Number(p.strength) / 100)) : 1;

    var W = src.width;
    var H = src.height;
    var orig = src.data;
    var bufA = new Uint8ClampedArray(orig);
    var bufB = new Uint8ClampedArray(orig.length);

    for (var iter = 0; iter < iterations; iter++) {
      for (var y = 0; y < H; y++) {
        for (var x = 0; x < W; x++) {
          var sumR = 0;
          var sumG = 0;
          var sumB = 0;

          for (var ky = -1; ky <= 1; ky++) {
            var sy = clampCoord(y + ky, H - 1);
            for (var kx = -1; kx <= 1; kx++) {
              var sx = clampCoord(x + kx, W - 1);
              var w = kernel[(ky + 1) * 3 + (kx + 1)];
              var idx = (sy * W + sx) * 4;
              sumR += bufA[idx] * w;
              sumG += bufA[idx + 1] * w;
              sumB += bufA[idx + 2] * w;
            }
          }

          var oIdx = (y * W + x) * 4;
          bufB[oIdx] = clamp(sumR / divisor);
          bufB[oIdx + 1] = clamp(sumG / divisor);
          bufB[oIdx + 2] = clamp(sumB / divisor);
          bufB[oIdx + 3] = bufA[oIdx + 3];
        }
      }
      // Salin hasil iterasi ke bufA untuk iterasi berikutnya
      var tmp = bufA;
      bufA = bufB;
      bufB = tmp;
    }

    // Blend hasil konvolusi dengan buffer sebelum filter
    var out = new ImageData(W, H);
    var d = out.data;
    for (var i = 0; i < d.length; i += 4) {
      d[i] = clamp(Math.round(orig[i] * (1 - strength) + bufA[i] * strength));
      d[i + 1] = clamp(Math.round(orig[i + 1] * (1 - strength) + bufA[i + 1] * strength));
      d[i + 2] = clamp(Math.round(orig[i + 2] * (1 - strength) + bufA[i + 2] * strength));
      d[i + 3] = orig[i + 3];
    }
    return out;
  }

  // Metadata kernel deteksi tepi untuk panel matriks "Intip Dapur"
  var EDGE_META = {
    sobel: {
      name: 'Sobel 3×3',
      gx: [-1, 0, 1, -2, 0, 2, -1, 0, 1],
      gy: [-1, -2, -1, 0, 0, 0, 1, 2, 1],
      cols: 3,
      formula: 'M = Math.hypot(Gx, Gy) = √(Gx² + Gy²)\nKonversi internal Grayscale BT.601'
    },
    prewitt: {
      name: 'Prewitt 3×3',
      gx: [-1, 0, 1, -1, 0, 1, -1, 0, 1],
      gy: [-1, -1, -1, 0, 0, 0, 1, 1, 1],
      cols: 3,
      formula: 'M = Math.hypot(Gx, Gy)\nBobot seragam di arah vertikal & horizontal'
    },
    roberts: {
      name: 'Roberts Cross 2×2',
      gx: [1, 0, 0, -1],
      gy: [0, 1, -1, 0],
      cols: 2,
      formula: 'Gx = I(x,y) - I(x+1,y+1)\nGy = I(x+1,y) - I(x,y+1), M = Math.hypot(Gx, Gy)'
    },
    laplacian: {
      name: 'Laplacian 3×3',
      gx: [0, 1, 0, 1, -4, 1, 0, 1, 0],
      gy: null,
      cols: 3,
      formula: 'M = |I(x±1,y) + I(x,y±1) - 4·I(x,y)|\nTurunan orde-2 segala arah'
    }
  };

  /**
   * Modul 9: Deteksi tepi dengan konversi internal Grayscale BT.601,
   * magnitudo gradien M = Math.hypot(Gx, Gy), dan opsional binerisasi tepi.
   */
  function applyEdgeDetection(src, params) {
    var p = params || {};
    var op = EDGE_META[p.operator] ? p.operator : 'sobel';
    var threshold = p.threshold !== undefined ? Number(p.threshold) : 60;
    var binarize = Boolean(p.binarize);

    var W = src.width;
    var H = src.height;
    var s = src.data;

    // 1. Konversi internal ke array Grayscale BT.601 (1 channel float/number)
    var gray = new Float32Array(W * H);
    for (var i = 0, px = 0; i < s.length; i += 4, px++) {
      gray[px] = 0.299 * s[i] + 0.587 * s[i + 1] + 0.114 * s[i + 2];
    }

    var out = new ImageData(W, H);
    var d = out.data;

    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var mag = 0;

        if (op === 'roberts') {
          var p00 = gray[y * W + x];
          var p10 = gray[y * W + clampCoord(x + 1, W - 1)];
          var p01 = gray[clampCoord(y + 1, H - 1) * W + x];
          var p11 = gray[clampCoord(y + 1, H - 1) * W + clampCoord(x + 1, W - 1)];
          var rx = p00 - p11;
          var ry = p10 - p01;
          mag = Math.hypot(rx, ry);
        } else if (op === 'laplacian') {
          var c = gray[y * W + x];
          var top = gray[clampCoord(y - 1, H - 1) * W + x];
          var bot = gray[clampCoord(y + 1, H - 1) * W + x];
          var lft = gray[y * W + clampCoord(x - 1, W - 1)];
          var rgt = gray[y * W + clampCoord(x + 1, W - 1)];
          mag = Math.abs(top + bot + lft + rgt - 4 * c);
        } else {
          // Sobel atau Prewitt 3x3
          var gxk = EDGE_META[op].gx;
          var gyk = EDGE_META[op].gy;
          var gx = 0;
          var gy = 0;
          for (var ky = -1; ky <= 1; ky++) {
            var sy = clampCoord(y + ky, H - 1);
            for (var kx = -1; kx <= 1; kx++) {
              var sx = clampCoord(x + kx, W - 1);
              var val = gray[sy * W + sx];
              var kIdx = (ky + 1) * 3 + (kx + 1);
              gx += val * gxk[kIdx];
              gy += val * gyk[kIdx];
            }
          }
          mag = Math.hypot(gx, gy);
        }

        var v = clamp(Math.round(mag));
        if (binarize) {
          v = v >= threshold ? 255 : 0;
        }
        var oIdx = (y * W + x) * 4;
        d[oIdx] = v;
        d[oIdx + 1] = v;
        d[oIdx + 2] = v;
        d[oIdx + 3] = 255;
      }
    }

    return out;
  }

  window.PixDex.filtersAndEdges = {
    CONV_KERNELS: CONV_KERNELS,
    EDGE_META: EDGE_META,
    applyConvolution: applyConvolution,
    applyEdgeDetection: applyEdgeDetection
  };
})();
