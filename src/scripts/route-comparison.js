import Chart from 'chart.js/auto';

const WORKER_URL = 'https://sportdharma-ors-proxy.faviosuenosapedal.workers.dev';
let lastMetrics = [];
let comparisonChart = null;

function haversine(p1, p2) {
  const R = 6371;
  const dLat = (p2.lat - p1.lat) * Math.PI / 180;
  const dLon = (p2.lng - p1.lng) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(p1.lat * Math.PI / 180) * Math.cos(p2.lat * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

const Z = 9, n = 2 ** Z;
const lon2x = lon => Math.floor((lon + 180) / 360 * n);
const lat2y = lat => Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n);
const base = 'https://pub-f9f23e7fd782436c9983ea0e766f48d4.r2.dev/pois';

const poiCache = new Map();

async function getPOIsFromTiles(coords) {
  const lats = coords.map(c => c.lat), lons = coords.map(c => c.lng);
  const minLat = Math.min(...lats) - 0.05, maxLat = Math.max(...lats) + 0.05;
  const minLon = Math.min(...lons) - 0.05, maxLon = Math.max(...lons) + 0.05;
  const cacheKey = minLat.toFixed(2) + ',' + minLon.toFixed(2) + ',' + maxLat.toFixed(2) + ',' + maxLon.toFixed(2);
  
  if (poiCache.has(cacheKey)) return poiCache.get(cacheKey);
  
  const jobs = [];
  for (let x = lon2x(minLon); x <= lon2x(maxLon); x++) {
    for (let y = lat2y(maxLat); y <= lat2y(minLat); y++) {
      jobs.push(fetch(base + '/9/' + x + '/' + y + '.json').then(r => r.ok ? r.json() : []));
    }
  }
  const pois = (await Promise.allSettled(jobs)).flatMap(r => r.status === 'fulfilled' ? r.value : []);
  const filtered = pois.filter(p => p.lat >= minLat && p.lat <= maxLat && p.lon >= minLon && p.lon <= maxLon);
  poiCache.set(cacheKey, filtered);
  return filtered;
}

function smoothElevation(coords) {
  if (coords.length < 3) return coords;
  const cleaned = coords.map((c, i) => {
    if (i === 0 || i === coords.length - 1) return c;
    const neighbors = [coords[i-1].ele, coords[i].ele, coords[i+1].ele].sort((a,b) => a-b);
    const median = neighbors[1];
    if (Math.abs(c.ele - median) > 50) return { ...c, ele: median };
    return c;
  });
  const smoothed = cleaned.map((c, i) => {
    const start = Math.max(0, i - 4);
    const end = Math.min(cleaned.length, i + 5);
    const window = cleaned.slice(start, end);
    const avgEle = window.reduce((sum, p) => sum + p.ele, 0) / window.length;
    return { ...c, ele: avgEle };
  });
  return smoothed;
}

function calculateAscent(coords) {
  const minStep = 1.5;
  let ascent = 0;
  for (let i = 1; i < coords.length; i++) {
    const diff = coords[i].ele - coords[i-1].ele;
    if (diff > minStep) ascent += diff;
  }
  return ascent;
}

function classifyTerrain(ascentM, distanceKm) {
  const mPerKm = distanceKm > 0 ? ascentM / distanceKm : 0;
  if (mPerKm < 10) return { label: '🛣️ Llano', mPerKm: Math.round(mPerKm * 10) / 10 };
  if (mPerKm < 25) return { label: '🌄 Ondulado', mPerKm: Math.round(mPerKm * 10) / 10 };
  if (mPerKm < 50) return { label: '⛰️ Montañoso', mPerKm: Math.round(mPerKm * 10) / 10 };
  return { label: '🏔️ Alta montaña', mPerKm: Math.round(mPerKm * 10) / 10 };
}

export async function calculateRouteMetrics(route) {
  let coords = [];
  let distance = 0;

  if (route.geometry && route.geometry.coordinates) {
    coords = route.geometry.coordinates.map(c => ({ lat: c[1], lng: c[0], ele: c[2] || 0 }));
  } else if (route.origen && route.destino) {
    const body = JSON.stringify({
      coordinates: [[route.origen.lng, route.origen.lat], [route.destino.lng, route.destino.lat]]
    });
    try {
      const url = WORKER_URL + '/v2/directions/cycling-electric/geojson?instructions=false&elevation=true';
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      if (r.ok) {
        const d = await r.json();
        const feat = d.features?.[0];
        if (feat) {
          coords = feat.geometry.coordinates.map(c => ({ lat: c[1], lng: c[0], ele: c[2] || 0 }));
          distance = feat.properties.summary.distance / 1000;
        }
      }
    } catch (e) { console.warn('[Comparación] ORS falló:', e.message); }
    if (coords.length === 0) {
      try {
        const osrmUrl = 'https://router.project-osrm.org/route/v1/cycling/' + route.origen.lng + ',' + route.origen.lat + ';' + route.destino.lng + ',' + route.destino.lat + '?overview=full&geometries=geojson';
        const r = await fetch(osrmUrl);
        if (r.ok) {
          const d = await r.json();
          const osrmRoute = d.routes?.[0];
          if (osrmRoute) {
            coords = osrmRoute.geometry.coordinates.map(c => ({ lat: c[1], lng: c[0], ele: 0 }));
            distance = osrmRoute.distance / 1000;
          }
        }
      } catch (e) { console.warn('[Comparación] OSRM falló:', e.message); }
    }
  }

  if (coords.length === 0) {
    distance = route.distancia_km || 0;
  }

  // Muestrear a ~100 puntos ANTES de elevación (evita miles de fetch)
  if (coords.length > 100) {
    const step = Math.ceil(coords.length / 100);
    const sampled = [];
    for (let i = 0; i < coords.length; i += step) sampled.push(coords[i]);
    const last = coords[coords.length - 1];
    if (sampled[sampled.length - 1] !== last) sampled.push(last);
    coords = sampled;
  }

  // Muestrear a ~100 puntos ANTES de elevación (evita 7000+ requests)
  if (coords.length > 100) {
    const step = Math.ceil(coords.length / 100);
    const sampled = [];
    for (let i = 0; i < coords.length; i += step) sampled.push(coords[i]);
    const last = coords[coords.length - 1];
    if (sampled[sampled.length - 1] !== last) sampled.push(last);
    coords = sampled;
  }

  // Enriquecer con elevación usando terrarium tiles (~100 fetch paralelos)
  if (coords.length > 1 && coords.some(c => c.ele === 0) && window.elevationAt) {
    await Promise.all(coords.map(async (c) => {
      if (c.ele === 0) c.ele = await window.elevationAt(c.lat, c.lng);
    }));
  }

  // ORDEN CORRECTO: suavizar PRIMERO sobre la traza completa, luego muestrear
  const smoothedCoords = smoothElevation(coords);
  let ascent = calculateAscent(smoothedCoords);

  // Muestrear a ~300 puntos para velocidad de POIs
  if (smoothedCoords.length > 300) {
    const step = Math.ceil(smoothedCoords.length / 300);
    const sampled = [];
    for (let i = 0; i < smoothedCoords.length; i += step) sampled.push(smoothedCoords[i]);
    const last = smoothedCoords[smoothedCoords.length - 1];
    if (sampled[sampled.length - 1] !== last) sampled.push(last);
    coords = sampled;
  } else {
    coords = smoothedCoords;
  }

  if (distance === 0 && coords.length > 1) {
    for (let i = 1; i < coords.length; i++) {
      distance += haversine(coords[i-1], coords[i]);
    }
  }

  const baseSpeed = 12;
  const timeHours = distance / baseSpeed + ascent / 600;
  const terrain = classifyTerrain(ascent, distance);

  let remoteZones = { maxRemoteKm: 0, remotePercentage: 0 };
  let poiCounts = { water: 0, food: 0, accommodation: 0, bicycle: 0, other: 0 };
  
  if (coords.length > 1) {
    try {
      const pois = await getPOIsFromTiles(coords);
      const segmentKm = 10;
      const serviceRadius = 2;
      const totalKm = coords.reduce((acc, c, i) => i === 0 ? 0 : acc + haversine(coords[i-1], c), 0);
      let maxRemoteKm = 0, currentRemoteKm = 0, remoteSegments = 0;
      const totalSegments = Math.ceil(totalKm / segmentKm);
      for (let i = 0; i < totalSegments; i++) {
        const segmentStart = (i * segmentKm) / totalKm * coords.length;
        const segmentEnd = ((i + 1) * segmentKm) / totalKm * coords.length;
        const segmentCoords = coords.slice(Math.floor(segmentStart), Math.ceil(segmentEnd));
        if (segmentCoords.length === 0) continue;
        const centerLat = segmentCoords.reduce((acc, c) => acc + c.lat, 0) / segmentCoords.length;
        const centerLng = segmentCoords.reduce((acc, c) => acc + c.lng, 0) / segmentCoords.length;
        const hasService = pois.some(poi => {
          const dist = haversine({ lat: centerLat, lng: centerLng }, { lat: poi.lat, lng: poi.lon });
          return dist <= serviceRadius;
        });
        if (!hasService) {
          currentRemoteKm += segmentKm;
          remoteSegments++;
        } else {
          if (currentRemoteKm > maxRemoteKm) maxRemoteKm = currentRemoteKm;
          currentRemoteKm = 0;
        }
      }
      if (currentRemoteKm > maxRemoteKm) maxRemoteKm = currentRemoteKm;
      remoteZones = {
        maxRemoteKm: Math.round(maxRemoteKm * 10) / 10,
        remotePercentage: Math.round((remoteSegments / totalSegments) * 100)
      };
      const SERVICE_CATS = ['water','food','accommodation','bicycle','hotel','hostel','guest_house','camp_site','wilderness_hut','supermarket','restaurant','cafe','fuel','pharmacy','hospital','clinic'];
      pois.forEach(p => {
        if (SERVICE_CATS.includes(p.c)) {
          if (p.c === 'water' || p.c === 'drinking_water') poiCounts.water++;
          else if (['food','restaurant','cafe','fast_food'].includes(p.c)) poiCounts.food++;
          else if (['accommodation','hotel','hostel','guest_house','camp_site','wilderness_hut'].includes(p.c)) poiCounts.accommodation++;
          else if (p.c === 'bicycle') poiCounts.bicycle++;
          else poiCounts.other++;
        }
      });
    } catch (e) {
      console.warn('[Comparación] POIs no disponibles:', e.message);
    }
  }

  const timeFlat = Math.round(distance / baseSpeed * 10) / 10;
  const timeClimb = Math.round(ascent / 600 * 10) / 10;

  return {
    name: route.nombre || 'Sin nombre',
    distance: Math.round(distance * 10) / 10,
    ascent: Math.round(ascent),
    time: Math.round(timeHours * 10) / 10,
    timeLabel: Math.round(timeHours * 10) / 10 + ' h (12 km/h + ascenso)',
    timeBreakdown: timeFlat + ' h llano + ' + timeClimb + ' h ascenso',
    terrain: terrain.label,
    terrainMPerKm: terrain.mPerKm,
    maxRemoteKm: remoteZones.maxRemoteKm,
    remotePercentage: remoteZones.remotePercentage,
    totalPOIs: poiCounts.water + poiCounts.food + poiCounts.accommodation + poiCounts.bicycle
  };
}

export function renderComparisonTable(metrics) {
  lastMetrics = metrics;
  const container = document.getElementById('comparison-table');
  if (!container) return;
  const rows = [
    { label: 'Distancia', key: 'distance', unit: 'km', lower: true },
    { label: 'Ascenso', key: 'ascent', unit: 'm', lower: true },
    { label: 'Tiempo estimado', key: 'timeLabel', unit: '', lower: true, showBreakdown: true },
    { label: 'Terreno', key: 'terrain', unit: '', lower: false, showMPerKm: true },
    { label: '⚠️ Km máx. sin servicios', key: 'maxRemoteKm', unit: 'km', lower: true },
    { label: '🏜️ % zona remota', key: 'remotePercentage', unit: '%', lower: true },
    { label: '🔧 POIs totales', key: 'totalPOIs', unit: '', lower: false }
  ];
  let html = '<table class="w-full border-collapse">';
  html += '<thead><tr class="border-b border-emerald-400/30">';
  html += '<th class="p-2 text-left text-emerald-300 font-mono text-xs">Métrica</th>';
  metrics.forEach(m => { html += '<th class="p-2 text-center text-emerald-300 font-mono text-xs">' + m.name + '</th>'; });
  html += '</tr></thead><tbody>';
  rows.forEach(row => {
    const values = metrics.map(m => m[row.key]);
    const bestIdx = row.lower ? values.indexOf(Math.min(...values)) : values.indexOf(Math.max(...values));
    html += '<tr class="border-b border-emerald-400/10">';
    html += '<td class="p-2 text-emerald-100 font-mono text-xs">' + row.label + '</td>';
    values.forEach((val, idx) => {
      const isBest = idx === bestIdx && values.length > 1;
      const bgClass = isBest ? 'bg-emerald-400/20 font-bold' : '';
      let displayVal = val + (row.unit ? ' ' + row.unit : '');
      if (row.showBreakdown) displayVal += '<br><span class="text-[10px] text-emerald-400/70">' + metrics[idx].timeBreakdown + '</span>';
      if (row.showMPerKm) displayVal += '<br><span class="text-[10px] text-emerald-400/70">' + metrics[idx].terrainMPerKm + ' m/km</span>';
      html += '<td class="p-2 text-center text-emerald-100 font-mono text-xs ' + bgClass + '">' + displayVal + '</td>';
    });
    html += '</tr>';
  });
  html += '</tbody></table>';
  container.innerHTML = html;
}

export function renderComparisonChart(metrics) {
  const ctx = document.getElementById('comparison-chart');
  if (!ctx) return;
  if (comparisonChart) { comparisonChart.destroy(); comparisonChart = null; }
  const labels = metrics.map(m => m.name);
  comparisonChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Distancia (km)', data: metrics.map(m => m.distance), backgroundColor: '#10b981' },
        { label: 'Ascenso (m)', data: metrics.map(m => m.ascent), backgroundColor: '#f59e0b' },
        { label: 'Tiempo (h)', data: metrics.map(m => m.time), backgroundColor: '#3b82f6' }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#a7f3d0', font: { family: 'monospace', size: 10 } } } },
      scales: {
        x: { ticks: { color: '#a7f3d0', font: { family: 'monospace', size: 10 } }, grid: { color: '#064e3b' } },
        y: { type: 'logarithmic', ticks: { color: '#a7f3d0', font: { family: 'monospace', size: 10 } }, grid: { color: '#064e3b' } }
      }
    }
  });
}

