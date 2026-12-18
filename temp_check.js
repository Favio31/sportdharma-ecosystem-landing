
  
  import L from 'leaflet';
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import { initRouteDisclosures, getSelectedRoutes, updateCompararPill } from '../scripts/route-disclosures';
import { calculateRouteMetrics, renderComparisonTable, renderComparisonChart, exportComparisonImage, exportComparisonPDF } from '../scripts/route-comparison';
import { setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
setWorkerUrl(workerUrl);
  import hotline from 'leaflet-hotline';
  import * as turf from '@turf/turf';
  import Chart from 'chart.js/auto';
  import 'leaflet-overpass-layer';
  const WORKER_URL = 'https://sportdharma-ors-proxy.faviosuenosapedal.workers.dev';
  hotline(L);

  const initVisor = async (el) => {
    if (el.dataset.ready) return;
    el.dataset.ready = '1';
    const labels = JSON.parse(el.dataset.labels);
    const fl = JSON.parse(el.dataset.filters);
    const ex = JSON.parse(el.dataset.export);

    const res = await fetch('/data/routes/la-lp-001.geojson');
    const routeData = await res.json();
    window.routeData = routeData;

    const map = L.map('map', { scrollWheelZoom: true, zoomControl: false, maxBounds: [[-85, -180], [85, 180]], maxBoundsViscosity: 1, minZoom: 1 }).setView([19.8856, 102.1347], 10);
    const osm = maplibreGL({ style: 'https://tiles.openfreemap.org/styles/liberty', attribution: '&copy; OpenFreeMap &copy; OpenMapTiles &copy; OpenStreetMap' });

  // Clima inicial del viewport
  setTimeout(() => { if (typeof updateWeatherPanel === 'function') updateWeatherPanel(); }, 1500);
    const cyclosm = L.tileLayer('https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png', { maxZoom: 20, attribution: '&copy; CyclOSM' });
    const opentopo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '&copy; OpenTopoMap (CC-BY-SA)' });
    // Rutas ciclistas: Waymarked Trails como base + GeoJSON coloreado como overlay
    const BIKE_ROUTE_COLORS = { icn: '#dc2626', ncn: '#2563eb', rcn: '#16a34a', lcn: '#eab308' };
    const BIKE_ROUTE_NAMES = { icn: 'Internacional', ncn: 'Nacional', rcn: 'Regional', lcn: 'Local' };
    // Capa base: Waymarked Trails (siempre visible, estable)
    const bikeRouteBase = L.tileLayer('https://tile.waymarkedtrails.org/cycling/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; Waymarked Trails', opacity: 0.6 });
    // Capa overlay: GeoJSON coloreado por red (cuando Overpass funcione)
    const bikeRouteLayers = {
      icn: L.geoJSON(null, { style: { color: BIKE_ROUTE_COLORS.icn, weight: 4, opacity: 0.9 } }),
      ncn: L.geoJSON(null, { style: { color: BIKE_ROUTE_COLORS.ncn, weight: 4, opacity: 0.9 } }),
      rcn: L.geoJSON(null, { style: { color: BIKE_ROUTE_COLORS.rcn, weight: 4, opacity: 0.9 } }),
      lcn: L.geoJSON(null, { style: { color: BIKE_ROUTE_COLORS.lcn, weight: 4, opacity: 0.9 } }),
    };
const MAKI_SVGS = {
  fuel: '<svg width="15" height="15" viewBox="0 0 15 15"><path d="m14 6v5.5c0 .2761-.2239.5-.5.5s-.5-.2239-.5-.5v-2c0-.8284-.6716-1.5-1.5-1.5h-1.5v-6c0-.5523-.4477-1-1-1h-6c-.5523 0-1 .4477-1 1v11c0 .5523.4477 1 1 1h6c.5523 0 1-.4477 1-1v-4h1.5c.2761 0 .5.2239.5.5v2c0 .8284.6716 1.5 1.5 1.5s1.5-.6716 1.5-1.5v-6.5c0-.5523-.4477-1-1-1v-1.51c-.0054-.2722-.2277-.4901-.5-.49-.2816.0047-.5062.2367-.5015.5184.0002.0105.0007.0211.0015.0316v2.45c0 .5523.4477 1 1 1s1-.4477 1-1-.4477-1-1-1zm-5 .5c0 .2761-.2239.5-.5.5h-5c-.2761 0-.5-.2239-.5-.5v-3c0-.2761.2239-.5.5-.5h5c.2761 0 .5.2239.5.5z" fill="currentColor"/></svg>',
  'drinking-water': '<svg width="15" height="15" viewBox="0 0 15 15"><path d="M6,1A2,2,0,0,0,4,3V6.5a.5.5,0,0,0,.5.5h2A.5.5,0,0,0,7,6.5v-2A.5.5,0,0,1,7.5,4H14V1ZM7,15H4a.5.5,0,0,1-.48-.38L2,8.62a.5.5,0,0,1,.365-.606A.558.558,0,0,1,2.5,8h6a.5.5,0,0,1,.514.485A.47.47,0,0,1,9,8.62l-1.5,6A.5.5,0,0,1,7,15ZM3.65,11H7.36l.5-2H3.14Z" fill="currentColor"/></svg>',
  bicycle: '<svg width="15" height="15" viewBox="0 0 15 15"><path d="M7.5,2c-0.6761-0.01-0.6761,1.0096,0,1H9v1.2656l-2.8027,2.334L5.2226,4H5.5c0.6761,0.01,0.6761-1.0096,0-1h-2c-0.6761-0.01-0.6761,1.0096,0,1h0.6523L5.043,6.375C4.5752,6.1424,4.0559,6,3.5,6C1.5729,6,0,7.5729,0,9.5S1.5729,13,3.5,13S7,11.4271,7,9.5c0-0.6699-0.2003-1.2911-0.5293-1.8242L9.291,5.3262l0.4629,1.1602C8.7114,7.0937,8,8.2112,8,9.5c0,1.9271,1.5729,3.5,3.5,3.5S15,11.4271,15,9.5S13.4271,6,11.5,6c-0.2831,0-0.5544,0.0434-0.8184,0.1074L10,4.4023V2.5c0-0.2761-0.2239-0.5-0.5-0.5H7.5z M3.5,7c0.5923,0,1.1276,0.2119,1.5547,0.5527l-1.875,1.5625c-0.5109,0.4273,0.1278,1.1945,0.6406,0.7695l1.875-1.5625C5.8835,8.674,6,9.0711,6,9.5C6,10.8866,4.8866,12,3.5,12S1,10.8866,1,9.5S2.1133,7,3.5,7L3.5,7z M11.5,7C12.8866,7,14,8.1134,14,9.5S12.8866,12,11.5,12S9,10.8866,9,9.5c0-0.877,0.4468-1.6421,1.125-2.0879l0.9102,2.2734c0.246,0.6231,1.1804,0.2501,0.9297-0.3711l-0.9082-2.2695C11.2009,7.0193,11.3481,7,11.5,7L11.5,7z" fill="currentColor"/></svg>',
  pharmacy: '<svg width="15" height="15" viewBox="0 0 15 15"><path d="M9.5,4l1.07-1.54c0.0599,0.0046,0.1201,0.0046,0.18,0c0.6904-0.0004,1.2497-0.5603,1.2494-1.2506C11.999,0.519,11.4391-0.0404,10.7487-0.04C10.0584-0.0396,9.499,0.5203,9.4994,1.2106c0,0.0131,0.0002,0.0262,0.0006,0.0394c0,0,0,0.07,0,0.1L7,4H9.5z M12,6V5H3v1l1.5,3.5L3,13v1h9v-1l-1-3.5L12,6z M10,10H8v2H7v-2H5V9h2V7h1v2h2V10z" fill="currentColor"/></svg>',
  hospital: '<svg width="15" height="15" viewBox="0 0 15 15"><path d="M7,1C6.4,1,6,1.4,6,2v4H2C1.4,6,1,6.4,1,7v1c0,0.6,0.4,1,1,1h4v4c0,0.6,0.4,1,1,1h1c0.6,0,1-0.4,1-1V9h4c0.6,0,1-0.4,1-1V7c0-0.6-0.4-1-1-1H9V2c0-0.6-0.4-1-1-1H7z" fill="currentColor"/></svg>',
  lodging: '<svg width="15" height="15" viewBox="0 0 15 15"><path d="M0.5,2.5C0.2,2.5,0,2.7,0,3v7.5v2C0,12.8,0.2,13,0.5,13S1,12.8,1,12.5V11h13v1.5c0,0.3,0.2,0.5,0.5,0.5s0.5-0.2,0.5-0.5v-2c0-0.3-0.2-0.5-0.5-0.5H1V3C1,2.7,0.8,2.5,0.5,2.5z M3.5,3C2.7,3,2,3.7,2,4.5l0,0C2,5.3,2.7,6,3.5,6l0,0C4.3,6,5,5.3,5,4.5l0,0C5,3.7,4.3,3,3.5,3L3.5,3z M7,4C5.5,4,5.5,5.5,5.5,5.5V7h-3C2.2,7,2,7.2,2,7.5v1C2,8.8,2.2,9,2.5,9H6h9V6.5C15,4,12.5,4,12.5,4H7z" fill="currentColor"/></svg>',
  campsite: '<svg width="15" height="15" viewBox="0 0 15 15"><path d="M14 10V11C14 11.5523 13.5523 12 13 12H2C1.44772 12 1 11.5523 1 11V10C1 9.44772 1.44772 9.00001 2 9.00001H2.25L7.03206 1.25762C7.24699 0.90965 7.75302 0.909651 7.96794 1.25762L12.75 9.00001H13C13.5523 9.00001 14 9.44772 14 10ZM10.5 9.00001L7.5 4.00001L4.5 9.00001H10.5Z" fill="currentColor"/></svg>',
  shelter: '<svg width="15" height="15" viewBox="0 0 15 15"><path d="M13 2L1 6V8L2 7.66667V13H12V11H4V7L13 4V2Z" fill="currentColor"/></svg>',
  restaurant: '<svg width="15" height="15" viewBox="0 0 15 15"><path d="M3.5,0l-1,5.5c-0.1464,0.805,1.7815,1.181,1.75,2L4,14c-0.0384,0.9993,1,1,1,1s1.0384-0.0007,1-1L5.75,7.5c-0.0314-0.8176,1.7334-1.1808,1.75-2L6.5,0H6l0.25,4L5.5,4.5L5.25,0h-0.5L4.5,4.5L3.75,4L4,0H3.5z M12,0c-0.7364,0-1.9642,0.6549-2.4551,1.6367C9.1358,2.3731,9,4.0182,9,5v2.5c0,0.8182,1.0909,1,1.5,1L10,14c-0.0905,0.9959,1,1,1,1s1,0,1-1V0z" fill="currentColor"/></svg>',
  grocery: '<svg width="15" height="15" viewBox="0 0 15 15"><path d="M13.199219 1.5 C13.199219 1.5 11.808806 1.4588 11.253906 2 C10.720406 2.5202 10.5 2.9177 10.5 4 L1.1992188 4 L2.59375 8.8144531 C2.59725 8.8217531 2.6036219 8.8287375 2.6074219 8.8359375 C2.8418219 9.4932375 3.4545469 9.9666406 4.1855469 9.9941406 C4.1885469 9.9954406 4.1992187 10 4.1992188 10 L10.699219 10 L10.699219 10.199219 C10.699219 10.199219 10.7 10.500391 10.5 10.900391 C10.3 11.300391 10.200391 11.5 9.4003906 11.5 L2.9003906 11.5 C1.9003906 11.5 1.9003906 13 2.9003906 13 L4.0996094 13 L4.1992188 13 L9.0996094 13 L9.1992188 13 L9.3007812 13 C10.500781 13 11.399219 12.299609 11.699219 11.599609 C11.999219 10.899609 12 10.300781 12 10.300781 L12 10 L12 4 C12 3.4764 12.228619 3 12.699219 3 L13.25 3 C13.6642 3 14 2.6642 14 2.25 C14 1.8358 13.6642 1.5 13.25 1.5 L13.199219 1.5 z M9.1992188 13 C8.5992188 13 8.1992188 13.4 8.1992188 14 C8.1992188 14.6 8.5992187 15 9.1992188 15 C9.7992187 15 10.199219 14.6 10.199219 14 C10.199219 13.4 9.7992188 13 9.1992188 13 z M4.1992188 13 C3.5992188 13 3.1992188 13.4 3.1992188 14 C3.1992188 14.6 3.5992187 15 4.1992188 15 C4.7992188 15 5.1992188 14.6 5.1992188 14 C5.1992188 13.4 4.7992187 13 4.1992188 13 z" fill="currentColor"/></svg>'
};
    const makePoiIcon = (catKey) => {
      const cfg = POI_CONFIG[catKey] || { svg: 'lodging', color: '#34d399' };
      return L.divIcon({ className: 'poi-icon', html: '<div style="display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#fff;border:2px solid ' + cfg.color + ';box-shadow:0 1px 3px rgba(0,0,0,0.4)"><span style="color:' + cfg.color + ';display:flex">' + (MAKI_SVGS[cfg.svg] || MAKI_SVGS['lodging']) + '</span></div>', iconSize: [22, 22], iconAnchor: [11, 11] });

    };
    osm.addTo(map);
    // bikeRouteBase se agrega solo si el usuario activa "Rutas ciclistas" en capas
    const poiLayer = L.layerGroup().addTo(map);
    const routePoiLayer = L.layerGroup().addTo(map);

    // POIs de ruta (se añaden cuando hay ruta planificada)
    const overpassRoute = new L.OverPassLayer({
      query: '(nwr["amenity"="drinking_water"]({{bbox}});nwr["shop"="bicycle"]({{bbox}});nwr["amenity"="fuel"]({{bbox}});nwr["shop"="supermarket"]({{bbox}});nwr["amenity"="pharmacy"]({{bbox}});nwr["amenity"="toilets"]({{bbox}});nwr["amenity"="hospital"]({{bbox}});nwr["amenity"="atm"]({{bbox}}););out center;',
      minZoom: 13,
      endPoint: 'https://overpass.kumi.systems/api/',
    });

    const layersControl = L.control.layers({ 'OpenStreetMap': osm, 'CyclOSM': cyclosm, 'Topografico': opentopo }, { 'Rutas ciclistas (Waymarked Trails)': bikeRouteBase }, { position: 'bottomright', collapsed: true }).addTo(map);
    L.control.zoom({ position: 'bottomleft' }).addTo(map);

    // POIs del viewport via updatePOIs (rotacion endpoints + cache)
    let etapaMarkers = [];
    let poiTimer = null;
    function schedulePOIs() {
      clearTimeout(poiTimer);
      poiTimer = setTimeout(updatePOIs, 300);
    }
    map.on('moveend zoomend', schedulePOIs);
    const POI_MIN_ZOOM = 7;
    map.whenReady(() => setTimeout(updatePOIs, 0));
    const LocateControl = L.Control.extend({
      options: { position: 'bottomleft' },
      onAdd: () => {
        const btn = L.DomUtil.create('button', 'leaflet-control-locate');
        btn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>';
        btn.style.cssText = 'width:34px;height:34px;background:rgba(2,44,34,.95);border:1px solid rgba(16,185,129,.4);border-radius:6px;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 0 12px rgba(16,185,129,.15);';
        btn.title = 'Mi ubicación';
        btn.addEventListener('click', () => {
          if (!navigator.geolocation) { alert('Geolocalización no disponible'); return; }
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const { latitude, longitude } = pos.coords;
              map.setView([latitude, longitude], 14);
              L.circleMarker([latitude, longitude], { radius: 8, fillColor: '#3b82f6', color: '#fff', weight: 2, fillOpacity: 1 }).addTo(markersLayer).bindPopup('Tu ubicación').openPopup();
            },
            (err) => { alert('No se pudo obtener ubicación: ' + err.message); },
            { enableHighAccuracy: true, timeout: 10000 }
          );
        });
        L.DomEvent.disableClickPropagation(btn);
        return btn;
      }
    });
    map.addControl(new LocateControl());

    const routeLayer = L.geoJSON(null).addTo(map);

    // === POIs Overpass ===
    const POI_CATEGORIES = {
      fuel: { label: 'Combustible', filters: [['amenity', 'fuel']] },
      water: { label: 'Agua potable', filters: [['amenity', 'drinking_water']] },
      bike: { label: 'Taller de bicis', filters: [['shop', 'bicycle']] },
      pharmacy: { label: 'Farmacia', filters: [['amenity', 'pharmacy']] },
      hospital: { label: 'Hospital', filters: [['amenity', 'hospital']] },
      food: { label: 'Comida', filters: [['amenity', 'restaurant'], ['amenity', 'cafe'], ['amenity', 'fast_food'], ['shop', 'supermarket']] },
  hotel: { label: 'Hotel', filters: [['tourism', 'hotel']] },
  hostel: { label: 'Albergue', filters: [['tourism', 'hostel']] },
  guest_house: { label: 'Casa de huespedes', filters: [['tourism', 'guest_house']] },
  camp_site: { label: 'Camping', filters: [['tourism', 'camp_site']] },
  wilderness_hut: { label: 'Refugio', filters: [['tourism', 'wilderness_hut']] },
    };
    const POI_CONFIG = {
      fuel:     { svg: 'fuel', color: '#d97706' },
      water:    { svg: 'drinking-water', color: '#1d4ed8' },
      bike:     { svg: 'bicycle', color: '#475569' },
      pharmacy: { svg: 'pharmacy', color: '#dc2626' },
      hospital: { svg: 'hospital', color: '#b91c1c' },
      food: { svg: 'restaurant', color: '#059669' },
      hotel: { svg: 'lodging', color: '#ec4899' },
      hostel: { svg: 'lodging', color: '#6366f1' },
      guest_house: { svg: 'lodging', color: '#14b8a6' },
      camp_site: { svg: 'campsite', color: '#84cc16' },
      wilderness_hut: { svg: 'shelter', color: '#f59e0b' },
    };
    try {
  Object.keys(localStorage)
    .filter(k => k.startsWith('bike-routes:') || k.startsWith('poi:v1:route:'))
    .forEach(k => localStorage.removeItem(k));
} catch {}

// === POIs estáticos por teselas (Geofabrik + osmium) ===
const Z = 9, n = 2 ** Z;
const lon2x = lon => Math.floor((lon + 180) / 360 * n);
const lat2y = lat => Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n);
const base = 'https://pub-f9f23e7fd782436c9983ea0e766f48d4.r2.dev/pois';

async function getJSON(url) {
  const cache = await caches.open('pois-static-v1');
  try {
    const res = await fetch(url);
    if (res.ok) { await cache.put(url, res.clone()); return res.json(); }
  } catch {}
  const hit = await cache.match(url);
  if (hit) return hit.json();
  throw new Error(`Sin datos: ${url}`);
}

let tileIndex = null;

let viewportPOIs = [];
  window.routePOIs = [];

function renderPOIs(pois, layer) {
  if (layer === routePoiLayer) { routePOIs = pois || []; } else { viewportPOIs = pois || []; }
      applyPoiFilters();
    }


    // Handler chevron tarjeta PDI
    const poiCardToggle = document.getElementById('poi-card-toggle');
    const poiCardContent = document.getElementById('poi-card-content');
    if (poiCardToggle && poiCardContent) {
      poiCardToggle.addEventListener('click', () => {
        const collapsed = poiCardContent.classList.toggle('hidden');
        poiCardToggle.style.transform = collapsed ? 'rotate(-90deg)' : 'rotate(0)';
      });
    }

    // Filtros de POIs en tiempo real
    const POI_FILTER_KEY = 'sde-poi-filters';
    localStorage.removeItem(POI_FILTER_KEY);
    let activePoiFilters = JSON.parse(localStorage.getItem(POI_FILTER_KEY) || 'null') || { fuel: false, water: false, bike: false, pharmacy: false, toilet: false, hospital: false, food: false, hotel: false, hostel: false, guest_house: false, camp_site: false, wilderness_hut: false };

  window.CATEGORY_MAP = { camping: 'camp_site', shelter: 'wilderness_hut' };
const applyPoiFilters = () => {
  poiLayer.clearLayers();
  routePoiLayer.clearLayers();
  const hasRoute = typeof plannedCoords !== "undefined" && plannedCoords && plannedCoords.length > 0;
  const source = hasRoute ? routePOIs : viewportPOIs;
  const target = hasRoute ? routePoiLayer : poiLayer;
  if (!source || !source.length) return;
  source.forEach(p => {
    let catKey = CATEGORY_MAP[p.c] || p.c;
    if (!catKey || !POI_CATEGORIES[catKey]) return;
    if (activePoiFilters[catKey] === false) return;
    const name = p.name || '(sin nombre)';
    L.marker([p.lat, p.lon], { icon: makePoiIcon(catKey) })
      .bindPopup('<strong>' + name + '</strong><br>' + POI_CATEGORIES[catKey].label)
      .addTo(target);
  });
};

