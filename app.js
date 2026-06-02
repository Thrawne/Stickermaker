/**
 * SVG Sticker Maker - Core Application Logic
 */

// Application State
let state = {
  originalFile: null,
  fileType: '', // 'svg' or 'raster'
  fileName: 'sticker',
  svgTextContent: '', // Raw SVG text if fileType is 'svg'
  svgInfo: null, // Parsed SVG dimensions and properties
  originalImage: null, // Image object for canvas operations
  originalWidth: 0,
  originalHeight: 0,
  
  // Settings
  borderSize: 15,
  borderColor: '#ffffff',
  smoothness: 80,
  
  shadowEnabled: true,
  shadowOpacity: 0.25,
  shadowBlur: 12,
  shadowOffsetY: 8,
  shadowOffsetX: 0,
  shadowColor: '#000000',
  
  // Tracing Cache
  rawContours: [], // Array of Array of {x, y} coordinates before simplification
  
  // Preview
  bgType: 'light', // 'dark', 'light', 'solid'
};

// UI Elements
const els = {
  uploadZone: document.getElementById('upload-zone'),
  fileUploadInput: document.getElementById('file-upload'),
  previewContainer: document.getElementById('preview-container'),
  previewWrapper: document.getElementById('preview-wrapper'),
  loadingOverlay: document.getElementById('loading-overlay'),
  loadingText: document.getElementById('loading-text'),
  fileInfoSection: document.getElementById('file-info-section'),
  fileNameDisplay: document.getElementById('file-name-display'),
  btnClearFile: document.getElementById('btn-clear-file'),
  
  // Sliders & Controls
  borderSizeInput: document.getElementById('input-border-size'),
  borderSizeVal: document.getElementById('border-size-val'),
  borderColorInput: document.getElementById('input-border-color'),
  borderColorTextInput: document.getElementById('input-border-color-text'),
  borderSmoothnessInput: document.getElementById('input-border-smoothness'),
  borderSmoothnessVal: document.getElementById('border-smoothness-val'),
  
  shadowToggle: document.getElementById('input-shadow-toggle'),
  shadowSettingsPanel: document.getElementById('shadow-settings-panel'),
  shadowOpacityInput: document.getElementById('input-shadow-opacity'),
  shadowOpacityVal: document.getElementById('shadow-opacity-val'),
  shadowBlurInput: document.getElementById('input-shadow-blur'),
  shadowBlurVal: document.getElementById('shadow-blur-val'),
  shadowOffsetYInput: document.getElementById('input-shadow-offset-y'),
  shadowOffsetYVal: document.getElementById('shadow-offset-y-val'),
  shadowOffsetXInput: document.getElementById('input-shadow-offset-x'),
  shadowOffsetXVal: document.getElementById('shadow-offset-x-val'),
  shadowColorInput: document.getElementById('input-shadow-color'),
  shadowColorTextInput: document.getElementById('input-shadow-color-text'),
  
  // Background Toggles
  bgToggleDark: document.getElementById('bg-toggle-dark'),
  bgToggleLight: document.getElementById('bg-toggle-light'),
  bgToggleSolid: document.getElementById('bg-toggle-solid'),
  
  // Export Buttons
  btnExportSvg: document.getElementById('btn-export-svg'),
  btnExportPng: document.getElementById('btn-export-png'),
};

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  syncSettingsFromUI();
});

