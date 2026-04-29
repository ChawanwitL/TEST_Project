const state = {
  datasetName: "Synthetic demo well",
  curves: [],
  curveUnits: {},
  rows: [],
  activeTool: "resolution"
};

const tabButtons = document.querySelectorAll(".tab-button");
const panels = document.querySelectorAll(".tool-panel");
const lasFileInput = document.querySelector("#lasFile");
const datasetName = document.querySelector("#datasetName");
const sampleCount = document.querySelector("#sampleCount");
const curveCount = document.querySelector("#curveCount");
const curveChips = document.querySelector("#curveChips");
const resolutionForm = document.querySelector("#resolutionForm");
const upscaleForm = document.querySelector("#upscaleForm");
const crossplotForm = document.querySelector("#crossplotForm");
const forwardForm = document.querySelector("#forwardForm");
const spectralForm = document.querySelector("#spectralForm");

const frequencyInput = document.querySelector("#frequencyInput");
const sonicCurveSelect = document.querySelector("#sonicCurveSelect");
const velocityFallbackInput = document.querySelector("#velocityFallbackInput");
const resolutionStatus = document.querySelector("#resolutionStatus");
const velocityMetric = document.querySelector("#velocityMetric");
const wavelengthMetric = document.querySelector("#wavelengthMetric");
const resolutionMetric = document.querySelector("#resolutionMetric");

const upscaleCurveSelect = document.querySelector("#upscaleCurveSelect");
const blockSizeInput = document.querySelector("#blockSizeInput");
const upscaleMethodSelect = document.querySelector("#upscaleMethodSelect");
const upscaleTable = document.querySelector("#upscaleTable");

const xCurveSelect = document.querySelector("#xCurveSelect");
const yCurveSelect = document.querySelector("#yCurveSelect");
const colorCurveSelect = document.querySelector("#colorCurveSelect");
const fitMethodSelect = document.querySelector("#fitMethodSelect");
const opacityInput = document.querySelector("#opacityInput");
const pointCountMetric = document.querySelector("#pointCountMetric");
const correlationMetric = document.querySelector("#correlationMetric");
const fitEquationMetric = document.querySelector("#fitEquationMetric");
const xRangeMetric = document.querySelector("#xRangeMetric");
const yRangeMetric = document.querySelector("#yRangeMetric");

const formationModelInput = document.querySelector("#formationModelInput");
const forwardFrequencyInput = document.querySelector("#forwardFrequencyInput");
const forwardWaveletLengthInput = document.querySelector("#forwardWaveletLengthInput");
const forwardPolaritySelect = document.querySelector("#forwardPolaritySelect");
const forwardTraceCountInput = document.querySelector("#forwardTraceCountInput");
const forwardReliefInput = document.querySelector("#forwardReliefInput");
const forwardStatus = document.querySelector("#forwardStatus");
const aiRangeMetric = document.querySelector("#aiRangeMetric");
const rcRangeMetric = document.querySelector("#rcRangeMetric");
const syntheticPeakMetric = document.querySelector("#syntheticPeakMetric");
const forwardSampleMetric = document.querySelector("#forwardSampleMetric");

const resolutionCanvas = document.querySelector("#resolutionCanvas");
const upscaleCanvas = document.querySelector("#upscaleCanvas");
const crossplotCanvas = document.querySelector("#crossplotCanvas");
const forwardCanvas = document.querySelector("#forwardCanvas");
const spectralCanvas = document.querySelector("#spectralCanvas");

const spectralThicknessInput = document.querySelector("#spectralThicknessInput");
const spectralVelocityInput = document.querySelector("#spectralVelocityInput");
const spectralLowInput = document.querySelector("#spectralLowInput");
const spectralHighInput = document.querySelector("#spectralHighInput");
const spectralCyclesInput = document.querySelector("#spectralCyclesInput");
const spectralStatus = document.querySelector("#spectralStatus");
const targetTwtMetric = document.querySelector("#targetTwtMetric");
const centerFrequencyMetric = document.querySelector("#centerFrequencyMetric");
const frequencySetMetric = document.querySelector("#frequencySetMetric");
const windowLengthMetric = document.querySelector("#windowLengthMetric");
const frequencyNotes = document.querySelector("#frequencyNotes");

function generateSyntheticDataset() {
  const rows = [];
  for (let i = 0; i <= 360; i += 1) {
    const depth = 2200 + i * 0.5;
    const sand = Math.sin(i / 18) * 0.5 + Math.sin(i / 47) * 0.5;
    const shale = Math.max(0, Math.min(1, 0.52 + sand * 0.42));
    const gr = 38 + shale * 82 + Math.sin(i / 5) * 6;
    const rhob = 2.18 + shale * 0.34 + Math.cos(i / 21) * 0.035;
    const nphi = 0.28 - shale * 0.14 + Math.sin(i / 13) * 0.018;
    const dt = 58 + shale * 28 + Math.cos(i / 29) * 3;
    const ai = rhob * (304800 / dt);
    rows.push({ DEPT: depth, GR: gr, RHOB: rhob, NPHI: nphi, DT: dt, AI: ai });
  }
  return {
    datasetName: "Synthetic demo well",
    curves: ["DEPT", "GR", "RHOB", "NPHI", "DT", "AI"],
    curveUnits: {
      DEPT: "m",
      GR: "API",
      RHOB: "g/cc",
      NPHI: "v/v",
      DT: "us/ft",
      AI: "kg/m2s"
    },
    rows
  };
}

function parseLas(text, fileName) {
  const lines = text.split(/\r?\n/);
  let inCurveSection = false;
  let inAsciiSection = false;
  const curves = [];
  const curveUnits = {};
  const rows = [];
  const nullValues = new Set(["-999.25", "-999.2500", "-999", "-9999"]);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    if (line.startsWith("~")) {
      const section = line.toUpperCase();
      inCurveSection = section.startsWith("~C");
      inAsciiSection = section.startsWith("~A");
      if (inAsciiSection) {
        const asciiHeader = line.slice(2).trim().split(/\s+/).filter(Boolean);
        if (asciiHeader.length > 1) {
          curves.length = 0;
          asciiHeader.forEach((curve) => curves.push(curve.toUpperCase()));
        }
      }
      continue;
    }

    if (inCurveSection) {
      const mnemonicMatch = line.match(/^([A-Za-z][A-Za-z0-9_]*)\s*\.\s*([^\s:]*)?/);
      const mnemonic = mnemonicMatch ? mnemonicMatch[1].toUpperCase() : "";
      if (mnemonic && !curves.includes(mnemonic)) {
        curves.push(mnemonic.toUpperCase());
      }
      if (mnemonic && mnemonicMatch[2]) {
        curveUnits[mnemonic] = mnemonicMatch[2];
      }
    }

    if (inAsciiSection) {
      const values = line.split(/\s+/);
      if (values.length < 2) continue;
      const row = {};
      curves.forEach((curve, index) => {
        const value = values[index];
        const numeric = Number(value);
        row[curve] = Number.isFinite(numeric) && !nullValues.has(value) ? numeric : null;
      });
      rows.push(row);
    }
  }

  if (!curves.length || !rows.length) {
    throw new Error("No LAS curve or ASCII data section found.");
  }

  return { datasetName: fileName, curves, curveUnits, rows };
}