document.querySelectorAll('.poi-filter-cb').forEach(cb => {
      cb.checked = activePoiFilters[cb.dataset.poiFilter] !== false;
      cb.addEventListener('change', () => {
  activePoiFilters[cb.dataset.poiFilter] = cb.checked;
  localStorage.setItem(POI_FILTER_KEY, JSON.stringify(activePoiFilters));
  applyPoiFilters();
  if (cb.checked && (!routePOIs.length && !viewportPOIs.length)) {
    schedulePOIs();
  }
});
    });
    const poiToggleAll = document.getElementById('poi-toggle-all');
    if (poiToggleAll) poiToggleAll.addEventListener('click', () => {
      const all = Array.from(document.querySelectorAll('.poi-filter-cb')); const ns = !all.every(c => c.checked);
      all.forEach(c => { c.checked = ns; activePoiFilters[c.dataset.poiFilter] = ns; });
      localStorage.setItem(POI_FILTER_KEY, JSON.stringify(activePoiFilters)); applyPoiFilters();
    });
    document.getElementById('poi-clear-all')?.addEventListener('click', () => {
      document.querySelectorAll('.poi-filter-cb').forEach(cb => { cb.checked = false; activePoiFilters[cb.dataset.poiFilter] = false; });
      localStorage.setItem(POI_FILTER_KEY, JSON.stringify(activePoiFilters));
      applyPoiFilters();
    });


    // Rutas ciclistas por red (Overpass + cache)
    const fetchBikeRoutes = async (bbox, signal) => {
      const [s, w, n, e] = bbox;
      const key = 'bike-routes:v1:' + [s, w, n, e].join(',');
      const raw = localStorage.getItem(key);
      if (raw) { const obj = JSON.parse(raw); if (Date.now() - obj.t < 604800000) { renderBikeRoutes(obj.d); return; } }
      
      const query = `[out:json][timeout:25];(relation["type"="route"]["route"="bicycle"](${s},${w},${n},${e}););out geom;`;
const bikeEndpoint = 'https://overpass-api.de/api/interpreter';
      let lastErr = null;
      for (let i = 0; i < OVERPASS_ENDPOINTS.length; i++) {
        const endpoint = OVERPASS_ENDPOINTS[(currentOverpassIdx + i) % OVERPASS_ENDPOINTS.length];
        try {
          const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(query), signal });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const data = await res.json();
          currentOverpassIdx = (currentOverpassIdx + i) % OVERPASS_ENDPOINTS.length;
          saveToCache(key, data);
          renderBikeRoutes(data);
          return;
        } catch (err) {
          lastErr = err;
          if (err.name === 'AbortError') throw err;
        }
      }
      if (lastErr && lastErr.name !== 'AbortError') console.warn('Bike routes:', lastErr);
    };

    const renderBikeRoutes = (routes) => {
      Object.values(bikeRouteLayers).forEach(l => l.clearLayers());
      if (!routes || !Array.isArray(routes)) return;
      const addedNetworks = new Set();
      routes.forEach(r => {
        if (!BIKE_ROUTE_COLORS[r.network]) return;
        const geojson = { type: 'Feature', geometry: { type: 'LineString', coordinates: r.coords }, properties: { name: r.name, network: r.network } };
        bikeRouteLayers[r.network].addData(geojson);
        addedNetworks.add(r.network);
      });
      // Agregar overlays dinamicamente al control cuando Overpass responda
      if (typeof layersControl !== 'undefined') {
        Object.keys(BIKE_ROUTE_COLORS).forEach(net => {
          if (addedNetworks.has(net)) {
            const label = 'Rutas ' + BIKE_ROUTE_NAMES[net] + ' (' + net + ')';
            try { layersControl.addOverlay(bikeRouteLayers[net], label); } catch (e) {}
          }
        });
      }
    };

    let bikeRoutesTimer = null;
    const scheduleBikeRoutes = () => {
      clearTimeout(bikeRoutesTimer);
      bikeRoutesTimer = setTimeout(() => {
        const bounds = map.getBounds();
        if (map.getZoom() < 12) { return; }
    fetchBikeRoutes([bounds.getSouth(), bounds.getWest(), bounds.getNorth(), bounds.getEast()]);
      }, 800);
    };
    map.on('moveend', scheduleBikeRoutes);
    map.whenReady(scheduleBikeRoutes);

    // const poiMemoryCache = new Map(); // DESACTIVADO
// const pendingPOI = new Map(); // DESACTIVADO
let currentPOIKey = null;
let routeActive = false;
let routeSeq = 0;

function setPOILoading() {
  const el = document.getElementById('poi-loading');
  if (el) el.hidden = pendingPOI.size === 0;
}

function saveToCache(key, data, opts) {
  const raw = opts && opts.raw;
  const payload = raw ? data : { t: Date.now(), d: data };
  try {
    localStorage.setItem(key, JSON.stringify(payload));
  } catch (err) {
    if (err.name === 'QuotaExceededError' || err.code === 22) {
      purgeLRU();
      try { localStorage.setItem(key, JSON.stringify(payload)); return; }
      catch (e2) { console.warn('Cache llena:', key); return; }
    }
    console.warn('Cache error:', err.name);
  }
}

function purgeLRU() {
  const entries = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k) continue;
    if (!k.startsWith('poi:v1:') && !k.startsWith('bike-routes:') && !k.startsWith('surface:')) continue;
    try {
      const v = JSON.parse(localStorage.getItem(k));
      entries.push({ k, t: (v && v.t) || 0, size: (localStorage.getItem(k) || '').length });
    } catch {}
  }
  entries.sort((a, b) => a.t - b.t);
  const toRemove = entries.slice(0, Math.max(1, Math.ceil(entries.length / 2)));
  toRemove.forEach(e => localStorage.removeItem(e.k));
  console.log('LRU: purgadas', toRemove.length, 'entradas antiguas');
}

function savePOICache(key, d) {
  poiMemoryCache.set(key, d);
  saveToCache(key, d);
}

try {
  Object.keys(localStorage)
    .filter(k => k.startsWith('poi:v1:route:'))
    .forEach(k => localStorage.removeItem(k));
} catch {}

let seq = 0;