function setupEventListeners() {
  // Drag and Drop
  const dragEvents = ['dragenter', 'dragover', 'dragleave', 'drop'];
  dragEvents.forEach(eventName => {
    els.uploadZone.addEventListener(eventName, preventDefaults, false);
  });
  
  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }
  
  els.uploadZone.addEventListener('dragover', () => els.uploadZone.classList.add('dragover'));
  els.uploadZone.addEventListener('dragleave', () => els.uploadZone.classList.remove('dragover'));
  els.uploadZone.addEventListener('drop', handleDrop);
  
  // File Input Click
  els.fileUploadInput.addEventListener('change', handleFileSelect);
  els.btnClearFile.addEventListener('click', resetApp);
  
  // Sliders and Inputs
  els.borderSizeInput.addEventListener('input', (e) => {
    state.borderSize = parseInt(e.target.value);
    els.borderSizeVal.textContent = `${state.borderSize}px`;
    // Size changes require re-dilation and re-tracing
    runDebouncedTracePipeline();
  });
  
  els.borderSmoothnessInput.addEventListener('input', (e) => {
    state.smoothness = parseInt(e.target.value);
    els.borderSmoothnessVal.textContent = `${state.smoothness}%`;
    // Smoothness changes only require re-simplifying the cached raw contours
    renderSticker();
  });
  
  // Border Color
  els.borderColorInput.addEventListener('input', (e) => {
    state.borderColor = e.target.value;
    els.borderColorTextInput.value = e.target.value;
    renderSticker();
  });
  
  els.borderColorTextInput.addEventListener('input', (e) => {
    let val = e.target.value;
    if (!val.startsWith('#')) val = '#' + val;
    if (/^#[0-9A-F]{6}$/i.test(val)) {
      state.borderColor = val;
      els.borderColorInput.value = val;
      renderSticker();
    }
  });
  
  // Preset Colors
  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const color = e.target.dataset.color;
      state.borderColor = color;
      els.borderColorInput.value = color;
      els.borderColorTextInput.value = color.toUpperCase();
      renderSticker();
    });
  });
  
  // Shadow Toggle
  els.shadowToggle.addEventListener('change', (e) => {
    state.shadowEnabled = e.target.checked;
    if (state.shadowEnabled) {
      els.shadowSettingsPanel.classList.add('open');
    } else {
      els.shadowSettingsPanel.classList.remove('open');
    }
    renderSticker();
  });
  
  // Shadow Params
  els.shadowOpacityInput.addEventListener('input', (e) => {
    state.shadowOpacity = parseInt(e.target.value) / 100;
    els.shadowOpacityVal.textContent = `${e.target.value}%`;
    renderSticker();
  });
  
  els.shadowBlurInput.addEventListener('input', (e) => {
    state.shadowBlur = parseInt(e.target.value);
    els.shadowBlurVal.textContent = `${state.shadowBlur}px`;
    renderSticker();
  });
  
  els.shadowOffsetYInput.addEventListener('input', (e) => {
    state.shadowOffsetY = parseInt(e.target.value);
    els.shadowOffsetYVal.textContent = `${state.shadowOffsetY}px`;
    renderSticker();
  });
  
  els.shadowOffsetXInput.addEventListener('input', (e) => {
    state.shadowOffsetX = parseInt(e.target.value);
    els.shadowOffsetXVal.textContent = `${state.shadowOffsetX}px`;
    renderSticker();
  });
  
  els.shadowColorInput.addEventListener('input', (e) => {
    state.shadowColor = e.target.value;
    els.shadowColorTextInput.value = e.target.value;
    renderSticker();
  });
  
  els.shadowColorTextInput.addEventListener('input', (e) => {
    let val = e.target.value;
    if (!val.startsWith('#')) val = '#' + val;
    if (/^#[0-9A-F]{6}$/i.test(val)) {
      state.shadowColor = val;
      els.shadowColorInput.value = val;
      renderSticker();
    }
  });
  
  // Background Toggles
  const bgButtons = [els.bgToggleDark, els.bgToggleLight, els.bgToggleSolid];
  bgButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      bgButtons.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      
      const bg = e.target.dataset.bg;
      state.bgType = bg;
      
      els.previewWrapper.className = 'sticker-preview-wrapper';
      if (bg === 'dark') els.previewWrapper.classList.add('bg-checkers-dark');
      else if (bg === 'light') els.previewWrapper.classList.add('bg-checkers-light');
      else if (bg === 'solid') els.previewWrapper.classList.add('bg-solid-color');
    });
  });
  
  // Export Buttons
  els.btnExportSvg.addEventListener('click', exportSvgSticker);
  els.btnExportPng.addEventListener('click', exportPngSticker);
}

