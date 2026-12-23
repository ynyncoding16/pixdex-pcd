/* ==========================================================================
   PixDex — modulesGuide.js
   Data kartu interaktif Panduan Metode (Dasar s.d. Segmentasi + Sampling & Kuantisasi)
   lengkap dengan rumus inti, API Canvas, kategori filter, dan aksi uji langsung.
   ========================================================================== */
(function () {
  'use strict';
  window.PixDex = window.PixDex || {};

  var MODULES = [
    {
      id: 'mod-1',
      num: 'Metode 01',
      title: 'Pengenalan Citra Digital',
      category: 'fondasi',
      categoryLabel: 'Fondasi',
      colorVar: 'var(--pastel-butter)',
      summary: 'Citra digital adalah fungsi intensitas 2D diskrit f(x, y) yang tersusun dari matriks piksel berkoordinat.',
      concept: 'Setiap titik piksel menyimpan nilai intensitas warna pada koordinat bulat (x, y). Di layar komputer, titik asal (0, 0) berada di sudut kiri atas.',
      formula: 'f(x, y) ∈ [0..255]³  |  0 ≤ x < W, 0 ≤ y < H',
      api: 'HTML5 <canvas>, koordinat (x, y) kiri atas',
      demo: { tab: 'color', sample: 'color', action: 'inspect' }
    },
    {
      id: 'mod-2',
      num: 'Metode 02',
      title: 'Dasar HTML5 Canvas',
      category: 'fondasi',
      categoryLabel: 'Fondasi',
      colorVar: 'var(--pastel-sage)',
      summary: 'Membuka konteks gambar 2D untuk menampilkan, membaca, dan menulis ulang citra langsung di browser.',
      concept: 'Elemen <canvas> menjadi permukaan kerja raster. Konteks 2D menyediakan fungsi drawImage, getContext, dan dukungan resolusi layar real-time.',
      formula: 'ctx = canvas.getContext("2d")\nctx.drawImage(sumber, 0, 0, W, H)',
      api: 'getContext("2d"), drawImage(), toDataURL()',
      demo: { tab: 'color', sample: 'color', action: 'reset' }
    },
    {
      id: 'mod-3',
      num: 'Metode 03',
      title: 'Akses Buffer Piksel 1D',
      category: 'fondasi',
      categoryLabel: 'Fondasi',
      colorVar: 'var(--pastel-sage)',
      summary: 'Membaca dan memodifikasi array flat Uint8ClampedArray berisi urutan kanal [R, G, B, A] secara presisi.',
      concept: 'Buffer piksel menyimpan 4 byte berurutan per piksel. Rumus indeks linier memetakan koordinat 2D (x, y) ke indeks 1D tanpa library eksternal.',
      formula: 'indeks = (y * W + x) * 4\nR=d[i], G=d[i+1], B=d[i+2], A=d[i+3]',
      api: 'getImageData(), putImageData(), new ImageData()',
      demo: { tab: 'color', sample: 'color', action: 'inspect' }
    },
    {
      id: 'mod-4',
      num: 'Metode 04',
      title: 'Konversi Warna & Biner',
      category: 'warna',
      categoryLabel: 'Warna & Titik',
      colorVar: 'var(--pastel-sage)',
      summary: 'Mengubah citra RGB ke Grayscale (Average, BT.601, Rec.709, Desaturation) serta binerisasi manual.',
      concept: 'Mata manusia paling peka terhadap hijau sehingga standar ITU-R BT.601 memberi bobot tertinggi pada kanal G (0.587) dibanding R dan B.',
      formula: 'BT.601: Y = 0.299R + 0.587G + 0.114B\nBiner : P′ = 255 jika Y ≥ T, selainnya 0',
      api: 'Uint8ClampedArray per-piksel, clamping 0–255',
      demo: { tab: 'color', sample: 'color', action: 'grayscale_bt601' }
    },
    {
      id: 'mod-5',
      num: 'Metode 05',
      title: 'Operasi Titik (Point)',
      category: 'warna',
      categoryLabel: 'Warna & Titik',
      colorVar: 'var(--pastel-sage)',
      summary: 'Transformasi intensitas mandiri per piksel: Brightness, Contrast, dan Invers / Negatif citra.',
      concept: 'Setiap piksel dipetakan hanya berdasarkan nilainya sendiri tanpa melihat tetangga, dengan clamping ketat agar tidak terjadi overflow nilai byte.',
      formula: 'Bright : P′ = clamp(P + β)\nKontras: P′ = clamp(128 + f·(P − 128))\nNegatif: P′ = 255 − P',
      api: 'Operasi titik non-destruktif dari buffer asli',
      demo: { tab: 'color', sample: 'color', action: 'negative' }
    },
    {
      id: 'mod-sk',
      num: 'Ekstra',
      title: 'Sampling & Kuantisasi',
      category: 'warna',
      categoryLabel: 'Warna & Titik',
      colorVar: 'var(--pastel-lilac)',
      summary: 'Diskritisasi ruang (resampling blok 1x–16x) dan diskritisasi amplitudo intensitas (2–256 level).',
      concept: 'Sampling menurunkan resolusi spasial membentuk efek pikselisasi, sedangkan kuantisasi membatasi jumlah tingkat warna sehingga memicu posterisasi.',
      formula: 'Kuantisasi:\nP′ = round((P/255)·(L−1)) · (255/(L−1))',
      api: 'Block sampling & level clamping 0–255',
      demo: { tab: 'color', sample: 'color', action: 'quantize_4' }
    },
    {
      id: 'mod-6',
      num: 'Metode 06',
      title: 'Histogram & File BMP 24-Bit',
      category: 'fondasi',
      categoryLabel: 'Fondasi',
      colorVar: 'var(--pastel-lilac)',
      summary: 'Statistik distribusi intensitas h(r_k) 256-level dan bedah struktur biner header BMP 54 byte nyata.',
      concept: 'Histogram memetakan jumlah piksel per tingkat kecerahan. File BMP 24-bit menyimpan signature "BM", offset 0x0A=54, dimensi, padding 4-byte, dan baris bottom-up B-G-R.',
      formula: 'h(r_k) = n_k\nH_bar = round((n_k / n_max) · (H_cv − 10))',
      api: 'DataView, ArrayBuffer, fillRect() histogram',
      demo: { tab: 'color', sample: 'bmp', action: 'bmp_inspect' }
    },
    {
      id: 'mod-7',
      num: 'Metode 07',
      title: 'Transformasi Geometri',
      category: 'spasial',
      categoryLabel: 'Spasial & Tepi',
      colorVar: 'var(--pastel-peach)',
      summary: 'Translasi, Rotasi (poros Tengah / Origin), Scale, Mirror H/V, serta input langsung Matriks Affine 3×3.',
      concept: 'Setiap transformasi wajib dibungkus ctx.save() dan ctx.restore() agar matriks transformasi tidak menumpuk liar dan merusak gambar berikutnya.',
      formula: 'x′ = a·x + c·y + e\ny′ = b·x + d·y + f  (ctx.setTransform)',
      api: 'ctx.save(), translate(), rotate(), scale(), setTransform()',
      demo: { tab: 'geometry', sample: 'color', action: 'rotate_demo' }
    },
    {
      id: 'mod-8',
      num: 'Metode 08',
      title: 'Konvolusi 2D (Filter)',
      category: 'spasial',
      categoryLabel: 'Spasial & Tepi',
      colorVar: 'var(--pastel-butter)',
      summary: 'Penyaringan spasial 3×3: Box Blur, Gaussian Blur, Sharpening, dan Laplacian dengan border clamp-to-edge.',
      concept: 'Setiap piksel baru adalah jumlah terbobot antara ketetanggaan 3×3 dengan kernel. Penanganan tepi clamp-to-edge mencegah bingkai hitam di pinggir gambar.',
      formula: 'g(x,y) = (1/D) · ΣΣ K(i,j) · I(x+i, y+j)',
      api: 'Loop kernel 3×3 ganda & clamping tepi',
      demo: { tab: 'filter', sample: 'color', action: 'gaussian' }
    },
    {
      id: 'mod-9',
      num: 'Metode 09',
      title: 'Deteksi Tepi (Edge)',
      category: 'spasial',
      categoryLabel: 'Spasial & Tepi',
      colorVar: 'var(--pastel-butter)',
      summary: 'Empat operator gradien & turunan kedua: Roberts Cross 2×2, Prewitt 3×3, Sobel 3×3, dan Laplacian 3×3.',
      concept: 'Citra terlebih dahulu dikonversi ke Grayscale BT.601. Gradien Gx dan Gy digabung menjadi magnitudo untuk menonjolkan perubahan intensitas tajam.',
      formula: 'M = Math.hypot(Gx, Gy) = √(Gx² + Gy²)\nBiner tepi: M ≥ T_tepi ? 255 : 0',
      api: 'Float32Array grayscale internal, Math.hypot()',
      demo: { tab: 'filter', sample: 'color', action: 'edge_sobel' }
    },
    {
      id: 'mod-10',
      num: 'Metode 10',
      title: 'Morfologi Citra Biner',
      category: 'bentuk',
      categoryLabel: 'Bentuk & Otsu',
      colorVar: 'var(--pastel-sky)',
      summary: 'Erosion (AND), Dilation (OR), Opening, dan Closing dengan Structuring Element 3×3, 5×5, 7×7 (Persegi/Silang).',
      concept: 'Opening (Erosion → Dilation) ampuh menghapus bintik noise putih kecil di latar, sedangkan Closing (Dilation → Erosion) menutup lubang kecil di dalam objek.',
      formula: 'Opening : A ∘ B = (A ⊖ B) ⊕ B\nClosing : A • B = (A ⊕ B) ⊖ B',
      api: 'Operasi logika AND/OR berbasis offset SE',
      demo: { tab: 'morph', sample: 'scan', action: 'opening_demo' }
    },
    {
      id: 'mod-11',
      num: 'Metode 11',
      title: 'Segmentasi & Metode Otsu',
      category: 'bentuk',
      categoryLabel: 'Bentuk & Otsu',
      colorVar: 'var(--pastel-sky)',
      summary: 'Global Thresholding manual, Invers Objek Gelap, Otsu otomatis, klasifikasi histogram, dan pipeline pembersih scan.',
      concept: 'Metode Otsu menguji seluruh kandidat ambang T = 0..255 untuk memilih titik pemisah objek dan latar dengan varians antarkelas paling besar.',
      formula: 'σ²_B(T) = w0(T) · w1(T) · (μ0(T) − μ1(T))²\nT_opt = argmax σ²_B(T)',
      api: 'Histogram 256-level + pipeline Otsu -> Opening -> Closing',
      demo: { tab: 'morph', sample: 'scan', action: 'clean_scan' }
    }
  ];

  var CATEGORIES = [
    { id: 'all', label: 'Semua' },
    { id: 'fondasi', label: 'Fondasi' },
    { id: 'warna', label: 'Warna & Titik' },
    { id: 'spasial', label: 'Spasial & Tepi' },
    { id: 'bentuk', label: 'Bentuk & Otsu' }
  ];

  window.PixDex.modulesGuide = {
    MODULES: MODULES,
    CATEGORIES: CATEGORIES
  };
})();
