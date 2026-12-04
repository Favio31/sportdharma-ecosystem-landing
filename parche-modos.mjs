// Uso (desde la raíz del proyecto, después de parche-visor.mjs):  node parche-modos.mjs
import fs from 'node:fs';
const FILE = 'src/components/MapViewer.astro';
const original = fs.readFileSync(FILE, 'utf8');
const eol = original.includes('\r\n') ? '\r\n' : '\n';
let c = original.replace(/\r\n/g, '\n');
const fail = (msg) => { console.error(`ABORTADO, no se modificó nada: ${msg}`); process.exit(1); };
if (c.includes('data-mode=')) fail('el parche de modos ya está aplicado.');
if (!c.includes("const WORKER_URL = '';")) fail('falta parche-visor.mjs o WORKER_URL ya tiene una dirección.');
const replace = (re, text, what) => {
if (!re.test(c)) fail(`no encontré ${what}.`);
c = c.replace(re, (...m) => (typeof text === 'function' ? text(...m) : text));
};
// 1. Botones de modo en el panel de planificación
replace(/<div id="planning-panel" class="hidden">\n/, (m) => `${m} <div class="flex flex-wrap gap-1 mb-3"> <button type="button" data-mode="car" aria-pressed="false" class={btn.replace('filter-btn ', '')}>🚗 Coche</button> <button type="button" data-mode="foot" aria-pressed="false" class={btn.replace('filter-btn ', '')}>🚶 A pie</button> <button type="button" data-mode="bike" aria-pressed="true" class={btn.replace('filter-btn ', '') + ' ring-2 ring-emerald-400'}>🚲 Bici</button> <button type="button" data-mode="moto" aria-pressed="false" class={btn.replace('filter-btn ', '')}>🏍️ Moto</button> </div>`, 'el panel de planificación');
// 2. Motores por modo
const motores = `    let travelMode = 'bike';
const MODE_NAMES = { car: 'coche', foot: 'a pie', bike: 'bici', moto: 'moto' };
const getJSON = async (url) => {
   const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
   const body = await r.text();
   if (!r.ok) throw new Error(\`HTTP \${r.status}: \${body.slice(0, 200)}\`);
   return JSON.parse(body);
 };
 // Polyline con precisión 1e6 (formato de Valhalla)
 const decodePolyline6 = (str) => {
   let i = 0, lat = 0, lng = 0;
   const out = [];
   const next = () => {
     let shift = 0, result = 0, byte;
     do { byte = str.charCodeAt(i++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20);
     return (result & 1) ? ~(result >> 1) : (result >> 1);
   };
   while (i < str.length) { lat += next(); lng += next(); out.push({ lat: lat / 1e6, lng: lng / 1e6 }); }
   return out;
 };
 // Servidores públicos de FOSSGIS: solo uso razonable, sin garantías.
 const fetchRoute = async (coordinates, mode) => {
   if (mode === 'moto') {
     const query = { locations: coordinates.map(([lon, lat]) => ({ lat, lon })), costing: 'motorcycle', units: 'kilometers' };
     const d = await getJSON(\`https://valhalla1.openstreetmap.de/route?json=\${encodeURIComponent(JSON.stringify(query))}\`);
     return {
       latlngs: d.trip.legs.flatMap(leg => decodePolyline6(leg.shape)),
       meters: d.trip.summary.length * 1000,
       seconds: d.trip.summary.time,
       src: 'Valhalla'
     };
   }
   const d = await getJSON(\`https://routing.openstreetmap.de/routed-\${mode}/route/v1/driving/\${coordinates.map(p => p.join(',')).join(';')}?overview=full&geometries=geojson\`);
   const route = d.routes?.[0];
   if (!route) throw new Error('NoRoute');
   return {
     latlngs: route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })),
     meters: route.distance,
     seconds: route.duration,
     src: 'OSRM FOSSGIS'
   };
 };
`;
replace(/ {4}// Vacío = servidor público[\s\S]*?(?= {4}const calculateRoute = async)/, motores, 'el bloque fetchRoute');
replace(/await fetchRoute(coordinates);/, `await fetchRoute(coordinates, mode); if (mode !== travelMode) return;`, 'la llamada a fetchRoute');
replace(/const coordinates = [origin, ...waypoints, destination][^\n]*\n/, (m) => `${m} const mode = travelMode;\n`, 'las coordenadas');
replace(/(${route.src})/, '(${MODE_NAMES[mode]}, ${route.src})', 'la etiqueta del resultado');
// 3. Mensaje claro cuando no hay camino
replace(/stats.textContent = (`No se pudo calcular la ruta\. \$\{e\.message\}`|e.message.includes('NoRoute')[\s\S]*?);\n/,
`stats.textContent = /NoRoute|No path|No suitable edges/.test(e.message) ? \`No hay camino en modo ${MODE_NAMES[mode]} entre esos puntos. Prueba otro modo, o limpia y marca los puntos sobre una vía.`
: `No se pudo calcular la ruta. ${e.message}`;
`, 'el mensaje de error');
// 4. Mostrar dónde cae el lugar elegido por nombre
if (!c.includes('map.setView([lat, lng], 15)')) {
replace(/(const pickPlace = [\s\S]*?updateStatus();\n)/, (m) => `${m} map.setView([lat, lng], 15);\n`, 'pickPlace');
}
// 5. Al cambiar de modo se descarta la ruta anterior y se recalcula
replace(/ {4}document.getElementById('calc-route').addEventListener('click', calculateRoute);\n/, (m) => `${m} el.querySelectorAll('[data-mode]').forEach(b => { b.addEventListener('click', () => { if (b.dataset.mode === travelMode) return; travelMode = b.dataset.mode; el.querySelectorAll('[data-mode]').forEach(x => { x.classList.toggle('ring-2', x === b); x.classList.toggle('ring-emerald-400', x === b); x.setAttribute('aria-pressed', String(x === b)); }); if (plannedLine) { map.removeLayer(plannedLine); plannedLine = null; } plannedCoords = []; if (elevationChart) { elevationChart.destroy(); elevationChart = null; } document.getElementById('route-stats').textContent = 'Distancia: 0 km | Ascenso: 0 m'; if (origin && destination) calculateRoute(); }); });`, 'el botón Calcular Ruta');
fs.writeFileSync(`${FILE}.modos.bak`, original);
fs.writeFileSync(FILE, c.replace(/\n/g, eol));
console.log(`Listo. Copia de seguridad en ${FILE}.modos.bak`);