function syncSettingsFromUI() {
  state.borderSize = parseInt(els.borderSizeInput.value);
  state.borderColor = els.borderColorInput.value;
  state.smoothness = parseInt(els.borderSmoothnessInput.value);
  state.shadowEnabled = els.shadowToggle.checked;
  state.shadowOpacity = parseInt(els.shadowOpacityInput.value) / 100;
  state.shadowBlur = parseInt(els.shadowBlurInput.value);
  state.shadowOffsetY = parseInt(els.shadowOffsetYInput.value);
  state.shadowOffsetX = parseInt(els.shadowOffsetXInput.value);
  state.shadowColor = els.shadowColorInput.value;
}

// --- FILE LOADING PIPELINE ---

function handleDrop(e) {
  els.uploadZone.classList.remove('dragover');
  const dt = e.dataTransfer;
  const files = dt.files;
  if (files.length > 0) {
    processUploadedFile(files[0]);
  }
}

function handleFileSelect(e) {
  const files = e.target.files;
  if (files.length > 0) {
    processUploadedFile(files[0]);
  }
}

function showLoading(text) {
  els.loadingText.textContent = text;
  els.loadingOverlay.classList.add('active');
}

function hideLoading() {
  els.loadingOverlay.classList.remove('active');
}

function processUploadedFile(file) {
  state.originalFile = file;
  state.fileName = file.name;
  
  // Display name in UI
  els.fileNameDisplay.textContent = file.name;
  els.fileInfoSection.style.display = 'block';
  
  showLoading('Reading file...');
  
  const reader = new FileReader();
  
  if (file.name.endsWith('.svg') || file.type === 'image/svg+xml') {
    state.fileType = 'svg';
    reader.onload = function(e) {
      state.svgTextContent = e.target.result;
      state.svgInfo = parseSvgDimensions(state.svgTextContent);
      
      // Load into image for canvas tracing
      const cleanSvg = prepareSvgForCanvas(state.svgTextContent, state.svgInfo);
      const blob = new Blob([cleanSvg], {type: 'image/svg+xml;charset=utf-8'});
      const url = URL.createObjectURL(blob);
      
      const img = new Image();
      img.onload = function() {
        state.originalImage = img;
        state.originalWidth = state.svgInfo.width;
        state.originalHeight = state.svgInfo.height;
        URL.revokeObjectURL(url);
        
        hideLoading();
        runTracePipeline();
      };
      img.onerror = function() {
        hideLoading();
        alert('Error rendering SVG. Please ensure it is a valid SVG file.');
        resetApp();
      };
      img.src = url;
    };
    reader.readAsText(file);
  } else if (file.type.match('image.*')) {
    state.fileType = 'raster';
    reader.onload = function(e) {
      const img = new Image();
      img.onload = function() {
        state.originalImage = img;
        state.originalWidth = img.naturalWidth || img.width;
        state.originalHeight = img.naturalHeight || img.height;
        
        hideLoading();
        runTracePipeline();
      };
      img.onerror = function() {
        hideLoading();
        alert('Failed to load image. The file may be corrupt.');
        resetApp();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  } else {
    hideLoading();
    alert('Please upload an image file (PNG, JPG, SVG).');
  }
}

function resetApp() {
  state.originalFile = null;
  state.fileType = '';
  state.fileName = 'sticker';
  state.svgTextContent = '';
  state.svgInfo = null;
  state.originalImage = null;
  state.rawContours = [];
  
  els.fileUploadInput.value = '';
  els.fileInfoSection.style.display = 'none';
  els.btnExportSvg.disabled = true;
  els.btnExportPng.disabled = true;
  
  // Restore initial upload zone HTML
  els.previewContainer.innerHTML = `
    <label for="file-upload" class="upload-zone" id="upload-zone">
      <span class="upload-icon">✦</span>
      <h3 class="upload-title">Drop your image here</h3>
      <p class="upload-subtitle">Supports SVG, PNG, or JPG (transparency works best!)</p>
      <input type="file" id="file-upload" class="upload-input" accept=".svg,.png,.jpg,.jpeg">
    </label>
  `;
  
  // Re-link UI upload handler
  document.getElementById('file-upload').addEventListener('change', handleFileSelect);
  
  const zone = document.getElementById('upload-zone');
  zone.addEventListener('dragover', () => zone.classList.add('dragover'));
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', handleDrop);
}

// --- SVG PARSING HELPERS ---

function parseSvgDimensions(svgText) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (!svgEl) return { width: 500, height: 500, viewBoxX: 0, viewBoxY: 0 };
  
  let width = parseFloat(svgEl.getAttribute('width'));
  let height = parseFloat(svgEl.getAttribute('height'));
  
  let viewBoxX = 0;
  let viewBoxY = 0;
  const viewBox = svgEl.getAttribute('viewBox');
  if (viewBox) {
    const parts = viewBox.split(/[\s,]+/).map(parseFloat);
    if (parts.length === 4) {
      viewBoxX = parts[0];
      viewBoxY = parts[1];
      if (isNaN(width)) width = parts[2];
      if (isNaN(height)) height = parts[3];
    }
  }
  
  return {
    width: width || 500,
    height: height || 500,
    viewBoxX: viewBoxX,
    viewBoxY: viewBoxY,
    viewBoxWidth: width || 500,
    viewBoxHeight: height || 500
  };
}

/**
 * Prepares the SVG string to render onto a canvas by adding required XML namespaces
 */
function prepareSvgForCanvas(svgText, info) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (!svgEl) return svgText;
  
  // Ensure namespacing is set
  svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svgEl.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  
  // Force clean dimensions so canvas draws it correctly
  svgEl.setAttribute('width', info.width);
  svgEl.setAttribute('height', info.height);
  
  return new XMLSerializer().serializeToString(doc);
}

