/**
 * route-comparison.js
 * Comparación de rutas: métricas, tabla, gráfico, export
 * Deps: Chart.js, html2canvas, jspdf
 */

import Chart from 'chart.js/auto';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const WORKER_URL = 'https://sportdharma-ors-proxy.faviosuenosapedal.workers.dev';
let lastMetrics = [];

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

export async function calculateRouteMetrics(route) {
  let coords = [];
  let ascent = 0;
  let distance = 0;

  if (route.geometry && route.geometry.coordinates) {
    coords = route.geometry.coordinates.map(c => ({ lat: c[1], lng: c[0], ele: c[2] || 0 }));
  } else if (route.origen && route.destino) {
    try {
      const body = JSON.stringify({
        coordinates: [[route.origen.lng, route.origen.lat], [route.destino.lng, route.destino.lat]]
      });
      const url = `${WORKER_URL}/v2/directions/cycling-regular/geojson?instructions=false`;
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
  }

  if (coords.length === 0) {
    distance = route.distancia_km || 0;
  }

  if (coords.length > 1) {
    for (let i = 1; i < coords.length; i++) {
      const diff = coords[i].ele - coords[i-1].ele;
      if (diff > 0) ascent += diff;
    }
    if (distance === 0) {
      for (let i = 1; i < coords.length; i++) {
        distance += haversine(coords[i-1], coords[i]);
      }
    }
  }

  const timeHours = distance / 15 + ascent / 500;
  const avgGradient = distance > 0 ? (ascent / distance) * 100 : 0;

  return {
    name: route.nombre || 'Sin nombre',
    distance: Math.round(distance * 10) / 10,
    ascent: Math.round(ascent),
    time: Math.round(timeHours * 10) / 10,
    gradient: Math.round(avgGradient * 10) / 10
  };
}

export function renderComparisonTable(metrics) {
  lastMetrics = metrics;
  const container = document.getElementById('comparison-table');
  if (!container) return;
  
  const rows = [
    { label: 'Distancia', key: 'distance', unit: 'km', lower: true },
    { label: 'Ascenso', key: 'ascent', unit: 'm', lower: true },
    { label: 'Tiempo estimado', key: 'time', unit: 'h', lower: true },
    { label: 'Pendiente promedio', key: 'gradient', unit: '%', lower: true }
  ];
  
  let html = '<table class="w-full border-collapse">';
  html += '<thead><tr class="border-b border-emerald-400/30">';
  html += '<th class="p-2 text-left text-emerald-300 font-mono text-xs">Métrica</th>';
  metrics.forEach(m => {
    html += `<th class="p-2 text-center text-emerald-300 font-mono text-xs">${m.name}</th>`;
  });
  html += '</tr></thead><tbody>';
  
  rows.forEach(row => {
    const values = metrics.map(m => m[row.key]);
    const bestIdx = row.lower
      ? values.indexOf(Math.min(...values))
      : values.indexOf(Math.max(...values));
    
    html += '<tr class="border-b border-emerald-400/10">';
    html += `<td class="p-2 text-emerald-100 font-mono text-xs">${row.label}</td>`;
    values.forEach((val, idx) => {
      const isBest = idx === bestIdx && values.length > 1;
      const bgClass = isBest ? 'bg-emerald-400/20 font-bold' : '';
      html += `<td class="p-2 text-center text-emerald-100 font-mono text-xs ${bgClass}">${val}${row.unit ? ' ' + row.unit : ''}</td>`;
    });
    html += '</tr>';
  });
  
  html += '</tbody></table>';
  container.innerHTML = html;
}

export function renderComparisonChart(metrics) {
  const ctx = document.getElementById('comparison-chart');
  if (!ctx) return;
  
  const labels = metrics.map(m => m.name);
  const distances = metrics.map(m => m.distance);
  const ascents = metrics.map(m => m.ascent);
  const times = metrics.map(m => m.time);
  
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Distancia (km)', data: distances, backgroundColor: '#10b981' },
        { label: 'Ascenso (m)', data: ascents, backgroundColor: '#f59e0b' },
        { label: 'Tiempo (h)', data: times, backgroundColor: '#3b82f6' }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#a7f3d0', font: { family: 'monospace', size: 10 } } }
      },
      scales: {
        x: { ticks: { color: '#a7f3d0', font: { family: 'monospace', size: 10 } }, grid: { color: '#064e3b' } },
        y: { ticks: { color: '#a7f3d0', font: { family: 'monospace', size: 10 } }, grid: { color: '#064e3b' } }
      }
    }
  });
}

function drawComparisonCanvas(metrics, chartCanvas) {
  const W = 1200, H = 700;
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
    ['Pendiente (%)', ...metrics.map(m => m.gradient)]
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
    const cw = chartCanvas.width * ratio, ch = chartCanvas.height * ratio;
    ctx.drawImage(chartCanvas, 40 + (W - 80 - cw) / 2, chartY, cw, ch);
  }
  return c;
}

export async function exportComparisonImage() {
  const chartCanvas = document.getElementById('comparison-chart');
  if (!chartCanvas || lastMetrics.length === 0) return;
  try {
    const c = drawComparisonCanvas(lastMetrics, chartCanvas);
    const link = document.createElement('a');
    link.download = `comparacion-rutas-${Date.now()}.png`;
    link.href = c.toDataURL('image/png');
    link.click();
    console.log('[Comparación] Imagen exportada');
  } catch (err) {
    console.error('[Comparación] Error al exportar imagen:', err);
  }
}

export async function exportComparisonPDF() {
  const chartCanvas = document.getElementById('comparison-chart');
  if (!chartCanvas || lastMetrics.length === 0) return;
  try {
    const pdf = new jsPDF('landscape', 'mm', 'a4');
    const pw = pdf.internal.pageSize.getWidth();
    pdf.setFontSize(18);
    pdf.setTextColor(16, 185, 129);
    pdf.text('COMPARACION DE RUTAS', 14, 16);
    pdf.setFontSize(10);
    pdf.setTextColor(40, 40, 40);
    let y = 26;
    const headers = ['Metrica', ...lastMetrics.map(m => m.name)];
    pdf.text(headers.join('  |  '), 14, y);
    y += 6;
    const rows = [
      ['Distancia (km)', ...lastMetrics.map(m => m.distance)],
      ['Ascenso (m)', ...lastMetrics.map(m => m.ascent)],
      ['Tiempo (h)', ...lastMetrics.map(m => m.time)],
      ['Pendiente (%)', ...lastMetrics.map(m => m.gradient)]
    ];
    rows.forEach(r => { pdf.text(r.join('  |  '), 14, y); y += 6; });
    const imgData = chartCanvas.toDataURL('image/png');
    const chartY = y + 4;
    const chartH = pdf.internal.pageSize.getHeight() - chartY - 10;
    const ratio = Math.min((pw - 28) / chartCanvas.width, chartH / chartCanvas.height);
    pdf.addImage(imgData, 'PNG', 14, chartY, chartCanvas.width * ratio, chartCanvas.height * ratio);
    pdf.save(`comparacion-rutas-${Date.now()}.pdf`);
    console.log('[Comparación] PDF exportado');
  } catch (err) {
    console.error('[Comparación] Error al exportar PDF:', err);
  }
}