function setDataset(nextDataset) {
  state.datasetName = nextDataset.datasetName;
  state.curves = nextDataset.curves;
  state.curveUnits = nextDataset.curveUnits || {};
  state.rows = nextDataset.rows;
  renderDatasetStatus();
  populateCurveSelectors();
  renderResolution();
  renderUpscaling();
  renderCrossplot();
  renderForwardModel();
  renderSpectralFrequency();
}

function renderDatasetStatus() {
  datasetName.textContent = state.datasetName;
  sampleCount.textContent = state.rows.length.toLocaleString();
  curveCount.textContent = state.curves.length.toLocaleString();
  curveChips.innerHTML = state.curves
    .map((curve) => {
      const values = getValidValues(curve);
      const unit = getCurveUnit(curve);
      return `<span class="curve-chip"><strong>${curve}</strong>${unit ? unit + ", " : ""}${values.length.toLocaleString()} values</span>`;
    })
    .join("");
}

function populateCurveSelectors() {
  const depthCurve = getDepthCurve();
  const usableCurves = state.curves.filter((curve) => curve !== depthCurve && getValidValues(curve).length > 2);
  const sonicCurves = usableCurves.filter((curve) => /^(DT|DTC|DTCO|DTP|AC|SONIC)$/i.test(curve));
  const densityCurves = usableCurves.filter((curve) => /^(RHOB|RHOZ|DEN|DENS|DENSITY)$/i.test(curve));
  const preferredX = usableCurves.includes("NPHI") ? "NPHI" : usableCurves[0];
  const preferredY = usableCurves.includes("RHOB") ? "RHOB" : usableCurves[1] || usableCurves[0];
  const preferredColor = usableCurves.includes("GR") ? "GR" : depthCurve;
  const options = usableCurves.map((curve) => `<option value="${curve}">${curveLabel(curve)}</option>`).join("");
  const colorOptions = [depthCurve, ...usableCurves].filter((curve) => state.curves.includes(curve)).map((curve) => `<option value="${curve}">${curveLabel(curve)}</option>`).join("");
  const sonicOptions = [
    ...sonicCurves.map((curve) => `<option value="${curve}">${curveLabel(curve)}</option>`),
    `<option value="">Use fallback velocity</option>`
  ].join("");

  sonicCurveSelect.innerHTML = sonicOptions;
  upscaleCurveSelect.innerHTML = options;
  xCurveSelect.innerHTML = options;
  yCurveSelect.innerHTML = options;
  colorCurveSelect.innerHTML = colorOptions;

  sonicCurveSelect.value = sonicCurves[0] || "";
  upscaleCurveSelect.value = usableCurves.includes("DT") ? "DT" : usableCurves[0] || "";
  xCurveSelect.value = preferredX || "";
  yCurveSelect.value = preferredY || "";
  colorCurveSelect.value = preferredColor;
}

function getDepthCurve() {
  return state.curves.find((curve) => ["DEPT", "DEPTH", "MD", "TVD", "TVDSS"].includes(curve.toUpperCase())) || state.curves[0];
}

function getValidValues(curve) {
  return state.rows.map((row) => row[curve]).filter((value) => Number.isFinite(value));
}

function getCurveUnit(curve) {
  return state.curveUnits[curve] || "";
}

function curveLabel(curve) {
  const unit = getCurveUnit(curve);
  return unit ? `${curve} (${unit})` : curve;
}

function getExtent(values) {
  return [Math.min(...values), Math.max(...values)];
}

function resizeCanvas(canvas) {
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(360, Math.floor(rect.width * ratio));
  canvas.height = Math.max(260, Math.floor((rect.height || canvas.clientHeight || 320) * ratio));
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { ctx, width: canvas.width / ratio, height: canvas.height / ratio };
}

function clearCanvas(canvas, title) {
  const { ctx, width, height } = resizeCanvas(canvas);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#fbfcfb";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#15211f";
  ctx.font = "700 14px system-ui";
  ctx.fillText(title, 18, 26);
  return { ctx, width, height };
}

function drawAxes(ctx, bounds, labels) {
  const { left, top, right, bottom } = bounds;
  ctx.strokeStyle = "#cfd7d2";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left, bottom);
  ctx.lineTo(right, bottom);
  ctx.stroke();
  ctx.fillStyle = "#62706b";
  ctx.font = "12px system-ui";
  ctx.fillText(labels.x, (left + right) / 2 - Math.min(90, labels.x.length * 3), bottom + 34);
  ctx.save();
  const yLabelOffset = labels.yLabelOffset || 66;
  ctx.translate(Math.max(12, left - yLabelOffset), (top + bottom) / 2 + 28);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(labels.y, 0, 0);
  ctx.restore();

  if (Number.isFinite(labels.xMin) && Number.isFinite(labels.xMax)) {
    for (let i = 0; i <= 4; i += 1) {
      const value = labels.xMin + ((labels.xMax - labels.xMin) * i) / 4;
      const x = mapValue(value, labels.xMin, labels.xMax, left, right);
      ctx.strokeStyle = "#e5ebe7";
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
      ctx.stroke();
      ctx.fillStyle = "#62706b";
      ctx.fillText(formatTick(value), x - 12, bottom + 17);
    }
  }

  if (Number.isFinite(labels.yMin) && Number.isFinite(labels.yMax)) {
    for (let i = 0; i <= 4; i += 1) {
      const value = labels.yMin + ((labels.yMax - labels.yMin) * i) / 4;
      const y = labels.yDirection === "down" ? mapValue(value, labels.yMin, labels.yMax, top, bottom) : mapValue(value, labels.yMin, labels.yMax, bottom, top);
      ctx.strokeStyle = "#e5ebe7";
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
      ctx.fillStyle = "#62706b";
      ctx.fillText(formatTick(value), 8, y + 4);
    }
  }
}