// --- DEBOUNCING TRACE PIPELINE ---
let traceTimeout = null;
function runDebouncedTracePipeline() {
  if (traceTimeout) clearTimeout(traceTimeout);
  traceTimeout = setTimeout(() => {
    runTracePipeline();
  }, 100);
}

// --- CONTOUR TRACING PIPELINE ---

function runTracePipeline() {
  if (!state.originalImage) return;
  
  showLoading('Calculating sticker boundary...');
  
  // Run tracing in a setTimeout so the UI loading overlay displays
  setTimeout(() => {
    const W = state.originalWidth;
    const H = state.originalHeight;
    const B = state.borderSize;
    
    // Safety margin to prevent boundary cut-off
    const margin = Math.max(20, state.shadowBlur + Math.abs(state.shadowOffsetY) + Math.abs(state.shadowOffsetX));
    
    // Performance Downscale Factor
    const maxProcessDim = 1000;
    const maxDim = Math.max(W, H);
    const scale = maxDim > maxProcessDim ? maxProcessDim / maxDim : 1.0;
    
    const pW = W * scale;
    const pH = H * scale;
    const pB = B * scale;
    const pM = margin * scale;
    const offset = pB + pM;
    
    // 1. Create Silhouette Canvas
    const silCanvas = document.createElement('canvas');
    silCanvas.width = Math.round(pW + 2 * offset);
    silCanvas.height = Math.round(pH + 2 * offset);
    const silCtx = silCanvas.getContext('2d');
    
    silCtx.imageSmoothingEnabled = true;
    silCtx.imageSmoothingQuality = 'high';
    
    // Draw original image centered
    silCtx.drawImage(state.originalImage, offset, offset, pW, pH);
    
    // Fill alpha with solid color to create silhouette
    silCtx.globalCompositeOperation = 'source-in';
    silCtx.fillStyle = '#ffffff';
    silCtx.fillRect(0, 0, silCanvas.width, silCanvas.height);
    
    // 2. Create Dilated Canvas
    const dilCanvas = document.createElement('canvas');
    dilCanvas.width = silCanvas.width;
    dilCanvas.height = silCanvas.height;
    const dilCtx = dilCanvas.getContext('2d');
    
    dilCtx.clearRect(0, 0, dilCanvas.width, dilCanvas.height);
    
    // If border size is 0, we don't dilate; just copy the silhouette
    if (B === 0) {
      dilCtx.drawImage(silCanvas, 0, 0);
    } else {
      // Dilate silhouette by drawing offset in circle
      const steps = Math.max(16, Math.min(128, Math.round(pB * 2.5)));
      for (let i = 0; i < steps; i++) {
        const angle = (i / steps) * 2 * Math.PI;
        const dx = pB * Math.cos(angle);
        const dy = pB * Math.sin(angle);
        dilCtx.drawImage(silCanvas, dx, dy);
      }
    }
    
    // 3. Trace Contours
    const imgData = dilCtx.getImageData(0, 0, dilCanvas.width, dilCanvas.height);
    const data = imgData.data;
    const width = dilCanvas.width;
    const height = dilCanvas.height;
    const threshold = 50;
    
    const visited = new Uint8Array(width * height);
    const contours = [];
    
    // Helper to read alpha
    function getAlpha(x, y) {
      if (x < 0 || x >= width || y < 0 || y >= height) return 0;
      return data[(y * width + x) * 4 + 3];
    }
    
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        
        // Start trace on alpha transition (transparent -> opaque) & not visited yet
        if (data[idx * 4 + 3] >= threshold && !visited[idx]) {
          // Is it a boundary transition?
          if (getAlpha(x - 1, y) < threshold) {
            // Check if point is inside already traced contours to skip internal holes
            const pt = {x: x, y: y};
            let insideExisting = false;
            for (let c of contours) {
              if (isPointInPolygon(pt, c)) {
                insideExisting = true;
                break;
              }
            }
            
            if (!insideExisting) {
              const contour = traceContour(x, y, width, height, data, visited, threshold);
              if (contour && contour.length > 3) {
                // Upscale coordinates back to original size
                const upscaledContour = contour.map(p => ({
                  x: p.x / scale,
                  y: p.y / scale
                }));
                contours.push(upscaledContour);
              }
            }
          }
        }
      }
    }
    
    state.rawContours = contours;
    hideLoading();
    renderSticker();
  }, 30);
}

