// Uso (desde la raíz del proyecto):  node parche-visor.mjs
import fs from 'node:fs';

const FILE = 'src/components/MapViewer.astro';
const original = fs.readFileSync(FILE, 'utf8');
const eol = original.includes('\r\n') ? '\r\n' : '\n';
let c = original.replace(/\r\n/g, '\n');

const fail = (msg) => { console.error(`ABORTADO, no se modificó nada: ${msg}`); process.exit(1); };
if (c.includes('const WORKER_URL')) fail('el parche ya está aplicado.');

const replace = (re, text, what) => {
  if (!re.test(c)) fail(`no encontré ${what}.`);
  c = c.replace(re, () => text);
};

// 1. Cálculo de ruta
const nuevoCalculo = `    // Vacío = servidor público FOSSGIS (solo pruebas, no comercial).
    // Con tu Worker desplegado, pega aquí su URL.
    const WORKER_URL = '';

    const fetchRoute = async (coordinates) => {
      const signal = AbortSignal.timeout(15000);
      const r = WORKER_URL
        ? await fetch(WORKER_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ coordinates, instructions: false, elevation: true }), signal })
        : await fetch(\`https://routing.openstreetmap.de/routed-bike/route/v1/driving/\${coordinates.map(p => p.join(',')).join(';')}?overview=full&geometries=geojson\`, { signal });
      const body = await r.text();
      if (!r.ok) throw new Error(\`HTTP \${r.status}: \${body.slice(0, 200)}\`);
      const d = JSON.parse(body);
      const route = WORKER_URL ? d.features?.[0] : d.routes?.[0];
      if (!route) throw new Error(\`Sin ruta: \${body.slice(0, 200)}\`);
      const summary = WORKER_URL ? route.properties.summary : route;
      return {
        latlngs: route.geometry.coordinates.map(([lng, lat, ele]) => ({ lat, lng, ele })),
        meters: summary.distance,
        seconds: summary.duration,
        src: WORKER_URL ? 'openrouteservice' : 'OSRM FOSSGIS'
      };
    };

    const calculateRoute = async () => {
      if (!origin || !destination) { alert('Elige origen y destino de la lista.'); return; }
      const stats = document.getElementById('route-stats');
      stats.textContent = 'Calculando ruta...';
      if (plannedLine) { map.removeLayer(plannedLine); plannedLine = null; }
      plannedCoords = [];
      if (elevationChart) { elevationChart.destroy(); elevationChart = null; }
      const coordinates = [origin, ...waypoints, destination].map(p => [p.lng, p.lat]);
      console.log('Coordenadas [lng, lat]:', JSON.stringify(coordinates));
      try {
        const route = await fetchRoute(coordinates);
        let withEle = route.latlngs;
        if (!withEle.every(p => Number.isFinite(p.ele))) {
          // Elevación por muestreo, conservando todos los puntos de la ruta
          const samples = await buildElevationProfile(withEle);
          const step = Math.max(1, Math.ceil(withEle.length / 100));
          withEle = withEle.map((p, i) => ({ ...p, ele: samples[Math.floor(i / step)].ele }));
        }
        plannedCoords = withEle;
        drawHotline(withEle, false);
        stats.textContent = \`Distancia: \${(route.meters / 1000).toFixed(1)} km | Ascenso: \${computeAscent(withEle)} m | Tiempo: \${(route.seconds / 3600).toFixed(1)} h (\${route.src})\`;
        map.fitBounds(L.latLngBounds(withEle.map(p => [p.lat, p.lng])), { padding: [50, 50] });
        updateElevationChart(withEle);
      } catch (e) {
        console.error('Routing falló:', e);
        stats.textContent = \`No se pudo calcular la ruta. \${e.message}\`;
      }
    };

`;
replace(/ {4}const decodePolyline6 =[\s\S]*?(?= {4}const autoFillOriginFromLocation)/, nuevoCalculo, 'el bloque de calculateRoute');

// 2. La geolocalización tardía no debe pisar un origen ya elegido
replace(/\(pos\) => \{\n\s*const lat = pos\.coords\.latitude, lng = pos\.coords\.longitude;/,
`(pos) => {
          if (!isPlanningMode || origin || document.getElementById('from-input').value) return;
          const lat = pos.coords.latitude, lng = pos.coords.longitude;`, 'autoFillOriginFromLocation');

// 3. La ruta elegida en la lista es la que se exporta y comparte
replace(/if \(plannedLine\) map\.removeLayer\(plannedLine\);\n\s*plannedLine = L\.hotline\(coordsWithEle[^\n]*/,
`plannedCoords = coordsWithEle;
          drawHotline(coordsWithEle, false);`, 'el dibujo de la lista de rutas');

// 4. Cerrar el contenedor principal si falta
const [html, ...rest] = c.split('\n<script>');
const open = (html.match(/<div\b/g) || []).length;
const close = (html.match(/<\/div>/g) || []).length;
if (rest.length && open - close === 1) c = [`${html.trimEnd()}\n</div>\n`, ...rest].join('\n<script>');

fs.writeFileSync(`${FILE}.bak`, original);
fs.writeFileSync(FILE, c.replace(/\n/g, eol));
console.log(`Listo. Copia de seguridad en ${FILE}.bak`);