function drawComparisonCanvas(metrics, chartCanvas) {
  const W = 1200, H = 800;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#022c22';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#6ee7b7';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('⚖️ COMPARACIÓN DE RUTAS', 40, 50);
  ctx.strokeStyle = 'rgba(16,185,129,0.3)';
  ctx.beginPath(); ctx.moveTo(40, 70); ctx.lineTo(W-40, 70); ctx.stroke();
  const rows = [
    ['Métrica', ...metrics.map(m => m.name)],
    ['Distancia (km)', ...metrics.map(m => m.distance)],
    ['Ascenso (m)', ...metrics.map(m => m.ascent)],
    ['Tiempo (h)', ...metrics.map(m => m.time)],
    ['Terreno', ...metrics.map(m => m.terrain)],
    ['Km max sin servicios', ...metrics.map(m => m.maxRemoteKm)],
    ['% zona remota', ...metrics.map(m => m.remotePercentage)],
    ['POIs totales', ...metrics.map(m => m.totalPOIs)]
  ];
  const colW = (W - 80) / rows[0].length;
  const rowH = 36;
  rows.forEach((row, ri) => {
    row.forEach((cell, ci) => {
      ctx.fillStyle = ri === 0 ? '#34d399' : (ci === 0 ? '#a7f3d0' : '#d1fae5');
      ctx.font = ri === 0 ? 'bold 16px monospace' : '15px monospace';
      ctx.fillText(String(cell), 50 + ci * colW, 110 + ri * rowH);
    });
    ctx.strokeStyle = 'rgba(16,185,129,0.15)';
    ctx.beginPath(); ctx.moveTo(40, 122 + ri * rowH); ctx.lineTo(W-40, 122 + ri * rowH); ctx.stroke();
  });
  if (chartCanvas) {
    const chartY = 110 + rows.length * rowH + 30;
    const chartH = H - chartY - 40;
    const ratio = Math.min((W - 80) / chartCanvas.width, chartH / chartCanvas.height);
    ctx.drawImage(chartCanvas, 40 + (W - 80 - chartCanvas.width * ratio) / 2, chartY, chartCanvas.width * ratio, chartCanvas.height * ratio);
  }
  return c;
}

