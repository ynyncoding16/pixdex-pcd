/* ==========================================================================
   PixDex — app.js
   Orchestrator UI utama: tab folder, slider sinkron input angka,
   pipeline non-destruktif, Before/After slider, Pixel Inspector,
   Histogram & BMP inspector, Contact Sheet, Panduan Modul, dan scroll-spy.
   ========================================================================== */
(function () {
  'use strict';

  var PD = window.PixDex;
  var state = PD.state;
  var histCtrl = PD.history;
  var samples = PD.samples;
  var colorMod = PD.colorAndPoint;
  var geoMod = PD.geometry;
  var histBmp = PD.histogramAndBmp;
  var filterMod = PD.filtersAndEdges;
  var morphMod = PD.morphology;
  var segMod = PD.segmentation;
  var guideData = PD.modulesGuide;

  var MAX_WORKING_SIDE = 800;

  // Parameter lokal UI agar input form selalu sinkron
  var uiParams = {
    grayMethod: 'bt601',
    binaryT: 128,
    brightness: 0,
    contrast: 0,
    resampleFactor: 4,
    quantizeLevels: 8,

    translateX: 0,
    translateY: 0,
    rotateDeg: 0,
    pivot: 'center',
    scaleX: 1,
    scaleY: 1,
    mirrorH: false,
    mirrorV: false,
    affA: 1, affB: 0, affC: 0, affD: 1, affE: 0, affF: 0,

    convKernel: 'gaussian',
    convStrength: 100,
    convIter: 1,
    edgeOp: 'sobel',
    edgeThreshold: 60,
    edgeBinarize: false,

    morphOp: 'opening',
    seSize: 3,
    seShape: 'square',
    segThreshold: 128,
    invertDark: false
  };

  // Referensi elemen DOM utama
  var els = {};

  function $(id) {
    return document.getElementById(id);
  }

  function cacheElements() {
    els.studioBoard = $('studioBoard');
    els.workbench = $('workbench');
    els.btnFocusMode = $('btnFocusMode');
    els.dropzone = $('dropzone');
    els.fileInput = $('fileInput');
    els.activeControlTitle = $('activeControlTitle');
    els.activeControlPill = $('activeControlPill');
    els.tabControlsContainer = $('tabControlsContainer');
    els.pipelineList = $('pipelineList');
    els.btnClearPipeline = $('btnClearPipeline');

    els.mainCanvas = $('mainCanvas');
    els.beforeCanvas = $('beforeCanvas');
    els.gridOverlayCanvas = $('gridOverlayCanvas');
    els.canvasFrame = $('canvasFrame');
    els.canvasViewport = $('canvasViewport');
    els.beforeLayer = $('beforeLayer');
    els.compareDivider = $('compareDivider');
    els.labelBefore = $('labelBefore');
    els.labelAfter = $('labelAfter');
    els.btnToggleCompare = $('btnToggleCompare');

    els.activeBufferBadge = $('activeBufferBadge');
    els.metaFilename = $('metaFilename');
    els.metaDimensions = $('metaDimensions');
    els.metaLayerCount = $('metaLayerCount');

    els.btnUndo = $('btnUndo');
    els.btnReset = $('btnReset');
    els.chkPixelGrid = $('chkPixelGrid');
    els.btnSaveSnapshot = $('btnSaveSnapshot');
    els.btnDownloadPng = $('btnDownloadPng');
    els.filmstripRow = $('filmstripRow');
    els.snapshotCount = $('snapshotCount');

    els.histogramCanvas = $('histogramCanvas');
    els.inspCoord = $('inspCoord');
    els.inspSwatch = $('inspSwatch');
    els.inspR = $('inspR');
    els.inspG = $('inspG');
    els.inspB = $('inspB');
    els.inspA = $('inspA');
    els.inspGray = $('inspGray');
    els.inspIndex = $('inspIndex');

    els.activeFormulaTitle = $('activeFormulaTitle');
    els.activeMatrixPreview = $('activeMatrixPreview');
    els.activeFormulaText = $('activeFormulaText');

    els.otsuStatsPanel = $('otsuStatsPanel');
    els.otsuStatsGrid = $('otsuStatsGrid');
    els.bmpInspectorPanel = $('bmpInspectorPanel');
    els.bmpInspectorContent = $('bmpInspectorContent');

    els.guideFilters = $('guideFilters');
    els.guideGrid = $('guideGrid');
    els.toastContainer = $('toastContainer');
  }

  /* ------------------------------------------------------------------------
     Utilitas Toast & Escape HTML
     ------------------------------------------------------------------------ */
  function showToast(message, variant) {
    if (!els.toastContainer) return;
    var el = document.createElement('div');
    el.className = 'toast' + (variant ? ' toast--' + variant : '');
    el.textContent = message;
    els.toastContainer.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2600);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ------------------------------------------------------------------------
     Hero Polaroid Mini Live Canvas
     ------------------------------------------------------------------------ */
  function renderHeroPolaroids() {
    var miniOrig = samples.createColorIllustration(240, 180);
    var cOrig = $('heroCanvasOrig');
    var cSobel = $('heroCanvasSobel');
    var cOtsu = $('heroCanvasOtsu');

    if (cOrig) {
      cOrig.width = miniOrig.width;
      cOrig.height = miniOrig.height;
      cOrig.getContext('2d').putImageData(miniOrig, 0, 0);
    }
    if (cSobel) {
      var sobelImg = filterMod.applyEdgeDetection(miniOrig, { operator: 'sobel', threshold: 60, binarize: false });
      cSobel.width = sobelImg.width;
      cSobel.height = sobelImg.height;
      cSobel.getContext('2d').putImageData(sobelImg, 0, 0);
    }
    if (cOtsu) {
      var miniScan = samples.createNoisyTextScan(240, 180);
      var otsuRes = segMod.applyThresholding(miniScan, { useOtsu: true, invertDarkObject: true });
      cOtsu.width = otsuRes.imageData.width;
      cOtsu.height = otsuRes.imageData.height;
      cOtsu.getContext('2d').putImageData(otsuRes.imageData, 0, 0);
    }

    document.querySelectorAll('[data-hero-demo]').forEach(function (card) {
      function go() {
        var demo = card.getAttribute('data-hero-demo');
        scrollToStudio();
        if (demo === 'orig') {
          loadSample('color', true);
        } else if (demo === 'sobel') {
          loadSample('color', true);
          switchTab('filter');
          histCtrl.addLayer({
            type: 'edge',
            label: 'Deteksi Tepi Sobel',
            module: 'Mod 9',
            summary: 'M = hypot(Gx, Gy)',
            params: { operator: 'sobel', threshold: 60, binarize: false }
          });
          setFormulaForEdge('sobel', false);
          renderAll();
        } else if (demo === 'otsu') {
          loadSample('scan', true);
          switchTab('morph');
          applyCleanScanPreset();
        }
      }
      card.addEventListener('click', go);
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go();
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Pemuatan Gambar Sampel & File Upload (JPG / PNG / BMP)
     ------------------------------------------------------------------------ */
  function setOriginalImage(imgData, filename, sampleId, bmpBuffer, bmpInfo) {
    state.originalImageData = PD.utils.cloneImageData(imgData);
    state.processedImageData = PD.utils.cloneImageData(imgData);
    state.originalWidth = imgData.width;
    state.originalHeight = imgData.height;
    state.activeFileName = filename || 'citra.png';
    state.activeSampleId = sampleId || 'upload';
    state.bmpArrayBuffer = bmpBuffer || null;
    state.bmpInfo = bmpInfo || null;
    state.pipeline = [];
    state.lastOtsuStats = null;
    state.lastThresholdLine = null;
    histCtrl.reset();

    // Update ukuran kanvas kerja
    els.mainCanvas.width = imgData.width;
    els.mainCanvas.height = imgData.height;
    els.beforeCanvas.width = imgData.width;
    els.beforeCanvas.height = imgData.height;
    els.beforeCanvas.getContext('2d').putImageData(imgData, 0, 0);

    // Atur zoom nyaman otomatis untuk gambar BMP mini (32x32)
    if (imgData.width <= 64 && imgData.height <= 64) {
      state.zoomMode = '800';
      state.showGrid = true;
      els.chkPixelGrid.checked = true;
    } else if (state.zoomMode === '800') {
      state.zoomMode = 'fit';
      state.showGrid = false;
      els.chkPixelGrid.checked = false;
    }

    syncSampleButtonHighlight();
    syncZoomButtons();
    renderBmpInspector();
    resetFormulaToDefault();
    renderAll();
  }

  function loadSample(id, silent) {
    if (id === 'scan') {
      var scanImg = samples.createNoisyTextScan(560, 400);
      setOriginalImage(scanImg, 'scan-teks-berbintik.png', 'scan', null, null);
      if (!silent) showToast('Sampel "Scan Teks Berbintik" siap diuji dengan Otsu & Morfologi.', 'sky');
    } else if (id === 'bmp') {
      var bmpObj = samples.createAuthenticBmp24Bit(32);
      var parsed = histBmp.parseBmpHeader(bmpObj.arrayBuffer);
      var decoded = histBmp.decodeBmpToImageData(bmpObj.arrayBuffer);
      setOriginalImage(decoded, bmpObj.filename, 'bmp', bmpObj.arrayBuffer, parsed);
      if (!silent) showToast('File BMP 24-bit asli (32×32) dimuat & dibedah di panel kanan.', 'butter');
    } else {
      var colImg = samples.createColorIllustration(560, 400);
      setOriginalImage(colImg, 'ilustrasi-warna.png', 'color', null, null);
      if (!silent) showToast('Sampel "Ilustrasi Warna" dimuat.', 'sage');
    }
  }

  function handleUploadedFile(file) {
    if (!file) return;
    var name = file.name || 'gambar-unggah';
    var isBmp = /\.bmp$/i.test(name) || file.type === 'image/bmp';

    if (isBmp) {
      var readerBmp = new FileReader();
      readerBmp.onload = function (ev) {
        var ab = ev.target.result;
        var parsed = histBmp.parseBmpHeader(ab);
        var decoded = parsed.valid && parsed.bpp === 24 && parsed.compression === 0
          ? histBmp.decodeBmpToImageData(ab)
          : null;

        if (decoded) {
          // Skala proporsional bila BMP sangat besar (> 800px) agar UI tetap cepat
          var resized = downscaleIfNeeded(decoded, MAX_WORKING_SIDE);
          setOriginalImage(resized, name, 'upload-bmp', ab, parsed);
          showToast('File BMP "' + name + '" berhasil diparsing (' + parsed.width + '×' + parsed.height + ').', 'butter');
        } else {
          // Fallback browser decoder jika bukan 24-bit uncompressed, namun tetap tampilkan info header
          loadViaImageElement(file, name, ab, parsed);
        }
      };
      readerBmp.readAsArrayBuffer(file);
    } else {
      loadViaImageElement(file, name, null, null);
    }
  }

  function downscaleIfNeeded(imgData, maxSide) {
    var W = imgData.width;
    var H = imgData.height;
    if (W <= maxSide && H <= maxSide) return imgData;
    var scale = maxSide / Math.max(W, H);
    var nW = Math.round(W * scale);
    var nH = Math.round(H * scale);

    var srcC = document.createElement('canvas');
    srcC.width = W;
    srcC.height = H;
    srcC.getContext('2d').putImageData(imgData, 0, 0);

    var dstC = document.createElement('canvas');
    dstC.width = nW;
    dstC.height = nH;
    dstC.getContext('2d').drawImage(srcC, 0, 0, nW, nH);
    return dstC.getContext('2d').getImageData(0, 0, nW, nH);
  }

  function loadViaImageElement(file, name, bmpBuffer, bmpInfo) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      var W = img.naturalWidth || img.width;
      var H = img.naturalHeight || img.height;
      var scale = Math.max(W, H) > MAX_WORKING_SIDE ? MAX_WORKING_SIDE / Math.max(W, H) : 1;
      var nW = Math.max(1, Math.round(W * scale));
      var nH = Math.max(1, Math.round(H * scale));

      var tmp = document.createElement('canvas');
      tmp.width = nW;
      tmp.height = nH;
      var ctx = tmp.getContext('2d');
      ctx.drawImage(img, 0, 0, nW, nH);
      var imgData = ctx.getImageData(0, 0, nW, nH);
      URL.revokeObjectURL(url);

      setOriginalImage(imgData, name, 'upload', bmpBuffer, bmpInfo);
      showToast('Gambar "' + name + '" dimuat (' + nW + '×' + nH + ' px).', 'sage');
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      showToast('Gagal membaca file gambar. Gunakan JPG, PNG, atau BMP valid.', 'peach');
    };
    img.src = url;
  }

  /* ------------------------------------------------------------------------
     Eksekusi Pipeline Non-Destruktif
     ------------------------------------------------------------------------ */
  function runPipeline() {
    if (!state.originalImageData) return;

    var buf = PD.utils.cloneImageData(state.originalImageData);
    var otsuStats = null;
    var thresholdLine = null;

    state.pipeline.forEach(function (layer) {
      if (!layer.enabled) return;
      var p = layer.params || {};

      switch (layer.type) {
        case 'grayscale':
          buf = colorMod.applyGrayscale(buf, p.method);
          break;
        case 'binary':
          buf = colorMod.applyManualBinary(buf, p.threshold);
          thresholdLine = Number(p.threshold);
          break;
        case 'brightness':
          buf = colorMod.applyBrightness(buf, p.beta);
          break;
        case 'contrast':
          buf = colorMod.applyContrast(buf, p.contrast);
          break;
        case 'negative':
          buf = colorMod.applyNegative(buf);
          break;
        case 'resample':
          buf = colorMod.applyResampling(buf, p.factor);
          break;
        case 'quantize':
          buf = colorMod.applyQuantization(buf, p.levels);
          break;
        case 'geometry':
          buf = geoMod.applyGeometry(buf, p);
          break;
        case 'affine':
          buf = geoMod.applyAffine(buf, p);
          break;
        case 'convolution':
          buf = filterMod.applyConvolution(buf, p);
          break;
        case 'edge':
          buf = filterMod.applyEdgeDetection(buf, p);
          break;
        case 'morphology': {
          var mRes = morphMod.applyMorphology(buf, p);
          buf = mRes.imageData;
          break;
        }
        case 'threshold': {
          var sRes = segMod.applyThresholding(buf, p);
          buf = sRes.imageData;
          otsuStats = sRes.stats;
          thresholdLine = sRes.threshold;
          break;
        }
      }
    });

    state.processedImageData = buf;
    state.lastOtsuStats = otsuStats;
    state.lastThresholdLine = thresholdLine;
  }

  function renderAll() {
    runPipeline();
    if (!state.processedImageData) return;

    // Gambar hasil akhir ke kanvas utama
    els.mainCanvas.getContext('2d').putImageData(state.processedImageData, 0, 0);

    // Update metadata & toolbar
    var W = state.originalWidth;
    var H = state.originalHeight;
    var enabledCount = state.pipeline.filter(function (l) { return l.enabled; }).length;
    els.activeBufferBadge.textContent = 'Buffer: ' + W + ' × ' + H + ' px';
    els.metaFilename.textContent = state.activeFileName;
    els.metaDimensions.textContent = W + ' × ' + H + ' px';
    els.metaLayerCount.textContent = enabledCount + ' / ' + state.pipeline.length + ' Efek Aktif';
    els.btnUndo.disabled = !histCtrl.canUndo();

    applyCanvasZoomAndGrid();
    updateCompareVisual();
    renderPipelineList();
    renderHistogramPanel();
    renderFormulaCard();
    renderOtsuStatsPanel();
    renderFilmstrip();
  }

  /* ------------------------------------------------------------------------
     Zoom & Pixel Grid Overlay
     ------------------------------------------------------------------------ */
  function applyCanvasZoomAndGrid() {
    var W = state.originalWidth;
    var H = state.originalHeight;
    if (!W || !H) return;

    var dispW = W;
    var dispH = H;
    var isPixelated = false;

    if (state.zoomMode === 'fit') {
      var vpW = Math.max(240, els.canvasViewport.clientWidth - 44);
      var vpH = Math.max(240, els.canvasViewport.clientHeight - 44);
      var fitScale = Math.min(1, vpW / W, vpH / H);
      if (W <= 64 && H <= 64) {
        fitScale = Math.min(10, Math.floor(Math.min(vpW / W, vpH / H)));
        isPixelated = true;
      }
      dispW = Math.round(W * fitScale);
      dispH = Math.round(H * fitScale);
    } else {
      var pct = Number(state.zoomMode) || 100;
      var mult = pct / 100;
      dispW = Math.round(W * mult);
      dispH = Math.round(H * mult);
      isPixelated = pct >= 200 || W <= 64;
    }

    els.mainCanvas.style.width = dispW + 'px';
    els.mainCanvas.style.height = dispH + 'px';
    els.beforeCanvas.style.width = dispW + 'px';
    els.beforeCanvas.style.height = dispH + 'px';
    els.canvasFrame.style.width = dispW + 'px';
    els.canvasFrame.style.height = dispH + 'px';
    els.canvasFrame.classList.toggle('is-pixelated', isPixelated);

    // Grid piksel hanya digambar saat checkbox aktif & setiap piksel cukup lebar (>= 4px)
    var pxStepX = dispW / W;
    var pxStepY = dispH / H;
    var showGrid = state.showGrid && pxStepX >= 3;
    els.gridOverlayCanvas.classList.toggle('is-visible', showGrid);
    if (showGrid) {
      els.gridOverlayCanvas.width = dispW;
      els.gridOverlayCanvas.height = dispH;
      els.gridOverlayCanvas.style.width = dispW + 'px';
      els.gridOverlayCanvas.style.height = dispH + 'px';
      var gctx = els.gridOverlayCanvas.getContext('2d');
      gctx.clearRect(0, 0, dispW, dispH);
      gctx.strokeStyle = 'rgba(38, 33, 29, 0.25)';
      gctx.lineWidth = 1;
      gctx.beginPath();
      for (var x = 1; x < W; x++) {
        var gx = Math.round(x * pxStepX) + 0.5;
        gctx.moveTo(gx, 0);
        gctx.lineTo(gx, dispH);
      }
      for (var y = 1; y < H; y++) {
        var gy = Math.round(y * pxStepY) + 0.5;
        gctx.moveTo(0, gy);
        gctx.lineTo(dispW, gy);
      }
      gctx.stroke();
    }
  }

  function syncZoomButtons() {
    document.querySelectorAll('[data-zoom]').forEach(function (btn) {
      var z = btn.getAttribute('data-zoom');
      btn.classList.toggle('is-active', z === state.zoomMode || (state.zoomMode === '800' && z === '200'));
    });
  }

  /* ------------------------------------------------------------------------
     Before / After Interactive Split Slider
     ------------------------------------------------------------------------ */
  function updateCompareVisual() {
    var active = state.compareEnabled;
    els.btnToggleCompare.classList.toggle('is-active', active);
    els.btnToggleCompare.setAttribute('aria-pressed', active ? 'true' : 'false');
    els.compareDivider.classList.toggle('is-visible', active);
    els.labelBefore.classList.toggle('is-visible', active);
    els.labelAfter.classList.toggle('is-visible', active);

    if (active) {
      var pct = Math.max(0, Math.min(100, state.comparePos * 100));
      els.beforeLayer.style.width = pct + '%';
      els.compareDivider.style.left = pct + '%';
      els.compareDivider.setAttribute('aria-valuenow', Math.round(pct));
    } else {
      els.beforeLayer.style.width = '0%';
    }
  }

  function bindCompareDrag() {
    var dragging = false;

    function updateFromClientX(clientX) {
      var rect = els.canvasFrame.getBoundingClientRect();
      if (!rect.width) return;
      state.comparePos = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      updateCompareVisual();
    }

    els.compareDivider.addEventListener('pointerdown', function (e) {
      dragging = true;
      els.compareDivider.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    els.compareDivider.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      updateFromClientX(e.clientX);
    });
    els.compareDivider.addEventListener('pointerup', function () {
      dragging = false;
    });
    els.compareDivider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') {
        state.comparePos = Math.max(0, state.comparePos - 0.05);
        updateCompareVisual();
      } else if (e.key === 'ArrowRight') {
        state.comparePos = Math.min(1, state.comparePos + 0.05);
        updateCompareVisual();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Pixel Inspector Real-Time
     ------------------------------------------------------------------------ */
  function bindPixelInspector() {
    els.canvasFrame.addEventListener('pointermove', function (e) {
      if (!state.processedImageData) return;
      var rect = els.mainCanvas.getBoundingClientRect();
      var W = state.originalWidth;
      var H = state.originalHeight;
      var x = Math.floor(((e.clientX - rect.left) / rect.width) * W);
      var y = Math.floor(((e.clientY - rect.top) / rect.height) * H);

      if (x < 0 || y < 0 || x >= W || y >= H) return;

      var idx = (y * W + x) * 4;
      var d = state.processedImageData.data;
      var r = d[idx];
      var g = d[idx + 1];
      var b = d[idx + 2];
      var a = d[idx + 3];
      var gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);

      els.inspCoord.textContent = '(' + x + ', ' + y + ')';
      els.inspSwatch.style.backgroundColor = 'rgb(' + r + ',' + g + ',' + b + ')';
      els.inspR.textContent = r;
      els.inspG.textContent = g;
      els.inspB.textContent = b;
      els.inspA.textContent = a;
      els.inspGray.textContent = gray;
      els.inspIndex.textContent = 'indeks = (' + y + ' × ' + W + ' + ' + x + ') × 4 = ' + idx;
    });
  }

  /* ------------------------------------------------------------------------
     Panel Kanan: Histogram, Matriks/Rumus, Otsu Stats, BMP Header
     ------------------------------------------------------------------------ */
  function renderHistogramPanel() {
    var hData = histBmp.computeHistogram(state.processedImageData);
    histBmp.drawHistogram(els.histogramCanvas, hData, state.histogramMode, state.lastThresholdLine);
  }

  function resetFormulaToDefault() {
    state.activeFormula = {
      title: 'Buffer Piksel RGBA (Modul 2 & 3)',
      formula: 'indeks = (y * W + x) * 4  ->  [R, G, B, A]\nKoordinat (0, 0) berada di pojok kiri atas.',
      matrix: null,
      matrixCols: 3
    };
  }

  function setFormulaForConv(type) {
    var def = filterMod.CONV_KERNELS[type] || filterMod.CONV_KERNELS.gaussian;
    state.activeFormula = {
      title: 'Kernel ' + def.name + ' (Modul 8)',
      formula: def.formula + (def.divisor > 1 ? '\nPembagi: / ' + def.divisor : ''),
      matrix: def.kernel,
      matrixCols: 3,
      highlightCenter: true
    };
  }

  function setFormulaForEdge(op, binarize) {
    var meta = filterMod.EDGE_META[op] || filterMod.EDGE_META.sobel;
    state.activeFormula = {
      title: 'Operator ' + meta.name + ' (Modul 9)',
      formula: meta.formula + (binarize ? '\nOutput: Binerisasi tepi' : '\nOutput: Gradien abu-abu murni'),
      matrix: meta.gx,
      matrixCols: meta.cols,
      matrixSubLabel: meta.gy ? 'Matriks Gx:' : 'Matriks Laplacian:',
      highlightCenter: true
    };
  }

  function setFormulaForSE(op, size, shape) {
    var se = morphMod.buildStructuringElement(size, shape);
    state.activeFormula = {
      title: morphMod.OP_LABELS[op] + ' — SE ' + se.size + '×' + se.size + ' (Modul 10)',
      formula: (op === 'erosion'
        ? 'Erosi (AND): 1 jika semua piksel aktif SE bernilai 1'
        : op === 'dilation'
        ? 'Dilasi (OR): 1 jika minimal satu piksel aktif SE bernilai 1'
        : op === 'opening'
        ? 'Opening: A ∘ B = (A ⊖ B) ⊕ B (hapus bintik putih)'
        : 'Closing: A • B = (A ⊕ B) ⊖ B (tutup lubang hitam)'),
      matrix: se.grid,
      matrixCols: se.size,
      isSE: true
    };
  }

  function renderFormulaCard() {
    var f = state.activeFormula;
    els.activeFormulaTitle.textContent = f.title;
    els.activeFormulaText.textContent = f.formula;
    els.activeMatrixPreview.innerHTML = '';

    if (f.matrix && f.matrix.length) {
      if (f.matrixSubLabel) {
        var sub = document.createElement('div');
        sub.style.cssText = 'font-size:0.7rem;font-weight:700;color:var(--ink-soft);margin-bottom:3px;';
        sub.textContent = f.matrixSubLabel;
        els.activeMatrixPreview.appendChild(sub);
      }
      var grid = document.createElement('div');
      grid.className = 'matrix-grid';
      var cols = f.matrixCols || 3;
      grid.style.gridTemplateColumns = 'repeat(' + cols + ', ' + (cols >= 7 ? '22px' : '32px') + ')';
      var mid = Math.floor(f.matrix.length / 2);

      f.matrix.forEach(function (val, idx) {
        var cell = document.createElement('div');
        cell.className = 'matrix-cell';
        if (cols >= 7) {
          cell.style.minWidth = '22px';
          cell.style.height = '20px';
          cell.style.fontSize = '0.62rem';
        }
        if (f.isSE) {
          cell.classList.add(val ? 'matrix-cell--on' : 'matrix-cell--off');
          if (idx === mid) cell.classList.add('matrix-cell--center');
          cell.textContent = val ? '1' : '0';
        } else {
          if (val < 0) cell.classList.add('matrix-cell--neg');
          if (f.highlightCenter && cols === 3 && idx === mid) cell.classList.add('matrix-cell--center');
          cell.textContent = val;
        }
        grid.appendChild(cell);
      });
      els.activeMatrixPreview.appendChild(grid);
    }
  }

  function renderOtsuStatsPanel() {
    var st = state.lastOtsuStats;
    if (!st) {
      els.otsuStatsPanel.style.display = 'none';
      return;
    }
    els.otsuStatsPanel.style.display = 'block';
    els.otsuStatsGrid.innerHTML =
      '<div class="stat-tile"><div class="stat-tile__label">Ambang T</div><div class="stat-tile__val">' + st.threshold + '</div></div>' +
      '<div class="stat-tile"><div class="stat-tile__label">Piksel Objek</div><div class="stat-tile__val">' + st.objPercent.toFixed(1) + '%</div></div>' +
      '<div class="stat-tile"><div class="stat-tile__label">μ Objek / Latar</div><div class="stat-tile__val">' + Math.round(st.meanObj) + ' / ' + Math.round(st.meanBg) + '</div></div>' +
      '<div class="stat-tile"><div class="stat-tile__label">Selisih &amp; Bentuk</div><div class="stat-tile__val">' + Math.round(st.meanDiff) + ' • ' + st.histShape + '</div></div>';
  }

  function renderBmpInspector() {
    var info = state.bmpInfo;
    if (!info) {
      els.bmpInspectorPanel.style.display = 'none';
      return;
    }
    els.bmpInspectorPanel.style.display = 'block';
    var firstPx = info.firstPixel
      ? '<span style="display:inline-block;width:10px;height:10px;border:1px solid #26211D;vertical-align:middle;background:' + info.firstPixel.hex + ';"></span> ' +
        'B:' + info.firstPixel.b + ' G:' + info.firstPixel.g + ' R:' + info.firstPixel.r
      : '—';

    els.bmpInspectorContent.innerHTML =
      '<div class="bmp-meta-grid">' +
        '<div class="bmp-kv"><strong>Sig:</strong> ' + escapeHtml(info.signature) + ' (' + info.signatureHex + ')</div>' +
        '<div class="bmp-kv"><strong>Offset 0x0A:</strong> ' + info.dataOffset + ' (' + info.dataOffsetHex + ')</div>' +
        '<div class="bmp-kv"><strong>LE Offset:</strong> ' + info.offsetLittleEndian + '</div>' +
        '<div class="bmp-kv"><strong>Dimensi:</strong> ' + info.width + '×' + info.height + '</div>' +
        '<div class="bmp-kv"><strong>Bit Depth:</strong> ' + info.bpp + '-bit</div>' +
        '<div class="bmp-kv"><strong>Padding:</strong> ' + info.paddingBytes + ' B/baris</div>' +
        '<div class="bmp-kv" style="grid-column:1/-1;"><strong>Payload 0x36:</strong> ' + (info.isBottomUp ? 'Bottom-Up' : 'Top-Down') + ', urutan byte <strong>B-G-R</strong></div>' +
        '<div class="bmp-kv" style="grid-column:1/-1;"><strong>Piksel Awal:</strong> ' + firstPx + '</div>' +
      '</div>' +
      '<div class="bmp-hex">' + histBmp.formatBmpHexHtml(info) + '</div>';
  }

  /* ------------------------------------------------------------------------
     Widget Tumpukan Efek (Pipeline)
     ------------------------------------------------------------------------ */
  function renderPipelineList() {
    var list = state.pipeline;
    if (!list.length) {
      els.pipelineList.innerHTML = '<div class="pipeline-empty">Belum ada efek aktif. Citra menampilkan buffer asli.</div>';
      return;
    }

    els.pipelineList.innerHTML = list.map(function (layer, idx) {
      return (
        '<div class="pipeline-item' + (layer.enabled ? '' : ' is-disabled') + '">' +
          '<div class="pipeline-item__info">' +
            '<div class="pipeline-item__name">' + (idx + 1) + '. ' + escapeHtml(layer.label) + '</div>' +
            '<div class="pipeline-item__meta">' + escapeHtml(layer.module) + (layer.summary ? ' • ' + escapeHtml(layer.summary) : '') + '</div>' +
          '</div>' +
          '<div class="pipeline-item__actions">' +
            '<button type="button" class="icon-chip" data-pipe-act="toggle" data-id="' + layer.id + '" title="' + (layer.enabled ? 'Sembunyikan' : 'Tampilkan') + '">' + (layer.enabled ? '◉' : '○') + '</button>' +
            '<button type="button" class="icon-chip" data-pipe-act="up" data-id="' + layer.id + '" title="Geser naik"' + (idx === 0 ? ' disabled' : '') + '>↑</button>' +
            '<button type="button" class="icon-chip" data-pipe-act="down" data-id="' + layer.id + '" title="Geser turun"' + (idx === list.length - 1 ? ' disabled' : '') + '>↓</button>' +
            '<button type="button" class="icon-chip icon-chip--danger" data-pipe-act="del" data-id="' + layer.id + '" title="Hapus efek">×</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  /* ------------------------------------------------------------------------
     Contact Sheet / Filmstrip Snapshot
     ------------------------------------------------------------------------ */
  function renderFilmstrip() {
    var snaps = state.snapshots;
    els.snapshotCount.textContent = snaps.length + ' / 10';
    if (!snaps.length) {
      els.filmstripRow.innerHTML = '<span class="filmstrip-empty">Klik "Simpan Snapshot" untuk menyimpan variasi hasil dan membandingkannya cepat.</span>';
      return;
    }

    els.filmstripRow.innerHTML = snaps.map(function (s) {
      return (
        '<div class="film-frame" data-snap-restore="' + s.id + '" title="Klik untuk memuat ulang pipeline snapshot ini">' +
          '<img src="' + s.dataUrl + '" alt="' + escapeHtml(s.label) + '" />' +
          '<div class="film-frame__label">' + escapeHtml(s.label) + '</div>' +
          '<button type="button" class="film-frame__del" data-snap-del="' + s.id + '" title="Hapus snapshot">×</button>' +
        '</div>'
      );
    }).join('');
  }

  /* ------------------------------------------------------------------------
     Helper Slider Sinkron Dua Arah dengan Input Angka
     ------------------------------------------------------------------------ */
  function syncPair(rangeId, numId, onChange) {
    var rangeEl = $(rangeId);
    var numEl = $(numId);
    if (!rangeEl || !numEl) return;

    rangeEl.addEventListener('input', function () {
      numEl.value = rangeEl.value;
      onChange(Number(rangeEl.value));
    });
    numEl.addEventListener('input', function () {
      var v = Number(numEl.value);
      if (isNaN(v)) return;
      var min = Number(rangeEl.min);
      var max = Number(rangeEl.max);
      if (v < min) v = min;
      if (v > max) v = max;
      rangeEl.value = v;
      onChange(v);
    });
  }

  /* ------------------------------------------------------------------------
     Render Kontrol Tab Folder (01 Dasar & Warna, 02 Geometri, 03 Filter & Tepi, 04 Morfologi & Otsu)
     ------------------------------------------------------------------------ */
  function switchTab(tabId) {
    state.activeTab = tabId;
    els.studioBoard.setAttribute('data-active-tab', tabId);

    document.querySelectorAll('.folder-tab').forEach(function (t) {
      var active = t.getAttribute('data-tab') === tabId;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (tabId === 'color') {
      els.activeControlTitle.textContent = '🎛 Dasar & Warna';
      els.activeControlPill.textContent = 'Mod 4–5';
      renderTabColor();
    } else if (tabId === 'geometry') {
      els.activeControlTitle.textContent = '📐 Geometri';
      els.activeControlPill.textContent = 'Mod 7';
      renderTabGeometry();
    } else if (tabId === 'filter') {
      els.activeControlTitle.textContent = '✨ Filter & Tepi';
      els.activeControlPill.textContent = 'Mod 8–9';
      renderTabFilter();
    } else {
      els.activeControlTitle.textContent = '🧩 Morfologi & Otsu';
      els.activeControlPill.textContent = 'Mod 10–11';
      renderTabMorph();
    }
  }

  function renderTabColor() {
    els.tabControlsContainer.innerHTML =
      '<div class="control-group">' +
        '<div class="control-group__header"><h4 class="control-group__title">Konversi Grayscale</h4><span class="module-pill">Mod 4</span></div>' +
        '<select id="selGrayMethod" class="select-input">' +
          '<option value="bt601"' + (uiParams.grayMethod === 'bt601' ? ' selected' : '') + '>Luminance ITU-R BT.601 (Default)</option>' +
          '<option value="average"' + (uiParams.grayMethod === 'average' ? ' selected' : '') + '>Average (R+G+B)/3</option>' +
          '<option value="rec709"' + (uiParams.grayMethod === 'rec709' ? ' selected' : '') + '>Luminance Rec. 709</option>' +
          '<option value="desaturation"' + (uiParams.grayMethod === 'desaturation' ? ' selected' : '') + '>Desaturation (max+min)/2</option>' +
        '</select>' +
        '<button type="button" class="btn btn--sage btn--sm btn--block" id="btnApplyGray">Terapkan Grayscale</button>' +
      '</div>' +

      '<div class="control-group">' +
        '<div class="control-group__header"><h4 class="control-group__title">Biner Manual</h4><span class="module-pill">Mod 4</span></div>' +
        '<label class="control-label"><span>Ambang Threshold (0–255)</span></label>' +
        '<div class="slider-row"><input type="range" id="rngBinT" min="0" max="255" value="' + uiParams.binaryT + '"/><input type="number" id="numBinT" class="num-input" min="0" max="255" value="' + uiParams.binaryT + '"/></div>' +
        '<button type="button" class="btn btn--sm btn--block" id="btnApplyBin">Kunci Biner Manual</button>' +
      '</div>' +

      '<div class="control-group">' +
        '<div class="control-group__header"><h4 class="control-group__title">Operasi Titik</h4><span class="module-pill">Mod 5</span></div>' +
        '<label class="control-label"><span>Brightness (β)</span></label>' +
        '<div class="slider-row"><input type="range" id="rngBright" min="-100" max="100" value="' + uiParams.brightness + '"/><input type="number" id="numBright" class="num-input" min="-100" max="100" value="' + uiParams.brightness + '"/></div>' +
        '<label class="control-label"><span>Contrast</span></label>' +
        '<div class="slider-row"><input type="range" id="rngContrast" min="-100" max="100" value="' + uiParams.contrast + '"/><input type="number" id="numContrast" class="num-input" min="-100" max="100" value="' + uiParams.contrast + '"/></div>' +
        '<button type="button" class="btn btn--butter btn--sm btn--block" id="btnApplyNeg">Invers / Negatif (255 − P)</button>' +
      '</div>' +

      '<div class="control-group">' +
        '<div class="control-group__header"><h4 class="control-group__title">Sampling &amp; Kuantisasi</h4><span class="module-pill">Silabus</span></div>' +
        '<label class="control-label"><span>Resampling Blok (1×–16×)</span></label>' +
        '<div class="slider-row"><input type="range" id="rngResample" min="1" max="16" value="' + uiParams.resampleFactor + '"/><input type="number" id="numResample" class="num-input" min="1" max="16" value="' + uiParams.resampleFactor + '"/></div>' +
        '<label class="control-label"><span>Kuantisasi Level Warna</span></label>' +
        '<div class="seg-group" id="quantizeGroup">' +
          [2, 4, 8, 16, 32, 256].map(function (lv) {
            return '<button type="button" class="seg-btn' + (uiParams.quantizeLevels === lv ? ' is-active' : '') + '" data-q="' + lv + '">' + lv + '</button>';
          }).join('') +
        '</div>' +
      '</div>';

    $('selGrayMethod').addEventListener('change', function (e) {
      uiParams.grayMethod = e.target.value;
    });
    $('btnApplyGray').addEventListener('click', function () {
      var m = uiParams.grayMethod;
      histCtrl.addLayer({
        type: 'grayscale',
        label: 'Grayscale ' + colorMod.GRAY_LABELS[m],
        module: 'Mod 4',
        summary: m,
        params: { method: m }
      });
      state.activeFormula = {
        title: 'Grayscale ' + colorMod.GRAY_LABELS[m] + ' (Modul 4)',
        formula: m === 'bt601'
          ? 'Y = 0.299·R + 0.587·G + 0.114·B'
          : m === 'rec709'
          ? 'Y = 0.2126·R + 0.7152·G + 0.0722·B'
          : m === 'average'
          ? 'Y = (R + G + B) / 3'
          : 'Y = (max(R,G,B) + min(R,G,B)) / 2',
        matrix: null
      };
      renderAll();
    });

    syncPair('rngBinT', 'numBinT', function (v) {
      uiParams.binaryT = v;
      histCtrl.upsertLiveLayer({
        type: 'binary',
        label: 'Biner Manual T=' + v,
        module: 'Mod 4',
        summary: 'BT.601 >= ' + v,
        params: { threshold: v }
      }, false);
      state.activeFormula = {
        title: 'Binerisasi Manual (Modul 4)',
        formula: 'if (0.299R + 0.587G + 0.114B) >= ' + v + ' -> 255\nelse -> 0',
        matrix: null
      };
      renderAll();
    });

    $('btnApplyBin').addEventListener('click', function () {
      histCtrl.addLayer({
        type: 'binary',
        label: 'Biner Manual T=' + uiParams.binaryT,
        module: 'Mod 4',
        summary: 'BT.601 >= ' + uiParams.binaryT,
        params: { threshold: uiParams.binaryT }
      });
      renderAll();
    });

    syncPair('rngBright', 'numBright', function (v) {
      uiParams.brightness = v;
      histCtrl.upsertLiveLayer({
        type: 'brightness',
        label: 'Brightness ' + (v >= 0 ? '+' : '') + v,
        module: 'Mod 5',
        summary: 'β = ' + v,
        params: { beta: v }
      }, false);
      state.activeFormula = {
        title: 'Brightness (Modul 5)',
        formula: 'P\' = clamp(P + (' + v + '), 0, 255)',
        matrix: null
      };
      renderAll();
    });

    syncPair('rngContrast', 'numContrast', function (v) {
      uiParams.contrast = v;
      histCtrl.upsertLiveLayer({
        type: 'contrast',
        label: 'Contrast ' + (v >= 0 ? '+' : '') + v,
        module: 'Mod 5',
        summary: 'level = ' + v,
        params: { contrast: v }
      }, false);
      state.activeFormula = {
        title: 'Contrast (Modul 5)',
        formula: 'P\' = clamp(128 + factor · (P − 128))\nlevel = ' + v,
        matrix: null
      };
      renderAll();
    });

    $('btnApplyNeg').addEventListener('click', function () {
      histCtrl.addLayer({
        type: 'negative',
        label: 'Invers / Negatif',
        module: 'Mod 5',
        summary: '255 − P',
        params: {}
      });
      state.activeFormula = {
        title: 'Negatif / Invers (Modul 5)',
        formula: 'R\' = 255 − R\nG\' = 255 − G\nB\' = 255 − B',
        matrix: null
      };
      renderAll();
    });

    syncPair('rngResample', 'numResample', function (v) {
      uiParams.resampleFactor = v;
      histCtrl.upsertLiveLayer({
        type: 'resample',
        label: 'Resampling ' + v + '×',
        module: 'Silabus',
        summary: 'blok ' + v + '×' + v + ' px',
        params: { factor: v }
      }, false);
      state.activeFormula = {
        title: 'Resampling Spasial (Silabus)',
        formula: 'Ukuran blok sampel = ' + v + ' × ' + v + ' piksel\nResolusi efektif turun menjadi 1/' + v,
        matrix: null
      };
      renderAll();
    });

    $('quantizeGroup').querySelectorAll('[data-q]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var lv = Number(btn.getAttribute('data-q'));
        uiParams.quantizeLevels = lv;
        $('quantizeGroup').querySelectorAll('[data-q]').forEach(function (b) {
          b.classList.toggle('is-active', Number(b.getAttribute('data-q')) === lv);
        });
        histCtrl.upsertLiveLayer({
          type: 'quantize',
          label: 'Kuantisasi ' + lv + ' level',
          module: 'Silabus',
          summary: lv + ' tingkat/kanal',
          params: { levels: lv }
        }, false);
        state.activeFormula = {
          title: 'Kuantisasi ' + lv + ' Level (Silabus)',
          formula: 'P\' = round((P / 255) · ' + (lv - 1) + ') · ' + (255 / (lv - 1)).toFixed(2),
          matrix: null
        };
        renderAll();
      });
    });
  }

  function renderTabGeometry() {
    els.tabControlsContainer.innerHTML =
      '<div class="control-group">' +
        '<div class="control-group__header"><h4 class="control-group__title">Translasi &amp; Rotasi</h4><span class="module-pill">Mod 7</span></div>' +
        '<label class="control-label"><span>Translasi X (px)</span></label>' +
        '<div class="slider-row"><input type="range" id="rngTx" min="-200" max="200" value="' + uiParams.translateX + '"/><input type="number" id="numTx" class="num-input" min="-200" max="200" value="' + uiParams.translateX + '"/></div>' +
        '<label class="control-label"><span>Translasi Y (px)</span></label>' +
        '<div class="slider-row"><input type="range" id="rngTy" min="-200" max="200" value="' + uiParams.translateY + '"/><input type="number" id="numTy" class="num-input" min="-200" max="200" value="' + uiParams.translateY + '"/></div>' +
        '<label class="control-label"><span>Rotasi (°)</span></label>' +
        '<div class="slider-row"><input type="range" id="rngRot" min="-180" max="180" value="' + uiParams.rotateDeg + '"/><input type="number" id="numRot" class="num-input" min="-180" max="180" value="' + uiParams.rotateDeg + '"/></div>' +
        '<label class="control-label"><span>Poros Rotasi</span></label>' +
        '<div class="seg-group" id="pivotGroup">' +
          '<button type="button" class="seg-btn' + (uiParams.pivot === 'center' ? ' is-active' : '') + '" data-pivot="center">Tengah Objek</button>' +
          '<button type="button" class="seg-btn' + (uiParams.pivot === 'origin' ? ' is-active' : '') + '" data-pivot="origin">Origin (0,0)</button>' +
        '</div>' +
      '</div>' +

      '<div class="control-group">' +
        '<div class="control-group__header"><h4 class="control-group__title">Skala &amp; Mirror</h4><span class="module-pill">Mod 7</span></div>' +
        '<label class="control-label"><span>Scale X (0.2–2.5)</span></label>' +
        '<div class="slider-row"><input type="range" id="rngSx" min="0.2" max="2.5" step="0.05" value="' + uiParams.scaleX + '"/><input type="number" id="numSx" class="num-input" min="0.2" max="2.5" step="0.05" value="' + uiParams.scaleX + '"/></div>' +
        '<label class="control-label"><span>Scale Y (0.2–2.5)</span></label>' +
        '<div class="slider-row"><input type="range" id="rngSy" min="0.2" max="2.5" step="0.05" value="' + uiParams.scaleY + '"/><input type="number" id="numSy" class="num-input" min="0.2" max="2.5" step="0.05" value="' + uiParams.scaleY + '"/></div>' +
        '<div class="seg-group">' +
          '<button type="button" class="seg-btn' + (uiParams.mirrorH ? ' is-active' : '') + '" id="btnMirrorH">Mirror Horizontal</button>' +
          '<button type="button" class="seg-btn' + (uiParams.mirrorV ? ' is-active' : '') + '" id="btnMirrorV">Mirror Vertikal</button>' +
        '</div>' +
      '</div>' +

      '<div class="control-group">' +
        '<div class="control-group__header"><h4 class="control-group__title">Matriks Affine 3×3</h4><span class="module-pill">setTransform</span></div>' +
        '<div class="affine-grid">' +
          '<input type="number" step="0.1" id="affA" class="num-input" value="' + uiParams.affA + '" title="a (scale X)"/>' +
          '<input type="number" step="0.1" id="affC" class="num-input" value="' + uiParams.affC + '" title="c (shear X)"/>' +
          '<input type="number" step="1" id="affE" class="num-input" value="' + uiParams.affE + '" title="e (translate X)"/>' +
          '<input type="number" step="0.1" id="affB" class="num-input" value="' + uiParams.affB + '" title="b (shear Y)"/>' +
          '<input type="number" step="0.1" id="affD" class="num-input" value="' + uiParams.affD + '" title="d (scale Y)"/>' +
          '<input type="number" step="1" id="affF" class="num-input" value="' + uiParams.affF + '" title="f (translate Y)"/>' +
          '<div class="affine-fixed">0</div><div class="affine-fixed">0</div><div class="affine-fixed">1</div>' +
        '</div>' +
        '<div class="seg-group">' +
          '<button type="button" class="btn btn--xs" id="btnAffShear">Preset Shear</button>' +
          '<button type="button" class="btn btn--xs" id="btnAffReset">Identitas</button>' +
          '<button type="button" class="btn btn--primary btn--xs" id="btnAffApply">Terapkan Affine</button>' +
        '</div>' +
      '</div>';

    function pushGeoLive() {
      histCtrl.upsertLiveLayer({
        type: 'geometry',
        label: 'Geometri (' + uiParams.rotateDeg + '°)',
        module: 'Mod 7',
        summary: 'T(' + uiParams.translateX + ',' + uiParams.translateY + ') S(' + uiParams.scaleX + ',' + uiParams.scaleY + ')',
        params: {
          translateX: uiParams.translateX,
          translateY: uiParams.translateY,
          rotateDeg: uiParams.rotateDeg,
          pivot: uiParams.pivot,
          scaleX: uiParams.scaleX,
          scaleY: uiParams.scaleY,
          mirrorH: uiParams.mirrorH,
          mirrorV: uiParams.mirrorV
        }
      }, false);
      state.activeFormula = {
        title: 'Transformasi Geometri (Modul 7)',
        formula: 'ctx.save()\nporos: ' + (uiParams.pivot === 'origin' ? 'Origin (0,0)' : 'Tengah Objek (W/2, H/2)') +
          '\nrotasi = ' + uiParams.rotateDeg + '° (' + ((uiParams.rotateDeg * Math.PI) / 180).toFixed(3) + ' rad)\nctx.restore()',
        matrix: null
      };
      renderAll();
    }

    syncPair('rngTx', 'numTx', function (v) { uiParams.translateX = v; pushGeoLive(); });
    syncPair('rngTy', 'numTy', function (v) { uiParams.translateY = v; pushGeoLive(); });
    syncPair('rngRot', 'numRot', function (v) { uiParams.rotateDeg = v; pushGeoLive(); });
    syncPair('rngSx', 'numSx', function (v) { uiParams.scaleX = v; pushGeoLive(); });
    syncPair('rngSy', 'numSy', function (v) { uiParams.scaleY = v; pushGeoLive(); });

    $('pivotGroup').querySelectorAll('[data-pivot]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        uiParams.pivot = btn.getAttribute('data-pivot');
        $('pivotGroup').querySelectorAll('[data-pivot]').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-pivot') === uiParams.pivot);
        });
        pushGeoLive();
      });
    });

    $('btnMirrorH').addEventListener('click', function () {
      uiParams.mirrorH = !uiParams.mirrorH;
      $('btnMirrorH').classList.toggle('is-active', uiParams.mirrorH);
      pushGeoLive();
    });
    $('btnMirrorV').addEventListener('click', function () {
      uiParams.mirrorV = !uiParams.mirrorV;
      $('btnMirrorV').classList.toggle('is-active', uiParams.mirrorV);
      pushGeoLive();
    });

    $('btnAffShear').addEventListener('click', function () {
      uiParams.affA = 1; uiParams.affC = 0.25; uiParams.affE = -30;
      uiParams.affB = 0; uiParams.affD = 1; uiParams.affF = 0;
      $('affA').value = 1; $('affC').value = 0.25; $('affE').value = -30;
      $('affB').value = 0; $('affD').value = 1; $('affF').value = 0;
    });
    $('btnAffReset').addEventListener('click', function () {
      uiParams.affA = 1; uiParams.affC = 0; uiParams.affE = 0;
      uiParams.affB = 0; uiParams.affD = 1; uiParams.affF = 0;
      $('affA').value = 1; $('affC').value = 0; $('affE').value = 0;
      $('affB').value = 0; $('affD').value = 1; $('affF').value = 0;
    });
    $('btnAffApply').addEventListener('click', function () {
      uiParams.affA = Number($('affA').value) || 0;
      uiParams.affB = Number($('affB').value) || 0;
      uiParams.affC = Number($('affC').value) || 0;
      uiParams.affD = Number($('affD').value) || 0;
      uiParams.affE = Number($('affE').value) || 0;
      uiParams.affF = Number($('affF').value) || 0;

      histCtrl.addLayer({
        type: 'affine',
        label: 'Matriks Affine 3×3',
        module: 'Mod 7',
        summary: '[' + uiParams.affA + ',' + uiParams.affB + ',' + uiParams.affC + ',' + uiParams.affD + ',' + uiParams.affE + ',' + uiParams.affF + ']',
        params: {
          a: uiParams.affA, b: uiParams.affB, c: uiParams.affC,
          d: uiParams.affD, e: uiParams.affE, f: uiParams.affF
        }
      });
      state.activeFormula = {
        title: 'Matriks Affine 3×3 (Modul 7)',
        formula: 'ctx.setTransform(' + uiParams.affA + ', ' + uiParams.affB + ', ' + uiParams.affC + ', ' + uiParams.affD + ', ' + uiParams.affE + ', ' + uiParams.affF + ')',
        matrix: [uiParams.affA, uiParams.affC, uiParams.affE, uiParams.affB, uiParams.affD, uiParams.affF, 0, 0, 1],
        matrixCols: 3
      };
      renderAll();
    });
  }

  function renderTabFilter() {
    els.tabControlsContainer.innerHTML =
      '<div class="control-group">' +
        '<div class="control-group__header"><h4 class="control-group__title">Konvolusi 2D (3×3)</h4><span class="module-pill">Mod 8</span></div>' +
        '<select id="selConv" class="select-input">' +
          '<option value="box"' + (uiParams.convKernel === 'box' ? ' selected' : '') + '>Box Blur (pembagi 9)</option>' +
          '<option value="gaussian"' + (uiParams.convKernel === 'gaussian' ? ' selected' : '') + '>Gaussian Blur (pembagi 16)</option>' +
          '<option value="sharpen"' + (uiParams.convKernel === 'sharpen' ? ' selected' : '') + '>Sharpening (tajamkan tepi)</option>' +
          '<option value="laplacian"' + (uiParams.convKernel === 'laplacian' ? ' selected' : '') + '>Laplacian (turunan ke-2)</option>' +
        '</select>' +
        '<label class="control-label"><span>Kekuatan Blend (%)</span></label>' +
        '<div class="slider-row"><input type="range" id="rngConvStr" min="0" max="100" value="' + uiParams.convStrength + '"/><input type="number" id="numConvStr" class="num-input" min="0" max="100" value="' + uiParams.convStrength + '"/></div>' +
        '<label class="control-label"><span>Iterasi (1–3)</span></label>' +
        '<div class="slider-row"><input type="range" id="rngConvIter" min="1" max="3" value="' + uiParams.convIter + '"/><input type="number" id="numConvIter" class="num-input" min="1" max="3" value="' + uiParams.convIter + '"/></div>' +
        '<button type="button" class="btn btn--butter btn--sm btn--block" id="btnApplyConv">Terapkan Konvolusi 2D</button>' +
      '</div>' +

      '<div class="control-group">' +
        '<div class="control-group__header"><h4 class="control-group__title">Deteksi Tepi</h4><span class="module-pill">Mod 9</span></div>' +
        '<select id="selEdge" class="select-input">' +
          '<option value="sobel"' + (uiParams.edgeOp === 'sobel' ? ' selected' : '') + '>Sobel (3×3)</option>' +
          '<option value="prewitt"' + (uiParams.edgeOp === 'prewitt' ? ' selected' : '') + '>Prewitt (3×3)</option>' +
          '<option value="roberts"' + (uiParams.edgeOp === 'roberts' ? ' selected' : '') + '>Roberts Cross (2×2)</option>' +
          '<option value="laplacian"' + (uiParams.edgeOp === 'laplacian' ? ' selected' : '') + '>Laplacian (3×3)</option>' +
        '</select>' +
        '<label class="check-row"><input type="checkbox" id="chkEdgeBin"' + (uiParams.edgeBinarize ? ' checked' : '') + '/> Binerisasi Tepi dengan Threshold</label>' +
        '<label class="control-label"><span>Threshold Tepi (0–255)</span></label>' +
        '<div class="slider-row"><input type="range" id="rngEdgeT" min="0" max="255" value="' + uiParams.edgeThreshold + '"/><input type="number" id="numEdgeT" class="num-input" min="0" max="255" value="' + uiParams.edgeThreshold + '"/></div>' +
        '<button type="button" class="btn btn--primary btn--sm btn--block" id="btnApplyEdge">Terapkan Deteksi Tepi</button>' +
      '</div>';

    $('selConv').addEventListener('change', function (e) {
      uiParams.convKernel = e.target.value;
      setFormulaForConv(uiParams.convKernel);
      renderFormulaCard();
    });
    syncPair('rngConvStr', 'numConvStr', function (v) { uiParams.convStrength = v; });
    syncPair('rngConvIter', 'numConvIter', function (v) { uiParams.convIter = v; });

    $('btnApplyConv').addEventListener('click', function () {
      var def = filterMod.CONV_KERNELS[uiParams.convKernel];
      histCtrl.addLayer({
        type: 'convolution',
        label: def.name,
        module: 'Mod 8',
        summary: uiParams.convStrength + '% • ' + uiParams.convIter + '×',
        params: {
          kernelType: uiParams.convKernel,
          strength: uiParams.convStrength,
          iterations: uiParams.convIter
        }
      });
      setFormulaForConv(uiParams.convKernel);
      renderAll();
    });

    $('selEdge').addEventListener('change', function (e) {
      uiParams.edgeOp = e.target.value;
      setFormulaForEdge(uiParams.edgeOp, uiParams.edgeBinarize);
      renderFormulaCard();
    });
    $('chkEdgeBin').addEventListener('change', function (e) {
      uiParams.edgeBinarize = e.target.checked;
      setFormulaForEdge(uiParams.edgeOp, uiParams.edgeBinarize);
      renderFormulaCard();
    });
    syncPair('rngEdgeT', 'numEdgeT', function (v) { uiParams.edgeThreshold = v; });

    $('btnApplyEdge').addEventListener('click', function () {
      var meta = filterMod.EDGE_META[uiParams.edgeOp];
      histCtrl.addLayer({
        type: 'edge',
        label: 'Tepi ' + meta.name,
        module: 'Mod 9',
        summary: uiParams.edgeBinarize ? 'biner T=' + uiParams.edgeThreshold : 'gradien',
        params: {
          operator: uiParams.edgeOp,
          threshold: uiParams.edgeThreshold,
          binarize: uiParams.edgeBinarize
        }
      });
      setFormulaForEdge(uiParams.edgeOp, uiParams.edgeBinarize);
      renderAll();
    });
  }

  function renderTabMorph() {
    els.tabControlsContainer.innerHTML =
      '<div class="control-group" style="background:#EDF5FC;">' +
        '<div class="control-group__header"><h4 class="control-group__title">Preset Scan Teks</h4><span class="module-pill">1 Klik</span></div>' +
        '<p style="margin:0;font-size:0.74rem;color:var(--ink-soft);">Otomatis susun pipeline: Grayscale BT.601 → Otsu → Invers (bila perlu) → Opening → Closing.</p>' +
        '<button type="button" class="btn btn--sky btn--sm btn--block" id="btnCleanScan">✨ Bersihkan Scan Teks</button>' +
      '</div>' +

      '<div class="control-group">' +
        '<div class="control-group__header"><h4 class="control-group__title">Segmentasi &amp; Otsu</h4><span class="module-pill">Mod 11</span></div>' +
        '<label class="control-label"><span>Global Threshold Manual (0–255)</span></label>' +
        '<div class="slider-row"><input type="range" id="rngSegT" min="0" max="255" value="' + uiParams.segThreshold + '"/><input type="number" id="numSegT" class="num-input" min="0" max="255" value="' + uiParams.segThreshold + '"/></div>' +
        '<label class="check-row"><input type="checkbox" id="chkInvertDark"' + (uiParams.invertDark ? ' checked' : '') + '/> Invers Objek Gelap (gray &lt; T)</label>' +
        '<div class="seg-group">' +
          '<button type="button" class="btn btn--sm" id="btnApplyManualSeg">Terapkan Manual</button>' +
          '<button type="button" class="btn btn--primary btn--sm" id="btnApplyOtsu">Auto Otsu</button>' +
        '</div>' +
      '</div>' +

      '<div class="control-group">' +
        '<div class="control-group__header"><h4 class="control-group__title">Morfologi Biner</h4><span class="module-pill">Mod 10</span></div>' +
        '<select id="selMorphOp" class="select-input">' +
          '<option value="erosion"' + (uiParams.morphOp === 'erosion' ? ' selected' : '') + '>Erosion (Logika AND)</option>' +
          '<option value="dilation"' + (uiParams.morphOp === 'dilation' ? ' selected' : '') + '>Dilation (Logika OR)</option>' +
          '<option value="opening"' + (uiParams.morphOp === 'opening' ? ' selected' : '') + '>Opening (Erosion → Dilation)</option>' +
          '<option value="closing"' + (uiParams.morphOp === 'closing' ? ' selected' : '') + '>Closing (Dilation → Erosion)</option>' +
        '</select>' +
        '<label class="control-label"><span>Ukuran Structuring Element (SE)</span></label>' +
        '<div class="seg-group" id="seSizeGroup">' +
          [3, 5, 7].map(function (sz) {
            return '<button type="button" class="seg-btn' + (uiParams.seSize === sz ? ' is-active' : '') + '" data-sesize="' + sz + '">' + sz + '×' + sz + '</button>';
          }).join('') +
        '</div>' +
        '<label class="control-label"><span>Bentuk SE</span></label>' +
        '<div class="seg-group" id="seShapeGroup">' +
          '<button type="button" class="seg-btn' + (uiParams.seShape === 'square' ? ' is-active' : '') + '" data-seshape="square">Persegi</button>' +
          '<button type="button" class="seg-btn' + (uiParams.seShape === 'cross' ? ' is-active' : '') + '" data-seshape="cross">Silang</button>' +
        '</div>' +
        '<button type="button" class="btn btn--sage btn--sm btn--block" id="btnApplyMorph">Terapkan Morfologi</button>' +
      '</div>';

    $('btnCleanScan').addEventListener('click', applyCleanScanPreset);

    syncPair('rngSegT', 'numSegT', function (v) {
      uiParams.segThreshold = v;
      histCtrl.upsertLiveLayer({
        type: 'threshold',
        label: 'Threshold Manual T=' + v,
        module: 'Mod 11',
        summary: uiParams.invertDark ? 'gray < T' : 'gray >= T',
        params: { useOtsu: false, threshold: v, invertDarkObject: uiParams.invertDark }
      }, false);
      state.activeFormula = {
        title: 'Global Thresholding (Modul 11)',
        formula: uiParams.invertDark
          ? 'Objek Gelap: if gray < ' + v + ' -> 255, else 0'
          : 'Normal: if gray >= ' + v + ' -> 255, else 0',
        matrix: null
      };
      renderAll();
    });

    $('chkInvertDark').addEventListener('change', function (e) {
      uiParams.invertDark = e.target.checked;
    });

    $('btnApplyManualSeg').addEventListener('click', function () {
      histCtrl.addLayer({
        type: 'threshold',
        label: 'Threshold T=' + uiParams.segThreshold,
        module: 'Mod 11',
        summary: uiParams.invertDark ? 'Invers (gray < T)' : 'gray >= T',
        params: { useOtsu: false, threshold: uiParams.segThreshold, invertDarkObject: uiParams.invertDark }
      });
      renderAll();
    });

    $('btnApplyOtsu').addEventListener('click', function () {
      var res = segMod.computeOtsuThreshold(state.processedImageData || state.originalImageData);
      uiParams.segThreshold = res.threshold;
      histCtrl.addLayer({
        type: 'threshold',
        label: 'Otsu Auto T=' + res.threshold,
        module: 'Mod 11',
        summary: res.histShape + (uiParams.invertDark ? ' • Invers' : ''),
        params: { useOtsu: true, threshold: res.threshold, invertDarkObject: uiParams.invertDark }
      });
      state.activeFormula = {
        title: 'Metode Otsu Otomatis (Modul 11)',
        formula: 'σ²_B(T) = w0 · w1 · (μ0 − μ1)²\nT optimal = ' + res.threshold + ' (' + res.histShape + ')',
        matrix: null
      };
      if ($('rngSegT')) $('rngSegT').value = res.threshold;
      if ($('numSegT')) $('numSegT').value = res.threshold;
      renderAll();
      showToast('Otsu menemukan ambang optimal T = ' + res.threshold + '.', 'sky');
    });

    $('selMorphOp').addEventListener('change', function (e) {
      uiParams.morphOp = e.target.value;
      setFormulaForSE(uiParams.morphOp, uiParams.seSize, uiParams.seShape);
      renderFormulaCard();
    });

    $('seSizeGroup').querySelectorAll('[data-sesize]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        uiParams.seSize = Number(btn.getAttribute('data-sesize'));
        $('seSizeGroup').querySelectorAll('[data-sesize]').forEach(function (b) {
          b.classList.toggle('is-active', Number(b.getAttribute('data-sesize')) === uiParams.seSize);
        });
        setFormulaForSE(uiParams.morphOp, uiParams.seSize, uiParams.seShape);
        renderFormulaCard();
      });
    });

    $('seShapeGroup').querySelectorAll('[data-seshape]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        uiParams.seShape = btn.getAttribute('data-seshape');
        $('seShapeGroup').querySelectorAll('[data-seshape]').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-seshape') === uiParams.seShape);
        });
        setFormulaForSE(uiParams.morphOp, uiParams.seSize, uiParams.seShape);
        renderFormulaCard();
      });
    });

    $('btnApplyMorph').addEventListener('click', function () {
      histCtrl.addLayer({
        type: 'morphology',
        label: morphMod.OP_LABELS[uiParams.morphOp] + ' ' + uiParams.seSize + '×' + uiParams.seSize,
        module: 'Mod 10',
        summary: uiParams.seShape === 'cross' ? 'SE Silang' : 'SE Persegi',
        params: {
          operation: uiParams.morphOp,
          seSize: uiParams.seSize,
          seShape: uiParams.seShape
        }
      });
      setFormulaForSE(uiParams.morphOp, uiParams.seSize, uiParams.seShape);
      renderAll();
    });
  }

  function applyCleanScanPreset() {
    if (!state.originalImageData) return;
    var layers = segMod.buildCleanTextScanPipeline(state.originalImageData);
    histCtrl.replacePipeline(layers);
    uiParams.invertDark = Boolean(layers[1].params.invertDarkObject);
    uiParams.segThreshold = layers[1].params.threshold;
    state.activeFormula = {
      title: 'Pipeline Bersihkan Scan Teks (Mod 4 → 11 → 10)',
      formula: 'Grayscale BT.601 → Otsu (T=' + uiParams.segThreshold + ') → Opening 3×3 → Closing 3×3\nMenghilangkan bintik latar & menutup lubang teks.',
      matrix: morphMod.buildStructuringElement(3, 'square').grid,
      matrixCols: 3,
      isSE: true
    };
    renderAll();
    showToast('Pipeline "Bersihkan Scan Teks" diterapkan (T=' + uiParams.segThreshold + ').', 'sky');
  }

  /* ------------------------------------------------------------------------
     Section 3: Panduan Modul 1–11 + Silabus
     ------------------------------------------------------------------------ */
  var activeGuideCategory = 'all';

  function renderGuideSection() {
    els.guideFilters.innerHTML = guideData.CATEGORIES.map(function (cat) {
      return '<button type="button" class="btn btn--sm' + (activeGuideCategory === cat.id ? ' is-active' : '') + '" data-gcat="' + cat.id + '">' + escapeHtml(cat.label) + '</button>';
    }).join('');

    els.guideFilters.querySelectorAll('[data-gcat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeGuideCategory = btn.getAttribute('data-gcat');
        renderGuideSection();
      });
    });

    var filtered = guideData.MODULES.filter(function (m) {
      return activeGuideCategory === 'all' || m.category === activeGuideCategory;
    });

    els.guideGrid.innerHTML = filtered.map(function (m) {
      return (
        '<article class="retro-card retro-card--interactive guide-card" data-mod-id="' + m.id + '">' +
          '<div class="guide-card__top">' +
            '<span class="guide-card__num" style="background:' + m.colorVar + ';">' + escapeHtml(m.num) + '</span>' +
            '<span class="guide-card__cat">' + escapeHtml(m.categoryLabel) + '</span>' +
          '</div>' +
          '<h3 class="guide-card__title">' + escapeHtml(m.title) + '</h3>' +
          '<p class="guide-card__summary">' + escapeHtml(m.summary) + '</p>' +
          '<div class="guide-card__details">' +
            '<div style="font-size:0.83rem;color:var(--ink);">' + escapeHtml(m.concept) + '</div>' +
            '<div class="formula-box">' + escapeHtml(m.formula) + '</div>' +
            '<div class="guide-card__api">API: ' + escapeHtml(m.api) + '</div>' +
          '</div>' +
          '<div class="guide-card__footer">' +
            '<span style="font-size:0.74rem;font-weight:700;color:var(--ink-muted);" data-expand-hint>Klik kartu untuk detail</span>' +
            '<button type="button" class="btn btn--xs btn--butter" data-try-demo="' + m.id + '">Coba di Studio ↑</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    // Toggle expand kartu
    els.guideGrid.querySelectorAll('.guide-card').forEach(function (card) {
      card.addEventListener('click', function (e) {
        if (e.target.closest('[data-try-demo]')) return;
        card.classList.toggle('is-expanded');
        var hint = card.querySelector('[data-expand-hint]');
        if (hint) {
          hint.textContent = card.classList.contains('is-expanded') ? 'Klik untuk ringkas' : 'Klik kartu untuk detail';
        }
      });
    });

    // Tombol "Coba di Studio ↑"
    els.guideGrid.querySelectorAll('[data-try-demo]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var id = btn.getAttribute('data-try-demo');
        var mod = guideData.MODULES.find(function (x) { return x.id === id; });
        if (!mod) return;
        runGuideDemo(mod);
      });
    });
  }

  function runGuideDemo(mod) {
    var d = mod.demo;
    scrollToStudio();
    if (d.sample) {
      loadSample(d.sample, true);
    }
    switchTab(d.tab || 'color');

    if (d.action === 'grayscale_bt601') {
      histCtrl.addLayer({ type: 'grayscale', label: 'Grayscale ITU-R BT.601', module: 'Mod 4', summary: 'bt601', params: { method: 'bt601' } });
      renderAll();
    } else if (d.action === 'negative') {
      histCtrl.addLayer({ type: 'negative', label: 'Invers / Negatif', module: 'Mod 5', summary: '255 − P', params: {} });
      renderAll();
    } else if (d.action === 'quantize_4') {
      uiParams.quantizeLevels = 4;
      histCtrl.addLayer({ type: 'quantize', label: 'Kuantisasi 4 level', module: 'Silabus', summary: '4 tingkat/kanal', params: { levels: 4 } });
      renderTabColor();
      renderAll();
    } else if (d.action === 'rotate_demo') {
      uiParams.rotateDeg = 18;
      histCtrl.addLayer({ type: 'geometry', label: 'Rotasi 18°', module: 'Mod 7', summary: 'poros tengah', params: { rotateDeg: 18, pivot: 'center', scaleX: 0.9, scaleY: 0.9 } });
      renderTabGeometry();
      renderAll();
    } else if (d.action === 'gaussian') {
      uiParams.convKernel = 'gaussian';
      uiParams.convIter = 2;
      histCtrl.addLayer({ type: 'convolution', label: 'Gaussian Blur 3×3', module: 'Mod 8', summary: '100% • 2×', params: { kernelType: 'gaussian', strength: 100, iterations: 2 } });
      setFormulaForConv('gaussian');
      renderTabFilter();
      renderAll();
    } else if (d.action === 'edge_sobel') {
      uiParams.edgeOp = 'sobel';
      histCtrl.addLayer({ type: 'edge', label: 'Tepi Sobel 3×3', module: 'Mod 9', summary: 'gradien', params: { operator: 'sobel', threshold: 60, binarize: false } });
      setFormulaForEdge('sobel', false);
      renderTabFilter();
      renderAll();
    } else if (d.action === 'opening_demo') {
      histCtrl.addLayer({ type: 'threshold', label: 'Otsu + Invers', module: 'Mod 11', summary: 'persiapan biner', params: { useOtsu: true, invertDarkObject: true } });
      histCtrl.addLayer({ type: 'morphology', label: 'Opening 3×3', module: 'Mod 10', summary: 'SE Persegi', params: { operation: 'opening', seSize: 3, seShape: 'square' } });
      setFormulaForSE('opening', 3, 'square');
      renderAll();
    } else if (d.action === 'clean_scan') {
      applyCleanScanPreset();
    } else if (d.action === 'bmp_inspect') {
      state.activeFormula = {
        title: 'Struktur Header BMP 24-Bit (Modul 6)',
        formula: 'Signature "BM" -> Offset 0x0A (54) -> Payload 0x36\nUrutan byte B-G-R & baris bottom-up.',
        matrix: null
      };
      renderFormulaCard();
    }

    showToast('Demo "' + mod.title + '" dimuat di Studio.', 'butter');
  }

  function scrollToStudio() {
    var sec = $('studio');
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ------------------------------------------------------------------------
     Pengikatan Event Global Studio & Scroll Spy
     ------------------------------------------------------------------------ */
  function syncSampleButtonHighlight() {
    document.querySelectorAll('.sample-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-sample') === state.activeSampleId);
    });
  }

  function bindEvents() {
    // Tab folder studio
    document.querySelectorAll('.folder-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        switchTab(tab.getAttribute('data-tab'));
      });
    });

    // Mode Fokus Kanvas
    els.btnFocusMode.addEventListener('click', function () {
      state.focusMode = !state.focusMode;
      els.workbench.classList.toggle('is-focus-mode', state.focusMode);
      els.btnFocusMode.classList.toggle('is-active', state.focusMode);
      els.btnFocusMode.textContent = state.focusMode ? '⤡ Tampilkan Panel' : '⤢ Mode Fokus Kanvas';
      setTimeout(applyCanvasZoomAndGrid, 60);
    });

    // Tombol sampel built-in
    document.querySelectorAll('.sample-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        loadSample(btn.getAttribute('data-sample'), false);
      });
    });

    // Upload file & Drag-and-drop
    els.fileInput.addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) {
        handleUploadedFile(e.target.files[0]);
      }
      e.target.value = '';
    });
    ['dragenter', 'dragover'].forEach(function (evName) {
      els.dropzone.addEventListener(evName, function (e) {
        e.preventDefault();
        els.dropzone.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach(function (evName) {
      els.dropzone.addEventListener(evName, function (e) {
        e.preventDefault();
        els.dropzone.classList.remove('is-dragover');
      });
    });
    els.dropzone.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleUploadedFile(e.dataTransfer.files[0]);
      }
    });

    // Aksi layer pipeline
    els.pipelineList.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-pipe-act]');
      if (!btn) return;
      var act = btn.getAttribute('data-pipe-act');
      var id = btn.getAttribute('data-id');
      if (act === 'toggle') histCtrl.toggleLayer(id);
      if (act === 'up') histCtrl.moveLayer(id, -1);
      if (act === 'down') histCtrl.moveLayer(id, 1);
      if (act === 'del') histCtrl.removeLayer(id);
      renderAll();
    });

    els.btnClearPipeline.addEventListener('click', function () {
      if (histCtrl.clearPipeline()) {
        resetFormulaToDefault();
        renderAll();
        showToast('Seluruh efek di pipeline dikosongkan.', 'butter');
      }
    });

    // Toggle Before/After compare
    els.btnToggleCompare.addEventListener('click', function () {
      state.compareEnabled = !state.compareEnabled;
      updateCompareVisual();
    });

    // Undo & Reset
    els.btnUndo.addEventListener('click', function () {
      if (histCtrl.undo()) {
        renderAll();
        showToast('Langkah terakhir dibatalkan (Undo).', 'butter');
      }
    });
    els.btnReset.addEventListener('click', function () {
      if (state.pipeline.length) {
        histCtrl.clearPipeline();
      }
      resetFormulaToDefault();
      renderAll();
      showToast('Kanvas dikembalikan ke citra asli.', 'sage');
    });

    // Zoom & Grid Piksel
    document.querySelectorAll('[data-zoom]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.zoomMode = btn.getAttribute('data-zoom');
        syncZoomButtons();
        applyCanvasZoomAndGrid();
      });
    });
    els.chkPixelGrid.addEventListener('change', function (e) {
      state.showGrid = e.target.checked;
      applyCanvasZoomAndGrid();
    });

    // Simpan Snapshot & Unduh PNG
    els.btnSaveSnapshot.addEventListener('click', function () {
      if (!els.mainCanvas) return;
      var label = state.pipeline.length
        ? state.pipeline[state.pipeline.length - 1].label
        : 'Citra Asli';
      var dataUrl = els.mainCanvas.toDataURL('image/png');
      histCtrl.addSnapshot(label, dataUrl);
      renderFilmstrip();
      showToast('Snapshot "' + label + '" tersimpan di Contact Sheet.', 'sky');
    });

    els.btnDownloadPng.addEventListener('click', function () {
      if (!els.mainCanvas) return;
      var link = document.createElement('a');
      var base = state.activeFileName.replace(/\.[^.]+$/, '');
      link.download = 'pixdex-' + base + '-hasil.png';
      link.href = els.mainCanvas.toDataURL('image/png');
      link.click();
      showToast('Hasil PNG sedang diunduh.', 'sage');
    });

    // Klik Filmstrip Snapshot
    els.filmstripRow.addEventListener('click', function (e) {
      var delBtn = e.target.closest('[data-snap-del]');
      if (delBtn) {
        e.stopPropagation();
        histCtrl.removeSnapshot(delBtn.getAttribute('data-snap-del'));
        renderFilmstrip();
        return;
      }
      var frame = e.target.closest('[data-snap-restore]');
      if (!frame) return;
      var snap = state.snapshots.find(function (s) { return s.id === frame.getAttribute('data-snap-restore'); });
      if (snap) {
        histCtrl.replacePipeline(snap.pipeline);
        renderAll();
        showToast('Memuat ulang snapshot "' + snap.label + '".', 'sky');
      }
    });

    // Toggle Histogram Grayscale / RGB
    document.querySelectorAll('[data-hist-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.histogramMode = btn.getAttribute('data-hist-mode');
        document.querySelectorAll('[data-hist-mode]').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-hist-mode') === state.histogramMode);
        });
        renderHistogramPanel();
      });
    });

    // Resize viewport menjaga skala Fit
    window.addEventListener('resize', function () {
      if (state.zoomMode === 'fit') applyCanvasZoomAndGrid();
    });

    // Scroll-spy navigasi atas
    var sections = ['beranda', 'studio', 'modul', 'tim'];
    window.addEventListener('scroll', function () {
      var scrollPos = window.scrollY + 140;
      var current = 'beranda';
      sections.forEach(function (id) {
        var el = $(id);
        if (el && el.offsetTop <= scrollPos) current = id;
      });
      document.querySelectorAll('.nav-tab').forEach(function (link) {
        link.classList.toggle('is-active', link.getAttribute('data-nav') === current);
      });
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     Inisialisasi Aplikasi
     ------------------------------------------------------------------------ */
  function init() {
    cacheElements();
    renderHeroPolaroids();
    renderTabColor();
    renderGuideSection();
    bindCompareDrag();
    bindPixelInspector();
    bindEvents();
    // Muat sampel awal tanpa toast
    loadSample('color', true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
