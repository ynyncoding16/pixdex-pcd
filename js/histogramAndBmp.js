/* ==========================================================================
   PixDex — histogramAndBmp.js
   Histogram 256-level & Parser Biner BMP 24-Bit:
   1. Perhitungan & render Histogram 256-level (Grayscale BT.601 / RGB Overlay)
      dengan garis batas merah opsional (T dari Threshold / Otsu).
   2. Parser heksadesimal file BMP 24-bit nyata berbasis DataView/ArrayBuffer
      (verifikasi signature 'BM', offset 0x0A, payload 0x36, width, height,
      bit depth, padding 4-byte, contoh pembacaan byte B-G-R bottom-up).
   ========================================================================== */
(function () {
  'use strict';
  window.PixDex = window.PixDex || {};

  /**
   * Menghitung frekuensi h(r_k) = n_k untuk level intensitas 0–255.
   */
  function computeHistogram(imgData) {
    var gray = new Uint32Array(256);
    var r = new Uint32Array(256);
    var g = new Uint32Array(256);
    var b = new Uint32Array(256);

    if (!imgData) {
      return { gray: gray, r: r, g: g, b: b, maxGray: 1, maxRgb: 1, totalPixels: 0 };
    }

    var d = imgData.data;
    for (var i = 0; i < d.length; i += 4) {
      var rv = d[i];
      var gv = d[i + 1];
      var bv = d[i + 2];
      var lv = Math.round(0.299 * rv + 0.587 * gv + 0.114 * bv);
      if (lv > 255) lv = 255;
      gray[lv] += 1;
      r[rv] += 1;
      g[gv] += 1;
      b[bv] += 1;
    }

    var maxGray = 1;
    var maxRgb = 1;
    for (var k = 0; k < 256; k++) {
      if (gray[k] > maxGray) maxGray = gray[k];
      if (r[k] > maxRgb) maxRgb = r[k];
      if (g[k] > maxRgb) maxRgb = g[k];
      if (b[k] > maxRgb) maxRgb = b[k];
    }

    return {
      gray: gray,
      r: r,
      g: g,
      b: b,
      maxGray: maxGray,
      maxRgb: maxRgb,
      totalPixels: imgData.width * imgData.height
    };
  }

  /**
   * Menggambar grafik Histogram 256-level ke elemen Canvas.
   * Tinggi batang: Math.round((n_k / n_max) * (H_canvas - 10))
   */
  function drawHistogram(canvas, histData, mode, thresholdLine) {
    if (!canvas || !histData) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width;
    var H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    // Latar kertas hangat & garis bantu grid tipis
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(38, 33, 29, 0.1)';
    ctx.lineWidth = 1;
    for (var g = 1; g <= 3; g++) {
      var gy = Math.round((H - 18) * (g / 4)) + 4;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }

    var plotH = H - 18; // Sisakan area label sumbu X
    var barW = W / 256;

    if (mode === 'rgb') {
      // Overlay kurva isi semi-transparan untuk kanal R, G, dan B
      var channels = [
        { arr: histData.r, fill: 'rgba(220, 68, 55, 0.35)', stroke: '#C83A2F' },
        { arr: histData.g, fill: 'rgba(47, 158, 92, 0.32)', stroke: '#27824B' },
        { arr: histData.b, fill: 'rgba(45, 111, 188, 0.32)', stroke: '#245FA1' }
      ];
      var nMax = histData.maxRgb || 1;

      channels.forEach(function (ch) {
        ctx.beginPath();
        ctx.moveTo(0, plotH);
        for (var k = 0; k < 256; k++) {
          var bh = Math.round((ch.arr[k] / nMax) * (plotH - 6));
          var x = k * barW;
          ctx.lineTo(x, plotH - bh);
        }
        ctx.lineTo(W, plotH);
        ctx.closePath();
        ctx.fillStyle = ch.fill;
        ctx.fill();
        ctx.strokeStyle = ch.stroke;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });
    } else {
      // Mode Grayscale 256-level
      var maxG = histData.maxGray || 1;
      for (var i = 0; i < 256; i++) {
        var barH = Math.round((histData.gray[i] / maxG) * (plotH - 6));
        if (barH <= 0) continue;
        var bx = i * barW;
        // Warna batang mengikuti gradasi intensitas cokelat-arang hangat
        ctx.fillStyle = i < 128 ? '#3E352F' : '#7A6C60';
        ctx.fillRect(bx, plotH - barH, Math.max(1, barW), barH);
      }
    }

    // Garis dasar sumbu X
    ctx.strokeStyle = '#26211D';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, plotH);
    ctx.lineTo(W, plotH);
    ctx.stroke();

    // Label sumbu 0, 128, 255
    ctx.fillStyle = '#544A42';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('0', 3, H - 4);
    ctx.textAlign = 'center';
    ctx.fillText('128', W / 2, H - 4);
    ctx.textAlign = 'right';
    ctx.fillText('255', W - 3, H - 4);

    // Garis batas merah penanda nilai ambang T (Threshold / Otsu)
    if (typeof thresholdLine === 'number' && !isNaN(thresholdLine)) {
      var tx = Math.max(1, Math.min(W - 1, Math.round((thresholdLine / 255) * W)));
      ctx.strokeStyle = '#D14338';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 2]);
      ctx.beginPath();
      ctx.moveTo(tx, 2);
      ctx.lineTo(tx, plotH);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label T di dekat garis merah
      var label = 'T=' + Math.round(thresholdLine);
      ctx.font = '700 10px "JetBrains Mono", monospace';
      var tw = ctx.measureText(label).width + 8;
      var lx = tx + 4 + tw > W ? tx - tw - 4 : tx + 4;
      ctx.fillStyle = '#D14338';
      ctx.fillRect(lx, 4, tw, 15);
      ctx.fillStyle = '#FFFDF9';
      ctx.textAlign = 'left';
      ctx.fillText(label, lx + 4, 15);
    }
  }

  function toHex2(byte) {
    return ('0' + byte.toString(16).toUpperCase()).slice(-2);
  }

  /**
   * Parser biner BMP 24-bit nyata memakai DataView dari ArrayBuffer.
   */
  function parseBmpHeader(arrayBuffer) {
    if (!arrayBuffer || arrayBuffer.byteLength < 54) {
      return { valid: false, reason: 'Ukuran file kurang dari 54 byte (header BMP minimal).' };
    }

    var view = new DataView(arrayBuffer);
    var b0 = view.getUint8(0x00);
    var b1 = view.getUint8(0x01);
    var signature = String.fromCharCode(b0, b1);

    var fileSize = view.getUint32(0x02, true);
    var dataOffset = view.getUint32(0x0A, true);
    var dibSize = view.getUint32(0x0E, true);
    var width = view.getInt32(0x12, true);
    var rawHeight = view.getInt32(0x16, true);
    var height = Math.abs(rawHeight);
    var planes = view.getUint16(0x1A, true);
    var bpp = view.getUint16(0x1C, true);
    var compression = view.getUint32(0x1E, true);

    var bytesPerRowRaw = Math.ceil((Math.abs(width) * bpp) / 8);
    var rowStride = Math.floor((Math.abs(width) * bpp + 31) / 32) * 4;
    var paddingBytes = Math.max(0, rowStride - bytesPerRowRaw);

    var isBottomUp = rawHeight > 0;
    var offsetBytes = [
      toHex2(view.getUint8(0x0A)),
      toHex2(view.getUint8(0x0B)),
      toHex2(view.getUint8(0x0C)),
      toHex2(view.getUint8(0x0D))
    ].join(' ');

    // Ambil contoh piksel pertama di payload (0x36 / dataOffset) — urutan B-G-R
    var firstPixel = null;
    if (bpp === 24 && arrayBuffer.byteLength >= dataOffset + 3) {
      var pb = view.getUint8(dataOffset);
      var pg = view.getUint8(dataOffset + 1);
      var pr = view.getUint8(dataOffset + 2);
      firstPixel = { b: pb, g: pg, r: pr, hex: '#' + toHex2(pr) + toHex2(pg) + toHex2(pb) };
    }

    // Siapkan cuplikan hex dump 64 byte pertama (header 54 byte + awal payload 0x36)
    var dumpLen = Math.min(arrayBuffer.byteLength, 72);
    var dumpBytes = [];
    for (var i = 0; i < dumpLen; i++) {
      dumpBytes.push(toHex2(view.getUint8(i)));
    }

    return {
      valid: signature === 'BM',
      signature: signature,
      signatureHex: toHex2(b0) + ' ' + toHex2(b1),
      fileSize: fileSize,
      dataOffset: dataOffset,
      dataOffsetHex: '0x' + dataOffset.toString(16).toUpperCase(),
      offsetLittleEndian: offsetBytes,
      dibSize: dibSize,
      width: width,
      height: height,
      rawHeight: rawHeight,
      planes: planes,
      bpp: bpp,
      compression: compression,
      rowStride: rowStride,
      paddingBytes: paddingBytes,
      isBottomUp: isBottomUp,
      firstPixel: firstPixel,
      dumpBytes: dumpBytes
    };
  }

  /**
   * Membangun HTML berwarna untuk cuplikan heksadesimal BMP (highlight BM, 0x0A, dimensi, 0x36).
   */
  function formatBmpHexHtml(info) {
    if (!info || !info.dumpBytes) return '';
    var lines = [];
    var bytes = info.dumpBytes;
    for (var row = 0; row < bytes.length; row += 8) {
      var addr = '0x' + ('0' + row.toString(16).toUpperCase()).slice(-2);
      var cols = [];
      for (var c = 0; c < 8 && row + c < bytes.length; c++) {
        var idx = row + c;
        var h = bytes[idx];
        if (idx === 0 || idx === 1) {
          cols.push('<span class="bmp-byte-bm">' + h + '</span>');
        } else if (idx >= 0x0A && idx <= 0x0D) {
          cols.push('<span class="bmp-byte-off">' + h + '</span>');
        } else if (idx >= 0x12 && idx <= 0x19) {
          cols.push('<span class="bmp-byte-dim">' + h + '</span>');
        } else if (idx >= info.dataOffset && idx < info.dataOffset + 3) {
          cols.push('<span class="bmp-byte-bm">' + h + '</span>');
        } else {
          cols.push(h);
        }
      }
      var tag = '';
      if (row === 0x00) tag = '  // BM';
      if (row === 0x08) tag = '  // 0x0A offset';
      if (row === 0x10) tag = '  // W & H';
      if (row === 0x30) tag = '  // 0x36 BGR';
      lines.push(addr + ': ' + cols.join(' ') + tag);
    }
    return lines.join('\n');
  }

  /**
   * Mendekode ArrayBuffer BMP 24-bit menjadi ImageData secara langsung (tanpa
   * bergantung sepenuhnya pada decoder browser agar akurat & edukatif).
   */
  function decodeBmpToImageData(arrayBuffer) {
    var info = parseBmpHeader(arrayBuffer);
    if (!info.valid || info.bpp !== 24 || info.compression !== 0) {
      return null;
    }

    var view = new DataView(arrayBuffer);
    var W = info.width;
    var H = info.height;
    var stride = info.rowStride;
    var offset = info.dataOffset;

    var imgData = new ImageData(W, H);
    var out = imgData.data;

    for (var y = 0; y < H; y++) {
      var bmpRow = info.isBottomUp ? (H - 1 - y) : y;
      var rowStart = offset + bmpRow * stride;
      for (var x = 0; x < W; x++) {
        var px = rowStart + x * 3;
        if (px + 2 >= arrayBuffer.byteLength) continue;
        // Urutan byte BMP adalah B, G, R -> konversi ke R, G, B, A
        var b = view.getUint8(px);
        var g = view.getUint8(px + 1);
        var r = view.getUint8(px + 2);
        var outIdx = (y * W + x) * 4;
        out[outIdx] = r;
        out[outIdx + 1] = g;
        out[outIdx + 2] = b;
        out[outIdx + 3] = 255;
      }
    }
    return imgData;
  }

  window.PixDex.histogramAndBmp = {
    computeHistogram: computeHistogram,
    drawHistogram: drawHistogram,
    parseBmpHeader: parseBmpHeader,
    formatBmpHexHtml: formatBmpHexHtml,
    decodeBmpToImageData: decodeBmpToImageData
  };
})();