export async function exportComparisonImage() {
  const chartCanvas = document.getElementById('comparison-chart');
  if (!chartCanvas || lastMetrics.length === 0) return;
  try {
    const c = drawComparisonCanvas(lastMetrics, chartCanvas);
    const link = document.createElement('a');
    link.download = 'comparacion-rutas-' + Date.now() + '.png';
    link.href = c.toDataURL('image/png');
    link.click();
  } catch (err) { console.error('[Comparación] Error imagen:', err); }
}

export async function exportComparisonPDF() {
  const chartCanvas = document.getElementById('comparison-chart');
  if (!chartCanvas || lastMetrics.length === 0) return;
  try {
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF('landscape', 'mm', 'a4');
    const pw = pdf.internal.pageSize.getWidth();
    pdf.setFontSize(18); pdf.setTextColor(16, 185, 129);
    pdf.text('COMPARACION DE RUTAS', 14, 16);
    pdf.setFontSize(10); pdf.setTextColor(40, 40, 40);
    let y = 26;
    pdf.text(['Metrica', ...lastMetrics.map(m => m.name)].join('  |  '), 14, y); y += 6;
    [
      ['Distancia (km)', ...lastMetrics.map(m => m.distance)],
      ['Ascenso (m)', ...lastMetrics.map(m => m.ascent)],
      ['Tiempo (h)', ...lastMetrics.map(m => m.time)],
      ['Terreno', ...lastMetrics.map(m => m.terrain)],
      ['Km max sin servicios', ...lastMetrics.map(m => m.maxRemoteKm)],
      ['% zona remota', ...lastMetrics.map(m => m.remotePercentage)],
      ['POIs totales', ...lastMetrics.map(m => m.totalPOIs)]
    ].forEach(r => { pdf.text(r.join('  |  '), 14, y); y += 6; });
    const imgData = chartCanvas.toDataURL('image/png');
    const chartY = y + 4;
    const chartH = pdf.internal.pageSize.getHeight() - chartY - 10;
    const ratio = Math.min((pw - 28) / chartCanvas.width, chartH / chartCanvas.height);
    pdf.addImage(imgData, 'PNG', 14, chartY, chartCanvas.width * ratio, chartCanvas.height * ratio);
    pdf.save('comparacion-rutas-' + Date.now() + '.pdf');
  } catch (err) { console.error('[Comparación] Error PDF:', err); }
}
