/* ==========================================================================
   PixDex — segmentation.js
   Modul 11: Segmentasi Citra & Metode Otsu Otomatis
   - Global Thresholding manual (0–255) + Invers Objek Gelap (gray < T)
   - Metode Otsu: maksimalkan sigma_B^2(T) = w0 * w1 * (mu0 - mu1)^2
   - Statistik objek vs latar + klasifikasi sederhana bentuk histogram
     (Bimodal / Unimodal / Multimodal)
   - Preset "Bersihkan Scan Teks": Grayscale BT.601 -> Otsu -> Invers -> Opening -> Closing
   ========================================================================== */
(function () {
  'use strict';
  window.PixDex = window.PixDex || {};

  /**
   * Menghitung histogram grayscale BT.601 256-level dari ImageData.
   */
  function buildGrayHistogram(imgData) {
    var hist = new Uint32Array(256);
    var d = imgData.data;
    for (var i = 0; i < d.length; i += 4) {
      var g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
      if (g > 255) g = 255;
      hist[g] += 1;
    }
    return hist;
  }

  /**
   * Klasifikasi bentuk histogram sederhana dengan penghalusan moving average.
   */
  function classifyHistogramShape(hist) {
    var smooth = new Float32Array(256);
    var radius = 6;
    var maxVal = 0;

    for (var i = 0; i < 256; i++) {
      var sum = 0;
      var cnt = 0;
      for (var k = -radius; k <= radius; k++) {
        var idx = i + k;
        if (idx >= 0 && idx < 256) {
          sum += hist[idx];
          cnt++;
        }
      }
      smooth[i] = sum / cnt;
      if (smooth[i] > maxVal) maxVal = smooth[i];
    }

    if (maxVal === 0) return 'Unimodal';

    // Hitung puncak lokal yang signifikan (> 12% puncak maksimum & berjarak >= 18 level)
    var peaks = [];
    for (var t = 4; t < 252; t++) {
      var v = smooth[t];
      if (v < maxVal * 0.12) continue;
      if (v >= smooth[t - 1] && v >= smooth[t + 1] && v >= smooth[t - 3] && v >= smooth[t + 3]) {
        if (peaks.length === 0 || (t - peaks[peaks.length - 1].idx) >= 18) {
          peaks.push({ idx: t, val: v });
        } else if (v > peaks[peaks.length - 1].val) {
          peaks[peaks.length - 1] = { idx: t, val: v };
        }
      }
    }

    if (peaks.length >= 3) return 'Multimodal';
    if (peaks.length === 2) return 'Bimodal';
    return 'Unimodal';
  }

  /**
   * Menghitung nilai ambang optimal Metode Otsu (loop T = 0..255).
   * Memaksimalkan varians antarkelas:
   *   sigma_B^2(T) = w0 * w1 * (mu0 - mu1)^2
   */
  function computeOtsuThreshold(imgData) {
    var hist = buildGrayHistogram(imgData);
    var total = imgData.width * imgData.height;
    var sumAll = 0;
    for (var i = 0; i < 256; i++) {
      sumAll += i * hist[i];
    }

    var w0Count = 0;
    var sum0 = 0;
    var maxVariance = -1;
    var bestT = 128;

    for (var T = 0; T < 256; T++) {
      w0Count += hist[T];
      if (w0Count === 0) continue;

      var w1Count = total - w0Count;
      if (w1Count === 0) break;

      sum0 += T * hist[T];
      var w0 = w0Count / total;
      var w1 = w1Count / total;
      var mu0 = sum0 / w0Count;
      var mu1 = (sumAll - sum0) / w1Count;

      var betweenVar = w0 * w1 * Math.pow(mu0 - mu1, 2);
      if (betweenVar > maxVariance) {
        maxVariance = betweenVar;
        bestT = T;
      }
    }

    return {
      threshold: bestT,
      maxVariance: maxVariance,
      histShape: classifyHistogramShape(hist),
      histogram: hist
    };
  }

  /**
   * Menghitung statistik objek vs latar berdasarkan threshold T & mode invers.
   */
  function computeThresholdStats(imgData, threshold, invertDarkObject, histShape) {
    var d = imgData.data;
    var total = imgData.width * imgData.height;
    var objCount = 0;
    var bgCount = 0;
    var objSum = 0;
    var bgSum = 0;

    for (var i = 0; i < d.length; i += 4) {
      var gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      var isObj = invertDarkObject ? (gray < threshold) : (gray >= threshold);
      if (isObj) {
        objCount++;
        objSum += gray;
      } else {
        bgCount++;
        bgSum += gray;
      }
    }

    var objPercent = total > 0 ? (objCount / total) * 100 : 0;
    var meanObj = objCount > 0 ? objSum / objCount : 0;
    var meanBg = bgCount > 0 ? bgSum / bgCount : 0;

    return {
      threshold: Math.round(threshold),
      invertDarkObject: Boolean(invertDarkObject),
      objPercent: objPercent,
      meanObj: meanObj,
      meanBg: meanBg,
      meanDiff: Math.abs(meanBg - meanObj),
      histShape: histShape || classifyHistogramShape(buildGrayHistogram(imgData))
    };
  }

  /**
   * Menerapkan segmentasi threshold (manual atau otomatis Otsu).
   */
  function applyThresholding(src, params) {
    var p = params || {};
    var useOtsu = Boolean(p.useOtsu);
    var invertDark = Boolean(p.invertDarkObject);
    var hist = buildGrayHistogram(src);
    var histShape = classifyHistogramShape(hist);
    var T = p.threshold !== undefined ? Number(p.threshold) : 128;

    if (useOtsu) {
      var otsu = computeOtsuThreshold(src);
      T = otsu.threshold;
      histShape = otsu.histShape;
    }

    var out = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
    var d = out.data;

    for (var i = 0; i < d.length; i += 4) {
      var gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      // Jika Invers Objek Gelap aktif: piksel lebih gelap dari T (gray < T) menjadi objek putih (255)
      var isObject = invertDark ? (gray < T) : (gray >= T);
      var val = isObject ? 255 : 0;
      d[i] = val;
      d[i + 1] = val;
      d[i + 2] = val;
    }

    var stats = computeThresholdStats(src, T, invertDark, histShape);
    return {
      imageData: out,
      threshold: T,
      stats: stats
    };
  }

  /**
   * Preset satu klik "Bersihkan Scan Teks":
   * Otomatis menyusun pipeline: Grayscale BT.601 -> Otsu -> Invers (jika latar terang) -> Opening -> Closing.
   */
  function buildCleanTextScanPipeline(imgData) {
    var otsu = computeOtsuThreshold(imgData);
    var statsNormal = computeThresholdStats(imgData, otsu.threshold, false, otsu.histShape);
    // Jika mayoritas piksel lebih terang dari T (> 50%), berarti teks/objek gelap di atas kertas terang
    var shouldInvert = statsNormal.objPercent > 50;

    return [
      {
        type: 'grayscale',
        label: 'Grayscale BT.601',
        module: 'Mod 4',
        summary: 'Luminance standar',
        enabled: true,
        params: { method: 'bt601' }
      },
      {
        type: 'threshold',
        label: shouldInvert ? 'Otsu + Invers Objek Gelap' : 'Otsu Auto Threshold',
        module: 'Mod 11',
        summary: 'T otomatis = ' + otsu.threshold,
        enabled: true,
        params: {
          useOtsu: true,
          threshold: otsu.threshold,
          invertDarkObject: shouldInvert
        }
      },
      {
        type: 'morphology',
        label: 'Opening 3×3',
        module: 'Mod 10',
        summary: 'Bersihkan bintik latar',
        enabled: true,
        params: { operation: 'opening', seSize: 3, seShape: 'square' }
      },
      {
        type: 'morphology',
        label: 'Closing 3×3',
        module: 'Mod 10',
        summary: 'Tutup lubang huruf',
        enabled: true,
        params: { operation: 'closing', seSize: 3, seShape: 'square' }
      }
    ];
  }

  window.PixDex.segmentation = {
    computeOtsuThreshold: computeOtsuThreshold,
    computeThresholdStats: computeThresholdStats,
    classifyHistogramShape: classifyHistogramShape,
    applyThresholding: applyThresholding,
    buildCleanTextScanPipeline: buildCleanTextScanPipeline
  };
})();