function formatTick(value) {
  const abs = Math.abs(value);
  if (abs >= 1000) return value.toFixed(0);
  if (abs >= 100) return value.toFixed(1);
  if (abs >= 10) return value.toFixed(1);
  return value.toFixed(2);
}

function mapValue(value, min, max, outMin, outMax) {
  if (max === min) return (outMin + outMax) / 2;
  return outMin + ((value - min) / (max - min)) * (outMax - outMin);
}

function renderResolution() {
  const frequency = Number(frequencyInput.value);
  const sonicCurve = sonicCurveSelect.value;
  const fallbackVelocity = Number(velocityFallbackInput.value);
  const depthCurve = getDepthCurve();
  const trends = state.rows
    .map((row) => {
      const depth = row[depthCurve];
      const velocity = sonicCurve ? sonicToVelocity(row[sonicCurve], getCurveUnit(sonicCurve)) : fallbackVelocity;
      if (!Number.isFinite(depth) || !Number.isFinite(velocity) || velocity <= 0) return null;
      const wavelength = velocity / frequency;
      const verticalResolution = wavelength / 4;
      return { depth, velocity, wavelength, verticalResolution };
    })
    .filter(Boolean);

  const averageVelocity = trends.length ? average(trends.map((point) => point.velocity), "mean") : fallbackVelocity;
  const averageWavelength = trends.length ? average(trends.map((point) => point.wavelength), "mean") : fallbackVelocity / frequency;
  const averageResolution = trends.length ? average(trends.map((point) => point.verticalResolution), "mean") : averageWavelength / 4;

  velocityMetric.textContent = `${averageVelocity.toFixed(0)} m/s`;
  wavelengthMetric.textContent = `${averageWavelength.toFixed(1)} m`;
  resolutionMetric.textContent = `${averageResolution.toFixed(1)} m`;

  resolutionStatus.className = "status-pill";
  if (!trends.length) {
    resolutionStatus.textContent = "No sonic data";
    resolutionStatus.classList.add("risk");
  } else {
    resolutionStatus.textContent = sonicCurve ? "DT velocity" : "Fallback velocity";
    resolutionStatus.classList.add("good");
  }

  const { ctx, width, height } = clearCanvas(resolutionCanvas, "Resolution depth trend from sonic velocity");
  if (!trends.length) return;

  const depths = trends.map((point) => point.depth);
  const resolutions = trends.map((point) => point.verticalResolution);
  const [minDepth, maxDepth] = getExtent(depths);
  const [minResolution, maxResolution] = getExtent(resolutions);
  const bounds = { left: 92, top: 48, right: width - 26, bottom: height - 48 };

  drawAxes(ctx, bounds, {
    x: "Vertical resolution (m)",
    y: curveLabel(depthCurve),
    xMin: minResolution,
    xMax: maxResolution,
    yMin: minDepth,
    yMax: maxDepth,
    yDirection: "down",
    yLabelOffset: 78
  });

  drawDepthCurve(ctx, trends, bounds, "verticalResolution", minResolution, maxResolution, minDepth, maxDepth, "#166d7a");
}

function sonicToVelocity(value, unit) {
  if (!Number.isFinite(value) || value <= 0) return null;
  const normalizedUnit = unit.toLowerCase().replace(/\s+/g, "");
  if (normalizedUnit.includes("us/m") || normalizedUnit.includes("usec/m")) {
    return 1000000 / value;
  }
  return 304800 / value;
}

