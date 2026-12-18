/**
 * poi-cache.js
 * Overpass API + IndexedDB con TTL 7 días
 * Consulta POIs de ciclismo (agua, comida, alojamiento, talleres)
 */

import { openDB } from 'idb';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];

const POI_CACHE_KEY = 'sde-poi-cache';
const POI_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

const OVERPASS_QUERY = `
[out:json][timeout:25];
(
  node["amenity"="drinking_water"]({bbox});
  node["amenity"="restaurant"]({bbox});
  node["amenity"="cafe"]({bbox});
  node["amenity"="fast_food"]({bbox});
  node["tourism"="hotel"]({bbox});
  node["tourism"="hostel"]({bbox});
  node["tourism"="camp_site"]({bbox});
  node["shop"="bicycle"]({bbox});
);
out body;
`;

// Categorías de POIs
const POI_CATEGORIES = {
  water: ['drinking_water'],
  food: ['restaurant', 'cafe', 'fast_food'],
  accommodation: ['hotel', 'hostel', 'camp_site'],
  bicycle: ['bicycle']
};

// Abrir/crear IndexedDB
async function getDB() {
  return openDB('sportdharma-poi', 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(POI_CACHE_KEY)) {
        db.createObjectStore(POI_CACHE_KEY);
      }
    }
  });
}

// Calcular bounding box de una ruta (con margen de 10km)
function getRouteBBox(coords) {
  let minLat = Infinity, maxLat = -Infinity;
  let minLng = Infinity, maxLng = -Infinity;
  
  coords.forEach(c => {
    if (c.lat < minLat) minLat = c.lat;
    if (c.lat > maxLat) maxLat = c.lat;
    if (c.lng < minLng) minLng = c.lng;
    if (c.lng > maxLng) maxLng = c.lng;
  });
  
  // Margen de ~0.1 grados (~10km)
  const margin = 0.1;
  return `${minLat - margin},${minLng - margin},${maxLat + margin},${maxLng + margin}`;
}

// Clasificar POI por categoría
function categorizePOI(poi) {
  const tags = poi.tags || {};
  for (const [category, values] of Object.entries(POI_CATEGORIES)) {
    if (values.includes(tags.amenity) || values.includes(tags.tourism) || values.includes(tags.shop)) {
      return category;
    }
  }
  return 'other';
}

// Consultar Overpass API
async function fetchOverpass(bbox) {
  const query = OVERPASS_QUERY.replace('{bbox}', bbox);
  
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`
      });
      
      if (!response.ok) continue;
      
      const data = await response.json();
      return data.elements.map(el => ({
        id: el.id,
        lat: el.lat,
        lng: el.lon,
        category: categorizePOI(el),
        name: el.tags?.name || el.tags?.amenity || el.tags?.tourism || el.tags?.shop || 'Sin nombre'
      }));
    } catch (err) {
      console.warn(`[POI] Error en ${endpoint}:`, err);
    }
  }
  
  throw new Error('Todos los endpoints de Overpass fallaron');
}

// Obtener POIs con cache
export async function getPOIs(coords) {
  const bbox = getRouteBBox(coords);
  const db = await getDB();
  
  // Intentar obtener de cache
  const cached = await db.get(POI_CACHE_KEY, bbox);
  if (cached && Date.now() - cached.timestamp < POI_TTL_MS) {
    console.log('[POI] Usando cache (válido)');
    return cached.data;
  }
  
  // Fetch a Overpass
  try {
    console.log('[POI] Consultando Overpass API...');
    const data = await fetchOverpass(bbox);
    
    // Guardar en cache
    await db.put(POI_CACHE_KEY, { data, timestamp: Date.now() }, bbox);
    console.log(`[POI] Cache actualizado: ${data.length} POIs`);
    
    return data;
  } catch (err) {
    console.error('[POI] Error al consultar Overpass:', err);
    
    // Fallback a cache viejo
    if (cached) {
      console.warn('[POI] Usando cache expirado (fallback)');
      return cached.data;
    }
    
    throw new Error('POIs no disponibles offline');
  }
}

// Calcular zonas remotas (segmentos de 10km sin servicios)
export function calculateRemoteZones(coords, pois) {
  if (!coords || coords.length < 2) return { maxRemoteKm: 0, remotePercentage: 0, remoteCoords: [], worstSegment: null };
  
  const segmentKm = 10;
  const serviceRadius = 2;
  const totalKm = coords.reduce((acc, c, i) => {
    if (i === 0) return 0;
    return acc + haversine(coords[i-1], c);
  }, 0);
  
  let maxRemoteKm = 0;
  let currentRemoteKm = 0;
  let remoteSegments = 0;
  let totalSegments = Math.ceil(totalKm / segmentKm);
  let remoteCoords = [];
  let currentRemoteCoords = [];
  let worstSegment = null;
  let worstStart = 0;
  let currentStart = 0;
  
  for (let i = 0; i < totalSegments; i++) {
    const segmentStart = (i * segmentKm) / totalKm * coords.length;
    const segmentEnd = ((i + 1) * segmentKm) / totalKm * coords.length;
    const segmentCoords = coords.slice(Math.floor(segmentStart), Math.ceil(segmentEnd));
    
    if (segmentCoords.length === 0) continue;
    
    const centerLat = segmentCoords.reduce((acc, c) => acc + c.lat, 0) / segmentCoords.length;
    const centerLng = segmentCoords.reduce((acc, c) => acc + c.lng, 0) / segmentCoords.length;
    
    const hasService = pois.some(poi => {
      const dist = haversine({ lat: centerLat, lng: centerLng }, { lat: poi.lat, lng: poi.lng });
      return dist <= serviceRadius;
    });
    
    if (!hasService) {
      currentRemoteKm += segmentKm;
      remoteSegments++;
      currentRemoteCoords.push(...segmentCoords);
      if (currentRemoteKm === segmentKm) currentStart = i;
    } else {
      if (currentRemoteKm > maxRemoteKm) {
        maxRemoteKm = currentRemoteKm;
        remoteCoords = [...currentRemoteCoords];
        worstSegment = {
          startIdx: currentStart,
          endIdx: i,
          km: currentRemoteKm,
          center: { lat: centerLat, lng: centerLng }
        };
      }
      currentRemoteKm = 0;
      currentRemoteCoords = [];
    }
  }
  
  if (currentRemoteKm > maxRemoteKm) {
    maxRemoteKm = currentRemoteKm;
    remoteCoords = currentRemoteCoords;
    worstSegment = {
      startIdx: currentStart,
      endIdx: totalSegments,
      km: currentRemoteKm,
      center: { lat: currentRemoteCoords[Math.floor(currentRemoteCoords.length/2)]?.lat || 0,
                lng: currentRemoteCoords[Math.floor(currentRemoteCoords.length/2)]?.lng || 0 }
    };
  }
  
  return {
    maxRemoteKm: Math.round(maxRemoteKm * 10) / 10,
    remotePercentage: Math.round((remoteSegments / totalSegments) * 100),
    remoteCoords,
    worstSegment
  };
}

// Fórmula de Haversine (distancia entre dos puntos en km)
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

// Contar POIs por categoría
export function countPOIsByCategory(pois) {
  const counts = { water: 0, food: 0, accommodation: 0, bicycle: 0, other: 0 };
  pois.forEach(poi => {
    counts[poi.category] = (counts[poi.category] || 0) + 1;
  });
  return counts;
}