/**
 * Moore-Neighborhood contour-tracing walker
 */
function traceContour(startX, startY, width, height, data, visited, threshold) {
  const contour = [];
  let currX = startX;
  let currY = startY;
  
  // 8 neighboring directions (0 is Up, clockwise to 7)
  const dirX = [0, 1, 1, 1, 0, -1, -1, -1];
  const dirY = [-1, -1, 0, 1, 1, 1, 0, -1];
  
  let dir = 6; // start scanning looking left (direction we came from is assumed right)
  let firstStep = true;
  
  const loopLimit = width * height;
  let iterations = 0;
  
  while (iterations++ < loopLimit) {
    contour.push({x: currX, y: currY});
    visited[currY * width + currX] = 1;
    
    let found = false;
    // Scan clockwise from backtracked direction
    // backtrack = (dir + 4) % 8. Clockwise next = (backtrack + 1) % 8 = (dir + 5) % 8
    const startDir = (dir + 5) % 8;
    for (let i = 0; i < 8; i++) {
      const scanDir = (startDir + i) % 8;
      const nx = currX + dirX[scanDir];
      const ny = currY + dirY[scanDir];
      
      if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
        const alphaIdx = (ny * width + nx) * 4 + 3;
        if (data[alphaIdx] >= threshold) {
          currX = nx;
          currY = ny;
          dir = scanDir;
          found = true;
          break;
        }
      }
    }
    
    if (!found) break; // Isolated single pixel
    
    if (currX === startX && currY === startY) {
      if (firstStep) {
        firstStep = false;
      } else {
        break; // Returned to start
      }
    }
  }
  
  return contour;
}

/**
 * Ray-casting algorithm to detect if a point lies inside a polygon
 */