function drawDepthCurve(ctx, rows, bounds, key, minX, maxX, minDepth, maxDepth, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  rows.forEach((point, index) => {
    const x = mapValue(point[key], minX, maxX, bounds.left, bounds.right);
    const y = mapValue(point.depth, minDepth, maxDepth, bounds.top, bounds.bottom);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function average(values, method) {
  if (!values.length) return null;
  if (method === "median") {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }
  if (method === "harmonic") {
    const positive = values.filter((value) => value > 0);
    return positive.length ? positive.length / positive.reduce((sum, value) => sum + 1 / value, 0) : null;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function computeUpscaledBlocks(curve, blockSize, method) {
  const depthCurve = getDepthCurve();
  const rows = state.rows.filter((row) => Number.isFinite(row[depthCurve]) && Number.isFinite(row[curve]));
  if (!rows.length) return [];
  const [minDepth, maxDepth] = getExtent(rows.map((row) => row[depthCurve]));

  if (method === "moving-average") {
    return computeMovingAverageResample(rows, depthCurve, curve, blockSize, minDepth, maxDepth);
  }

  const blockMap = new Map();

  rows.forEach((row) => {
    const index = Math.floor((row[depthCurve] - minDepth) / blockSize);
    const top = minDepth + index * blockSize;
    const key = top.toFixed(6);
    if (!blockMap.has(key)) {
      blockMap.set(key, { top, base: Math.min(top + blockSize, maxDepth), values: [] });
    }
    blockMap.get(key).values.push(row[curve]);
  });

  return [...blockMap.values()]
    .sort((a, b) => a.top - b.top)
    .map((block) => ({
      top: block.top,
      base: block.base,
      samples: block.values.length,
      value: average(block.values, method)
    }))
    .filter((block) => block.value !== null);
}

function computeMovingAverageResample(rows, depthCurve, curve, sampleRate, minDepth, maxDepth) {
  const halfWindow = sampleRate / 2;
  const blocks = [];
  let rowStart = 0;

  for (let center = minDepth; center <= maxDepth; center += sampleRate) {
    const top = Math.max(minDepth, center - halfWindow);
    const base = Math.min(maxDepth, center + halfWindow);
    while (rowStart < rows.length && rows[rowStart][depthCurve] < top) {
      rowStart += 1;
    }
    const values = [];
    for (let i = rowStart; i < rows.length && rows[i][depthCurve] <= base; i += 1) {
      values.push(rows[i][curve]);
    }
    const value = average(values, "mean");
    if (value !== null) {
      blocks.push({ top, base, center, samples: values.length, value });
    }
  }

  return blocks;
}

function renderUpscaling() {
  const curve = upscaleCurveSelect.value;
  if (!curve) return;
  const blockSize = Number(blockSizeInput.value);
  const method = upscaleMethodSelect.value;
  const depthCurve = getDepthCurve();
  const rows = state.rows.filter((row) => Number.isFinite(row[depthCurve]) && Number.isFinite(row[curve]));
  const blocks = computeUpscaledBlocks(curve, blockSize, method);

  upscaleTable.innerHTML = blocks
    .slice(0, 80)
    .map((block) => `<tr><td>${block.top.toFixed(1)}</td><td>${block.base.toFixed(1)}</td><td>${block.samples}</td><td>${block.value.toFixed(3)}</td></tr>`)
    .join("");

  const { ctx, width, height } = clearCanvas(upscaleCanvas, `${curveLabel(curve)} raw log and ${blockSize} m blocking`);
  const bounds = { left: 64, top: 44, right: width - 28, bottom: height - 36 };
  if (!rows.length) return;

  const [minDepth, maxDepth] = getExtent(rows.map((row) => row[depthCurve]));
  const [minValue, maxValue] = getExtent(rows.map((row) => row[curve]));
  drawAxes(ctx, bounds, {
    x: curveLabel(curve),
    y: curveLabel(depthCurve),
    xMin: minValue,
    xMax: maxValue,
    yMin: minDepth,
    yMax: maxDepth,
    yDirection: "down",
    yLabelOffset: 78
  });

  ctx.strokeStyle = "rgba(22, 109, 122, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  rows.forEach((row, index) => {
    const x = mapValue(row[curve], minValue, maxValue, bounds.left, bounds.right);
    const y = mapValue(row[depthCurve], minDepth, maxDepth, bounds.top, bounds.bottom);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  drawUpscaledCurve(ctx, blocks, bounds, minValue, maxValue, minDepth, maxDepth, method);
}

function drawUpscaledCurve(ctx, blocks, bounds, minValue, maxValue, minDepth, maxDepth, method) {
  ctx.strokeStyle = "#c17b21";
  ctx.lineWidth = 3;
  ctx.beginPath();

  blocks.forEach((block, index) => {
    const depth = method === "moving-average" ? block.center : (block.top + block.base) / 2;
    const x = mapValue(block.value, minValue, maxValue, bounds.left, bounds.right);
    const y = mapValue(depth, minDepth, maxDepth, bounds.top, bounds.bottom);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });

  ctx.stroke();

  if (method !== "moving-average") {
    ctx.fillStyle = "#c17b21";
    blocks.forEach((block) => {
      const depth = (block.top + block.base) / 2;
      const x = mapValue(block.value, minValue, maxValue, bounds.left, bounds.right);
      const y = mapValue(depth, minDepth, maxDepth, bounds.top, bounds.bottom);
      ctx.beginPath();
      ctx.arc(x, y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function correlation(points) {
  if (points.length < 3) return 0;
  const meanX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const meanY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  let numerator = 0;
  let sumX = 0;
  let sumY = 0;
  points.forEach((point) => {
    const dx = point.x - meanX;
    const dy = point.y - meanY;
    numerator += dx * dy;
    sumX += dx * dx;
    sumY += dy * dy;
  });
  return numerator / Math.sqrt(sumX * sumY);
}

function fitCrossplot(points, method) {
  if (method === "none" || points.length < 3) {
    return { equation: "-", r2: 0, predict: null };
  }

  if (method === "linear") {
    const meanX = average(points.map((point) => point.x), "mean");
    const meanY = average(points.map((point) => point.y), "mean");
    const numerator = points.reduce((sum, point) => sum + (point.x - meanX) * (point.y - meanY), 0);
    const denominator = points.reduce((sum, point) => sum + Math.pow(point.x - meanX, 2), 0);
    const m = denominator ? numerator / denominator : 0;
    const b = meanY - m * meanX;
    return buildFitResult(points, (x) => m * x + b, `y = ${formatCoeff(m)}x ${formatSigned(b)}`);
  }

  if (method === "quadratic") {
    const n = points.length;
    const sx = points.reduce((sum, point) => sum + point.x, 0);
    const sx2 = points.reduce((sum, point) => sum + point.x ** 2, 0);
    const sx3 = points.reduce((sum, point) => sum + point.x ** 3, 0);
    const sx4 = points.reduce((sum, point) => sum + point.x ** 4, 0);
    const sy = points.reduce((sum, point) => sum + point.y, 0);
    const sxy = points.reduce((sum, point) => sum + point.x * point.y, 0);
    const sx2y = points.reduce((sum, point) => sum + point.x ** 2 * point.y, 0);
    const coeffs = solve3([
      [sx4, sx3, sx2, sx2y],
      [sx3, sx2, sx, sxy],
      [sx2, sx, n, sy]
    ]);
    if (!coeffs) return { equation: "Fit unavailable", r2: 0, predict: null };
    const [a, b, c] = coeffs;
    return buildFitResult(points, (x) => a * x ** 2 + b * x + c, `y = ${formatCoeff(a)}x^2 ${formatSigned(b)}x ${formatSigned(c)}`);
  }

  if (method === "power") {
    const valid = points.filter((point) => point.x > 0 && point.y > 0);
    if (valid.length < 3) return { equation: "Needs positive x and y", r2: 0, predict: null };
    const logPoints = valid.map((point) => ({ x: Math.log(point.x), y: Math.log(point.y) }));
    const linear = fitCrossplot(logPoints, "linear");
    const match = linear.equation.match(/y = ([^x]+)x ([+-].+)/);
    if (!match) return { equation: "Fit unavailable", r2: 0, predict: null };
    const b = Number(match[1]);
    const lnA = Number(match[2].replace(/\s/g, ""));
    const a = Math.exp(lnA);
    return buildFitResult(valid, (x) => a * x ** b, `y = ${formatCoeff(a)}x^${formatCoeff(b)}`);
  }

  if (method === "exponential") {
    const valid = points.filter((point) => point.y > 0);
    if (valid.length < 3) return { equation: "Needs positive y", r2: 0, predict: null };
    const logPoints = valid.map((point) => ({ x: point.x, y: Math.log(point.y) }));
    const linear = fitCrossplot(logPoints, "linear");
    const match = linear.equation.match(/y = ([^x]+)x ([+-].+)/);
    if (!match) return { equation: "Fit unavailable", r2: 0, predict: null };
    const b = Number(match[1]);
    const lnA = Number(match[2].replace(/\s/g, ""));
    const a = Math.exp(lnA);
    return buildFitResult(valid, (x) => a * Math.exp(b * x), `y = ${formatCoeff(a)}e^(${formatCoeff(b)}x)`);
  }

  return { equation: "-", r2: 0, predict: null };
}

function buildFitResult(points, predict, equation) {
  const meanY = average(points.map((point) => point.y), "mean");
  const ssTotal = points.reduce((sum, point) => sum + (point.y - meanY) ** 2, 0);
  const ssResidual = points.reduce((sum, point) => sum + (point.y - predict(point.x)) ** 2, 0);
  const r2 = ssTotal ? 1 - ssResidual / ssTotal : 0;
  return { equation, r2, predict };
}

function solve3(matrix) {
  const m = matrix.map((row) => [...row]);
  for (let i = 0; i < 3; i += 1) {
    let maxRow = i;
    for (let k = i + 1; k < 3; k += 1) {
      if (Math.abs(m[k][i]) > Math.abs(m[maxRow][i])) maxRow = k;
    }
    [m[i], m[maxRow]] = [m[maxRow], m[i]];
    if (Math.abs(m[i][i]) < 1e-12) return null;
    for (let k = i + 1; k < 3; k += 1) {
      const factor = m[k][i] / m[i][i];
      for (let j = i; j < 4; j += 1) {
        m[k][j] -= factor * m[i][j];
      }
    }
  }
  const solution = Array(3).fill(0);
  for (let i = 2; i >= 0; i -= 1) {
    let sum = m[i][3];
    for (let j = i + 1; j < 3; j += 1) {
      sum -= m[i][j] * solution[j];
    }
    solution[i] = sum / m[i][i];
  }
  return solution;
}

function formatCoeff(value) {
  if (!Number.isFinite(value)) return "0";
  if (Math.abs(value) >= 100 || Math.abs(value) < 0.01) return value.toExponential(2);
  return value.toFixed(3);
}

function formatSigned(value) {
  const sign = value < 0 ? "-" : "+";
  return `${sign} ${formatCoeff(Math.abs(value))}`;
}

function colorRamp(value, min, max, alpha) {
  const t = max === min ? 0.5 : Math.max(0, Math.min(1, (value - min) / (max - min)));
  const r = Math.round(28 + t * 194);
  const g = Math.round(111 + (1 - Math.abs(t - 0.5) * 2) * 74);
  const b = Math.round(122 - t * 76);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function renderCrossplot() {
  const xCurve = xCurveSelect.value;
  const yCurve = yCurveSelect.value;
  const colorCurve = colorCurveSelect.value;
  const fitMethod = fitMethodSelect.value;
  if (!xCurve || !yCurve || !colorCurve) return;

  const alpha = Number(opacityInput.value) / 100;
  const points = state.rows
    .map((row) => ({ x: row[xCurve], y: row[yCurve], c: row[colorCurve] }))
    .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.c));

  const { ctx, width, height } = clearCanvas(crossplotCanvas, `${curveLabel(yCurve)} vs ${curveLabel(xCurve)} colored by ${curveLabel(colorCurve)}`);
  const bounds = { left: 64, top: 44, right: width - 30, bottom: height - 52 };
  if (!points.length) return;

  const [minX, maxX] = getExtent(points.map((point) => point.x));
  const [minY, maxY] = getExtent(points.map((point) => point.y));
  const [minC, maxC] = getExtent(points.map((point) => point.c));
  drawAxes(ctx, bounds, {
    x: curveLabel(xCurve),
    y: curveLabel(yCurve),
    xMin: minX,
    xMax: maxX,
    yMin: minY,
    yMax: maxY,
    yLabelOffset: 78
  });
  const plotted = points.length > 4500 ? points.filter((_, index) => index % Math.ceil(points.length / 4500) === 0) : points;

  plotted.forEach((point) => {
    const x = mapValue(point.x, minX, maxX, bounds.left, bounds.right);
    const y = mapValue(point.y, minY, maxY, bounds.bottom, bounds.top);
    ctx.fillStyle = colorRamp(point.c, minC, maxC, alpha);
    ctx.beginPath();
    ctx.arc(x, y, 2.8, 0, Math.PI * 2);
    ctx.fill();
  });

  const fit = fitCrossplot(points, fitMethod);
  if (fit.predict) {
    ctx.strokeStyle = "#15211f";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 120; i += 1) {
      const xValue = minX + ((maxX - minX) * i) / 120;
      const yValue = fit.predict(xValue);
      if (!Number.isFinite(yValue)) continue;
      const x = mapValue(xValue, minX, maxX, bounds.left, bounds.right);
      const y = mapValue(yValue, minY, maxY, bounds.bottom, bounds.top);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  pointCountMetric.textContent = points.length.toLocaleString();
  correlationMetric.textContent = `${correlation(points).toFixed(2)} / R2 ${fit.r2.toFixed(2)}`;
  fitEquationMetric.textContent = fit.equation;
  xRangeMetric.textContent = `${minX.toFixed(2)} - ${maxX.toFixed(2)}`;
  yRangeMetric.textContent = `${minY.toFixed(2)} - ${maxY.toFixed(2)}`;
}

function densityToKgM3(value, unit) {
  if (!Number.isFinite(value) || value <= 0) return null;
  const normalizedUnit = unit.toLowerCase().replace(/\s+/g, "");
  if (normalizedUnit.includes("g/c") || normalizedUnit.includes("g/cc") || normalizedUnit.includes("g/cm3")) {
    return value * 1000;
  }
  if (value < 20) return value * 1000;
  return value;
}

function rickerWavelet(frequency, sampleRateMs, lengthSamples) {
  const oddLength = lengthSamples % 2 === 0 ? lengthSamples + 1 : lengthSamples;
  const half = Math.floor(oddLength / 2);
  const dt = Math.max(sampleRateMs / 1000, 0.0005);
  const wavelet = [];

  for (let i = -half; i <= half; i += 1) {
    const t = i * dt;
    const a = Math.PI * Math.PI * frequency * frequency * t * t;
    wavelet.push((1 - 2 * a) * Math.exp(-a));
  }

  return wavelet;
}

function convolveSame(signal, kernel) {
  const half = Math.floor(kernel.length / 2);
  return signal.map((_, index) => {
    let sum = 0;
    for (let k = 0; k < kernel.length; k += 1) {
      const signalIndex = index + k - half;
      if (signalIndex >= 0 && signalIndex < signal.length) {
        sum += signal[signalIndex] * kernel[k];
      }
    }
    return sum;
  });
}

function getMedianStep(values) {
  const steps = [];
  for (let i = 1; i < values.length; i += 1) {
    const step = Math.abs(values[i] - values[i - 1]);
    if (step > 0) steps.push(step);
  }
  return average(steps, "median") || 0.5;
}

function buildForwardModel() {
  return buildFormationSectionModel();
}

function parseFormationModel(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const parts = line.split(",").map((part) => part.trim());
      const name = parts[0] || `Layer ${index + 1}`;
      const velocity = Number(parts[1]);
      const density = Number(parts[2]);
      const thickness = Number(parts[3]);
      const widthPercent = parts[4] === undefined || parts[4] === "" ? 100 : Number(parts[4]);
      if (!Number.isFinite(velocity) || !Number.isFinite(density) || !Number.isFinite(thickness) || thickness <= 0) {
        return null;
      }
      return {
        name,
        velocity,
        density: densityToKgM3(density, "g/cc"),
        thickness,
        widthPercent: Number.isFinite(widthPercent) ? clamp(widthPercent, 1, 100) : 100,
        ai: velocity * densityToKgM3(density, "g/cc")
      };
    })
    .filter(Boolean);
}

function buildFormationSectionModel() {
  const layers = parseFormationModel(formationModelInput.value);
  const traceCount = Number(forwardTraceCountInput.value);
  const frequency = Number(forwardFrequencyInput.value);
  const waveletLength = Number(forwardWaveletLengthInput.value);
  const relief = Number(forwardReliefInput.value) / 100;
  const polarity = forwardPolaritySelect.value === "reverse" ? -1 : 1;
  const totalThickness = layers.reduce((sum, layer) => sum + layer.thickness, 0);
  const sampleCount = 260;
  const dz = totalThickness / sampleCount;

  if (layers.length < 2 || !Number.isFinite(totalThickness) || totalThickness <= 0) {
    return { mode: "formations", layers, model: [], section: [], rc: [], synthetic: [] };
  }

  const baseBoundaries = [];
  layers.reduce((sum, layer) => {
    const next = sum + layer.thickness;
    baseBoundaries.push(next);
    return next;
  }, 0);

  const averageVelocity = average(layers.map((layer) => layer.velocity), "mean");
  const sampleRateMs = (2 * dz / averageVelocity) * 1000;
  const wavelet = rickerWavelet(frequency, sampleRateMs, waveletLength);
  const section = [];
  const rcSection = [];
  const aiSection = [];
  const maxShift = totalThickness * 0.08 * relief;

  for (let trace = 0; trace < traceCount; trace += 1) {
    const x = trace / Math.max(1, traceCount - 1);
    const folded = Math.sin(x * Math.PI * 4.8) * maxShift + Math.sin(x * Math.PI * 11.2 + 0.8) * maxShift * 0.35;
    const faultShift = x > 0.54 ? maxShift * 0.9 : 0;
    const aiTrace = [];

    for (let sample = 0; sample < sampleCount; sample += 1) {
      const depth = sample * dz;
      const layer = getLayerAtPosition(layers, baseBoundaries, depth, x, folded, faultShift);
      aiTrace.push(layer.ai);
    }

    const rcTrace = aiTrace.map((ai, index) => {
      if (index === 0) return 0;
      return polarity * ((ai - aiTrace[index - 1]) / (ai + aiTrace[index - 1]));
    });

    aiSection.push(aiTrace);
    rcSection.push(rcTrace);
    section.push(convolveSame(rcTrace, wavelet));
  }

  const flattenedAi = aiSection.flat();
  const flattenedRc = rcSection.flat();
  const flattenedSynthetic = section.flat();
  return {
    mode: "formations",
    depthCurve: "Depth",
    layers,
    model: layers,
    section,
    rc: flattenedRc,
    synthetic: flattenedSynthetic,
    sampleRateMs,
    totalThickness,
    traceCount,
    sampleCount,
    aiRange: getExtent(flattenedAi)
  };
}

function getLayerAtPosition(layers, baseBoundaries, depth, x, folded, faultShift) {
  let previousBoundary = -Infinity;

  for (let index = 0; index < layers.length; index += 1) {
    const layer = layers[index];
    const localShift = folded * (0.35 + index / Math.max(1, layers.length - 1)) + faultShift;
    const top = index === 0 ? -Infinity : previousBoundary;
    const base = baseBoundaries[index] + localShift;
    const width = layer.widthPercent / 100;
    const center = 0.5 + Math.sin(index * 1.73) * 0.16;
    const halfWidth = width / 2;
    const lateralDistance = Math.abs(x - center);
    const insideWidth = width >= 0.999 || lateralDistance <= halfWidth;

    if (depth < base && insideWidth) {
      return layer;
    }

    if (depth < base && !insideWidth && index > 0) {
      const pinchBlend = clamp((lateralDistance - halfWidth) / 0.12, 0, 1);
      return pinchBlend < 0.5 ? layer : layers[Math.max(0, index - 1)];
    }

    previousBoundary = base;
  }

  return layers[layers.length - 1];
}

function renderForwardModel() {
  const result = buildForwardModel();
  const { ctx, width, height } = clearCanvas(
    forwardCanvas,
    result.mode === "formations" ? "Layered formation synthetic seismic section" : "Seismic forward model: AI, reflectivity, and synthetic trace"
  );

  forwardStatus.className = "status-pill";
  if (result.mode === "formations") {
    renderFormationSection(result, ctx, width, height);
    return;
  }

  if (!result.model.length) {
    forwardStatus.textContent = "Need sonic data";
    forwardStatus.classList.add("risk");
    aiRangeMetric.textContent = "-";
    rcRangeMetric.textContent = "-";
    syntheticPeakMetric.textContent = "-";
    forwardSampleMetric.textContent = "0";
    return;
  }

  forwardStatus.textContent = result.densityCurve ? "Logs modeled" : "Constant density";
  forwardStatus.classList.add("good");

  const depths = result.model.map((point) => point.depth);
  const aiValues = result.model.map((point) => point.ai);
  const [minDepth, maxDepth] = getExtent(depths);
  const [minAi, maxAi] = getExtent(aiValues);
  const [minRc, maxRc] = getExtent(result.rc);
  const [minSynthetic, maxSynthetic] = getExtent(result.synthetic);
  const trackWidth = (width - 150) / 3;
  const aiBounds = { left: 92, top: 48, right: 92 + trackWidth, bottom: height - 48 };
  const rcBounds = { left: 116 + trackWidth, top: 48, right: 116 + trackWidth * 2, bottom: height - 48 };
  const synBounds = { left: 140 + trackWidth * 2, top: 48, right: width - 26, bottom: height - 48 };

  drawAxes(ctx, aiBounds, {
    x: "AI",
    y: curveLabel(result.depthCurve),
    xMin: minAi,
    xMax: maxAi,
    yMin: minDepth,
    yMax: maxDepth,
    yDirection: "down",
    yLabelOffset: 78
  });
  drawAxes(ctx, rcBounds, {
    x: "RC",
    y: curveLabel(result.depthCurve),
    xMin: minRc,
    xMax: maxRc,
    yMin: minDepth,
    yMax: maxDepth,
    yDirection: "down",
    yLabelOffset: 78
  });
  drawAxes(ctx, synBounds, {
    x: "Synthetic",
    y: curveLabel(result.depthCurve),
    xMin: minSynthetic,
    xMax: maxSynthetic,
    yMin: minDepth,
    yMax: maxDepth,
    yDirection: "down",
    yLabelOffset: 78
  });

  drawDepthCurve(ctx, result.model.map((point) => ({ depth: point.depth, ai: point.ai })), aiBounds, "ai", minAi, maxAi, minDepth, maxDepth, "#166d7a");
  drawArrayTrace(ctx, depths, result.rc, rcBounds, minRc, maxRc, minDepth, maxDepth, "#c17b21");
  drawArrayTrace(ctx, depths, result.synthetic, synBounds, minSynthetic, maxSynthetic, minDepth, maxDepth, "#15211f");

  aiRangeMetric.textContent = `${formatTick(minAi)} - ${formatTick(maxAi)}`;
  rcRangeMetric.textContent = `${minRc.toFixed(3)} - ${maxRc.toFixed(3)}`;
  syntheticPeakMetric.textContent = Math.max(Math.abs(minSynthetic), Math.abs(maxSynthetic)).toFixed(3);
  forwardSampleMetric.textContent = result.model.length.toLocaleString();
}

function renderFormationSection(result, ctx, width, height) {
  if (!result.section.length) {
    forwardStatus.textContent = "Need layers";
    forwardStatus.classList.add("risk");
    aiRangeMetric.textContent = "-";
    rcRangeMetric.textContent = "-";
    syntheticPeakMetric.textContent = "-";
    forwardSampleMetric.textContent = "0";
    return;
  }

  forwardStatus.textContent = "Formation section";
  forwardStatus.classList.add("good");

  const bounds = { left: 70, top: 48, right: width - 24, bottom: height - 48 };
  const maxAmplitude = Math.max(...result.synthetic.map((value) => Math.abs(value))) || 1;
  const imageWidth = Math.max(1, Math.floor(bounds.right - bounds.left));
  const imageHeight = Math.max(1, Math.floor(bounds.bottom - bounds.top));
  const imageCanvas = document.createElement("canvas");
  imageCanvas.width = imageWidth;
  imageCanvas.height = imageHeight;
  const imageCtx = imageCanvas.getContext("2d");
  const image = imageCtx.createImageData(imageWidth, imageHeight);

  for (let py = 0; py < imageHeight; py += 1) {
    const sample = Math.min(result.sampleCount - 1, Math.floor((py / imageHeight) * result.sampleCount));
    for (let px = 0; px < imageWidth; px += 1) {
      const trace = Math.min(result.traceCount - 1, Math.floor((px / imageWidth) * result.traceCount));
      const amp = result.section[trace][sample] / maxAmplitude;
      const color = seismicColor(amp);
      const index = (py * imageWidth + px) * 4;
      image.data[index] = color[0];
      image.data[index + 1] = color[1];
      image.data[index + 2] = color[2];
      image.data[index + 3] = 255;
    }
  }

  imageCtx.putImageData(image, 0, 0);
  ctx.drawImage(imageCanvas, bounds.left, bounds.top, imageWidth, imageHeight);
  ctx.strokeStyle = "#cfd7d2";
  ctx.strokeRect(bounds.left, bounds.top, imageWidth, imageHeight);

  drawAxes(ctx, bounds, {
    x: "Trace number",
    y: "Depth (m)",
    xMin: 1,
    xMax: result.traceCount,
    yMin: 0,
    yMax: result.totalThickness,
    yDirection: "down",
    yLabelOffset: 62
  });

  const [minAi, maxAi] = result.aiRange;
  const [minRc, maxRc] = getExtent(result.rc);
  aiRangeMetric.textContent = `${formatTick(minAi)} - ${formatTick(maxAi)}`;
  rcRangeMetric.textContent = `${minRc.toFixed(3)} - ${maxRc.toFixed(3)}`;
  syntheticPeakMetric.textContent = maxAmplitude.toFixed(3);
  forwardSampleMetric.textContent = `${result.traceCount} x ${result.sampleCount}`;
}

function seismicColor(value) {
  const v = Math.max(-1, Math.min(1, value));
  const magnitude = Math.abs(v);
  const white = 245;
  if (v >= 0) {
    return [
      Math.round(white * (1 - magnitude) + 190 * magnitude),
      Math.round(white * (1 - magnitude) + 34 * magnitude),
      Math.round(white * (1 - magnitude) + 42 * magnitude)
    ];
  }
  return [
    Math.round(white * (1 - magnitude) + 25 * magnitude),
    Math.round(white * (1 - magnitude) + 73 * magnitude),
    Math.round(white * (1 - magnitude) + 170 * magnitude)
  ];
}

function drawArrayTrace(ctx, depths, values, bounds, minX, maxX, minDepth, maxDepth, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  values.forEach((value, index) => {
    const x = mapValue(value, minX, maxX, bounds.left, bounds.right);
    const y = mapValue(depths[index], minDepth, maxDepth, bounds.top, bounds.bottom);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function uniqueSorted(values) {
  return [...new Set(values.map((value) => Math.round(value)))].sort((a, b) => a - b);
}

function calculateSpectralFrequencies(thickness, velocity, lowFrequency, highFrequency) {
  const targetTwtMs = (2 * thickness / velocity) * 1000;
  const centerFrequency = velocity / (4 * thickness);
  const lowerCandidate = centerFrequency * 0.65;
  const upperCandidate = centerFrequency * 1.45;
  const low = Math.min(lowFrequency, highFrequency);
  const high = Math.max(lowFrequency, highFrequency);
  const boundedCenter = clamp(centerFrequency, low, high);
  const frequencySet = uniqueSorted([
    clamp(lowerCandidate, low, high),
    boundedCenter,
    clamp(upperCandidate, low, high)
  ]);

  return {
    targetTwtMs,
    centerFrequency,
    boundedCenter,
    frequencySet,
    low,
    high
  };
}

function renderSpectralFrequency() {
  const thickness = Number(spectralThicknessInput.value);
  const velocity = Number(spectralVelocityInput.value);
  const lowFrequency = Number(spectralLowInput.value);
  const highFrequency = Number(spectralHighInput.value);
  const cycles = Number(spectralCyclesInput.value);
  const result = calculateSpectralFrequencies(thickness, velocity, lowFrequency, highFrequency);
  const windowLengthMs = (cycles / result.boundedCenter) * 1000;
  const verticalResolution = velocity / (4 * result.boundedCenter);
  const belowBand = result.centerFrequency < result.low;
  const aboveBand = result.centerFrequency > result.high;

  targetTwtMetric.textContent = `${result.targetTwtMs.toFixed(1)} ms`;
  centerFrequencyMetric.textContent = `${result.centerFrequency.toFixed(1)} Hz`;
  frequencySetMetric.textContent = `${result.frequencySet.join(", ")} Hz`;
  windowLengthMetric.textContent = `${windowLengthMs.toFixed(0)} ms`;

  spectralStatus.className = "status-pill";
  if (belowBand) {
    spectralStatus.textContent = "Too low for band";
    spectralStatus.classList.add("warn");
  } else if (aboveBand) {
    spectralStatus.textContent = "Too high for band";
    spectralStatus.classList.add("risk");
  } else {
    spectralStatus.textContent = "Within band";
    spectralStatus.classList.add("good");
  }

  frequencyNotes.innerHTML = [
    `<div class="frequency-note"><strong>Recommended center:</strong> ${result.boundedCenter.toFixed(1)} Hz, based on quarter-wavelength thickness matching.</div>`,
    `<div class="frequency-note"><strong>Attribute set:</strong> run RGB or multi-frequency decomposition near ${result.frequencySet.join(" / ")} Hz to bracket the target bed.</div>`,
    `<div class="frequency-note"><strong>Resolution check:</strong> at ${result.boundedCenter.toFixed(1)} Hz, quarter-wavelength vertical resolution is about ${verticalResolution.toFixed(1)} m.</div>`
  ].join("");

  const { ctx, width, height } = clearCanvas(spectralCanvas, "Frequency response for target thickness");
  const bounds = { left: 58, top: 44, right: width - 26, bottom: height - 48 };
  drawAxes(ctx, bounds, { x: "Frequency (Hz)", y: "Relative response" });

  const plotLow = Math.max(1, result.low * 0.6);
  const plotHigh = Math.max(result.high * 1.15, result.centerFrequency * 1.5, 30);
  ctx.fillStyle = "rgba(22, 109, 122, 0.1)";
  ctx.fillRect(
    mapValue(result.low, plotLow, plotHigh, bounds.left, bounds.right),
    bounds.top,
    mapValue(result.high, plotLow, plotHigh, bounds.left, bounds.right) - mapValue(result.low, plotLow, plotHigh, bounds.left, bounds.right),
    bounds.bottom - bounds.top
  );

  ctx.strokeStyle = "#166d7a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 160; i += 1) {
    const frequency = plotLow + ((plotHigh - plotLow) * i) / 160;
    const ratio = frequency / result.centerFrequency;
    const response = Math.exp(-Math.pow(Math.log(Math.max(ratio, 0.01)) / Math.log(1.65), 2));
    const x = mapValue(frequency, plotLow, plotHigh, bounds.left, bounds.right);
    const y = mapValue(response, 0, 1, bounds.bottom, bounds.top);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  result.frequencySet.forEach((frequency) => {
    const x = mapValue(frequency, plotLow, plotHigh, bounds.left, bounds.right);
    ctx.strokeStyle = "#c17b21";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(x, bounds.bottom);
    ctx.lineTo(x, bounds.top);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#15211f";
    ctx.font = "12px system-ui";
    ctx.fillText(`${frequency} Hz`, x - 16, bounds.top + 16);
  });
}

tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.activeTool = button.dataset.tool;
    tabButtons.forEach((tab) => tab.classList.toggle("active", tab === button));
    panels.forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === state.activeTool));
    renderResolution();
    renderUpscaling();
    renderCrossplot();
    renderForwardModel();
    renderSpectralFrequency();
  });
});

lasFileInput.addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    setDataset(parseLas(text, file.name));
  } catch (error) {
    alert(`Could not parse LAS file: ${error.message}`);
  }
});

resolutionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  renderResolution();
});