async function updatePOIs() {
  const current = ++seq;
  // Sin guard de zoom: teselas estáticas son ligeras
  if (!tileIndex) {
    try { tileIndex = new Set(await getJSON(`${base}/index.json`)); }
    catch (err) { console.warn('POIs:', err); return; }
  }
  const b = map.getBounds();
  const jobs = [];
  for (let x = lon2x(b.getWest()); x <= lon2x(b.getEast()); x++) {
    for (let y = lat2y(b.getNorth()); y <= lat2y(b.getSouth()); y++) {
      if (tileIndex.has(`${x}/${y}`)) jobs.push(getJSON(`${base}/${Z}/${x}/${y}.json`));
    }
  }
  const pois = (await Promise.allSettled(jobs)).flatMap(r => r.status === 'fulfilled' ? r.value : []);
  if (current === seq) renderPOIs(pois.filter(p => b.contains([p.lat, p.lon])), poiLayer);
}
const havDist = (lat1, lon1, lat2, lon2) => {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
};
const distToPolyline = (lat, lon, coords) => {
  let minDist = Infinity;
  const step = Math.max(1, Math.floor(coords.length / 200));
  for (let i = 0; i < coords.length - 1; i += step) {
    const [lat1, lon1] = coords[i];
    const [lat2, lon2] = coords[Math.min(i + step, coords.length - 1)];
    const d1 = havDist(lat, lon, lat1, lon1);
    if (d1 < minDist) minDist = d1;
    const d2 = havDist(lat, lon, lat2, lon2);
    if (d2 < minDist) minDist = d2;
  }
  return minDist;
};
async function updateRoutePOIs(coords) {
      routePoiLayer.clearLayers();
      if (!coords || coords.length < 2) return;
      // Calcular bbox de la ruta
      const lats = coords.map(c => c[0]), lons = coords.map(c => c[1]);
      const minLat = Math.min(...lats) - 0.05, maxLat = Math.max(...lats) + 0.05;
      const minLon = Math.min(...lons) - 0.05, maxLon = Math.max(...lons) + 0.05;
      // Cargar teselas estáticas
      if (!tileIndex) {
        try { tileIndex = new Set(await getJSON(`${base}/index.json`)); }
        catch (err) { console.warn("POIs ruta:", err); return; }
      }
      const jobs = [];
      for (let x = lon2x(minLon); x <= lon2x(maxLon); x++) {
        for (let y = lat2y(maxLat); y <= lat2y(minLat); y++) {
          if (tileIndex.has(`${x}/${y}`)) jobs.push(getJSON(`${base}/${Z}/${x}/${y}.json`));
        }
      }
      const pois = (await Promise.allSettled(jobs)).flatMap(r => r.status === "fulfilled" ? r.value : []);
      const bboxOk = pois.filter(p => p.lat >= minLat && p.lat <= maxLat && p.lon >= minLon && p.lon <= maxLon);
      const filtered = bboxOk.filter(p => distToPolyline(p.lat, p.lon, coords) <= 2000);
      routePOIs = filtered;
      applyPoiFilters();
      
    }
    
    const loadRouteFromURL = async () => {
      try {
        const pr = new URLSearchParams(window.location.search);
        const parse = (v) => {
          const p = (v || '').split(',').map(Number);
          return (p.length === 2 && p.every(Number.isFinite)) ? { lat: p[0], lng: p[1] } : null;
        };
        const f = parse(pr.get('from'));
        const t = parse(pr.get('to'));
        if (!f || !t) return;

        origin = { ...f, name: 'Origen' };
        destination = { ...t, name: 'Destino' };

        const fromEl = document.getElementById('from-input');
        const toEl = document.getElementById('to-input');
        if (fromEl) fromEl.value = 'Origen (' + f.lat.toFixed(4) + ', ' + f.lng.toFixed(4) + ')';
        if (toEl) toEl.value = 'Destino (' + t.lat.toFixed(4) + ', ' + t.lng.toFixed(4) + ')';

        makeMarker(f, '#00d4ff', 'Desde');
        makeMarker(t, '#ef4444', 'Hasta');
        updateStatus();
        await calculateRoute();
        console.log('✅ Ruta cargada desde URL:', f, t);
      } catch (err) {
        console.error('❌ loadRouteFromURL falló:', err);
      }
    };
    updatePOIs();

    const filters = { difficulty: 'all', surface: 'all', distance: 'all' };
    const routeListEl = document.getElementById('route-list-drawer');
    const routeCountEl = document.getElementById('route-count-drawer');
    let filteredFeatures = [];
        let elevationChart = null;
    let surfaceLines = [];
    let surfaceData = null;
    let routeExtras = null;
    let routeViewMode = 'elevation';
    let origin = null;
    let destination = null;
    let waypoints = [];
    const WP_COLORS = ['#ff00ff','#6366f1','#ff6b6b','#14b8a6','#c084fc'];
    let plannedLine = null;
    let plannedCoords = [];

    // Función para calcular distancia entre dos puntos (fórmula de Haversine)
  window.haversine = (p1, p2) => {
      const R = 6371; // Radio de la Tierra en km
      const dLat = (p2.lat - p1.lat) * Math.PI / 180;
      const dLon = (p2.lng - p1.lng) * Math.PI / 180;
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(p1.lat * Math.PI / 180) * Math.cos(p2.lat * Math.PI / 180) *
                Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      return R * c;
    };
    const updateRouteURL = () => { if (origin && destination) { const pr = new URLSearchParams(); pr.set('from', origin.lat.toFixed(4) + ',' + origin.lng.toFixed(4)); pr.set('to', destination.lat.toFixed(4) + ',' + destination.lng.toFixed(4)); window.history.replaceState({}, '', window.location.pathname + '?' + pr.toString()); } };
    let isPlanningMode = false;
    window.lastRouteWeather = null;
    window.etapas = [];
    let markersLayer = L.layerGroup().addTo(map);

    const tileCache = new Map();
    const TILE = 256;
    const llToTile = (lat, lng, z) => {
      const n = Math.pow(2, z);
      const x = Math.floor((lng + 180) / 360 * n);
      const latRad = lat * Math.PI / 180;
      const y = Math.floor((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * n);
      return { x, y, z };
    };
    const getTileCanvas = async (z, x, y) => {
      const key = `${z}/${x}/${y}`;
      if (tileCache.has(key)) return tileCache.get(key);
      const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`);
      const blob = await r.blob();
      const bmp = await createImageBitmap(blob);
      const c = document.createElement('canvas'); c.width = TILE; c.height = TILE;
      c.getContext('2d', { willReadFrequently: true }).drawImage(bmp, 0, 0);
      tileCache.set(key, c);
      return c;
    };
    const elevationAt = async (lat, lng, z = 11) => {
      const { x, y } = llToTile(lat, lng, z);
      const n = Math.pow(2, z);
      const fracX = ((lng + 180) / 360 * n) - x;
      const latRad = lat * Math.PI / 180;
      const fracY = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * n) - y;
      const px = Math.min(TILE - 1, Math.floor(fracX * TILE));
      const py = Math.min(TILE - 1, Math.floor(fracY * TILE));
      try {
        const c = await getTileCanvas(z, x, y);
        const d = c.getContext('2d', { willReadFrequently: true }).getImageData(px, py, 1, 1).data;
        return Math.round((d[0] * 256 + d[1] + d[2] / 256) - 32768);
      } catch (e) { return 0; }
    };
    const densify = (pts, n = 90) => {
      if (pts.length < 2) return pts;
      const ln = turf.lineString(pts.map(p => [p.lng, p.lat]));
      const total = turf.length(ln, { units: 'kilometers' });
      const out = [];
      for (let i = 0; i <= n; i++) {
        const pt = turf.along(ln, (total * i) / n, { units: 'kilometers' });
        out.push({ lat: pt.geometry.coordinates[1], lng: pt.geometry.coordinates[0] });
      }
      return out;
    };
    const sampleLine = (pts, maxPts = 100) => {
      if (pts.length <= maxPts) return pts;
      const step = Math.ceil(pts.length / maxPts);
      return pts.filter((_, i) => i % step === 0);
    };

    const makeMarker = (latlng, color, label) => {
      const m = L.circleMarker(latlng, { radius: 10, fillColor: color, color: '#fff', weight: 3, fillOpacity: 1 }).addTo(markersLayer);
      m.bindPopup(`<strong>${label}</strong>`);
      return m;
    };

    const renderAllMarkers = () => {
      markersLayer.clearLayers();
      if (origin) makeMarker({ lat: origin.lat, lng: origin.lng }, '#00d4ff', `Desde: ${origin.name}`);
      waypoints.forEach((wp, i) => {
        if (wp) {
          const color = (WP_COLORS && WP_COLORS[i]) || '#ff00ff';
          makeMarker({ lat: wp.lat, lng: wp.lng }, color, `Parada ${i + 1}: ${wp.name}`);
        }
      });
      if (destination) makeMarker({ lat: destination.lat, lng: destination.lng }, '#ef4444', `Hasta: ${destination.name}`);
    };

    const updateStatus = () => {
      const o = origin ? origin.name : '—';
      const d = destination ? destination.name : '—';
      const wpCount = waypoints.filter(wp => wp !== null).length;
      const wpText = wpCount > 0 ? ` | Paradas: ${wpCount}` : '';
      document.getElementById('points-status').textContent = `Origen: ${o}${wpText} | Destino: ${d}`;
    };

    const geoJSONtoGPX = (coords, name) => {
      const gpx = ['<?xml version="1.0" encoding="UTF-8"?>', '<gpx version="1.1" creator="SportDharma Ecosystem" xmlns="http://www.topografix.com/GPX/1/1">'];
      gpx.push(`<trk><name>${name}</name><trkseg>`);
      coords.forEach(c => gpx.push(`<trkpt lat="${c.lat}" lon="${c.lng}"><ele>${c.ele || 0}</ele></trkpt>`));
      gpx.push('</trkseg></trk></gpx>');
      return gpx.join('\n');
    };

    const downloadGPX = (gpxContent, filename) => {
      const blob = new Blob([gpxContent], { type: 'application/gpx+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename; a.click();
      URL.revokeObjectURL(url);
    };

    const shareGPX = async (gpxContent, filename) => {
      const blob = new Blob([gpxContent], { type: 'application/gpx+xml' });
      const file = new File([blob], filename, { type: 'application/gpx+xml' });
      if (navigator.share && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'SportDharma Route', text: ex.share_desc }); }
        catch (err) { console.error('Share failed:', err); try { await navigator.clipboard.writeText(window.location.href); var t=document.createElement('div'); t.textContent='Enlace de ruta copiado'; t.className='fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-emerald-400/90 text-emerald-950 font-mono text-xs shadow-lg'; document.body.appendChild(t); setTimeout(function(){t.remove()},4000); } catch(e2){} }
      } else { try { await navigator.clipboard.writeText(window.location.href); const toast = document.createElement('div'); toast.textContent = 'Enlace copiado al portapapeles'; toast.className = 'fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-emerald-400/90 text-emerald-950 font-mono text-xs shadow-lg'; document.body.appendChild(toast); setTimeout(() => toast.remove(), 2500); } catch (err) { console.error('Clipboard failed:', err); alert('No se pudo compartir: ' + err.message); } }
    };

    const geocodeSearch = async (query) => {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&addressdetails=1&q=${encodeURIComponent(query)}`;
      const r = await fetch(url, { headers: { 'Accept-Language': 'es,en', 'User-Agent': 'SportDharmaEcosystem/1.0 (contact@sportdharmaecosystem.com)' } });
      return await r.json();
    };

    // Una sola confirmación: elegir la sugerencia asigna el punto y ya está.
    const pickPlace = (item, kind) => {
      const lat = parseFloat(item.lat), lng = parseFloat(item.lon);
      const name = item.display_name.split(',')[0];
      const place = { lat, lng, name };
      if (kind === 'from') { origin = place; document.getElementById('from-input').value = name; makeMarker({ lat, lng }, '#00d4ff', `Desde: ${name}`); }
      else { destination = place; document.getElementById('to-input').value = name; renderAllMarkers(); }
      updateStatus();
    };

    const renderSuggestions = (container, results, kind) => {
      container.innerHTML = '';
      container.classList.remove('hidden');
      results.forEach(item => {
        const div = document.createElement('div');
        div.className = 'px-3 py-2 text-emerald-200 font-mono text-xs cursor-pointer hover:bg-emerald-400/20 border-b border-emerald-400/10';
        div.textContent = item.display_name;
        div.addEventListener('click', () => { container.classList.add('hidden'); pickPlace(item, kind); });
        container.appendChild(div);
      });
    };

    const computeGradientProfile = (coords) => {
      const n = coords.length;
      const cum = new Array(n).fill(0);
      for (let i = 1; i < n; i++) cum[i] = cum[i-1] + turf.distance([coords[i-1].lng, coords[i-1].lat], [coords[i].lng, coords[i].lat], { units: 'kilometers' });
      const WINDOW_M = 150;
      const gradients = new Array(n).fill(0);
      for (let i = 0; i < n; i++) {
        let lo = i;
        while (lo > 0 && (cum[i] - cum[lo]) * 1000 < WINDOW_M) lo--;
        const dM = (cum[i] - cum[lo]) * 1000;
        if (dM > 0) {
          const g = ((coords[i].ele || 0) - (coords[lo].ele || 0)) / dM * 100;
          gradients[i] = Math.max(-25, Math.min(25, Math.round(g * 10) / 10));
        }
      }
      return gradients;
    };



    let sPts = [], sSlopes = [];

    const parseGPXFile = (file) => {
      console.log('[DIAG] parseGPXFile llamado con:', file.name);
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(e.target.result, 'text/xml');
            const parsePoints = (selector) => Array.from(doc.querySelectorAll(selector)).map(pt => ({
              lat: parseFloat(pt.getAttribute('lat')),
              lng: parseFloat(pt.getAttribute('lon')),
              ele: parseFloat(pt.querySelector('ele')?.textContent || '0')
            })).filter(p => !isNaN(p.lat) && !isNaN(p.lng));
            let pts = parsePoints('trkpt');
            if (pts.length === 0) pts = parsePoints('rtept');
            if (pts.length === 0) pts = parsePoints('wpt');
            if (pts.length === 0) reject(new Error('No se encontraron puntos en el archivo'));
            else resolve(pts);
          } catch (err) { reject(err); }
        };
        reader.onerror = () => reject(new Error('Error al leer el archivo'));
        reader.readAsText(file);
      });
    };

    const attachElevationInteraction = (coords) => {
      routeCoords = coords;
      if (!elevationCanvas || !coords) return;
      const lerpAt = (pts, key, km) => {
        if (!pts || pts.length < 2) return 0;
        if (km <= pts[0].km) return pts[0][key];
        if (km >= pts[pts.length - 1].km) return pts[pts.length - 1][key];
        for (let i = 1; i < pts.length; i++) {
          if (pts[i].km >= km) {
            const t = (km - pts[i-1].km) / (pts[i].km - pts[i-1].km);
            return pts[i-1][key] + t * (pts[i][key] - pts[i-1][key]);
          }
        }
        return pts[pts.length - 1][key];
      };
      const slopeAt = (km) => {
        if (!sPts || sPts.length < 2) return 0;
        const half = 0.3;
        const a = Math.max(0, km - half), b = Math.min(sPts[sPts.length - 1].km, km + half);
        const ya = lerpAt(sPts, 'ele', a), yb = lerpAt(sPts, 'ele', b);
        return (yb - ya) / ((b - a) * 1000) * 100;
      };
      const cumKm = [0];
      for (let i = 1; i < coords.length; i++) cumKm.push(cumKm[i-1] + turf.distance([coords[i-1].lng, coords[i-1].lat], [coords[i].lng, coords[i].lat], { units: 'kilometers' }));
      const totalKm = cumKm[cumKm.length - 1] || 1;
      const idxForKm = (km) => { let lo = 0, hi = cumKm.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cumKm[m] < km) lo = m + 1; else hi = m; } return Math.min(coords.length - 1, Math.max(0, lo)); };
      const slopeColor = (g) => { const a = Math.abs(g); return a < 5 ? '#10b981' : a < 10 ? '#f59e0b' : '#ef4444'; };

      const wrap = elevationCanvas.parentElement;
      if (getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';
      let bar = wrap.querySelector('.ele-scrub');
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'ele-scrub';
        bar.style.cssText = 'position:absolute;top:0;bottom:22px;width:2px;background:#8b5cf6;left:0;pointer-events:none;z-index:5;';
        const handle = document.createElement('div');
        handle.style.cssText = 'position:absolute;left:-7px;width:16px;height:16px;border-radius:50%;background:#10b981;border:2px solid #fff;box-shadow:0 0 4px rgba(0,0,0,.5);cursor:ew-resize;';
        bar.appendChild(handle);
        wrap.appendChild(bar);
      }
      let tip = wrap.querySelector('.ele-scrub-tip');
      if (!tip) {
        tip = document.createElement('div');
        tip.className = 'ele-scrub-tip';
        tip.style.cssText = 'position:absolute;z-index:6;background:rgba(2,44,34,.95);border:1px solid rgba(52,211,153,.4);border-radius:8px;padding:6px 8px;font-family:monospace;font-size:10px;color:#6ee7b7;pointer-events:none;white-space:nowrap;';
        wrap.appendChild(tip);
      }

      const applyPx = (px) => {
        const chart = elevationChart;
        if (!chart || !chart.chartArea) return;
        const area = chart.chartArea;
        const ox = elevationCanvas.offsetLeft, oy = elevationCanvas.offsetTop;
        const ratio = Math.min(1, Math.max(0, (px - area.left) / ((area.right - area.left) || 1)));
        const km = ratio * totalKm;
        const idx = idxForKm(km);
        const point = coords[idx];
        const ele = point.ele || 0;
        const grad = slopeAt(km);
        const pxCanvas = chart.scales.x.getPixelForValue(km);
        let pyCanvas = chart.scales.y.getPixelForValue(ele);
        const meta = chart.getDatasetMeta(1);
        if (meta && meta.dataset && meta.dataset.interpolate) {
          const hit = meta.dataset.interpolate({ x: pxCanvas }, 'x');
          const pt = Array.isArray(hit) ? hit[0] : hit;
          if (pt && Number.isFinite(pt.y)) pyCanvas = pt.y;
        }
        const pxWrap = ox + pxCanvas, pyWrap = oy + pyCanvas;
        bar.style.left = pxWrap + 'px';
        bar.style.top = (oy + area.top) + 'px';
        bar.style.height = (area.bottom - area.top) + 'px';
        bar.style.bottom = 'auto';
        const handle = bar.firstElementChild;
        handle.style.top = (pyWrap - (oy + area.top) - 8) + 'px';
        handle.style.background = '#8b5cf6';
        tip.innerHTML = '<div style="color:#8b5cf6;font-weight:bold">Km ' + cumKm[idx].toFixed(1) + '</div><div>Elevación: ' + Math.round(ele) + ' m</div><div>Pendiente: ' + grad.toFixed(1) + '%</div>';
        const tipW = tip.offsetWidth || 110;
        let tipLeft = pxWrap + 12;
        if (tipLeft + tipW > wrap.clientWidth) tipLeft = pxWrap - tipW - 12;
        tip.style.left = Math.max(0, tipLeft) + 'px';
        tip.style.top = (oy + area.top + 4) + 'px';
        if (elevationMarker) map.removeLayer(elevationMarker);
        elevationMarker = L.circleMarker([point.lat, point.lng], { radius: 9, fillColor: '#8b5cf6', color: '#fff', weight: 2, fillOpacity: 1 }).addTo(map);
      };
      const setPos = (clientX) => { const rect = elevationCanvas.getBoundingClientRect(); applyPx(clientX - rect.left); };

      let dragging = false;
      const onDown = (e) => { dragging = true; setPos(e.touches ? e.touches[0].clientX : e.clientX); };
      const onMove = (e) => { if (dragging) setPos(e.touches ? e.touches[0].clientX : e.clientX); };
      const onUp = () => { dragging = false; };
      wrap.addEventListener('mousedown', onDown);
      wrap.addEventListener('touchstart', onDown, { passive: true });
      window.addEventListener('mousemove', onMove);
      window.addEventListener('touchmove', onMove, { passive: true });
      window.addEventListener('mouseup', onUp);
      window.addEventListener('touchend', onUp);

      requestAnimationFrame(() => {
        const chart = elevationChart;
        const area = (chart && chart.chartArea) ? chart.chartArea : { left: 0 };
        applyPx(area.left);
      });
    };

    const updateElevationChart = (coords) => {
      const elevations = coords.map(c => c.ele || 0);
      const canvas = document.getElementById('elevation-chart');
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (elevationChart) elevationChart.destroy();
      
      const SURFACE_COLORS = { paved: '#10b981', cobble: '#a78bfa', gravel: '#f59e0b', unpaved: '#ef4444', unknown: '#6b7280' };
      
      let borderColor = '#10b981';
      let backgroundColor = 'rgba(16,185,129,0.2)';
      let segmentConfig = {};
      
      if (surfaceData && surfaceData.segs && surfaceData.segs.length > 0) {
        const segs = surfaceData.segs;
        const step = Math.max(1, Math.floor(coords.length / segs.length));
        const surfaceByPoint = [];
        for (let i = 0; i < coords.length; i++) {
          const segIdx = Math.min(Math.floor(i / step), segs.length - 1);
          surfaceByPoint.push(segs[segIdx].surface || 'unknown');
        }
        borderColor = (ctx) => SURFACE_COLORS[surfaceByPoint[ctx.p0DataIndex]] || '#6b7280';
        backgroundColor = (ctx) => {
          const color = SURFACE_COLORS[surfaceByPoint[ctx.p0DataIndex]] || '#6b7280';
          return color + '33';
        };
        segmentConfig = { borderColor, backgroundColor };
      }
      
      const gradients = computeGradientProfile(coords);
      const cumKm = [0];
      for (let i = 1; i < coords.length; i++) cumKm.push(cumKm[i-1] + turf.distance([coords[i-1].lng, coords[i-1].lat], [coords[i].lng, coords[i].lat], { units: 'kilometers' }));
      const totalKm = cumKm[cumKm.length - 1];
      const stepKm = totalKm > 200 ? 50 : totalKm > 100 ? 20 : totalKm > 40 ? 10 : 5;
      const kmLabels = cumKm.map(d => Math.round(d));
      const gradientColors = gradients.map(g => {
        const abs = Math.abs(g);
        if (abs < 5) return '#10b981';
        if (abs < 10) return '#f59e0b';
        return '#ef4444';
      });

      // Remuestreo + suavizado (elimina ruido GPS y escalones)
      const sResampleM = 20, sSmoothM = 200, sSlopeM = 300, sMaxPts = 300;
      const sResampleAndSmooth = (coords) => {
        if (!coords || coords.length < 2) return { pts: [], slopes: [] };
        const sCum = [0];
        for (let i = 1; i < coords.length; i++) sCum.push(sCum[i-1] + turf.distance([coords[i-1].lng, coords[i-1].lat], [coords[i].lng, coords[i].lat], { units: 'meters' }));
        const sTotalM = sCum[sCum.length - 1];
        const sStep = Math.max(1, Math.floor(coords.length / sMaxPts));
        const sSampled = [];
        for (let i = 0; i < coords.length; i += sStep) sSampled.push({ km: sCum[i] / 1000, ele: coords[i].ele || 0 });
        if (sSampled[sSampled.length - 1].km !== sTotalM / 1000) sSampled.push({ km: sTotalM / 1000, ele: coords[coords.length - 1].ele || 0 });
        const sWinKm = Math.min(1, Math.max(0.2, (sTotalM / 1000) / 600));
        const sHalf = Math.max(1, Math.round(sWinKm / (sSampled[1]?.km - sSampled[0]?.km || 0.01)));
        const sSmoothed = sSampled.map((p, i) => {
          const w = sSampled.slice(Math.max(0, i - sHalf), Math.min(sSampled.length, i + sHalf + 1));
          return { km: p.km, ele: w.reduce((s, x) => s + x.ele, 0) / w.length };
        });
        const sHalfSlope = Math.max(1, Math.round(Math.max(0.15, sWinKm / 2) / (sSmoothed[1]?.km - sSmoothed[0]?.km || 0.01)));
        const sSlopes = sSmoothed.map((p, i) => {
          const prev = sSmoothed[Math.max(0, i - sHalfSlope)];
          const next = sSmoothed[Math.min(sSmoothed.length - 1, i + sHalfSlope)];
          const d = next.km - prev.km;
          return d < 0.001 ? 0 : ((next.ele - prev.ele) / (d * 1000)) * 100;
        });
        return { pts: sSmoothed, slopes: sSlopes };
      };
      const _s = sResampleAndSmooth(coords); sPts = _s.pts; sSlopes = _s.slopes;
      const sMinEle = Math.min(...sPts.map(p => p.ele));
      const sMaxEle = Math.max(...sPts.map(p => p.ele));
      const sTotalKm = sPts[sPts.length - 1].km;
      const sStepKm = sTotalKm > 200 ? 50 : sTotalKm > 100 ? 20 : sTotalKm > 40 ? 10 : 5;
      const sGrad = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height);
      sGrad.addColorStop(0, 'rgba(16, 185, 129, 0.9)');
      sGrad.addColorStop(1, 'rgba(16, 185, 129, 0.08)');
      const eleMinMaxPlugin = { id: 'eleMinMax', afterDraw(ch) { const { ctx: cc, chartArea: ca } = ch; cc.save(); cc.fillStyle = '#6ee7b7'; cc.font = '10px monospace'; cc.textAlign = 'left'; cc.fillText(Math.round(sMaxEle) + ' m', ca.left - 42, ca.top + 10); cc.fillText(Math.round(sMinEle) + ' m', ca.left - 42, ca.bottom - 2); cc.restore(); } };
      
      elevationChart = new Chart(ctx, {
        type: 'line',
        plugins: [eleMinMaxPlugin],
        data: {
          labels: sPts.map(p => p.km),
          datasets: [
            {
              label: 'Relleno',
              data: sPts.map(p => ({ x: p.km, y: p.ele })),
              backgroundColor: sGrad,
              fill: true,
              cubicInterpolationMode: 'default',
              tension: 0.3,
              pointRadius: 0,
              borderWidth: 0,
              order: 2
            },
            {
              label: 'Elevación (m)',
              data: sPts.map(p => ({ x: p.km, y: p.ele })),
              borderColor: '#10b981',
              fill: false,
              cubicInterpolationMode: 'default',
              tension: 0.3,
              pointRadius: 0,
              borderWidth: 2.5,
              order: 1,
              segment: {
                borderColor: (ctx) => {
                  const idx = ctx.p0DataIndex;
                  const slope = Math.abs(sSlopes[idx] || 0);
                  if (slope < 5) return '#10b981';
                  if (slope < 10) return '#f59e0b';
                  return '#ef4444';
                }
              }
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          layout: { padding: { left: 44 } },
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: {
            x: { type: 'linear', min: 0, max: sTotalKm, position: 'top', grid: { display: false }, border: { display: false }, ticks: { color: '#6ee7b7', font: { size: 9 }, maxRotation: 0, stepSize: sStepKm, callback: (v) => v === 0 ? 'Inicio' : Math.round(v) + ' km' } },
            y: { display: false, min: sMinEle - 50, max: sMaxEle + 50 }
          }
        }
      });
      
      renderRutaStats(coords);
      attachElevationInteraction(coords);
      const _st = computeAltitudeStats(coords);
      const _sum = document.getElementById('chart-summary');
      const _maxSlope = sSlopes.length ? Math.max(...sSlopes.map(Math.abs)) : _st.maxGrad;
      if (_sum) _sum.textContent = Math.round(totalKm) + ' km | +' + _st.asc + ' m | max ' + Math.round(_maxSlope) + '%';
    };

    const computeAscent = (coords) => {
      let asc = 0;
      for (let i = 1; i < coords.length; i++) { const d = (coords[i].ele || 0) - (coords[i-1].ele || 0); if (d > 0) asc += d; }
      return Math.round(asc);
    };

    const computeMaxGradient = (coords) => {
      let maxGrad = 0;
      const MIN_SEG_M = 150;
      let i = 0;
      while (i < coords.length - 1) {
        let j = i + 1, dDist = 0;
        while (j < coords.length && dDist * 1000 < MIN_SEG_M) {
          dDist += turf.distance([coords[j-1].lng, coords[j-1].lat], [coords[j].lng, coords[j].lat], { units: 'kilometers' });
          j++;
        }
        if (dDist > 0) {
          const dEle = Math.abs((coords[j-1].ele || 0) - (coords[i].ele || 0));
          const grad = (dEle / (dDist * 1000)) * 100;
          if (grad > maxGrad) maxGrad = grad;
        }
        i = j - 1;
      }
      return Math.min(35, Math.round(maxGrad * 10) / 10);
    };

    const computeAltitudeStats = (coords) => {
      const eles = coords.map(c => c.ele || 0);
      let asc = 0, desc = 0;
      for (let i = 1; i < coords.length; i++) {
        const d = (coords[i].ele || 0) - (coords[i-1].ele || 0);
        if (d > 0) asc += d; else desc -= d;
      }
      return { min: Math.round(Math.min(...eles)), max: Math.round(Math.max(...eles)), asc: Math.round(asc), desc: Math.round(desc), maxGrad: computeMaxGradient(coords) };
    };

    const detectClimbs = (coords) => {
      if (!coords || coords.length < 20) return [];
      const n = coords.length;
      const dist = new Array(n).fill(0);
      for (let i = 1; i < n; i++) dist[i] = dist[i-1] + turf.distance([coords[i-1].lng, coords[i-1].lat], [coords[i].lng, coords[i].lat], { units: 'kilometers' });
      const raw = coords.map(c => c.ele || 0);
      const half = 4;
      const se = raw.map((_, i) => {
        let sum = 0, cnt = 0;
        for (let k = Math.max(0, i - half); k <= Math.min(n - 1, i + half); k++) { sum += raw[k]; cnt++; }
        return sum / cnt;
      });
      const DROP = 25;
      const climbs = [];
      let i = 0;
      while (i < n - 1) {
        let j = i, peak = se[i], peakJ = i;
        while (j < n - 1) {
          j++;
          if (se[j] > peak) { peak = se[j]; peakJ = j; }
          if (peak - se[j] > DROP) break;
        }
        const dKm = dist[peakJ] - dist[i];
        const eM = peak - se[i];
        if (dKm >= 1.5 && eM >= 50) {
          const g = (eM / (dKm * 1000)) * 100;
          let cat = null;
          if (g >= 7 && dKm >= 15) cat = { name: 'HC', icon: '🔴' };
          else if (g >= 6 && dKm >= 8) cat = { name: 'Cat 1', icon: '🟠' };
          else if (g >= 5 && dKm >= 4) cat = { name: 'Cat 2', icon: '🟡' };
          else if (g >= 4 && dKm >= 2) cat = { name: 'Cat 3', icon: '🟢' };
          else if (g >= 3.5) cat = { name: 'Cat 4', icon: '🔵' };
          if (cat) climbs.push({ distance: dKm, elevation: Math.round(eM), gradient: g, category: cat });
        }
        i = Math.max(peakJ, j) + 1;
      }
      return climbs.sort((a, b) => b.gradient - a.gradient);
    };

    const renderRutaStats = (coords) => {
      const el = document.getElementById('ruta-data');
      if (!el || !coords || !coords.length) return;
      const s = computeAltitudeStats(coords);
      const climbs = detectClimbs(coords);
      let html =
        '<div>Alt. mínima<br><span class="text-emerald-300">' + s.min + ' m</span></div>' +
        '<div>Alt. máxima<br><span class="text-emerald-300">' + s.max + ' m</span></div>' +
        '<div>Ascenso<br><span class="text-emerald-300">' + s.asc + ' m</span></div>' +
        '<div>Descenso<br><span class="text-emerald-300">' + s.desc + ' m</span></div>' +
        '<div class="col-span-2">Pendiente máxima<br><span class="text-emerald-300">' + s.maxGrad + ' %</span></div>';
      html += '<div class="col-span-2 mt-3 pt-3 border-t border-emerald-400/20"><div class="font-mono text-emerald-300 text-[10px] uppercase mb-2">Puertos detectados (' + climbs.length + ')</div>';
      if (climbs.length === 0) {
        html += '<div class="text-emerald-400/50 text-[10px]">Sin puertos: terreno llano u ondulaciones suaves.</div>';
      } else {
        climbs.slice(0, 6).forEach(cl => {
          html += '<div class="flex items-center justify-between mb-1 text-xs"><span>' + cl.category.icon + ' ' + cl.category.name + '</span><span class="text-emerald-100/70">' + cl.distance.toFixed(1) + ' km @ ' + cl.gradient.toFixed(1) + '%</span></div>';
        });
      }
      html += '</div>';
      el.innerHTML = html;
    };

    const SURFACE_SPEED_KMH = { paved: 20, cobble: 12, gravel: 15, unpaved: 12, unknown: 15 };
    const SURFACE_SPEED_LABEL = { paved: 'Asfalto', cobble: 'Adoquin', gravel: 'Grava/ripio', unpaved: 'Tierra', unknown: 'Sin dato' };
    const calcTimeBySurface = (distKm, pct) => {
      const breakdown = [];
      let total = 0;
      for (const k in SURFACE_SPEED_KMH) {
        const p = (pct && pct[k]) || 0;
        const km = distKm * p / 100;
        const h = km / SURFACE_SPEED_KMH[k];
        total += h;
        breakdown.push({ key: k, km: km.toFixed(1), speed: SURFACE_SPEED_KMH[k], hours: h.toFixed(1), pct: p });
      }
      return { total: total.toFixed(1), breakdown };
    };

    const renderSuperficieStats = (pct, inferred = false, distKm = 0) => {
      const el = document.getElementById('superficie-data');
      if (!el) return;
      const rows = [
        ['paved', '#10b981'],
        ['cobble', '#a78bfa'],
        ['gravel', '#f59e0b'],
        ['unpaved', '#ef4444'],
        ['unknown', '#6b7280']
      ];
      
      // CUADRO 1: Tipo de superficie (porcentajes)
      let html = '<div class="mb-3">';
      html += '<div class="font-mono text-emerald-300 text-[10px] uppercase mb-2">Tipo de superficie</div>';
      for (const [key, color] of rows) {
        const val = (pct && typeof pct[key] === 'number') ? pct[key] : 0;
        html += '<div class="flex justify-between text-[10px] font-mono"><span><span style="color:' + color + '">■</span> ' + SURFACE_LABELS[key] + '</span><span class="text-emerald-300">' + val + '%</span></div>';
      }
      if (inferred) html += '<div class="text-[9px] text-amber-300 mt-1">(inferido de tipo de via)</div>';
      html += '</div>';
      
      // CUADRO 2: Tiempo por superficie (desglose completo)
      if (distKm > 0) {
        html += '<div class="mb-3">';
        html += '<div class="font-mono text-emerald-300 text-[10px] uppercase mb-2">Tiempo por superficie</div>';
        for (const [key, color] of rows) {
          const val = (pct && typeof pct[key] === 'number') ? pct[key] : 0;
          const km = (distKm * val / 100).toFixed(1);
          const spd = SURFACE_SPEED_KMH[key];
          const h = (distKm * val / 100 / spd).toFixed(1);
          html += '<div class="text-[9px] font-mono text-emerald-400/80"><span style="color:' + color + '">■</span> ' + SURFACE_LABELS[key] + ' ' + km + ' km @ ' + spd + ' km/h = ' + h + ' h</div>';
        }
        const result = calcTimeBySurface(distKm, pct);
        html += '<div class="mt-2 pt-2 border-t border-emerald-400/30 text-[10px] font-mono"><span class="text-emerald-300">Total estimado:</span> <span class="text-emerald-100 font-bold">' + result.total + ' h por superficie</span></div>';
        html += '</div>';
      }
      
      el.innerHTML = html;
    };

    const classifySurface = (s) => {
      if (!s || s === 'unknown') return 'unknown';
      if (['cobblestone','sett','paving_stones','paved_stones','pebblestone','granite_sett','bricks','brick','unhewn_cobblestone'].includes(s)) return 'cobble';
      if (['paved','asphalt','concrete','metal','wood','paver_brick','chipseal','bitmac','tarmac'].includes(s)) return 'paved';
      if (['gravel','fine_gravel','compacted','brokenstone'].includes(s)) return 'gravel';
      if (['unpaved','dirt','ground','earth','sand','grass','mud','track','native','rock','stone'].includes(s)) return 'unpaved';
      return 'unknown';
    };

    const inferSurfaceFromHighway = (h) => {
      if (!h) return 'unknown';
      if (['motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link','residential','living_street'].includes(h)) return 'paved';
      if (['tertiary','tertiary_link','unclassified'].includes(h)) return 'paved';
      if (['track','path','footway','cycleway','bridleway','steps'].includes(h)) return 'unpaved';
      if (['service'].includes(h)) return 'paved';
      return 'unknown';
    };
    const SURFACE_COLORS = { paved: '#10b981', cobble: '#a78bfa', gravel: '#f59e0b', unpaved: '#ef4444', unknown: '#6b7280' };
    const SURFACE_LABELS = { paved: 'Asfalto', cobble: 'Adoquín', gravel: 'Grava/ripio', unpaved: 'Tierra', unknown: 'Sin dato' };

    const ORS_SURFACE_MAP = { 0:'unknown', 1:'paved', 2:'unpaved', 3:'paved', 4:'paved', 6:'paved', 7:'paved', 8:'gravel', 10:'gravel', 11:'unpaved', 12:'unpaved', 13:'unpaved', 14:'paved', 15:'unpaved', 17:'unpaved', 18:'paved' };

    const buildSurfaceFromExtras = (extras, coords) => {
      if (!extras || !extras.surface) return null;
      const summary = extras.surface.summary || [];
      if (!summary.length) return null;
      let total = 0;
      const dist = { paved: 0, gravel: 0, unpaved: 0, unknown: 0 };
      for (const sm of summary) {
        const cls = ORS_SURFACE_MAP[sm.value] || 'unknown';
        dist[cls] += sm.amount || 0;
        total += sm.amount || 0;
      }
      if (!total) return null;
      const pct = {};
      for (const kk in dist) pct[kk] = Math.round((dist[kk] / total) * 100);
      const values = extras.surface.values || [];
      const step = Math.max(1, Math.ceil(coords.length / 80));
      const segs = [];
      for (let i = 0; i < coords.length; i += step) {
        const v = values.length ? values[Math.min(i, values.length - 1)] : 0;
        segs.push({ lat: coords[i].lat, lng: coords[i].lng, surface: ORS_SURFACE_MAP[v] || 'unknown' });
      }
      return { segs, pct, found: true, inferred: false, source: 'ORS' };
    };

    const fetchRouteSurface = async (coords, extras = null) => {
      if (!coords || coords.length < 2) return { segs: [], pct: { paved: 0, cobble: 0, gravel: 0, unpaved: 0, unknown: 100 }, found: false, inferred: false };
      // Primero intentar con extras de HeiGIT/ORS
      if (extras) {
        const fromExtras = buildSurfaceFromExtras(extras, coords);
        if (fromExtras) {
          console.log('Superficie desde extras HeiGIT/ORS');
          return fromExtras;
        }
      }
      // Fallback: inferir superficie de los segmentos (sin Overpass)
      const step = Math.max(1, Math.ceil(coords.length / 80));
      const segs = coords.filter((_, i) => i % step === 0).map(p => ({ lat: p.lat, lng: p.lng, surface: 'unknown' }));
      segs.forEach(sg => { sg.surface = 'paved'; }); // Default: asfalto
      const counts = { paved: 0, cobble: 0, gravel: 0, unpaved: 0, unknown: 0 };
      segs.forEach(sg => counts[sg.surface]++);
      const total = segs.length || 1;
      const pct = {};
      for (const kk in counts) pct[kk] = Math.round((counts[kk] / total) * 100);
      return { segs, pct, found: true, inferred: true, source: 'inferido' };
    };

    const querySurfaceChunk = async (chunkCoords) => {
      if (chunkCoords.length < 2) return [];
      const lats = chunkCoords.map(p => p.lat), lngs = chunkCoords.map(p => p.lng);
      const pad = 0.02;
      const bbox = (Math.min(...lats) - pad) + ',' + (Math.min(...lngs) - pad) + ',' + (Math.max(...lats) + pad) + ',' + (Math.max(...lngs) + pad);
      for (let k = 0; k < OVERPASS_ENDPOINTS.length; k++) {
        const endpoint = OVERPASS_ENDPOINTS[(currentOverpassIdx + k) % OVERPASS_ENDPOINTS.length];
        try {
          const q = '[out:json][timeout:15];way["highway"](' + bbox + ');out center tags;';
          const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(18000) });
          if (r.ok) {
            const d = await r.json();
            const ways = (d.elements || []).filter(el => el.center && el.tags && el.tags.highway);
            if (ways.length) return ways;
          }
        } catch (err) {}
      }
      return [];
    };

    const queryOverpassBbox = async (bbox) => {
      for (let k = 0; k < OVERPASS_ENDPOINTS.length; k++) {
        const endpoint = OVERPASS_ENDPOINTS[(currentOverpassIdx + k) % OVERPASS_ENDPOINTS.length];
        try {
          const q = '[out:json][timeout:15];way["highway"](' + bbox + ');out center;';
          const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(20000) });
          if (r.ok) {
            const d = await r.json();
            const ways = (d.elements || []).filter(el => el.center && el.tags && el.tags.highway);
            if (ways.length) { currentOverpassIdx = (currentOverpassIdx + k) % OVERPASS_ENDPOINTS.length; return ways; }
          }
        } catch (err) { console.warn('Overpass bbox fallo:', endpoint, err.message); }
      }
      return [];
    };

    const drawSurfaceRoute = (segs) => {
      if (plannedLine) { map.removeLayer(plannedLine); plannedLine = null; }
      if (surfaceLines) { surfaceLines.forEach(l => map.removeLayer(l)); }
      surfaceLines = [];
      for (let i = 0; i < segs.length - 1; i++) {
        const a = segs[i], b = segs[i+1];
        surfaceLines.push(L.polyline([[a.lat, a.lng], [b.lat, b.lng]], { color: SURFACE_COLORS[a.surface], weight: 6, opacity: 0.9 }).addTo(map));
      }
    };



    const buildElevationProfile = async (latlngs) => {
      const sampled = sampleLine(latlngs);
      return await Promise.all(sampled.map(async (p) => { const ele = await elevationAt(p.lat, p.lng); return { lat: p.lat, lng: p.lng, ele }; }));
    };

    // Línea coloreada por elevación con Leaflet.hotline (BSD-2).
    const drawHotline = (withEle, dashed) => {
      if (plannedLine) map.removeLayer(plannedLine);
      const eles = withEle.map(c => c.ele);
      const min = Math.min(...eles), max = Math.max(...eles);
      if (max > min) {
        plannedLine = L.hotline(withEle.map(c => [c.lat, c.lng, c.ele]), {
          min, max, weight: 7, outlineColor: '#022c22', outlineWidth: 1,
          palette: { 0.0: '#10b981', 0.5: '#f59e0b', 1.0: '#ef4444' }
        }).addTo(map);
      } else {
        plannedLine = L.polyline(withEle.map(c => [c.lat, c.lng]), { color: '#E8530E', weight: 6, opacity: 0.85, dashArray: dashed ? '6 6' : null }).addTo(map);
      }
    };

    // Vacío = servidor público FOSSGIS (solo pruebas, no comercial).
    // Con tu Worker desplegado, pega aquí su URL.

    let travelMode = 'cycling-regular';
    let importedRouteLayer = null;
  window.routeCoords = null;
    const MODE_NAMES = { car: 'coche', foot: 'a pie', bike: 'bici', moto: 'moto' };
    
    const decodePolyline6 = (str) => {
      let i = 0, lat = 0, lng = 0, out = [];
      const next = () => { let shift = 0, result = 0, byte; do { byte = str.charCodeAt(i++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20); return (result & 1) ? ~(result >> 1) : (result >> 1); };
      while (i < str.length) { lat += next(); lng += next(); out.push({ lat: lat / 1e6, lng: lng / 1e6 }); }
      return out;
    };

    const fetchRoute = async (coordinates, mode = 'cycling-regular') => {
      const profileMap = { car: 'driving-car', foot: 'foot-walking' };
      const profile = profileMap[mode] || mode;
      
      // Intentar HeiGIT primero (signal independiente, 30s)
      if (WORKER_URL) {
        try {
          const heigitSignal = AbortSignal.timeout(30000);
          const body = JSON.stringify({ coordinates: coordinates.map(([lng, lat]) => [lng, lat]) });
          const url = `${WORKER_URL}/v2/directions/${profile}/geojson?instructions=true&language=es`;
          const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: heigitSignal });
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          const d = await r.json();
          const route = d.features?.[0];
          if (!route) throw new Error('NoRoute');
          const latlngs = route.geometry.coordinates.map(([lng, lat, ele]) => ({ lat, lng, ele }));
          return { latlngs, meters: route.properties.summary.distance, seconds: route.properties.summary.duration, src: `HeiGIT (${profile})`, extras: route.properties.extras, legs: route.properties.segments };
        } catch (e) { console.warn('HeiGIT falló:', e.message); }
      }
      
      // Fallback OSRM FOSSGIS (signal independiente, 30s)
      const osrmProfile = (m) => m.startsWith('cycling') ? 'cycling' : m.startsWith('foot') ? 'foot' : 'driving';
      const osrmEndpoint = (m) => `https://router.project-osrm.org/route/v1/${osrmProfile(m)}/${coordinates.map(p => p.join(',')).join(';')}?overview=full&geometries=geojson&steps=true`;
      const tryOsrm = async (m) => {
        const osrmSignal = AbortSignal.timeout(30000);
        const r = await fetch(osrmEndpoint(m), { signal: osrmSignal });
        const body = await r.text();
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const d = JSON.parse(body);
        const route = d.routes?.[0];
        if (!route) throw new Error('NoRoute');
        return { latlngs: route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })), meters: route.distance, seconds: route.duration, legs: route.legs };
      };
      try {
        const result = await tryOsrm(mode);
        return { ...result, src: `OSRM (${mode})` };
      } catch (e) {
        if ((mode.startsWith('cycling') || mode.startsWith('foot')) && /NoRoute|HTTP 4/.test(e.message)) {
          const result = await tryOsrm('car');
          return { ...result, src: `OSRM (alternativa coche)` };
        }
        throw e;
      }
    };

        const loadFixedRoutes = async () => {
      const routeFiles = [
        'la-lp-001.geojson', 'la-lp-002.geojson', 'la-vte-001.geojson',
        'bo-che-001.geojson', 'bo-lp-001.geojson', 'eu-ev6-001.geojson',
        'es-cs-001.geojson', 'ar-r40-001.geojson', 'cl-ca-001.geojson',
        'vn-hcm-001.geojson', 'vn-md-001.geojson'
      ];
      
      const routes = [];
      for (const file of routeFiles) {
        try {
          const r = await fetch(`/rutas/${file}`);
          if (r.ok) {
            const data = await r.json();
            const line = data.features.find(f => f.geometry.type === 'LineString');
            if (line) {
              routes.push({
                id: file.replace('.geojson', ''),
                name: line.properties.name || file,
                distance: line.properties.distance_km || 0,
                difficulty: line.properties.difficulty || 'medium',
                surface: line.properties.surface || 'mixed',
                geometry: line.geometry
              });
            }
          }
        } catch (e) {
          console.warn(`No se pudo cargar ${file}:`, e);
        }
      }
      
      return routes;
    };