function isPointInPolygon(point, polygon) {
  let x = point.x, y = point.y;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    let xi = polygon[i].x, yi = polygon[i].y;
    let xj = polygon[j].x, yj = polygon[j].y;
    
    let intersect = ((yi > y) !== (yj > y))
        && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

// --- CURVE SIMPLIFICATION (RDP) & SMOOTHING ---

function getSqSegDist(p, p1, p2) {
  let x = p1.x;
  let y = p1.y;
  let dx = p2.x - x;
  let dy = p2.y - y;
  
  if (dx !== 0 || dy !== 0) {
    const t = ((p.x - x) * dx + (p.y - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) {
      x = p2.x;
      y = p2.y;
    } else if (t > 0) {
      x += dx * t;
      y += dy * t;
    }
  }
  
  dx = p.x - x;
  dy = p.y - y;
  return dx * dx + dy * dy;
}

function rdpSimplify(points, epsilon) {
  const len = points.length;
  if (len <= 2) return points;
  
  let maxSqDist = 0;
  let index = 0;
  const end = len - 1;
  
  for (let i = 1; i < end; i++) {
    const sqDist = getSqSegDist(points[i], points[0], points[end]);
    if (sqDist > maxSqDist) {
      index = i;
      maxSqDist = sqDist;
    }
  }
  
  if (maxSqDist > epsilon * epsilon) {
    const results1 = rdpSimplify(points.slice(0, index + 1), epsilon);
    const results2 = rdpSimplify(points.slice(index), epsilon);
    return results1.slice(0, results1.length - 1).concat(results2);
  } else {
    return [points[0], points[end]];
  }
}

/**
 * Connects points with Bezier curves using localized tangents
 */
function pointsToSvgPath(points, tension) {
  if (points.length < 2) return '';
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y} Z`;
  }
  
  let pathData = `M ${points[0].x} ${points[0].y}`;
  const n = points.length;
  
  for (let i = 0; i < n; i++) {
    const p0 = points[i];
    const p1 = points[(i + 1) % n];
    const pMinus = points[(i - 1 + n) % n];
    const pPlus = points[(i + 2) % n];
    
    // Tangent vectors controlling curvature
    const cp1x = p0.x + tension * (p1.x - pMinus.x);
    const cp1y = p0.y + tension * (p1.y - pMinus.y);
    
    const cp2x = p1.x - tension * (pPlus.x - p0.x);
    const cp2y = p1.y - tension * (pPlus.y - p0.y);
    
    pathData += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  
  pathData += ' Z';
  return pathData;
}

// --- RENDER STICKER VIEW ---

function renderSticker() {
  if (state.rawContours.length === 0) return;
  
  const finalSvgString = generateSvgString();
  els.previewContainer.innerHTML = finalSvgString;
  
  els.btnExportSvg.disabled = false;
  els.btnExportPng.disabled = false;
}

/**
 * Builds the complete formatted output SVG XML string based on settings and inputs
 */
function generateSvgString() {
  const W = state.originalWidth;
  const H = state.originalHeight;
  const B = state.borderSize;
  const margin = Math.max(20, state.shadowBlur + Math.abs(state.shadowOffsetY) + Math.abs(state.shadowOffsetX));
  
  const offset = B + margin;
  const viewBoxW = Math.round(W + 2 * offset);
  const viewBoxH = Math.round(H + 2 * offset);
  
  // Calculate simplification and tension factors based on Smoothness slider
  // 0% -> tight/sharp (low epsilon, zero tension)
  // 100% -> blobby/round (high epsilon, high tension)
  const epsilon = 0.05 + (state.smoothness / 100) * 3.5;
  const tension = (state.smoothness / 100) * 0.22;
  
  // Simplify and generate vector path data for each boundary contour
  let pathData = '';
  for (let contour of state.rawContours) {
    const simplified = rdpSimplify(contour, epsilon);
    pathData += pointsToSvgPath(simplified, tension) + ' ';
  }
  
  // Shadow filter markup
  let filterDef = '';
  let filterAttr = '';
  if (state.shadowEnabled) {
    filterDef = `
    <filter id="sticker-shadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="${state.shadowOffsetX}" dy="${state.shadowOffsetY}" stdDeviation="${state.shadowBlur}" flood-color="${state.shadowColor}" flood-opacity="${state.shadowOpacity}" />
    </filter>`;
    filterAttr = 'filter="url(#sticker-shadow)"';
  }
  
  // Border Path markup
  let borderPathElement = '';
  if (pathData.trim() !== '') {
    borderPathElement = `<path d="${pathData.trim()}" fill="${state.borderColor}" stroke="${state.borderColor}" stroke-width="1" stroke-linejoin="round" stroke-linecap="round" />`;
  }
  
  // Source alignment inside SVG
  let innerSource = '';
  
  if (state.fileType === 'svg') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(state.svgTextContent, 'image/svg+xml');
    const svgEl = doc.querySelector('svg');
    
    // Extract defs, style, and general nodes
    const defsElements = Array.from(doc.querySelectorAll('defs'));
    const defsHtml = defsElements.map(el => el.innerHTML).join('\n');
    
    const styleElements = Array.from(doc.querySelectorAll('style'));
    const styleHtml = styleElements.map(el => el.outerHTML).join('\n');
    
    // Grab all contents except style and defs tags
    const childNodes = [];
    for (let child of svgEl.children) {
      const tagName = child.tagName.toLowerCase();
      if (tagName !== 'defs' && tagName !== 'style') {
        childNodes.push(child.outerHTML);
      }
    }
    const elementsHtml = childNodes.join('\n');
    
    // Adjust viewBox translation
    const tx = offset - (state.svgInfo.viewBoxX || 0);
    const ty = offset - (state.svgInfo.viewBoxY || 0);
    
    innerSource = `
    <defs>
      ${defsHtml}
      ${styleHtml}
      ${filterDef}
    </defs>
    <g ${filterAttr}>
      ${borderPathElement}
      <g transform="translate(${tx}, ${ty})">
        ${elementsHtml}
      </g>
    </g>`;
  } else {
    // Raster image embed (base64 PNG)
    const tx = offset;
    const ty = offset;
    
    innerSource = `
    <defs>
      ${filterDef}
    </defs>
    <g ${filterAttr}>
      ${borderPathElement}
      <image xlink:href="${state.originalImage.src}" x="${tx}" y="${ty}" width="${W}" height="${H}" />
    </g>`;
  }
  
  return `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${viewBoxW} ${viewBoxH}" width="${viewBoxW}" height="${viewBoxH}">
  ${innerSource}
</svg>`;
}

// --- EXPORTS ---

function exportSvgSticker() {
  if (state.rawContours.length === 0) return;
  
  const svgText = generateSvgString();
  const blob = new Blob([svgText], {type: 'image/svg+xml;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  
  const baseName = state.fileName.replace(/\.[^/.]+$/, "");
  const link = document.createElement('a');
  link.download = `${baseName}-sticker.svg`;
  link.href = url;
  link.click();
  
  URL.revokeObjectURL(url);
}

function exportPngSticker() {
  if (state.rawContours.length === 0) return;
  
  showLoading('Exporting high-resolution PNG...');
  
  setTimeout(() => {
    const svgText = generateSvgString();
    
    // Find dimensions
    const W = state.originalWidth;
    const H = state.originalHeight;
    const B = state.borderSize;
    const margin = Math.max(20, state.shadowBlur + Math.abs(state.shadowOffsetY) + Math.abs(state.shadowOffsetX));
    
    const offset = B + margin;
    const viewBoxW = Math.round(W + 2 * offset);
    const viewBoxH = Math.round(H + 2 * offset);
    
    const blob = new Blob([svgText], {type: 'image/svg+xml;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    
    const img = new Image();
    img.onload = function() {
      // Create high-res canvas
      const canvas = document.createElement('canvas');
      canvas.width = viewBoxW;
      canvas.height = viewBoxH;
      const ctx = canvas.getContext('2d');
      
      // Draw image
      ctx.drawImage(img, 0, 0);
      
      try {
        const pngData = canvas.toDataURL('image/png');
        const baseName = state.fileName.replace(/\.[^/.]+$/, "");
        const link = document.createElement('a');
        link.download = `${baseName}-sticker.png`;
        link.href = pngData;
        link.click();
      } catch (err) {
        alert('PNG export failed due to security restrictions on pixel reading. Exporting SVGs will still work fine.');
        console.error(err);
      }
      
      URL.revokeObjectURL(url);
      hideLoading();
    };
    img.onerror = function() {
      hideLoading();
      alert('PNG export failed. Please try exporting as SVG.');
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }, 100);
}
