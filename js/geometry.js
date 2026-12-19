/* ==========================================================================
   PixDex — geometry.js
   Modul 7: Transformasi Geometri Citra Digital
   Translasi X/Y, Rotasi (poros Tengah Objek / Origin 0,0), Scale X/Y,
   Mirror Horizontal/Vertikal, serta input langsung Matriks Affine 3x3.
   Seluruh operasi WAJIB dibungkus ctx.save() dan ctx.restore().
   ========================================================================== */
(function () {
  'use strict';
  window.PixDex = window.PixDex || {};

  function imageDataToCanvas(imgData) {
    var c = document.createElement('canvas');
    c.width = imgData.width;
    c.height = imgData.height;
    var ctx = c.getContext('2d');
    ctx.putImageData(imgData, 0, 0);
    return c;
  }

  /**
   * Modul 7: Menerapkan gabungan transformasi geometri (Translasi, Rotasi,
   * Scale, dan Mirror) menggunakan canvas transform terisolasi ctx.save()/restore().
   */
  function applyGeometry(src, params) {
    var p = params || {};
    var W = src.width;
    var H = src.height;
    var tx = Number(p.translateX) || 0;
    var ty = Number(p.translateY) || 0;
    var angleDeg = Number(p.rotateDeg) || 0;
    var pivot = p.pivot === 'origin' ? 'origin' : 'center';
    var sx = p.scaleX !== undefined ? Number(p.scaleX) : 1;
    var sy = p.scaleY !== undefined ? Number(p.scaleY) : 1;
    var mirrorH = Boolean(p.mirrorH);
    var mirrorV = Boolean(p.mirrorV);

    var srcCanvas = imageDataToCanvas(src);
    var dstCanvas = document.createElement('canvas');
    dstCanvas.width = W;
    dstCanvas.height = H;
    var ctx = dstCanvas.getContext('2d');

    // Latar hangat netral di area kosong hasil rotasi/geser
    ctx.fillStyle = '#F5EFE4';
    ctx.fillRect(0, 0, W, H);

    // Poros tengah objek
    var cx = W / 2;
    var cy = H / 2;
    var rad = (angleDeg * Math.PI) / 180;
    var finalScaleX = (mirrorH ? -1 : 1) * sx;
    var finalScaleY = (mirrorV ? -1 : 1) * sy;

    ctx.save();
    if (pivot === 'origin') {
      // Rotasi & skala relatif terhadap titik Origin (0,0) pojok kiri atas
      ctx.translate(tx, ty);
      ctx.rotate(rad);
      ctx.scale(finalScaleX, finalScaleY);
      ctx.drawImage(srcCanvas, 0, 0);
    } else {
      // Translasi ke tengah -> rotasi & skala/mirror -> gambar balik dari (-cx, -cy)
      ctx.translate(cx + tx, cy + ty);
      ctx.rotate(rad);
      ctx.scale(finalScaleX, finalScaleY);
      ctx.drawImage(srcCanvas, -cx, -cy);
    }
    ctx.restore();

    return ctx.getImageData(0, 0, W, H);
  }

  /**
   * Modul 7: Transformasi Matriks Affine 3x3 langsung.
   * [ x' ]   [ a  c  e ] [ x ]
   * [ y' ] = [ b  d  f ] [ y ]
   * [ 1  ]   [ 0  0  1 ] [ 1 ]
   * Menggunakan ctx.setTransform(a, b, c, d, e, f) dalam save()/restore().
   */
  function applyAffine(src, params) {
    var p = params || {};
    var a = p.a !== undefined ? Number(p.a) : 1;
    var b = p.b !== undefined ? Number(p.b) : 0;
    var c = p.c !== undefined ? Number(p.c) : 0;
    var d = p.d !== undefined ? Number(p.d) : 1;
    var e = p.e !== undefined ? Number(p.e) : 0;
    var f = p.f !== undefined ? Number(p.f) : 0;

    var W = src.width;
    var H = src.height;
    var srcCanvas = imageDataToCanvas(src);
    var dstCanvas = document.createElement('canvas');
    dstCanvas.width = W;
    dstCanvas.height = H;
    var ctx = dstCanvas.getContext('2d');

    ctx.fillStyle = '#F5EFE4';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.setTransform(a, b, c, d, e, f);
    ctx.drawImage(srcCanvas, 0, 0);
    ctx.restore();

    return ctx.getImageData(0, 0, W, H);
  }

  window.PixDex.geometry = {
    applyGeometry: applyGeometry,
    applyAffine: applyAffine
  };
})();