const calcBearing = (p1, p2) => {
  const toRad = (d) => d * Math.PI / 180;
  const toDeg = (r) => r * 180 / Math.PI;
  const lat1 = toRad(p1.lat), lat2 = toRad(p2.lat);
  const dLng = toRad(p2.lng - p1.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
};

const calcHeadwind = (routeBearing, windDirection) => {
  const angle = Math.abs(routeBearing - windDirection) % 360;
  const relAngle = angle > 180 ? 360 - angle : angle;
  const arrow = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform: rotate(' + Math.round(relAngle) + 'deg)"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>';
  let label = 'Viento lateral';
  if (relAngle < 45) label = 'Viento en contra';
  else if (relAngle >= 135) label = 'Viento a favor';
  return { icon: arrow, label: label };
};

const SVG_THERMO = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>';
const SVG_SUN = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
const SVG_RAIN = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/></svg>';
const SVG_WIND = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/></svg>';
const WMO_CODES = {
  0: { icon: '☀️', label: 'Despejado' },
  1: { icon: '🌤️', label: 'Mayormente despejado' },
  2: { icon: '⛅', label: 'Parcialmente nublado' },
  3: { icon: '☁️', label: 'Nublado' },
  45: { icon: '🌫️', label: 'Niebla' },
  48: { icon: '🌫️', label: 'Niebla con escarcha' },
  51: { icon: '🌦️', label: 'Llovizna ligera' },
  53: { icon: '🌦️', label: 'Llovizna moderada' },
  55: { icon: '🌧️', label: 'Llovizna densa' },
  61: { icon: '🌧️', label: 'Lluvia ligera' },
  63: { icon: '🌧️', label: 'Lluvia moderada' },
  65: { icon: '🌧️', label: 'Lluvia fuerte' },
  71: { icon: '🌨️', label: 'Nevada ligera' },
  73: { icon: '🌨️', label: 'Nevada moderada' },
  75: { icon: '❄️', label: 'Nevada fuerte' },
  77: { icon: '❄️', label: 'Granizo' },
  80: { icon: '🌦️', label: 'Chubascos ligeros' },
  81: { icon: '🌧️', label: 'Chubascos moderados' },
  82: { icon: '⛈️', label: 'Chubascos violentos' },
  95: { icon: '⛈️', label: 'Tormenta' },
  96: { icon: '⛈️', label: 'Tormenta con granizo' },
  99: { icon: '⛈️', label: 'Tormenta severa' }
};

const fetchRouteWeather = async (coords) => {
  if (!coords || coords.length === 0) return null;
  const n = Math.min(5, coords.length);
  const step = Math.max(1, Math.floor(coords.length / n));
  const points = [];
  for (let i = 0; i < coords.length && points.length < n; i += step) {
    points.push(coords[i]);
  }
  const lats = points.map(p => p.lat.toFixed(4)).join(',');
  const lons = points.map(p => p.lng.toFixed(4)).join(',');
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m,wind_direction_10m,uv_index&timezone=auto`;
  try {
    const r = await fetch(url);
    const data = await r.json();
    const list = Array.isArray(data) ? data : [data];
    return list;
  } catch (e) {
    console.error('Open-Meteo falló:', e);
    return null;
  }
};
    const updateWeatherPanel = async () => {
      const viewportDiv = document.getElementById('weather-panel-viewport');
      const routeDiv = document.getElementById('weather-panel-route');
      const loading = document.getElementById('weather-panel-loading');
      const cta = document.getElementById('weather-panel-cta');
      if (!viewportDiv || !routeDiv) return;
      if (Array.isArray(lastRouteWeather) && lastRouteWeather.length > 0) {
        viewportDiv.classList.add('hidden');
        routeDiv.classList.remove('hidden');
        loading.classList.add('hidden');
        cta.innerHTML = '<p class="text-emerald-400/40 text-[10px] font-mono">Clima actualizado</p>';
        renderRouteDetails();
        const src = document.getElementById('route-details-content');
        const dst = document.getElementById('weather-panel-route');
        if (src && dst) dst.innerHTML = src.innerHTML;
        return;
      }
      routeDiv.classList.add('hidden');
      routeDiv.innerHTML = '';
      loading.classList.remove('hidden');
      cta.innerHTML = '<p class="text-emerald-400/60 text-[10px] font-mono">Calculá tu ruta para ver el clima por tramos →</p>';
      try {
        const center = map.getCenter();
        const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + center.lat.toFixed(4) + '&longitude=' + center.lng.toFixed(4) + '&current=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m,uv_index&timezone=auto';
        const r = await fetch(url);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const data = await r.json();
        const cur = data.current;
        if (!cur) throw new Error('Sin datos');
        const wmo = WMO_CODES[cur.weather_code] || { icon: '❓', label: 'Desconocido' };
        if (!window._geoCache || Math.abs(window._geoCache.lat - center.lat) > 0.01 || Math.abs(window._geoCache.lng - center.lng) > 0.01) {
          try {
            const geoR = await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' + center.lat.toFixed(4) + '&lon=' + center.lng.toFixed(4) + '&accept-language=es&zoom=10');
            if (geoR.ok) { const g = await geoR.json(); const a = g.address || {}; const city = a.city || a.town || a.village || a.municipality || a.hamlet || a.suburb || a.county || ''; const country = a.country || ''; if (city || country) { window._geoCache = { lat: center.lat, lng: center.lng, name: (city ? city + ', ' : '') + country }; } else if (g.display_name) { window._geoCache = { lat: center.lat, lng: center.lng, name: g.display_name.split(',').slice(0, 2).join(', ').trim() }; } }
          } catch (e) {}
        }
        const placeName = (window._geoCache && window._geoCache.name) ? window._geoCache.name : 'Zona visible';
        viewportDiv.innerHTML = '<div class="weather-card"><div class="flex items-center justify-between"><span class="weather-card-label">' + placeName + '</span><span class="text-lg">' + wmo.icon + '</span></div><div class="weather-card-stats"><div>' + SVG_THERMO + ' ' + cur.temperature_2m + '°C</div><div>' + SVG_SUN + ' UV ' + (cur.uv_index != null ? Number(cur.uv_index).toFixed(1) : '–') + '</div><div>' + SVG_RAIN + ' ' + (cur.precipitation_probability ?? 0) + '%</div><div>' + SVG_WIND + ' ' + cur.wind_speed_10m + ' km/h</div></div><div class="weather-card-desc">' + wmo.label + '</div></div>';
        viewportDiv.classList.remove('hidden');
        loading.classList.add('hidden');
      } catch (e) { console.warn('Clima viewport falló:', e); loading.textContent = 'Clima no disponible'; }
    };


    const renderRouteDetails = () => {
      const routeBearing = (plannedCoords && plannedCoords.length > 0) ? calcBearing(plannedCoords[0], plannedCoords[plannedCoords.length - 1]) : null;
      const container = document.getElementById('route-details-content');
      const emptyMsg = document.getElementById('route-details-empty');
      if (!container) return;
      container.innerHTML = '';
      if (!Array.isArray(lastRouteWeather) || lastRouteWeather.length === 0) {
        if (emptyMsg) emptyMsg.classList.remove('hidden');
        return;
      }
      if (emptyMsg) emptyMsg.classList.add('hidden');
      const n = lastRouteWeather.length;
      const labels = ['INICIO RECORRIDO', '25% RECORRIDO', '50% RECORRIDO', '75% RECORRIDO', 'FINAL RECORRIDO'];
      lastRouteWeather.forEach((point, idx) => {
        const cur = point.current;
        if (!cur) return;
        const wmo = WMO_CODES[cur.weather_code] || { icon: '❓', label: 'Desconocido' };
        const label = n === 1 ? 'Punto único' : (labels[idx] || 'Punto ' + (idx+1));
        const card = document.createElement('div');
        card.className = 'p-2 bg-emerald-950/40 rounded border border-emerald-400/20';
        card.innerHTML = '<div class="flex items-center justify-between mb-2"><span class="font-mono text-emerald-300 text-xs uppercase">' + label + '</span><span class="text-lg">' + wmo.icon + '</span></div><div class="grid grid-cols-4 gap-2 text-xs font-mono text-white"><div>' + SVG_THERMO + ' ' + cur.temperature_2m + '°C</div><div>' + SVG_SUN + ' UV ' + (cur.uv_index != null ? Number(cur.uv_index).toFixed(1) : '–') + '</div><div>' + SVG_RAIN + ' ' + (cur.precipitation_probability ?? 0) + '%</div><div>' + (routeBearing !== null ? calcHeadwind(routeBearing, cur.wind_direction_10m).icon : SVG_WIND) + ' ' + cur.wind_speed_10m + ' km/h</div></div><div class="text-[10px] text-white/70 mt-1">' + wmo.label + (routeBearing !== null ? ' · ' + calcHeadwind(routeBearing, cur.wind_direction_10m).label : '') + '</div>';
        container.appendChild(card);
      });
    };

    const renderCuesheet = (legs) => {
  const el = document.getElementById('cuesheet-data');
  if (!el) return;
  if (!legs || !Array.isArray(legs) || legs.length === 0) {
    el.innerHTML = '<span class="text-amber-300">Sin instrucciones disponibles.</span>';
    return;
  }
  let html = '<div class="space-y-1">';
  let stepNum = 1;
  legs.forEach((leg) => {
    const steps = leg.steps || [];
    steps.forEach((step) => {
      const mv = step.maneuver || {};
      const rawType = mv.type || step.type || ''; const type = typeof rawType === 'string' ? rawType.toLowerCase() : String(rawType);
      const modifier = (mv.modifier || '').toLowerCase();
      const rawName = step.name || '';
      const name = (rawName && rawName !== '-') ? rawName : '';
      const isKey = type.includes('depart') || type.includes('arrive') || type.includes('end') || type.includes('waypoint');
      if (!name && !isKey && !step.instruction) return;
      const dist = step.distance ? (step.distance / 1000).toFixed(2) + ' km' : '';
      let icon = '↑';
      if (type.includes('depart')) icon = '🟢';
      else if (type.includes('arrive') || type.includes('end') || type.includes('waypoint')) icon = '🏁';
      else if (type.includes('roundabout')) icon = '🔄';
      else if (type.includes('left')) icon = '←';
      else if (type.includes('right')) icon = '→';
      else if (type.includes('slight-left') || type.includes('slight left')) icon = '↖';
      else if (type.includes('slight-right') || type.includes('slight right')) icon = '↗';
      else if (type.includes('uturn') || type.includes('u-turn')) icon = '🔃';
      const label = name || (step.instruction ? step.instruction.replace(/^[^a-zA-ZÀ-ɏ]+/, '').trim() : type);
      const txt = icon + ' ' + label;
      html += '<div class="flex justify-between text-[10px] font-mono border-b border-emerald-400/10 pb-1"><span><span class="text-emerald-400">' + stepNum + '.</span> ' + txt + '</span><span class="text-emerald-300">' + dist + '</span></div>';
      stepNum++;
    });
  });
  html += '</div>';
  el.innerHTML = html;
};

const QUIET_SCORES = {
  motorway: -3, motorway_link: -2, trunk: -2, trunk_link: -1,
  primary: -1, primary_link: -1, secondary: 0, secondary_link: 0,
  tertiary: 1, tertiary_link: 1, unclassified: 1,
  residential: 2, living_street: 3, service: 2,
  cycleway: 4, path: 3, track: 2, footway: 3, bridleway: 2, steps: 1
};

const computeQuietScore = (segs) => {
  if (!segs || !segs.length) return { score: 0, pct: { quiet: 0, moderate: 0, busy: 0 }, breakdown: [] };
  const SURFACE_QUIET = { paved: -1, cobble: -1, gravel: 1, unpaved: 2, unknown: 0 };
  const scores = segs.map(sg => {
    if (sg.highway && sg.highway in QUIET_SCORES) return QUIET_SCORES[sg.highway];
    if (sg.surface && sg.surface in SURFACE_QUIET) return SURFACE_QUIET[sg.surface];
    return 0;
  });
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  const quiet = scores.filter(s => s >= 2).length;
  const moderate = scores.filter(s => s >= 0 && s < 2).length;
  const busy = scores.filter(s => s < 0).length;
  const total = segs.length;
  return {
    score: avg.toFixed(1),
    pct: { quiet: Math.round(quiet / total * 100), moderate: Math.round(moderate / total * 100), busy: Math.round(busy / total * 100) },
    breakdown: [
      { label: 'Tranquilo (ciclovías, senderos)', pct: Math.round(quiet / total * 100), color: '#10b981' },
      { label: 'Moderado (residencial, terciarias)', pct: Math.round(moderate / total * 100), color: '#f59e0b' },
      { label: 'Concurrido (primarias, autopistas)', pct: Math.round(busy / total * 100), color: '#ef4444' }
    ]
  };
};

const renderQuietStats = (segs) => {
  const el = document.getElementById('tranquilidad-data');
  if (!el) return;
  if (!segs || !segs.length) { el.innerHTML = '<span class="text-amber-300">Sin datos de tranquilidad.</span>'; return; }
  const stats = computeQuietScore(segs);
  let html = '<div class="mb-3">';
  html += '<div class="font-mono text-emerald-300 text-[10px] uppercase mb-2">Puntuación promedio: ' + stats.score + ' / 4</div>';
  html += '<div class="text-[9px] text-emerald-400/60 mb-2">(4 = muy tranquilo, -3 = muy concurrido)</div>';
  for (const row of stats.breakdown) {
    html += '<div class="flex justify-between text-[10px] font-mono mb-1">';
    html += '<span><span style="color:' + row.color + '">■</span> ' + row.label + '</span>';
    html += '<span class="text-emerald-300">' + row.pct + '%</span>';
    html += '</div>';
  }
  html += '</div>';
  el.innerHTML = html;
};

const calculateRoute = async () => {
      if (!origin || !destination) { alert('Elige origen y destino de la lista.'); return; }
      const stats = document.getElementById('route-stats');
      stats.textContent = 'Calculando ruta...';
      if (plannedLine) { map.removeLayer(plannedLine); plannedLine = null; }
      plannedCoords = [];
      if (elevationChart) { elevationChart.destroy(); elevationChart = null; }
      const coordinates = [origin, ...waypoints.filter(wp => wp !== null), destination].map(p => [p.lng, p.lat]);
      try {
        const route = await fetchRoute(coordinates, travelMode);
        let withEle = route.latlngs;
        if (!withEle.every(p => Number.isFinite(p.ele))) {
          // Elevación por muestreo, conservando todos los puntos de la ruta
          const samples = await buildElevationProfile(withEle);
          const step = Math.max(1, Math.ceil(withEle.length / 100));
          withEle = withEle.map((p, i) => ({ ...p, ele: samples[Math.floor(i / step)].ele }));
        }
        plannedCoords = withEle;
        await updateRoutePOIs(withEle.map(c => [c.lat, c.lng]));
        updateRoutePOIs(withEle.map(c => [c.lat, c.lng]));
      if (route.legs) renderCuesheet(route.legs);
        drawHotline(withEle, false);
        lastRouteWeather = await fetchRouteWeather(withEle);
        const distKm = (route.meters / 1000).toFixed(1);
        const ascM = computeAscent(withEle);
        const timeH = (route.seconds / 3600).toFixed(1);
        let weatherStr = '';
        if (Array.isArray(lastRouteWeather) && lastRouteWeather.length > 0) {
          const cur = lastRouteWeather[Math.floor(lastRouteWeather.length / 2)].current;
          if (cur) {
            const wmo = WMO_CODES[cur.weather_code] || { icon: '❓', label: 'Desconocido' };
            weatherStr = ' | ' + cur.temperature_2m + '°C | ' + cur.precipitation_probability + '% | ' + cur.wind_speed_10m + ' km/h';
          }
        }
        stats.textContent = 'Distancia: ' + distKm + ' km | Ascenso: ' + ascM + ' m | Tiempo: ' + timeH + ' h (' + route.src + ')' + weatherStr;
        renderRouteDetails();
        const detailsBtn = document.getElementById('toggle-route-details');
        if (detailsBtn) detailsBtn.classList.remove('hidden');
        updateWeatherPanel();
        updateRouteURL();

        // Habilitar botón de etapas
        const btnEtapas = document.getElementById('btn-etapas');
        if (btnEtapas) btnEtapas.disabled = false;


    // Función para calcular etapas con reverse geocoding
    const calcularEtapas = async (coords, kmPorDia) => {
    etapas = [];
      let distAcumulada = 0;
      let inicioIdx = 0;
      
      for (let i = 1; i < coords.length; i++) {
        const dist = haversine(coords[i-1], coords[i]);
        distAcumulada += dist;
        
        if (distAcumulada >= kmPorDia) {
          const puntoCorte = coords[i];
          // Reverse geocoding para obtener nombre del lugar
          let nombreLugar = null;
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${puntoCorte.lat}&lon=${puntoCorte.lng}&zoom=14&addressdetails=1`, {
              headers: { 'User-Agent': 'SportDharmaEcosystem/1.0' }
            });
            const data = await res.json();
            nombreLugar = data.address?.town || data.address?.village || data.address?.city || data.address?.hamlet || data.display_name?.split(',')[0];
          } catch (e) { console.warn('Geocoding falló:', e); }
          
          etapas.push({
            dia: etapas.length + 1,
            inicio: coords[inicioIdx],
            fin: puntoCorte,
            distancia: distAcumulada,
            nombreLugar: nombreLugar,
            coords: coords.slice(inicioIdx, i + 1)
          });
          inicioIdx = i;
          distAcumulada = 0;
        }
      }
      
      if (inicioIdx < coords.length - 1) {
        etapas.push({
          dia: etapas.length + 1,
          inicio: coords[inicioIdx],
          fin: coords[coords.length - 1],
          distancia: distAcumulada,
          nombreLugar: destination?.name || 'Destino',
          coords: coords.slice(inicioIdx)
        });
      }
      
      return etapas;
    };

    // Función para renderizar etapas con interactividad
    const contarPOIsPorEtapa = (etapa, pois) => {
  const c = { water: 0, food: 0, hotel: 0, hostel: 0, guest_house: 0, camp_site: 0, wilderness_hut: 0 };
      if (!etapa.coords || etapa.coords.length < 2) return c;
      (pois || []).forEach(p => {
        const etapaCoordsNorm = etapa.coords.map(c => [c.lat, c.lng]);
        if (distToPolyline(p.lat, p.lon, etapaCoordsNorm) <= 2000) {
          if ((CATEGORY_MAP[p.c] || p.c) === 'water') c.water++;
                    else if ((CATEGORY_MAP[p.c] || p.c) === 'food') c.food++;
          else if ((CATEGORY_MAP[p.c] || p.c) === 'hotel') c.hotel++;
          else if ((CATEGORY_MAP[p.c] || p.c) === 'hostel') c.hostel++;
          else if ((CATEGORY_MAP[p.c] || p.c) === 'guest_house') c.guest_house++;
          else if ((CATEGORY_MAP[p.c] || p.c) === 'camp_site') c.camp_site++;
          else if ((CATEGORY_MAP[p.c] || p.c) === 'wilderness_hut') c.wilderness_hut++;
        }
      });
      return c;
    };
    const renderizarEtapas = (etapas) => {
      const panel = document.getElementById('etapas-panel');
      const lista = document.getElementById('etapas-lista');
      if (!panel || !lista) return;
      
      // Limpiar marcadores anteriores
      etapaMarkers.forEach(m => map.removeLayer(m));
      etapaMarkers = [];
      
      panel.classList.remove('hidden');
      lista.innerHTML = '';
      
      const colors = ['#06b6d4', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444', '#ec4899', '#6366f1'];
      const poisDisponibles = (typeof routePOIs !== 'undefined' && routePOIs && routePOIs.length > 0) ? routePOIs : (typeof viewportPOIs !== 'undefined' ? viewportPOIs : []);
      
      etapas.forEach((etapa, idx) => {
        // Marcador numerado en el mapa
        const marker = L.marker([etapa.fin.lat, etapa.fin.lng], {
          icon: L.divIcon({
            className: 'etapa-marker',
            html: `<div style="background:${colors[idx % colors.length]};color:white;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:12px;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3)">${etapa.dia}</div>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          })
        }).bindPopup(`<b>Fin Día ${etapa.dia}</b><br>${etapa.nombreLugar || 'Punto de corte'}<br>${etapa.distancia.toFixed(1)} km`);
        marker.addTo(map);
        etapaMarkers.push(marker);
        
        const conteo = contarPOIsPorEtapa(etapa, poisDisponibles);
        console.log('ETAPA', etapa.dia, 'poisDisp:', poisDisponibles.length, 'conteo:', JSON.stringify(conteo));
        // Elemento clickeable en la lista
        const div = document.createElement('div');
        div.className = 'p-2 rounded bg-blue-950/30 border border-blue-400/30 cursor-pointer hover:bg-blue-900/40 transition-colors';
        div.style.borderLeft = `4px solid ${colors[idx % colors.length]}`;
        div.innerHTML = `
          <div class="flex justify-between items-center">
            <span class="font-mono text-xs font-bold text-blue-300">Día ${etapa.dia}</span>
            <span class="font-mono text-xs text-emerald-300">${etapa.distancia.toFixed(1)} km</span>
          </div>
<div class="font-mono text-[10px] text-emerald-400/70 mt-1 flex gap-2 flex-wrap"><span style="color:#1d4ed8;display:inline-flex;align-items:center;gap:2px">${MAKI_SVGS['drinking-water']} ${conteo.water}</span><span style="color:#059669;display:inline-flex;align-items:center;gap:2px">${MAKI_SVGS['restaurant']} ${conteo.food}</span><span style="color:#ec4899;display:inline-flex;align-items:center;gap:2px">${MAKI_SVGS['lodging']} ${conteo.hotel}</span><span style="color:#6366f1;display:inline-flex;align-items:center;gap:2px">${MAKI_SVGS['lodging']} ${conteo.hostel}</span><span style="color:#14b8a6;display:inline-flex;align-items:center;gap:2px">${MAKI_SVGS['lodging']} ${conteo.guest_house}</span><span style="color:#84cc16;display:inline-flex;align-items:center;gap:2px">${MAKI_SVGS['campsite']} ${conteo.camp_site}</span><span style="color:#f59e0b;display:inline-flex;align-items:center;gap:2px">${MAKI_SVGS['shelter']} ${conteo.wilderness_hut}</span></div>
          <div class="font-mono text-[10px] text-emerald-400/70 mt-1">
            ${etapa.nombreLugar || 'Punto de corte'}
          </div>
        `;
        
        // Click para hacer zoom a la etapa
        div.addEventListener('click', () => {
          const bounds = L.latLngBounds(
            [etapa.inicio.lat, etapa.inicio.lng],
            [etapa.fin.lat, etapa.fin.lng]
          );
          map.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
        });
        
        lista.appendChild(div);
      });
    };

    // Event listener para botón de etapas
    document.getElementById('btn-etapas')?.addEventListener('click', async () => {
      // Activar filtros de POI relevantes para planificación de etapas
      const filtrosEtapas = ['water', 'food', 'hotel', 'hostel', 'guest_house', 'camp_site', 'wilderness_hut'];
      filtrosEtapas.forEach(f => { activePoiFilters[f] = true; });
      localStorage.setItem(POI_FILTER_KEY, JSON.stringify(activePoiFilters));
      document.querySelectorAll('.poi-filter-cb').forEach(cb => {
        if (filtrosEtapas.includes(cb.dataset.poiFilter)) cb.checked = true;
      });
      applyPoiFilters();
      if (!plannedCoords || plannedCoords.length === 0) {
        alert('Primero calculá una ruta');
        return;
      }
      
      const btn = document.getElementById('btn-etapas');
      btn.textContent = 'Calculando...';
      btn.disabled = true;
      
      const kmPorDia = parseInt(document.getElementById('km-por-dia').value) || 80;
    etapas = await calcularEtapas(plannedCoords, kmPorDia);
      renderizarEtapas(etapas);
      
      btn.textContent = 'Dividir en etapas';
      btn.disabled = false;
    });

        const surfKey = 'surf:v1:' + Math.round(origin.lat*1000) + ',' + Math.round(origin.lng*1000) + ',' + Math.round(destination.lat*1000) + ',' + Math.round(destination.lng*1000);
        (async () => {
          const sd = document.getElementById('superficie-data');
          if (sd) sd.innerHTML = '<span class="text-emerald-400/60">Analizando superficie…</span>';
          try {
            const cached = localStorage.getItem(surfKey);
            if (cached) {
              surfaceData = JSON.parse(cached);
      if (!surfaceData.source) surfaceData.source = 'cache';
              console.log('Superficie desde cache:', surfaceData.pct, 'fuente:', surfaceData.source);
            } else {
              surfaceData = await fetchRouteSurface(withEle, route.extras);
              if (surfaceData && surfaceData.found) {
                saveToCache(surfKey, surfaceData, { raw: true });
                console.log('Superficie analizadas:', surfaceData.pct, 'fuente:', surfaceData.source);
              } else {
                console.warn('BRouter no devolvió datos de superficie');
              }
            }
          } catch (err) {
            console.error('Error analizando superficie:', err);
            surfaceData = null;
          }
          if (surfaceData && surfaceData.found && surfaceData.pct.unknown < 90) {
            renderSuperficieStats(surfaceData.pct, surfaceData.inferred, parseFloat(distKm));
          if (surfaceData && surfaceData.segs) renderQuietStats(surfaceData.segs);
            const surfTimeH = calcTimeBySurface(distKm, surfaceData.pct);
            stats.textContent = 'Distancia: ' + distKm + ' km | Ascenso: ' + ascM + ' m | Tiempo: ' + timeH + ' h (' + route.src + ') | ~' + surfTimeH.total + ' h por superficie' + weatherStr;
            if (routeViewMode === 'surface') drawSurfaceRoute(surfaceData.segs);
            if (plannedCoords && plannedCoords.length) updateElevationChart(plannedCoords);
          } else if (sd) {
            sd.innerHTML = '<span class="text-amber-300">Sin datos de superficie.</span><br><span class="text-emerald-400/50 text-[9px]">BRouter no respondió. Reintentá en unos segundos.</span><br><button id="retry-surface" class="mt-2 px-2 py-1 rounded bg-emerald-400/20 border border-emerald-400/40 text-emerald-300 font-mono text-[10px] uppercase">Reintentar</button>';
            const rb = document.getElementById('retry-surface');
            if (rb) rb.addEventListener('click', () => { localStorage.removeItem(surfKey); calculateRoute(); });
          }
        })();
        map.fitBounds(L.latLngBounds(withEle.map(p => [p.lat, p.lng])), { padding: [50, 50] });
        updateElevationChart(withEle);
      } catch (e) {
        console.error('Routing falló:', e);
        stats.textContent = `No se pudo calcular la ruta. ${e.message.includes('timed out') ? 'Servicio saturado, intentá en 1 minuto.' : e.message}`;
      }
    };

    const autoFillOriginFromLocation = () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!isPlanningMode || origin || document.getElementById('from-input').value) return;
          const lat = pos.coords.latitude, lng = pos.coords.longitude;
          origin = { lat, lng, name: 'Mi ubicación' };
          document.getElementById('from-input').value = 'Mi ubicación';
          makeMarker({ lat, lng }, '#00d4ff', 'Desde: Mi ubicación');
          map.setView([lat, lng], 13);
          updateStatus();
        },
        () => { document.getElementById('from-input').placeholder = 'Escribe y elige el origen'; },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    };

        const clearRoute = () => {
       // Limpiar SVGs violetas huérfanos del overlay-pane
       const overlayPane = document.querySelector('.leaflet-overlay-pane');
       if (overlayPane) {
         const svgs = overlayPane.querySelectorAll('svg');
         svgs.forEach(s => { if (s.outerHTML.includes('#8b5cf6')) s.remove(); });
       }
      if (overpassRoute) map.removeLayer(overpassRoute);
      markersLayer.clearLayers();
      if (poiLayer) poiLayer.clearLayers();
  routeActive = false;
  routeSeq++;
  updatePOIs();
      if (routePoiLayer) routePoiLayer.clearLayers();
      if (etapaMarkers) { etapaMarkers.forEach(m => map.removeLayer(m)); etapaMarkers = []; }
      const etapasPanel = document.getElementById('etapas-panel'); if (etapasPanel) etapasPanel.classList.add('hidden');
      const etapasLista = document.getElementById('etapas-lista'); if (etapasLista) etapasLista.innerHTML = '';
      routePOIs = [];
      const btnE = document.getElementById('btn-etapas'); if (btnE) btnE.disabled = true;
      if (surfaceLines) { surfaceLines.forEach(l => map.removeLayer(l)); surfaceLines = []; }
      if (plannedLine) { map.removeLayer(plannedLine); plannedLine = null; }
      plannedCoords = [];
      origin = null; destination = null; waypoints = [];
      surfaceData = null;
      lastRouteWeather = null;
      document.getElementById('from-input').value = '';
      document.getElementById('to-input').value = '';
      document.getElementById('route-stats').textContent = 'Distancia: 0 km | Ascenso: 0 m';
      updateStatus();
      if (elevationChart) { elevationChart.destroy(); elevationChart = null; }
      const routePanel = document.getElementById('weather-panel-route');
      const viewportPanel = document.getElementById('weather-panel-viewport');
      if (routePanel) routePanel.innerHTML = '';
      if (viewportPanel) viewportPanel.innerHTML = '';
      const rutaData = document.getElementById('ruta-data');
      if (rutaData) rutaData.innerHTML = '<div>Alt. mínima<br><span class="text-emerald-300">—</span></div><div>Alt. máxima<br><span class="text-emerald-300">—</span></div><div>Ascenso<br><span class="text-emerald-300">—</span></div><div>Descenso<br><span class="text-emerald-300">—</span></div><div class="col-span-2">Pendiente máxima<br><span class="text-emerald-300">—</span></div>';
      const superficieData = document.getElementById('superficie-data');
      if (superficieData) superficieData.innerHTML = 'Calculá una ruta para analizar el piso.';
    };

    const applyFilters = () => {
      routeLayer.clearLayers();
      filteredFeatures = [];
      let count = 0;
      routeData.features.forEach(feature => {
        const p = feature.properties;
        const diffMatch = filters.difficulty === 'all' || p.difficulty === filters.difficulty;
        const surfMatch = filters.surface === 'all' || p.surface === filters.surface;
        let distMatch = filters.distance === 'all';
        const line = turf.lineString(feature.geometry.coordinates.map(c => [c[0], c[1]]));
        const realDist = turf.length(line, { units: 'kilometers' });
        if (filters.distance === 'short') distMatch = realDist < 50;
        if (filters.distance === 'medium') distMatch = realDist >= 50 && realDist <= 150;
        if (filters.distance === 'long') distMatch = realDist > 150;
        if (diffMatch && surfMatch && distMatch) {
          L.geoJSON(feature, { style: { color: '#E8530E', weight: 4, opacity: 0.8 }, onEachFeature: (f, layer) => {
            const popup = L.DomUtil.create('div'); popup.style.padding = '8px';
            const title = L.DomUtil.create('strong', '', popup); title.textContent = f.properties.name;
            const details = L.DomUtil.create('div', '', popup); details.textContent = `${realDist.toFixed(1)} km · ${f.properties.ascent_m}m · ${f.properties.difficulty}`;
            layer.bindPopup(popup);
          }}).addTo(routeLayer);
          filteredFeatures.push(feature);
          count++;
        }
      });
      const badge = document.getElementById('routes-count-badge'); if (badge) badge.textContent = $('(' + filteredFeatures.length + ')');
    routeCountEl.textContent = `${fl.showing} ${count} ${fl.routes}`;
    };

    const renderRouteList = () => {
      routeListEl.innerHTML = '';
      routeData.features.forEach(feature => {
        const p = feature.properties;
        const line = turf.lineString(feature.geometry.coordinates.map(c => [c[0], c[1]]));
        const realDist = turf.length(line, { units: 'kilometers' });
        const item = document.createElement('div');
        item.className = 'p-3 rounded bg-emerald-950/40 border border-emerald-400/20 hover:bg-emerald-900/40 hover:border-emerald-400/60 transition-all cursor-pointer';
        const title = document.createElement('div'); title.className = 'font-mono text-emerald-300 text-sm font-bold mb-1'; title.textContent = p.name;
        const meta = document.createElement('div'); meta.className = 'text-emerald-100/70 text-xs'; meta.textContent = `${realDist.toFixed(1)} km · ${p.difficulty} · ${p.surface}`;
        item.appendChild(title); item.appendChild(meta);
        item.addEventListener('click', () => {
          const bounds = L.geoJSON(feature).getBounds();
          map.fitBounds(bounds, { padding: [50, 50] });
          const coordsWithEle = feature.geometry.coordinates.map(c => ({ lat: c[1], lng: c[0], ele: c[2] || 0 }));
          plannedCoords = coordsWithEle;
          drawHotline(coordsWithEle, false);
          updateElevationChart(coordsWithEle);
          document.getElementById('route-stats').textContent = `Distancia: ${realDist.toFixed(1)} km | Ascenso: ${p.ascent_m} m`;
        });
        routeListEl.appendChild(item);
      });
    
    // Actualizar badge del contador
    const badge = document.getElementById('routes-count-badge');
    if (badge) badge.textContent = '(' + routeData.features.length + ')';
  };

    document.querySelectorAll('.filter-btn').forEach(b => {
      b.addEventListener('click', () => {
        const filter = b.dataset.filter; const value = b.dataset.value; filters[filter] = value;
        document.querySelectorAll(`.filter-btn[data-filter="${filter}"]`).forEach(x => { x.classList.remove('bg-emerald-400/20','border-emerald-400/40'); x.classList.add('bg-emerald-950/40','border-emerald-400/20'); });
        b.classList.remove('bg-emerald-950/40','border-emerald-400/20'); b.classList.add('bg-emerald-400/20','border-emerald-400/40');
        applyFilters();
      });
    });

    document.getElementById('clear-filters').addEventListener('click', () => {
      filters.difficulty = 'all'; filters.surface = 'all'; filters.distance = 'all';
      document.querySelectorAll('.filter-btn').forEach(b => { if (b.dataset.value === 'all') { b.classList.remove('bg-emerald-950/40','border-emerald-400/20'); b.classList.add('bg-emerald-400/20','border-emerald-400/40'); } else { b.classList.remove('bg-emerald-400/20','border-emerald-400/40'); b.classList.add('bg-emerald-950/40','border-emerald-400/20'); } });
      applyFilters();
    });

        document.getElementById('clear-route').addEventListener('click', clearRoute);
    document.getElementById('calc-route').addEventListener('click', calculateRoute);
    (function(){
      const card = document.getElementById('poi-card');
      const tab = document.getElementById('poi-drawer-tab');
      if (!card || !tab) return;
      const setOpen = (o) => {
        card.classList.toggle('open', o);
        tab.style.right = o ? '300px' : '0';
        const svg = tab.querySelector('svg');
        if (svg) svg.style.transform = o ? 'rotate(0deg)' : 'rotate(180deg)';
        card.setAttribute('aria-hidden', String(!o));
        tab.setAttribute('aria-expanded', String(o));
      };
      tab.addEventListener('click', () => setOpen(!card.classList.contains('open')));
      setOpen(false);
    })();

    // Handler Editar en gpx.studio
    document.getElementById('edit-gpx-studio')?.addEventListener('click', () => {
      const coords = plannedCoords && plannedCoords.length > 0 ? plannedCoords : routeCoords;
      if (!coords || coords.length === 0) {
        alert('Primero calculá o importá una ruta.');
        return;
      }
      // Generar y descargar GPX
      const gpxContent = geoJSONtoGPX(coords, 'SportDharma-Route');
      downloadGPX(gpxContent, 'sportdharma-route.gpx');
      // Abrir gpx.studio (editor, no landing)
      window.open('https://gpx.studio/app', '_blank');
      // Toast informativo
      const toast = document.createElement('div');
      toast.className = 'fixed bottom-4 right-4 bg-blue-500 text-white px-4 py-2 rounded shadow-lg z-50 font-mono text-xs';
      toast.textContent = 'Arrastrá el archivo descargado en gpx.studio';
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 5000);
    });

    // Handler Invertir ruta
    document.getElementById('swap-route')?.addEventListener('click', () => {
      if (!origin && !destination) return;
      // Intercambiar origin/destination
      const temp = origin;
      origin = destination;
      destination = temp;
      // Actualizar inputs
      const fromInput = document.getElementById('from-input');
      const toInput = document.getElementById('to-input');
      if (fromInput && toInput) {
        const fromVal = fromInput.value;
        fromInput.value = toInput.value;
        toInput.value = fromVal;
      }
      // Limpiar y recrear marcadores
      if (markersLayer) {
        markersLayer.clearLayers();
        if (origin) makeMarker({ lat: origin.lat, lng: origin.lng }, '#00d4ff', `Desde: ${origin.name}`);
        if (destination) makeMarker({ lat: destination.lat, lng: destination.lng }, '#ef4444', `Hasta: ${destination.name}`);
      }
      // Actualizar status
      updateStatus();
      // Invertir waypoints
      waypoints.reverse();
      // Recalcular ruta si existe
      if (plannedLine) calculateRoute();
    });

    // Renderizar waypoints desde el array (con botones ↑↓ y ×)
        function swapAt(a, b) {
      const arr = [origin, ...waypoints, destination];
      if (!arr[a] || !arr[b]) return;
      const t = arr[a]; arr[a] = arr[b]; arr[b] = t;
      origin = arr[0]; destination = arr[arr.length - 1];
      waypoints.splice(0, waypoints.length, ...arr.slice(1, -1));
      const fi = document.getElementById('from-input'); if (fi) fi.value = origin ? origin.name : '';
      const ti = document.getElementById('to-input'); if (ti) ti.value = destination ? destination.name : '';
      renderWaypoints(); renderAllMarkers(); updateStatus();
      if (plannedLine) calculateRoute();
    }

    const renderWaypoints = () => {
      const container = document.getElementById('waypoints-container');
      container.innerHTML = '';
      waypoints.forEach((wp, idx) => {
        const wpDiv = document.createElement('div');
        wpDiv.className = 'mb-2';
        const isFirst = idx === 0;
        const isLast = idx === waypoints.length - 1;
        wpDiv.innerHTML = `
          <label class="font-mono text-[10px] uppercase tracking-wider block mb-0.5" style="color:${WP_COLORS[idx] || WP_COLORS[0]}">Parada ${idx + 1}</label>
          <div class="flex gap-1">
            <input id="wp-input-${idx}" type="text" class="flex-1 px-2 py-1 rounded bg-emerald-950/40 border border-emerald-400/30 text-emerald-200 font-mono text-xs" placeholder="Escribe y pulsa Enter" autocomplete="off" value="${wp ? wp.name || '' : ''}" />
            <button id="wp-up-${idx}" class="px-1.5 py-1 rounded bg-violet-400/20 border border-violet-400/40 text-violet-300 font-mono text-xs hover:bg-violet-400 hover:text-[#022c22] transition-colors " >↑</button>
            <button id="wp-down-${idx}" class="px-1.5 py-1 rounded bg-violet-400/20 border border-violet-400/40 text-violet-300 font-mono text-xs hover:bg-violet-400 hover:text-[#022c22] transition-colors " >↓</button>
            <button id="wp-remove-${idx}" class="px-2 py-1 rounded bg-red-400/20 border border-red-400/40 text-red-300 font-mono text-xs hover:bg-red-400 hover:text-[#022c22] transition-colors">×</button>
          </div>
          <div id="wp-suggest-${idx}" class="hidden absolute left-0 right-0 mt-1 rounded border border-emerald-400/30 bg-[#022c22] max-h-24 overflow-y-auto z-10"></div>
        `;
        container.appendChild(wpDiv);

        // Handler subir
        if (true) {
          document.getElementById(`wp-up-${idx}`).addEventListener('click', () => {
  if (idx === 0) { swapAt(1, waypoints.length + 1); } else { swapAt(idx + 1, idx); }
});
        }

        // Handler bajar
        document.getElementById(`wp-down-${idx}`).addEventListener('click', () => {
          if (idx === waypoints.length - 1) { swapAt(idx + 1, waypoints.length + 1); } else { swapAt(idx + 1, idx + 2); }
        });

        // Handler eliminar
        document.getElementById(`wp-remove-${idx}`).addEventListener('click', () => {
          waypoints.splice(idx, 1);
          renderWaypoints();
          renderAllMarkers();
          updateStatus();
          if (plannedLine) calculateRoute();
        });

        // Búsqueda Nominatim para waypoint
        const wpInput = document.getElementById(`wp-input-${idx}`);
        const wpSuggest = document.getElementById(`wp-suggest-${idx}`);
        let wpDebounce;
        wpInput.addEventListener('input', () => {
          waypoints[idx] = null;
          updateStatus();
          clearTimeout(wpDebounce);
          wpDebounce = setTimeout(async () => {
            const q = wpInput.value.trim();
            if (q.length < 3) { wpSuggest.classList.add('hidden'); return; }
            try {
              const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5`);
              const results = await res.json();
              wpSuggest.innerHTML = '';
              results.forEach(item => {
                const div = document.createElement('div');
                div.className = 'px-3 py-2 text-emerald-200 font-mono text-xs cursor-pointer hover:bg-emerald-400/20 border-b border-emerald-400/20';
                div.textContent = item.display_name;
                div.addEventListener('click', () => {
                  wpSuggest.classList.add('hidden');
                  wpInput.value = item.display_name.split(',')[0];
                  waypoints[idx] = { lat: parseFloat(item.lat), lng: parseFloat(item.lon), name: item.display_name.split(',')[0] };
                  makeMarker({ lat: parseFloat(item.lat), lng: parseFloat(item.lon) }, WP_COLORS[idx] || WP_COLORS[0], `Parada ${idx + 1}: ${item.display_name.split(',')[0]}`);
                  updateStatus();
                });
                wpSuggest.appendChild(div);
              });
              wpSuggest.classList.remove('hidden');
            } catch (err) {
              console.error('Error búsqueda waypoint:', err);
            }
          }, 400);
        });
      });
    };

    // Handler Agregar parada (máximo 5)
    document.getElementById('add-waypoint')?.addEventListener('click', () => {
      if (waypoints.length >= 5) {
        alert('Máximo 5 paradas por ruta.');
        return;
      }
      waypoints.push(null);
      renderWaypoints();
      updateStatus();
    });

    let debFrom, debTo;
    const wireSearch = (inputId, sugId, kind) => {
      const input = document.getElementById(inputId);
      const sug = document.getElementById(sugId);
      input.addEventListener('input', () => {
        if (kind === 'from') origin = null; else destination = null;
        updateStatus();
        clearTimeout(kind === 'from' ? debFrom : debTo);
        const t = setTimeout(async () => {
          const q = input.value.trim();
          if (q.length < 3) { sug.classList.add('hidden'); return; }
          try {
            const results = await geocodeSearch(q);
            if (results.length) renderSuggestions(sug, results, kind);
            else sug.classList.add('hidden');
          } catch (e) { sug.classList.add('hidden'); }
        }, 1000);
        if (kind === 'from') debFrom = t; else debTo = t;
      });
  };
    document.getElementById('hide-panel').addEventListener('click', () => {
      const panel = document.getElementById('side-panel');
      const mapContainer = document.getElementById('map');
      const btn = document.getElementById('hide-panel');
      const isHidden = panel.classList.toggle('panel-hidden');
      mapContainer.classList.toggle('panel-hidden', isHidden);
      btn.classList.toggle('panel-moved', isHidden);
      btn.innerHTML = isHidden
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>';
    });
    wireSearch('from-input', 'from-suggest', 'from');

