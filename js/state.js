/* ==========================================================================
   PixDex — state.js
   Manajemen buffer non-destruktif, layer pipeline efek berurutan,
   Undo/Redo, riwayat snapshot (Contact Sheet), dan utilitas kloning ImageData.
   ========================================================================== */
(function () {
  'use strict';
  window.PixDex = window.PixDex || {};

  function clampByte(val) {
    if (val < 0) return 0;
    if (val > 255) return 255;
    return val;
  }

  function cloneImageData(imgData) {
    if (!imgData) return null;
    return new ImageData(new Uint8ClampedArray(imgData.data), imgData.width, imgData.height);
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  var nextLayerId = 1;

  var state = {
    // Buffer citra asli (tidak pernah diubah oleh slider atau pipeline)
    originalImageData: null,
    // Hasil akhir setelah seluruh pipeline dieksekusi
    processedImageData: null,

    // Info sumber gambar
    activeSampleId: 'color',
    activeFileName: 'ilustrasi-warna.png',
    originalWidth: 0,
    originalHeight: 0,

    // Data file BMP asli bila pengguna membuka .bmp atau sampel BMP 24-bit
    bmpArrayBuffer: null,
    bmpInfo: null,

    // Pipeline efek berurutan (non-destruktif)
    pipeline: [],

    // Riwayat Undo (menyimpan salinan pipeline)
    history: [],
    historyIndex: -1,

    // UI Studio state
    activeTab: 'color',
    focusMode: false,
    zoomMode: 'fit', // 'fit' | '100' | '200' | '800'
    showGrid: false,
    compareEnabled: false,
    comparePos: 0.5,
    histogramMode: 'gray', // 'gray' | 'rgb'

    // Info visual aktif untuk panel "Intip Dapur"
    activeFormula: {
      title: 'Buffer Piksel RGBA (Modul 2 & 3)',
      formula: 'indeks = (y * W + x) * 4  ->  [R, G, B, A]\nKoordinat (0, 0) berada di pojok kiri atas.',
      matrix: null,
      matrixCols: 3,
      matrixNote: ''
    },

    // Statistik segmentasi & histogram terakhir
    lastOtsuStats: null,
    lastThresholdLine: null, // angka 0..255 untuk garis merah di histogram

    // Contact Sheet / Filmstrip snapshot
    snapshots: []
  };

  function pushHistory() {
    var snap = deepClone(state.pipeline);
    // Pangkas cabang redo jika ada perubahan baru
    if (state.historyIndex < state.history.length - 1) {
      state.history = state.history.slice(0, state.historyIndex + 1);
    }
    state.history.push(snap);
    if (state.history.length > 40) {
      state.history.shift();
    }
    state.historyIndex = state.history.length - 1;
  }

  function resetHistory() {
    state.history = [deepClone(state.pipeline)];
    state.historyIndex = 0;
  }

  function canUndo() {
    return state.historyIndex > 0;
  }

  function undo() {
    if (!canUndo()) return false;
    state.historyIndex -= 1;
    state.pipeline = deepClone(state.history[state.historyIndex]);
    return true;
  }

  /**
   * Menambahkan layer efek ke akhir pipeline.
   */
  function addLayer(config) {
    var layer = {
      id: 'layer-' + (nextLayerId++),
      type: config.type,
      label: config.label,
      module: config.module || '',
      summary: config.summary || '',
      enabled: config.enabled !== false,
      params: deepClone(config.params || {})
    };
    state.pipeline.push(layer);
    pushHistory();
    return layer;
  }

  /**
   * Memperbarui layer berdasarkan type terakhir yang cocok (agar slider live preview
   * tidak menumpuk puluhan layer identik), atau membuat baru bila belum ada.
   */
  function upsertLiveLayer(config, recordHistory) {
    var last = state.pipeline.length ? state.pipeline[state.pipeline.length - 1] : null;
    if (last && last.type === config.type && last.isLive) {
      last.label = config.label;
      last.summary = config.summary || '';
      last.params = deepClone(config.params || {});
      last.enabled = true;
      if (recordHistory) pushHistory();
      return last;
    }
    var layer = {
      id: 'layer-' + (nextLayerId++),
      type: config.type,
      label: config.label,
      module: config.module || '',
      summary: config.summary || '',
      enabled: true,
      isLive: true,
      params: deepClone(config.params || {})
    };
    state.pipeline.push(layer);
    pushHistory();
    return layer;
  }

  function removeLayer(id) {
    var before = state.pipeline.length;
    state.pipeline = state.pipeline.filter(function (l) { return l.id !== id; });
    if (state.pipeline.length !== before) {
      pushHistory();
      return true;
    }
    return false;
  }

  function toggleLayer(id) {
    var layer = state.pipeline.find(function (l) { return l.id === id; });
    if (!layer) return false;
    layer.enabled = !layer.enabled;
    pushHistory();
    return true;
  }

  function moveLayer(id, dir) {
    var idx = state.pipeline.findIndex(function (l) { return l.id === id; });
    if (idx === -1) return false;
    var target = idx + dir;
    if (target < 0 || target >= state.pipeline.length) return false;
    var temp = state.pipeline[idx];
    state.pipeline[idx] = state.pipeline[target];
    state.pipeline[target] = temp;
    pushHistory();
    return true;
  }

  function clearPipeline() {
    if (state.pipeline.length === 0) return false;
    state.pipeline = [];
    state.lastOtsuStats = null;
    state.lastThresholdLine = null;
    pushHistory();
    return true;
  }

  function replacePipeline(layers) {
    state.pipeline = layers.map(function (cfg) {
      return {
        id: 'layer-' + (nextLayerId++),
        type: cfg.type,
        label: cfg.label,
        module: cfg.module || '',
        summary: cfg.summary || '',
        enabled: cfg.enabled !== false,
        isLive: false,
        params: deepClone(cfg.params || {})
      };
    });
    pushHistory();
  }

  function addSnapshot(label, dataUrl) {
    state.snapshots.unshift({
      id: 'snap-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      label: label,
      dataUrl: dataUrl,
      pipeline: deepClone(state.pipeline),
      thresholdLine: state.lastThresholdLine,
      otsuStats: state.lastOtsuStats ? deepClone(state.lastOtsuStats) : null
    });
    if (state.snapshots.length > 10) {
      state.snapshots.pop();
    }
  }

  function removeSnapshot(id) {
    state.snapshots = state.snapshots.filter(function (s) { return s.id !== id; });
  }

  window.PixDex.state = state;
  window.PixDex.utils = {
    clampByte: clampByte,
    cloneImageData: cloneImageData,
    deepClone: deepClone
  };
  window.PixDex.history = {
    push: pushHistory,
    reset: resetHistory,
    canUndo: canUndo,
    undo: undo,
    addLayer: addLayer,
    upsertLiveLayer: upsertLiveLayer,
    removeLayer: removeLayer,
    toggleLayer: toggleLayer,
    moveLayer: moveLayer,
    clearPipeline: clearPipeline,
    replacePipeline: replacePipeline,
    addSnapshot: addSnapshot,
    removeSnapshot: removeSnapshot
  };
})();
