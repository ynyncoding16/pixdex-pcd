/* ==========================================================================
   PixDex — morphology.js
   Modul 10: Morfologi Citra Biner
   Structuring Element (SE): ukuran 3x3, 5x5, 7x7 | bentuk Persegi / Silang.
   Operasi: Erosion (AND), Dilation (OR), Opening (Erode -> Dilate),
            Closing (Dilate -> Erode). Auto-binerisasi BT.601 bila belum biner.
   ========================================================================== */
(function () {
  'use strict';
  window.PixDex = window.PixDex || {};

  /**
   * Membangun daftar offset relatif (dx, dy) & matriks 2D untuk Structuring Element.
   */
  function buildStructuringElement(size, shape) {
    var s = (size === 5 || size === 7) ? size : 3;
    var r = Math.floor(s / 2);
    var isCross = shape === 'cross';
    var offsets = [];
    var grid = [];

    for (var dy = -r; dy <= r; dy++) {
      for (var dx = -r; dx <= r; dx++) {
        var active = isCross ? (dx === 0 || dy === 0) : true;
        grid.push(active ? 1 : 0);
        if (active) {
          offsets.push([dx, dy]);
        }
      }
    }
    return { size: s, radius: r, shape: isCross ? 'cross' : 'square', offsets: offsets, grid: grid };
  }

  /**
   * Mendeteksi apakah citra sudah biner (hanya 0 dan 255).
   */
  function isBinaryBuffer(data) {
    var step = Math.max(4, Math.floor(data.length / 4000) * 4);
    for (var i = 0; i < data.length; i += step) {
      var r = data[i];
      var g = data[i + 1];
      var b = data[i + 2];
      if (!((r === 0 && g === 0 && b === 0) || (r === 255 && g === 255 && b === 255))) {
        return false;
      }
    }
    return true;
  }

  /**
   * Mengonversi ImageData ke array biner Uint8Array (0 atau 1).
   */
  function toBinaryArray(imgData, fallbackThreshold) {
    var W = imgData.width;
    var H = imgData.height;
    var d = imgData.data;
    var bin = new Uint8Array(W * H);
    var T = typeof fallbackThreshold === 'number' ? fallbackThreshold : 128;

    for (var i = 0, p = 0; i < d.length; i += 4, p++) {
      var lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      bin[p] = lum >= T ? 1 : 0;
    }
    return bin;
  }

  function binaryArrayToImageData(bin, W, H) {
    var out = new ImageData(W, H);
    var d = out.data;
    for (var p = 0, i = 0; p < bin.length; p++, i += 4) {
      var v = bin[p] ? 255 : 0;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
    return out;
  }

  /**
   * Erosi Biner (Logika AND): piksel pusat bernilai 1 hanya jika SELURUH
   * piksel tetangga dalam Structuring Element bernilai 1.
   */
  function erodeBinary(bin, W, H, se) {
    var out = new Uint8Array(W * H);
    var offsets = se.offsets;
    var oLen = offsets.length;

    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var keep = 1;
        for (var k = 0; k < oLen; k++) {
          var nx = x + offsets[k][0];
          var ny = y + offsets[k][1];
          if (nx < 0 || nx >= W || ny < 0 || ny >= H || bin[ny * W + nx] === 0) {
            keep = 0;
            break;
          }
        }
        out[y * W + x] = keep;
      }
    }
    return out;
  }

  /**
   * Dilasi Biner (Logika OR): piksel pusat bernilai 1 jika MINIMAL SATU
   * piksel tetangga dalam Structuring Element bernilai 1.
   */
  function dilateBinary(bin, W, H, se) {
    var out = new Uint8Array(W * H);
    var offsets = se.offsets;
    var oLen = offsets.length;

    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var hit = 0;
        for (var k = 0; k < oLen; k++) {
          var nx = x + offsets[k][0];
          var ny = y + offsets[k][1];
          if (nx >= 0 && nx < W && ny >= 0 && ny < H && bin[ny * W + nx] === 1) {
            hit = 1;
            break;
          }
        }
        out[y * W + x] = hit;
      }
    }
    return out;
  }

  /**
   * Modul 10: Menjalankan operasi morfologi pada ImageData.
   */
  function applyMorphology(src, params) {
    var p = params || {};
    var op = p.operation || 'opening';
    var size = Number(p.seSize) || 3;
    var shape = p.seShape || 'square';
    var se = buildStructuringElement(size, shape);

    var W = src.width;
    var H = src.height;
    var alreadyBin = isBinaryBuffer(src.data);
    var bin = toBinaryArray(src, 128);
    var res = bin;

    if (op === 'erosion') {
      res = erodeBinary(bin, W, H, se);
    } else if (op === 'dilation') {
      res = dilateBinary(bin, W, H, se);
    } else if (op === 'opening') {
      // Opening = Erosion -> Dilation (menghilangkan noise bintik putih kecil)
      res = dilateBinary(erodeBinary(bin, W, H, se), W, H, se);
    } else if (op === 'closing') {
      // Closing = Dilation -> Erosion (menutup lubang hitam kecil di dalam objek)
      res = erodeBinary(dilateBinary(bin, W, H, se), W, H, se);
    }

    var img = binaryArrayToImageData(res, W, H);
    return {
      imageData: img,
      autoBinarized: !alreadyBin,
      se: se
    };
  }

  var OP_LABELS = {
    erosion: 'Erosion (AND)',
    dilation: 'Dilation (OR)',
    opening: 'Opening (E -> D)',
    closing: 'Closing (D -> E)'
  };

  window.PixDex.morphology = {
    buildStructuringElement: buildStructuringElement,
    applyMorphology: applyMorphology,
    OP_LABELS: OP_LABELS
  };
})();