// Botones DESDE
document.getElementById('from-down').addEventListener('click', () => { swapAt(0, waypoints.length + 1); });
document.getElementById('from-remove').addEventListener('click', () => {
  origin = null;
  document.getElementById('from-input').value = '';
  renderAllMarkers();
  updateStatus();
  if (plannedLine) calculateRoute();
});
    wireSearch('to-input', 'to-suggest', 'to');

// Botones HASTA
document.getElementById('to-up').addEventListener('click', () => { swapAt(waypoints.length + 1, 0); });

      document.getElementById('to-down').addEventListener('click', () => { swapAt(waypoints.length + 1, 1); });

document.getElementById('to-remove').addEventListener('click', () => {
  destination = null;
  document.getElementById('to-input').value = '';
  renderAllMarkers();
  updateStatus();
  if (plannedLine) calculateRoute();
});

    // Handler de modos de transporte
    
    // Handler de perfiles de bici
    const bikeProfilesPanel = document.getElementById('bike-profiles');
    const bikeProfileBtns = document.querySelectorAll('.bike-profile-btn');
    const savedBikeProfile = localStorage.getItem('sde-bike-profile') || 'cycling-regular';
    
    // Aplicar perfil guardado
    const PROFILE_NAMES = { 'cycling-regular': 'Ciclismo', 'cycling-road': 'Carrera', 'cycling-mountain': 'MTB', 'cycling-tour': 'Touring', 'cycling-electric': 'E-Bike' };
    const PROFILE_ORDER = ['cycling-regular', 'cycling-road', 'cycling-mountain', 'cycling-tour', 'cycling-electric'];
    travelMode = savedBikeProfile;
    bikeProfileBtns.forEach(btn => {
      if (btn.dataset.bikeProfile === savedBikeProfile) {
        btn.classList.remove('bg-emerald-950/40', 'border-emerald-400/20', 'text-emerald-400');
        btn.classList.add('bg-emerald-400/20', 'border-emerald-400/40', 'text-emerald-300');
      }
    });
    const curInit = document.getElementById('bike-profile-current');
    if (curInit) curInit.textContent = PROFILE_NAMES[savedBikeProfile] || savedBikeProfile;
    
    function setBikeProfile(profile) {
      const btn = Array.from(bikeProfileBtns).find(b => b.dataset.bikeProfile === profile);
      if (!btn) return;
      bikeProfileBtns.forEach(b => {
        b.classList.remove('bg-emerald-400/20', 'border-emerald-400/40', 'text-emerald-300');
        b.classList.add('bg-emerald-950/40', 'border-emerald-400/20', 'text-emerald-400');
      });
      btn.classList.remove('bg-emerald-950/40', 'border-emerald-400/20', 'text-emerald-400');
      btn.classList.add('bg-emerald-400/20', 'border-emerald-400/40', 'text-emerald-300');
      travelMode = profile;
      localStorage.setItem('sde-bike-profile', profile);
      const cur = document.getElementById('bike-profile-current');
      if (cur) cur.textContent = PROFILE_NAMES[profile] || profile;
      if (origin && destination) calculateRoute();
    }
    bikeProfileBtns.forEach(btn => {
      btn.addEventListener('click', () => setBikeProfile(btn.dataset.bikeProfile));
    });
    const cycleBtn = document.getElementById('bike-profile-cycle');
    if (cycleBtn) {
      cycleBtn.addEventListener('click', () => {
        const idx = PROFILE_ORDER.indexOf(travelMode);
        setBikeProfile(PROFILE_ORDER[(idx + 1) % PROFILE_ORDER.length]);
      });
    }
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.mode === travelMode) return;
        travelMode = btn.dataset.mode;
        
        // Mostrar/ocultar sub-panel de perfiles de bici
        if (bikeProfilesPanel) {
          if (btn.dataset.mode === 'bike') {
            bikeProfilesPanel.classList.remove('hidden');
          } else {
            bikeProfilesPanel.classList.add('hidden');
          }
        }
        document.querySelectorAll('.mode-btn').forEach(b => {
          b.classList.remove('bg-emerald-400/20', 'border-emerald-400/40', 'ring-2', 'ring-emerald-400');
          b.classList.add('bg-emerald-950/40', 'border-emerald-400/20');
        });
        btn.classList.remove('bg-emerald-950/40', 'border-emerald-400/20');
        btn.classList.add('bg-emerald-400/20', 'border-emerald-400/40', 'ring-2', 'ring-emerald-400');
        if (plannedLine) { map.removeLayer(plannedLine); plannedLine = null; }
        plannedCoords = [];
        if (elevationChart) { elevationChart.destroy(); elevationChart = null; }
        document.getElementById('route-stats').textContent = 'Distancia: 0 km | Ascenso: 0 m';
        if (origin && destination) calculateRoute();
      });
    });

    map.on('click', (e) => {
      if (!isPlanningMode) return;
      if (!origin) { origin = { lat: e.latlng.lat, lng: e.latlng.lng, name: 'Origen' }; makeMarker(e.latlng, '#00d4ff', 'Origen (clic)'); updateStatus(); return; }
      if (!destination) { destination = { lat: e.latlng.lat, lng: e.latlng.lng, name: 'Destino' }; makeMarker(e.latlng, '#ef4444', 'Destino (clic)'); updateStatus(); return; }
      waypoints.push({ lat: e.latlng.lat, lng: e.latlng.lng, name: `Punto ${waypoints.length + 1}` });
      makeMarker(e.latlng, '#E8530E', `Punto ${waypoints.length}`);
    });

        document.getElementById('export-gpx').addEventListener('click', () => {
      if (plannedCoords.length > 0) { downloadGPX(geoJSONtoGPX(plannedCoords, 'SportDharma Plan'), `sportdharma-plan-${Date.now()}.gpx`); }
      else if (routeCoords && routeCoords.length > 0) { downloadGPX(geoJSONtoGPX(routeCoords, 'SportDharma Import'), `sportdharma-import-${Date.now()}.gpx`); }
      else if (filteredFeatures.length > 0) {
        const coords = [];
        filteredFeatures.forEach(f => { if (f.geometry.type === 'LineString') f.geometry.coordinates.forEach(([lng, lat, ele]) => coords.push({ lat, lng, ele: ele || 0 })); });
        downloadGPX(geoJSONtoGPX(coords, 'SportDharma Route'), `sportdharma-route-${Date.now()}.gpx`);
      } else { alert('No hay ruta para exportar. Calculá o importá una ruta.'); }
    });

    document.getElementById('share-gpx').addEventListener('click', () => {
      if (plannedCoords.length > 0) { shareGPX(geoJSONtoGPX(plannedCoords, 'SportDharma Plan'), `sportdharma-plan-${Date.now()}.gpx`); }
      else if (routeCoords && routeCoords.length > 0) { shareGPX(geoJSONtoGPX(routeCoords, 'SportDharma Import'), `sportdharma-import-${Date.now()}.gpx`); }
      else if (filteredFeatures.length > 0) {
        const coords = [];
        filteredFeatures.forEach(f => { if (f.geometry.type === 'LineString') f.geometry.coordinates.forEach(([lng, lat, ele]) => coords.push({ lat, lng, ele: ele || 0 })); });
        shareGPX(geoJSONtoGPX(coords, 'SportDharma Route'), `sportdharma-route-${Date.now()}.gpx`);
      } else { alert('No hay ruta para compartir. Calculá o importá una ruta.'); }
    });

    autoFillOriginFromLocation();
    renderRouteList(); updateStatus();
    setTimeout(() => map.invalidateSize(), 300);
    loadRouteFromURL();
    // Tabs CLIMA / PERFIL / SUPERFICIE
    const tabs = [
      { btn: 'tab-clima', content: 'tab-content-clima', view: 'elevation' },
      { btn: 'tab-perfil', content: 'tab-content-perfil', view: 'elevation' },
      { btn: 'tab-superficie', content: 'tab-content-superficie', view: 'surface' },
    { btn: 'tab-indicaciones', content: 'tab-content-indicaciones', view: 'cuesheet' },
  { btn: 'tab-tranquilidad', content: 'tab-content-tranquilidad', view: 'quiet' }
    ];
    const setTabActive = (id, active) => {
      const b = document.getElementById(id);
      if (!b) return;
      if (active) { b.classList.remove('bg-emerald-950/40','border-emerald-400/20','text-emerald-400'); b.classList.add('bg-emerald-400/20','border-emerald-400/40','text-emerald-300'); }
      else { b.classList.remove('bg-emerald-400/20','border-emerald-400/40','text-emerald-300'); b.classList.add('bg-emerald-950/40','border-emerald-400/20','text-emerald-400'); }
    };
    tabs.forEach(t => {
      const b = document.getElementById(t.btn);
      if (b) b.addEventListener('click', () => {
        tabs.forEach(x => { setTabActive(x.btn, x === t); const cc = document.getElementById(x.content); if (cc) cc.classList.toggle('hidden', x !== t); });
        routeViewMode = t.view;
        localStorage.setItem('sde-active-tab', t.btn);
        if (t.view === 'surface' && surfaceData && surfaceData.found && surfaceData.pct && surfaceData.pct.unknown < 90) { if (plannedLine) { map.removeLayer(plannedLine); plannedLine = null; } drawSurfaceRoute(surfaceData.segs); }
        else { if (surfaceLines) { surfaceLines.forEach(l => map.removeLayer(l)); surfaceLines = []; } if (plannedCoords && plannedCoords.length) drawHotline(plannedCoords, false); if (t.view === 'surface') { const sd = document.getElementById('superficie-data'); if (sd) sd.innerHTML = '<span class="text-amber-300">Servidor de mapas saturado.</span><br><span class="text-emerald-400/50 text-[9px]">La ruta mantiene el color por elevación. Reintentá más tarde.</span>'; } }
      });
    });

    // Handler Importar GPX
    document.getElementById('import-gpx')?.addEventListener('click', () => {
      document.getElementById('import-gpx-input')?.click();
    });
    document.getElementById('import-gpx-input')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const coords = await parseGPXFile(file);
        if (importedRouteLayer) map.removeLayer(importedRouteLayer);
        importedRouteLayer = L.polyline(coords.map(c => [c.lat, c.lng]), { color: '#10b981', weight: 4, opacity: 0.8 }).addTo(map);
        map.fitBounds(importedRouteLayer.getBounds(), { padding: [50, 50] });
        updateElevationChart(coords);
        
        // Reverse geocoding para Desde/Hasta
        const first = coords[0], last = coords[coords.length - 1];
        const reverse = async (pt) => {
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${pt.lat}&lon=${pt.lng}`);
          const d = await r.json();
          return d.display_name?.split(',')[0] || `${pt.lat.toFixed(4)}, ${pt.lng.toFixed(4)}`;
        };
        const fromName = await reverse(first);
        const toName = await reverse(last);
        origin = { lat: first.lat, lng: first.lng, name: fromName };
        destination = { lat: last.lat, lng: last.lng, name: toName };
        document.getElementById('from-input').value = fromName;
        document.getElementById('to-input').value = toName;
        updateStatus();
        document.getElementById('edit-gpx-studio').classList.remove('hidden');
      } catch (err) {
        alert('Error al importar GPX: ' + err.message);
      }
      e.target.value = '';
    });
      // Listeners unificados con stopPropagation
      try {
        const routesPopover = document.getElementById('popover-rutas');
        if (routesPopover) {
          initRouteDisclosures(routesPopover, {
            routeData: routeData,
            map: map,
            drawHotline: drawHotline,
            updateElevationChart: updateElevationChart,
            loadSavedRoutes: loadSavedRoutes,
            loadSavedRoute: window.loadSavedRoute,
            openFixedDrawer: () => {
              routesDrawer.classList.remove('hidden');
              document.body.classList.add('drawer-open');
            },
            openSavedRoutesDrawer: () => {
              renderSavedRoutes();
              window.openSavedRoutesDrawer();
            },
          });
        }
      } catch (err) {
        console.error('[rutas] no se pudo inicializar', err);
      }

      // ===== FEATURE 9: COMPARAR RUTAS =====
      const btnComparar = document.getElementById('btn-comparar');
      const comparisonDrawer = document.getElementById('comparison-drawer');
      const comparisonBackdrop = document.getElementById('comparison-backdrop');
      const closeComparison = document.getElementById('close-comparison');
      const exportImage = document.getElementById('export-comparison-image');
      const exportPdf = document.getElementById('export-comparison-pdf');

      if (btnComparar && comparisonDrawer) {
        // Abrir drawer de comparación
        btnComparar.addEventListener('click', async () => {
          const selected = getSelectedRoutes();
          if (selected.length < 2) {
            alert('Seleccioná al menos 2 rutas para comparar');
            return;
          }

          comparisonDrawer.classList.remove('hidden');
          document.body.classList.add('drawer-open');

          // Calcular métricas de cada ruta
          const metrics = [];
          for (const route of selected) {
            try {
              const m = await calculateRouteMetrics(route);
              metrics.push(m);
            } catch (err) {
              console.error('[Comparación] Error al calcular métricas de', route.nombre, err);
            }
          }

          if (metrics.length > 0) {
            renderComparisonTable(metrics);
            renderComparisonChart(metrics);
          }
        });

        // Cerrar drawer
        const closeComp = () => {
          comparisonDrawer.classList.add('hidden');
          document.body.classList.remove('drawer-open');
        };
        if (comparisonBackdrop) comparisonBackdrop.addEventListener('click', closeComp);
        if (closeComparison) closeComparison.addEventListener('click', closeComp);

        // Exportar
        if (exportImage) exportImage.addEventListener('click', exportComparisonImage);
        if (exportPdf) exportPdf.addEventListener('click', exportComparisonPDF);
      }
  };

    


    // Drawer de rutas
    const routesDrawer = document.getElementById('routes-drawer');
    const routesDrawerBackdrop = document.getElementById('routes-drawer-backdrop');
    const closeRoutesDrawer = document.getElementById('close-routes-drawer');
    
    if (routesDrawer) {
      // (toggle-routes handler movido a initRouteDisclosures)
      
      routesDrawerBackdrop.addEventListener('click', () => {
        routesDrawer.classList.add('hidden');
      document.body.classList.remove('drawer-open');
      });
      
      closeRoutesDrawer.addEventListener('click', () => {
        routesDrawer.classList.add('hidden');
      document.body.classList.remove('drawer-open');
      });
    }




        // Pills de toolbar (estilo Komoot)
    (function(){
      const wp = document.getElementById('weather-panel');
      const pc = document.getElementById('poi-card');
      const pillAn = document.getElementById('pill-analisis');
      const pillCo = document.getElementById('pill-contenido');
      const rot = (btn, open) => { const s = btn.querySelector('svg'); if (s) s.style.transform = open ? 'rotate(180deg)' : 'rotate(0deg)'; };
      if (pillAn && wp) {
        pillAn.addEventListener('click', () => {
          wp.classList.toggle('collapsed');
          if (typeof updatePanelVisibility === 'function') updatePanelVisibility();
          rot(pillAn, !wp.classList.contains('collapsed'));
        });
        rot(pillAn, !wp.classList.contains('collapsed'));
      }
      if (pillCo && pc) {
        pillCo.addEventListener('click', () => {
          const open = !pc.classList.contains('open');
          pc.classList.toggle('open', open);
          const tab = document.getElementById('poi-drawer-tab');
          if (tab) tab.style.right = open ? '300px' : '0';
          rot(pillCo, open);
        });
        rot(pillCo, pc.classList.contains('open'));
      }
    })();

    // Colapso del panel de clima con chevron flotante
    const weatherPanel = document.getElementById('weather-panel');
    const weatherPanelToggle = document.getElementById('weather-panel-toggle');
    const weatherPanelChevron = document.getElementById('weather-panel-chevron');
    const fullMapBtn = document.getElementById('full-map-btn');
    const sidePanel = document.getElementById('side-panel');
    
    function updatePanelVisibility() {
      const leftHidden = sidePanel.classList.contains('panel-hidden');
      const rightHidden = weatherPanel.classList.contains('collapsed');
      document.getElementById('map').classList.toggle('weather-collapsed', rightHidden);
      
      // Mostrar chevron derecho cuando panel derecho está oculto
      if (rightHidden) {
        weatherPanelChevron.classList.add('visible');
      } else {
        weatherPanelChevron.classList.remove('visible');
      }
      
      // Mostrar botón mapa completo cuando ambos están ocultos
      if (leftHidden && rightHidden) {
        fullMapBtn.classList.add('visible');
      } else {
        fullMapBtn.classList.remove('visible');
      }
      
      // Persistencia
      localStorage.setItem('sde-left-panel', leftHidden ? 'hidden' : 'visible');
      localStorage.setItem('sde-right-panel', rightHidden ? 'hidden' : 'visible');
    }
    
    if (weatherPanel && weatherPanelToggle) {
      weatherPanelToggle.addEventListener('click', () => {
        weatherPanel.classList.toggle('collapsed');
        updatePanelVisibility();
      });
    }
    const weatherPanelTab = document.getElementById('weather-panel-tab');
    if (weatherPanelTab) {
      weatherPanelTab.addEventListener('click', () => {
        weatherPanel.classList.toggle('collapsed');
        updatePanelVisibility();
      });
    }
    
    if (weatherPanelChevron) {
      weatherPanelChevron.addEventListener('click', () => {
        weatherPanel.classList.remove('collapsed');
        updatePanelVisibility();
      });
    }
    
    if (fullMapBtn) {
      fullMapBtn.addEventListener('click', () => {
        sidePanel.classList.remove('panel-hidden');
        weatherPanel.classList.remove('collapsed');
        document.getElementById('map').classList.remove('panel-hidden');
        const btn = document.getElementById('hide-panel');
        btn.classList.remove('panel-moved');
        btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>';
        updatePanelVisibility();
      });
    }
    
    // Restaurar estado desde localStorage
    const savedLeft = localStorage.getItem('sde-left-panel');
    const savedRight = localStorage.getItem('sde-right-panel');
    if (savedLeft === 'hidden') {
      sidePanel.classList.add('panel-hidden');
      document.getElementById('map').classList.add('panel-hidden');
      const btn = document.getElementById('hide-panel');
      btn.classList.add('panel-moved');
      btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>';
    }
    if (savedRight === 'hidden') {
      weatherPanel.classList.add('collapsed');
    }
    updatePanelVisibility();
      




    const io = new IntersectionObserver((entries) => { entries.forEach((e) => { if (e.isIntersecting) { initVisor(e.target); io.unobserve(e.target); } }); }, { rootMargin: '200px' });
  document.querySelectorAll('[data-sde-visor]').forEach((el) => io.observe(el));



    // Marker interactivo en el gráfico de elevación
    const elevationCanvas = document.getElementById('elevation-chart');
    let elevationMarker = null;
    
    if (false) {
      const showElevationMarker = (e) => {
        const rect = elevationCanvas.getBoundingClientRect();

        const x = e.clientX - rect.left;
        const ratio = x / rect.width;
        const idx = Math.round(ratio * (coords.length - 1));
        if (idx >= 0 && idx < coords.length) {
          const point = coords[idx];
          if (elevationMarker) map.removeLayer(elevationMarker);
          elevationMarker = L.circleMarker([point.lat, point.lng], {
            radius: 8,
            fillColor: '#fbbf24',
            color: '#fff',
            weight: 2,
            fillOpacity: 0.9
          }).addTo(map).bindPopup(`<strong>Punto ${idx}</strong><br>Alt: ${Math.round(point.ele)}m`).openPopup();
        }
      };
      
      const hideElevationMarker = () => {
        if (elevationMarker) {
          map.removeLayer(elevationMarker);
          elevationMarker = null;
        }
      };
      
      elevationCanvas.addEventListener('mousemove', showElevationMarker);
      elevationCanvas.addEventListener('touchmove', (e) => { e.preventDefault(); showElevationMarker(e.touches[0]); });
      elevationCanvas.addEventListener('mouseleave', hideElevationMarker);
      elevationCanvas.addEventListener('touchend', hideElevationMarker);
    }




    // ========== FEATURE 7: EQUIPAJE CONTEXTUAL ==========
    let equipmentData = null;
    let equipmentChecked = JSON.parse(localStorage.getItem('sde-equipment-checked') || '{}');

    const loadEquipmentData = async () => {
      if (equipmentData) return equipmentData;
      try {
        const res = await fetch('/equipment.json');
        equipmentData = await res.json();
        return equipmentData;
      } catch (e) { console.warn('Equipment JSON no cargado:', e); return null; }
    };

    const evaluateCondition = (item, ctx) => {
      if (item.always) return true;
      if (!item.condition) return true;
      const { type, op, value } = item.condition;
      const actual = ctx[type];
      if (actual === undefined) return false;
      switch (op) {
        case '>': return actual > value;
        case '<': return actual < value;
        case '>=': return actual >= value;
        case '<=': return actual <= value;
        case '==': return actual === value;
        case '!=': return actual !== value;
        default: return false;
      }
    };

    const buildEquipmentContext = () => {
      const ctx = {
        temp_min: 20,
        temp_max: 30,
        rain_probability: 20,
        uv_index: 5,
        duration_days: 3,
        lodging_density: 10,
        food_density: 10,
        water_density: 10,
        remote_zone: false
      };

      // Clima de la ruta
      if (window.lastRouteWeather && window.lastRouteWeather.segments && window.lastRouteWeather.segments.length > 0) {
        const segs = window.lastRouteWeather.segments;
        const temps = segs.map(s => s.temp_min || s.temp).filter(t => t !== undefined);
        const rains = segs.map(s => s.rain_probability || 0);
        const uvs = segs.map(s => s.uv_index || 5);
        if (temps.length) ctx.temp_min = Math.round(Math.min(...temps));
        if (temps.length) ctx.temp_max = Math.round(Math.max(...temps));
        if (rains.length) ctx.rain_probability = Math.round(rains.reduce((a,b) => a+b, 0) / rains.length);
        if (uvs.length) ctx.uv_index = Math.round(uvs.reduce((a,b) => a+b, 0) / uvs.length);
      }

      // Duración
      if (typeof window.etapas !== 'undefined' && Array.isArray(window.etapas) && window.etapas.length > 0) {
        ctx.duration_days = window.etapas.length;
      }

      // Densidades de POIs
      if (window.routePOIs && window.routePOIs.length > 0) {
        const total = window.routePOIs.length;
        const water = window.routePOIs.filter(p => (window.CATEGORY_MAP[p.c] || p.c) === 'water').length;
        const food = window.routePOIs.filter(p => (window.CATEGORY_MAP[p.c] || p.c) === 'food').length;
        const lodging = window.routePOIs.filter(p => ['hotel','hostel','guest_house','camp_site','wilderness_hut'].includes(window.CATEGORY_MAP[p.c] || p.c)).length;
        ctx.water_density = Math.round((water / total) * 100);
        ctx.food_density = Math.round((food / total) * 100);
        ctx.lodging_density = Math.round((lodging / total) * 100);
      }

      // Zona remota: si hay tramos > 50km sin POIs de agua/comida
      if (window.routePOIs && window.routePOIs.length > 0 && window.routeCoords && window.routeCoords.length > 1) {
        let maxGap = 0;
        for (let i = 0; i < window.routePOIs.length - 1; i++) {
          const d = window.haversine(window.routePOIs[i], window.routePOIs[i+1]);
          if (d > maxGap) maxGap = d;
        }
        ctx.remote_zone = maxGap > 50;
      }

      return ctx;
    };

    const renderEquipmentList = (ctx) => {
      const list = document.getElementById('equipment-list');
      const summary = document.getElementById('equipment-summary');
      const contextEl = document.getElementById('equipment-context');
      if (!list || !equipmentData) return;

      let totalItems = 0, checkedItems = 0;
      let html = '';

      equipmentData.categories.forEach(cat => {
        const visibleItems = cat.items.filter(item => evaluateCondition(item, ctx));
        if (visibleItems.length === 0) return;

        let catChecked = 0;
        let itemsHtml = '';
        visibleItems.forEach(item => {
          totalItems++;
          const isChecked = equipmentChecked[item.id] !== false;
          if (isChecked) { checkedItems++; catChecked++; }
          const condText = item.condition ? ` (cond: ${item.condition.type} ${item.condition.op} ${item.condition.value})` : '';
          itemsHtml += `
            <label class="flex items-start gap-2 cursor-pointer py-1">
              <input type="checkbox" data-item-id="${item.id}" class="equipment-cb accent-emerald-400 w-3 h-3 mt-0.5" ${isChecked ? 'checked' : ''}>
              <span class="font-mono text-emerald-100/90 text-[11px] flex-1">${item.name}${condText ? `<span class="text-emerald-400/50 text-[9px] block">${condText.trim()}</span>` : ''}</span>
            </label>`;
        });

        html += `
          <div class="equipment-category">
            <div class="flex items-center justify-between mb-1">
              <span class="font-mono text-emerald-300 text-xs uppercase tracking-wider">${cat.icon} ${cat.name}</span>
              <span class="font-mono text-emerald-400/60 text-[10px]">${catChecked}/${visibleItems.length}</span>
            </div>
            <div class="space-y-0.5 pl-2 border-l-2 border-emerald-400/20">${itemsHtml}</div>
          </div>`;
      });

      list.innerHTML = html;
      summary.textContent = `${checkedItems}/${totalItems} items seleccionados`;
      contextEl.innerHTML = `🌡️ ${ctx.temp_min}-${ctx.temp_max}°C | 🌧️ ${ctx.rain_probability}% lluvia | ☀️ UV ${ctx.uv_index} | 📅 ${ctx.duration_days} días | ${ctx.remote_zone ? '🏜️ Zona remota' : '🏘️ Zona urbana'}`;

      // Bind checkboxes
      list.querySelectorAll('.equipment-cb').forEach(cb => {
        cb.addEventListener('change', () => {
          equipmentChecked[cb.dataset.itemId] = cb.checked;
          localStorage.setItem('sde-equipment-checked', JSON.stringify(equipmentChecked));
          renderEquipmentList(ctx);
        });
      });
    };

  window.openEquipmentDrawer = async () => {
      const drawer = document.getElementById('equipment-drawer');
      if (!drawer) return;
      await loadEquipmentData();
      const ctx = buildEquipmentContext();
      renderEquipmentList(ctx);
      drawer.classList.remove('hidden');
      document.body.classList.add('drawer-open');
    };

    const closeEquipmentDrawer = () => {
      const drawer = document.getElementById('equipment-drawer');
      if (!drawer) return;
      drawer.classList.add('hidden');
      document.body.classList.remove('drawer-open');
    };

    // Handlers
//     (function() {
      const pillEquip = document.getElementById('pill-equipaje');
      const drawer = document.getElementById('equipment-drawer');
      const backdrop = document.getElementById('equipment-drawer-backdrop');
      const closeBtn = document.getElementById('close-equipment-drawer');
      const printBtn = document.getElementById('equipment-print');
      const resetBtn = document.getElementById('equipment-reset');

      if (pillEquip) pillEquip.addEventListener('click', openEquipmentDrawer);
      if (backdrop) backdrop.addEventListener('click', closeEquipmentDrawer);
      if (closeBtn) closeBtn.addEventListener('click', closeEquipmentDrawer);

      if (printBtn) printBtn.addEventListener('click', () => {
        const drawer = document.getElementById('equipment-drawer');
        const original = drawer.className;
        drawer.className = 'fixed inset-0 z-50 bg-[#022c22] text-emerald-100 p-8 overflow-y-auto';
        window.print();
        drawer.className = original;
      });

      if (resetBtn) resetBtn.addEventListener('click', () => {
        if (confirm('¿Resetear todo el equipaje?')) {
          equipmentChecked = {};
          localStorage.removeItem('sde-equipment-checked');
          const ctx = buildEquipmentContext();
          renderEquipmentList(ctx);
        }
      });

      // Escape para cerrar
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && drawer && !drawer.classList.contains('hidden')) {
          closeEquipmentDrawer();
        }
      });
//     })();

    // ========== FEATURE 5: MEJOR ÉPOCA PARA VIAJAR ==========
    let climateChartInstance = null;

    const fetchHistoricalClimate = async (lat, lon) => {
      const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=2020-01-01&end_date=2024-12-31&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    };

    const calculateMonthlyAverages = (data) => {
      const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      const monthly = months.map(() => ({ temp: [], rain: [] }));
      
      data.daily.time.forEach((date, i) => {
        const month = new Date(date).getMonth();
        const avgTemp = (data.daily.temperature_2m_max[i] + data.daily.temperature_2m_min[i]) / 2;
        monthly[month].temp.push(avgTemp);
        monthly[month].rain.push(data.daily.precipitation_sum[i] || 0);
      });
      
      return months.map((name, i) => ({
        name,
        tempAvg: monthly[i].temp.length > 0 ? monthly[i].temp.reduce((a, b) => a + b, 0) / monthly[i].temp.length : 0,
        rainTotal: monthly[i].rain.length > 0 ? monthly[i].rain.reduce((a, b) => a + b, 0) / monthly[i].rain.length : 0
      }));
    };

    const calculateComfortIndex = (tempAvg, rainTotal) => {
      // Temperatura ideal: 15-25°C (óptimo 20°C), lluvia <50mm/mes
      const tempPenalty = Math.abs(tempAvg - 20) * 3;
      const rainPenalty = rainTotal * 0.4;
      return Math.max(0, Math.min(100, 100 - tempPenalty - rainPenalty));
    };

    const getBestMonths = (monthlyData) => {
      const scored = monthlyData.map(m => ({ ...m, comfort: calculateComfortIndex(m.tempAvg, m.rainTotal) }));
      scored.sort((a, b) => b.comfort - a.comfort);
      return scored.slice(0, 3);
    };

    const renderClimateChart = (monthlyData) => {
      const ctx = document.getElementById('climate-chart').getContext('2d');
      
      if (climateChartInstance) {
        climateChartInstance.destroy();
      }

      const bestMonths = getBestMonths(monthlyData);
      const bestMonthNames = bestMonths.map(m => m.name);

      climateChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: monthlyData.map(m => m.name),
          datasets: [
            {
              label: 'Temperatura (°C)',
              type: 'line',
              data: monthlyData.map(m => m.tempAvg.toFixed(1)),
              borderColor: '#f59e0b',
              backgroundColor: '#f59e0b',
              yAxisID: 'y',
              tension: 0.4,
              pointRadius: 4,
              pointBackgroundColor: monthlyData.map(m => bestMonthNames.includes(m.name) ? '#10b981' : '#f59e0b'),
              pointBorderColor: monthlyData.map(m => bestMonthNames.includes(m.name) ? '#10b981' : '#f59e0b'),
              pointBorderWidth: 2
            },
            {
              label: 'Precipitación (mm)',
              type: 'bar',
              data: monthlyData.map(m => m.rainTotal.toFixed(0)),
              backgroundColor: monthlyData.map(m => bestMonthNames.includes(m.name) ? 'rgba(16, 185, 129, 0.6)' : 'rgba(59, 130, 246, 0.6)'),
              borderColor: monthlyData.map(m => bestMonthNames.includes(m.name) ? '#10b981' : '#3b82f6'),
              borderWidth: 1,
              yAxisID: 'y1'
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: {
              labels: { color: '#6ee7b7', font: { family: 'ui-monospace, monospace', size: 11 } }
            },
            tooltip: {
              backgroundColor: 'rgba(2, 44, 34, 0.95)',
              titleColor: '#6ee7b7',
              bodyColor: '#d1fae5',
              borderColor: '#34d399',
              borderWidth: 1,
              callbacks: {
                afterBody: (context) => {
                  const idx = context[0].dataIndex;
                  const comfort = calculateComfortIndex(monthlyData[idx].tempAvg, monthlyData[idx].rainTotal);
                  return `Confort: ${comfort.toFixed(0)}%`;
                }
              }
            }
          },
          scales: {
            x: {
              ticks: { color: '#6ee7b7', font: { family: 'ui-monospace, monospace', size: 10 } },
              grid: { color: 'rgba(52, 211, 153, 0.1)' }
            },
            y: {
              type: 'linear',
              position: 'left',
              title: { display: true, text: '°C', color: '#f59e0b', font: { family: 'ui-monospace, monospace', size: 11 } },
              ticks: { color: '#f59e0b', font: { family: 'ui-monospace, monospace', size: 10 } },
              grid: { color: 'rgba(245, 158, 11, 0.1)' }
            },
            y1: {
              type: 'linear',
              position: 'right',
              title: { display: true, text: 'mm', color: '#3b82f6', font: { family: 'ui-monospace, monospace', size: 11 } },
              ticks: { color: '#3b82f6', font: { family: 'ui-monospace, monospace', size: 10 } },
              grid: { drawOnChartArea: false }
            }
          }
        }
      });
    };

    const showClimateRecommendation = (monthlyData) => {
      const best = getBestMonths(monthlyData);
      const recEl = document.getElementById('climate-recommendation');
      if (!recEl) return;
      
      const monthsText = best.map(m => `${m.name} (${m.tempAvg.toFixed(1)}°C, ${m.rainTotal.toFixed(0)}mm)`).join(', ');
      recEl.innerHTML = `
        <div class="font-mono text-emerald-300 text-xs uppercase tracking-wider mb-2">🏆 Mejores meses para viajar</div>
        <div class="font-mono text-emerald-100 text-sm">${monthsText}</div>
        <div class="font-mono text-emerald-400/60 text-[10px] mt-2">Basado en temperatura ideal (15-25°C) y mínima precipitación</div>
      `;
      recEl.classList.remove('hidden');
    };

    window.openClimateDrawer = async () => {
      const drawer = document.getElementById('climate-drawer');
      const loading = document.getElementById('climate-loading');
      const errorEl = document.getElementById('climate-error');
      const recEl = document.getElementById('climate-recommendation');
      
      if (!drawer) return;
      
      drawer.classList.remove('hidden');
      document.body.classList.add('drawer-open');
      
      if (!window.routeCoords || window.routeCoords.length === 0) {
        if (errorEl) {
          errorEl.textContent = '⚠️ Calculá una ruta primero para ver el clima histórico';
          errorEl.classList.remove('hidden');
        }
        if (loading) loading.classList.add('hidden');
        return;
      }
      
      if (loading) loading.classList.remove('hidden');
      if (errorEl) errorEl.classList.add('hidden');
      if (recEl) recEl.classList.add('hidden');
      
      try {
        // Calcular punto medio de la ruta
        const lats = window.routeCoords.map(c => c.lat);
        const lngs = window.routeCoords.map(c => c.lng);
        // Centroide geográfico ponderado por distancia entre puntos
        let totalDist = 0; const weights = [];
        for (let j = 0; j < window.routeCoords.length - 1; j++) { const p1 = window.routeCoords[j]; const p2 = window.routeCoords[j + 1]; const dist = window.haversine ? window.haversine(p1, p2) : 1; weights.push(dist); totalDist += dist; }
        let midLat = 0, midLng = 0;
        for (let j = 0; j < window.routeCoords.length - 1; j++) { const weight = weights[j] / totalDist; midLat += window.routeCoords[j].lat * weight; midLng += window.routeCoords[j].lng * weight; }
        const cacheKey = `climate-${midLat.toFixed(2)}-${midLng.toFixed(2)}`;
        const cached = localStorage.getItem(cacheKey);
        const data = cached ? JSON.parse(cached) : await fetchHistoricalClimate(midLat, midLng);
        if (!cached) localStorage.setItem(cacheKey, JSON.stringify(data));
        const monthlyData = calculateMonthlyAverages(data);
        
        renderClimateChart(monthlyData);
        showClimateRecommendation(monthlyData);
        
        if (loading) loading.classList.add('hidden');
      } catch (e) {
        console.error('Error fetching climate data:', e);
        if (errorEl) {
          errorEl.textContent = `❌ Error al cargar datos climáticos: ${e.message}`;
          errorEl.classList.remove('hidden');
        }
        if (loading) loading.classList.add('hidden');
      }
    };

    const closeClimateDrawer = () => {
      const drawer = document.getElementById('climate-drawer');
      if (!drawer) return;
      drawer.classList.add('hidden');
      document.body.classList.remove('drawer-open');
    };

    // Handler para exportar clima a PDF
    const climatePrintBtn = document.getElementById('climate-print');
    if (climatePrintBtn) {
      climatePrintBtn.addEventListener('click', () => {
        const drawer = document.getElementById('climate-drawer');
        const original = drawer.className;
        drawer.className = 'fixed inset-0 z-50 bg-[#022c22] text-emerald-100 p-8 overflow-y-auto';
        window.print();
        drawer.className = original;
      });
    }

    // Handlers para climate drawer
    (function() {
      const backdrop = document.getElementById('climate-drawer-backdrop');
      const closeBtn = document.getElementById('close-climate-drawer');
      
      if (backdrop) backdrop.addEventListener('click', closeClimateDrawer);
      if (closeBtn) closeBtn.addEventListener('click', closeClimateDrawer);
      
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          const drawer = document.getElementById('climate-drawer');
          if (drawer && !drawer.classList.contains('hidden')) {
            closeClimateDrawer();
          }
        }
      });
    })();
    window.printClimateChart = () => {
      const chart = window.climateChartInstance || (typeof Chart !== 'undefined' ? Chart.getChart('climate-chart') : null);
      const imgSrc = chart ? chart.toBase64Image('image/png', 1) : '';
      const recText = (document.getElementById('climate-recommendation') || {}).innerText || '';

      const style = document.createElement('style');
      style.id = 'climate-print-style';
      style.textContent = '@media print { body * { visibility: hidden !important } #climate-print-area, #climate-print-area * { visibility: visible !important } #climate-print-area { position: absolute !important; top: 0; left: 0; width: 100%; padding: 24px; background: #fff; color: #022c22 } }';
      document.head.appendChild(style);

      const area = document.createElement('div');
      area.id = 'climate-print-area';
      area.innerHTML = '<h2 style="font-family:monospace;color:#022c22;margin:0 0 8px">📅 Mejor época para viajar</h2>'
        + '<p style="font-family:monospace;font-size:13px;color:#047857;margin:0 0 16px;white-space:pre-line">' + recText + '</p>'
        + (imgSrc ? '<img src="' + imgSrc + '" style="width:100%;max-width:600px" />' : '');
      document.body.appendChild(area);

      setTimeout(() => {
        window.print();
        setTimeout(() => {
          document.body.removeChild(area);
          const s = document.getElementById('climate-print-style');
          if (s) document.head.removeChild(s);
        }, 500);
      }, 100);
    };


    // ========== FEATURE 6: ALERTAS DE VISADO/FRONTERAS ==========
    let visaData = null;

    const loadVisaData = async () => {
      if (visaData) return visaData;
      const res = await fetch(`${import.meta.env.BASE_URL}data/visa-requirements.json`);
      if (!res.ok) throw new Error('No se pudo cargar datos de visados');
      visaData = await res.json();
      return visaData;
    };

    const detectCountries = async (routeCoords) => {
      const countryData = new Map();
      let prevCountry = null;
      let lastCity = null;
      const step = Math.max(1, Math.ceil(routeCoords.length / 25));
      const indices = [];
      for (let i = 0; i < routeCoords.length; i += step) indices.push(i);
      if (indices[indices.length - 1] !== routeCoords.length - 1) indices.push(routeCoords.length - 1);
      const total = indices.length;
      const loadingEl = document.getElementById('visa-loading');
      let count = 0;
      for (const i of indices) {
        const coord = routeCoords[i];
        count++;
        if (loadingEl) loadingEl.textContent = `Detectando países en la ruta... (${count}/${total})`;
        try {
          const controller = new AbortController();
          const t = setTimeout(() => controller.abort(), 4000);
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${coord.lat}&lon=${coord.lng}&format=json`, { signal: controller.signal });
          clearTimeout(t);
          if (res.ok) {
            const data = await res.json();
            const country = data.address?.country_code?.toUpperCase();
            const city = data.address?.city || data.address?.town || data.address?.village || data.address?.state || 'Frontera';
            lastCity = city;
            if (country && country !== prevCountry) {
              if (prevCountry && countryData.has(prevCountry)) countryData.get(prevCountry).exitCity = city;
              if (!countryData.has(country)) countryData.set(country, { code: country, entryCity: city, exitCity: null, coords: [] });
              prevCountry = country;
            }
            if (countryData.has(country)) countryData.get(country).coords.push(coord);
          }
          await new Promise(r => setTimeout(r, 1100));
        } catch (e) { console.error('Error:', e); }
      }
      const result = [];
      let lastCode = null;
      for (const [code] of countryData) { lastCode = code; }
      if (lastCode && !countryData.get(lastCode).exitCity) countryData.get(lastCode).exitCity = lastCity;
      for (const [code, data] of countryData) {
        let km = 0;
        for (let k = 0; k < data.coords.length - 1; k++) km += window.haversine(data.coords[k], data.coords[k + 1]);
        result.push({ code, entryCity: data.entryCity, exitCity: data.exitCity || data.entryCity, km: Math.round(km) });
      }
      return result;
    };

    const getVisaStatus = (country) => {
      if (country.visa_free_days > 0 && !country.visa_on_arrival) return { icon: '✅', color: 'text-emerald-400', label: 'Sin visado' };
      if (country.visa_on_arrival && country.cost_usd === 0) return { icon: '✅', color: 'text-emerald-400', label: 'Visa on arrival (gratis)' };
      if (country.visa_on_arrival && country.cost_usd > 0) return { icon: '⚠️', color: 'text-amber-400', label: `Visa on arrival ($${country.cost_usd})` };
      if (country.requirements.some(r => r.toLowerCase().includes('evisa'))) return { icon: '⚠️', color: 'text-amber-400', label: 'eVisa requerido' };
      return { icon: '❌', color: 'text-red-400', label: 'Visa obligatorio' };
    };

    const renderVisaList = (countryData, visaData) => {
      const listEl = document.getElementById('visa-list');
      if (!listEl) return;
      const countries = visaData.countries.filter(c => countryData.some(d => d.code === c.code));
      if (countries.length === 0) {
        listEl.innerHTML = '<div class="font-mono text-emerald-400/60 text-xs">No se encontraron datos de visados para los países detectados.</div>';
        return;
      }
      listEl.innerHTML = countries.map(country => {
        const status = getVisaStatus(country);
        const data = countryData.find(d => d.code === country.code);
        const km = data?.km || 0;
        const days = Math.ceil(km / 80);
        const entryCity = data?.entryCity || 'Frontera';
        const exitCity = data?.exitCity || entryCity;
        const overstay = country.visa_free_days > 0 && days > country.visa_free_days;
        const stayLabel = status.label === 'Sin visado' ? 'sin visado' : 'de visa';
        let html = `<div class="p-3 bg-emerald-950/40 rounded border border-emerald-400/20">`;
        html += `<div class="flex items-center justify-between mb-2">`;
        html += `<span class="font-mono text-emerald-300 text-sm font-bold">${country.name}</span>`;
        html += `<span class="font-mono ${status.color} text-xs">${status.icon} ${status.label}</span>`;
        html += `</div>`;
        html += `<div class="font-mono text-emerald-400/70 text-[10px] mb-1">📍 ${entryCity} | ${exitCity}  📏 ${km} km | ⏱️ ~${days} días</div>`;
        if (country.visa_free_days > 0) {
          html += `<div class="font-mono text-emerald-400/70 text-[10px] mb-2">⏱️ ${country.visa_free_days} días ${stayLabel}</div>`;
        }
        if (overstay) {
          html += `<div class="font-mono text-amber-400 text-[10px] mb-2 p-1 bg-amber-950/40 rounded border border-amber-400/30">⚠️ Duración estimada (${days} días) supera el permiso de ${country.visa_free_days} días ${stayLabel}. Consultá requisitos de extensión.</div>`;
        }
        html += `<div class="font-mono text-emerald-400/60 text-[10px] mb-2"><strong>Requisitos:</strong> ${country.requirements.join(', ')}</div>`;
        html += `<a href="${country.official_source}" target="_blank" rel="noopener" class="font-mono text-emerald-400 text-[10px] hover:text-emerald-300 underline">🔗 Fuente oficial</a>`;
        html += `</div>`;
        return html;
      }).join('');
    };

    window.openVisaDrawer = async () => {
      const drawer = document.getElementById('visa-drawer');
      const loading = document.getElementById('visa-loading');
      const errorEl = document.getElementById('visa-error');
      const listEl = document.getElementById('visa-list');
      
      if (!drawer) return;
      
      drawer.classList.remove('hidden');
      document.body.classList.add('drawer-open');
      
      if (!window.routeCoords || window.routeCoords.length === 0) {
        if (errorEl) {
          errorEl.textContent = '⚠️ Calculá una ruta primero para detectar países';
          errorEl.classList.remove('hidden');
        }
        if (loading) loading.classList.add('hidden');
        return;
      }
      
      if (loading) loading.classList.remove('hidden');
      if (errorEl) errorEl.classList.add('hidden');
      if (listEl) listEl.innerHTML = '';
      
      try {
        const data = await loadVisaData();
        const countryCodes = await detectCountries(window.routeCoords);
        
        if (countryCodes.length === 0) {
          if (errorEl) {
            errorEl.textContent = '⚠️ No se pudieron detectar países en la ruta';
            errorEl.classList.remove('hidden');
          }
        } else {
          renderVisaList(countryCodes, data);
        }
        
        if (loading) loading.classList.add('hidden');
      } catch (e) {
        console.error('Error cargando visados:', e);
        if (errorEl) {
          errorEl.textContent = `❌ Error: ${e.message}`;
          errorEl.classList.remove('hidden');
        }
        if (loading) loading.classList.add('hidden');
      }
    };

    const closeVisaDrawer = () => {
      const drawer = document.getElementById('visa-drawer');
      if (!drawer) return;
      drawer.classList.add('hidden');
      document.body.classList.remove('drawer-open');
    };

    // Handlers para visa drawer
    (function() {
      const backdrop = document.getElementById('visa-drawer-backdrop');
      const closeBtn = document.getElementById('close-visa-drawer');
      
      if (backdrop) backdrop.addEventListener('click', closeVisaDrawer);
      if (closeBtn) closeBtn.addEventListener('click', closeVisaDrawer);
      
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          const drawer = document.getElementById('visa-drawer');
          if (drawer && !drawer.classList.contains('hidden')) {
            closeVisaDrawer();
          }
        }
      });
    })();

    // ========== FEATURE 8: GESTIÓN DE MIS RUTAS ==========
    const SAVED_ROUTES_KEY = 'sde-saved-routes';

    const loadSavedRoutes = () => {
      try { return JSON.parse(localStorage.getItem(SAVED_ROUTES_KEY) || '[]'); }
      catch { return []; }
    };

    const saveRoutesToStorage = (routes) => {
      localStorage.setItem(SAVED_ROUTES_KEY, JSON.stringify(routes));
    };

    window.openSaveRouteModal = () => {
      const modal = document.getElementById('save-route-modal');
      const input = document.getElementById('save-route-name');
      const errorEl = document.getElementById('save-route-error');
      if (!modal) return;

      if (!window.routeCoords || window.routeCoords.length === 0) {
        if (errorEl) { errorEl.textContent = '⚠️ Calculá una ruta primero'; errorEl.classList.remove('hidden'); }
        return;
      }

      const fromName = document.getElementById('from-input')?.value || 'Origen';
      const toName = document.getElementById('to-input')?.value || 'Destino';
      if (input) input.value = `${fromName} → ${toName}`;
      if (errorEl) errorEl.classList.add('hidden');

      modal.classList.remove('hidden');
      setTimeout(() => input?.focus(), 100);
    };

    const closeSaveRouteModal = () => {
      const modal = document.getElementById('save-route-modal');
      if (modal) modal.classList.add('hidden');
    };

    const confirmSaveRoute = () => {
      const input = document.getElementById('save-route-name');
      const errorEl = document.getElementById('save-route-error');
      const name = input?.value?.trim();

      if (!name) {
        if (errorEl) { errorEl.textContent = '⚠️ Ingresá un nombre para la ruta'; errorEl.classList.remove('hidden'); }
        return;
      }

      const fromName = document.getElementById('from-input')?.value || 'Origen';
      const toName = document.getElementById('to-input')?.value || 'Destino';
      const fromCoord = window.routeCoords?.[0];
      const toCoord = window.routeCoords?.[window.routeCoords.length - 1];
      const statsText = document.getElementById('route-stats')?.textContent || '';
      const distMatch = statsText.match(/([\d.]+)\s*km/);
      const distanciaKm = distMatch ? parseFloat(distMatch[1]) : 0;
      const etapasCount = (window.etapas && Array.isArray(window.etapas)) ? window.etapas.length : 0;
      const urlParams = window.location.search || '';

      const route = {
        id: crypto.randomUUID(),
        nombre: name,
        fecha: new Date().toISOString().split('T')[0],
        origen: { lat: fromCoord?.lat, lng: fromCoord?.lng, nombre: fromName },
        destino: { lat: toCoord?.lat, lng: toCoord?.lng, nombre: toName },
        distancia_km: distanciaKm,
        etapas: etapasCount,
        url_params: urlParams
      };

      const routes = loadSavedRoutes();
      routes.push(route);
      saveRoutesToStorage(routes);

      closeSaveRouteModal();
      renderSavedRoutes();

      const toast = document.createElement('div');
      toast.className = 'fixed bottom-4 left-1/2 -translate-x-1/2 z-[70] px-4 py-2 rounded bg-emerald-400 text-[#022c22] font-mono text-xs shadow-lg';
      toast.textContent = '✅ Ruta guardada';
      document.body.appendChild(toast);
      setTimeout(() => document.body.removeChild(toast), 2000);
    };

    const renderSavedRoutes = () => {
      const listEl = document.getElementById('saved-routes-list');
      const emptyEl = document.getElementById('saved-routes-empty');
      if (!listEl) return;

      const routes = loadSavedRoutes();

      if (routes.length === 0) {
        listEl.innerHTML = '';
        if (emptyEl) emptyEl.classList.remove('hidden');
        return;
      }

      if (emptyEl) emptyEl.classList.add('hidden');

      listEl.innerHTML = routes.map(route => {
        const fechaFmt = route.fecha ? new Date(route.fecha).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
        return `
          <div class="p-3 bg-emerald-950/40 rounded border border-emerald-400/20">
            <div class="flex items-start justify-between mb-1">
              <span class="font-mono text-emerald-300 text-sm font-bold">${route.nombre}</span>
              <button onclick="window.deleteSavedRoute('${route.id}')" class="text-red-400 hover:text-red-300 ml-2 shrink-0" title="Eliminar">🗑️</button>
            </div>
            <div class="font-mono text-emerald-400/70 text-[10px] mb-2">${fechaFmt} · ${route.distancia_km} km · ${route.etapas} etapas</div>
            <button onclick="window.loadSavedRoute('${route.id}')" class="w-full px-2 py-1 rounded bg-emerald-400/20 border border-emerald-400/30 text-emerald-300 font-mono text-[10px] uppercase hover:bg-emerald-400 hover:text-[#022c22] transition-colors">📂 Cargar ruta</button>
          </div>
        `;
      }).join('');
    };

    window.openSavedRoutesDrawer = () => {
      const drawer = document.getElementById('saved-routes-drawer');
      if (!drawer) return;
      // SOLUCIÓN: mover al body para liberarse de ancestros con transform/display:none
      if (drawer.parentElement !== document.body) {
        document.body.appendChild(drawer);
      }
      renderSavedRoutes();
      drawer.classList.remove('hidden');
      document.body.classList.add('drawer-open');
    };

    const closeSavedRoutesDrawer = () => {
      const drawer = document.getElementById('saved-routes-drawer');
      if (!drawer) return;
      drawer.classList.add('hidden');
      document.body.classList.remove('drawer-open');
    };

    window.deleteSavedRoute = (id) => {
      if (!confirm('¿Eliminar esta ruta guardada? Esta acción no se puede deshacer.')) return;
      const routes = loadSavedRoutes().filter(r => r.id !== id);
      saveRoutesToStorage(routes);
      renderSavedRoutes();
    };

    window.loadSavedRoute = (id) => {
      const route = loadSavedRoutes().find(r => r.id === id);
      if (!route) return;
      const baseUrl = window.location.pathname;
      window.location.href = baseUrl + route.url_params;
    };

    // Handlers
    (function() {
      const saveBackdrop = document.getElementById('save-route-backdrop');
      const saveCancel = document.getElementById('save-route-cancel');
      const saveConfirm = document.getElementById('save-route-confirm');
      const saveNameInput = document.getElementById('save-route-name');

      if (saveBackdrop) saveBackdrop.addEventListener('click', closeSaveRouteModal);
      if (saveCancel) saveCancel.addEventListener('click', closeSaveRouteModal);
      if (saveConfirm) saveConfirm.addEventListener('click', confirmSaveRoute);
      if (saveNameInput) saveNameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') confirmSaveRoute(); });

      const srBackdrop = document.getElementById('saved-routes-backdrop');
      const srClose = document.getElementById('close-saved-routes');
      if (srBackdrop) srBackdrop.addEventListener('click', closeSavedRoutesDrawer);
      if (srClose) srClose.addEventListener('click', closeSavedRoutesDrawer);

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          const modal = document.getElementById('save-route-modal');
          const drawer = document.getElementById('saved-routes-drawer');
          if (modal && !modal.classList.contains('hidden')) closeSaveRouteModal();
          else if (drawer && !drawer.classList.contains('hidden')) closeSavedRoutesDrawer();
        }
      });


      const btnSaveRoute = document.getElementById('btn-save-route');
      if (btnSaveRoute) {
        btnSaveRoute.addEventListener('click', (e) => {
          e.stopPropagation();
          e.preventDefault();
          window.openSaveRouteModal();

        });
      }

    // Toggle panel de elevación
    const elevationContainer = document.getElementById('elevation-chart-container');
    const chartTabBtn = document.getElementById('chart-tab-btn');
    const chartCollapseBtn = document.getElementById('chart-collapse-btn');
    const toggleElevation = () => {
      elevationContainer.classList.toggle('collapsed');
      const isCollapsed = elevationContainer.classList.contains('collapsed');
      if (chartTabBtn) chartTabBtn.querySelector('svg').style.transform = isCollapsed ? 'rotate(180deg)' : 'rotate(0deg)';
      localStorage.setItem('sde-elevation-collapsed', isCollapsed ? '1' : '0');
    };
    if (chartTabBtn) chartTabBtn.addEventListener('click', toggleElevation);
    if (chartCollapseBtn) chartCollapseBtn.addEventListener('click', toggleElevation);
    if (localStorage.getItem('sde-elevation-collapsed') === '1' && elevationContainer) {
      elevationContainer.classList.add('collapsed');
      if (chartTabBtn) chartTabBtn.querySelector('svg').style.transform = 'rotate(180deg)';
    }

    // Posicionar popovers debajo de sus botones
    document.querySelectorAll('button[popovertarget]').forEach((btn) => {
      const pop = document.getElementById(btn.getAttribute('popovertarget'));
      if (!pop) return;
      pop.addEventListener('toggle', (e) => {
        if (e.newState === 'open') {
          const r = btn.getBoundingClientRect();
          pop.style.top = (r.bottom + 8) + 'px';
          pop.style.left = r.left + 'px';
        }
      });
    });
    })();
    // ========== FIN FEATURE 8 ==========
    // ========== FIN FEATURE 6 ==========
    // ========== FIN FEATURE 5 ==========
    // ========== FIN FEATURE 7 ==========