upscaleForm.addEventListener("submit", (event) => {
  event.preventDefault();
  renderUpscaling();
});

crossplotForm.addEventListener("submit", (event) => {
  event.preventDefault();
  renderCrossplot();
});

forwardForm.addEventListener("submit", (event) => {
  event.preventDefault();
  renderForwardModel();
});

spectralForm.addEventListener("submit", (event) => {
  event.preventDefault();
  renderSpectralFrequency();
});

[sonicCurveSelect, frequencyInput, velocityFallbackInput].forEach((input) => {
  input.addEventListener("input", renderResolution);
});

[upscaleCurveSelect, blockSizeInput, upscaleMethodSelect].forEach((input) => {
  input.addEventListener("input", renderUpscaling);
});

[xCurveSelect, yCurveSelect, colorCurveSelect, fitMethodSelect, opacityInput].forEach((input) => {
  input.addEventListener("input", renderCrossplot);
});

[formationModelInput, forwardFrequencyInput, forwardWaveletLengthInput, forwardPolaritySelect, forwardTraceCountInput, forwardReliefInput].forEach((input) => {
  input.addEventListener("input", renderForwardModel);
});

[spectralThicknessInput, spectralVelocityInput, spectralLowInput, spectralHighInput, spectralCyclesInput].forEach((input) => {
  input.addEventListener("input", renderSpectralFrequency);
});

window.addEventListener("resize", () => {
  renderResolution();
  renderUpscaling();
  renderCrossplot();
  renderForwardModel();
  renderSpectralFrequency();
});

setDataset(generateSyntheticDataset());
