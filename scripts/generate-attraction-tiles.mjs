import { createReadStream } from 'fs';
import osmium from 'osm-pbf-parser';
import fs from 'fs';
import path from 'path';

const PBF_FILE = 'laos-latest.osm.pbf';
const OUTPUT_DIR = 'public/pois';
const ZOOM = 9;
const INDEX_FILE = path.join(OUTPUT_DIR, 'index.json');

const ATTRACTION_TAGS = {
  tourism: ['attraction', 'museum', 'viewpoint', 'gallery', 'artwork', 'theme_park', 'zoo', 'aquarium', 'botanical_garden'],
  historic: ['monument', 'castle', 'ruins', 'memorial', 'archaeological_site', 'wayside_shrine', 'fort', 'palace', 'church', 'temple', 'tower', 'bridge', 'city_gate', 'battle_site']
};

function categorize(tags) {
  if (!tags) return null;
  if (tags.tourism && ATTRACTION_TAGS.tourism.includes(tags.tourism)) return 'attraction';
  if (tags.historic && ATTRACTION_TAGS.historic.includes(tags.historic)) return 'attraction';
  return null;
}

function lon2tile(lon, zoom) { return Math.floor((lon + 180) / 360 * Math.pow(2, zoom)); }
function lat2tile(lat, zoom) { return Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * Math.pow(2, zoom)); }

// Cargar index.json existente
let existingIndex = [];
if (fs.existsSync(INDEX_FILE)) {
  existingIndex = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
  console.log(`Index existente: ${existingIndex.length} teselas`);
}

const parser = osmium();
const newTiles = {};
let count = 0;
let chunkCount = 0;
let mergedCount = 0;

parser.on('data', (chunk) => {
  chunkCount++;
  for (const node of chunk) {
    const category = categorize(node.tags);
    if (!category) continue;
    
    const x = lon2tile(node.lon, ZOOM);
    const y = lat2tile(node.lat, ZOOM);
    const key = `${x}/${y}`;
    
    if (!newTiles[key]) newTiles[key] = [];
    newTiles[key].push({
      id: `n${node.id}`,
      c: category,
      lat: node.lat,
      lon: node.lon,
      name: (node.tags && node.tags.name) || '(sin nombre)'
    });
    count++;
  }
});

parser.on('end', () => {
  console.log(`Chunks procesados: ${chunkCount}`);
  console.log(`Nodos de atracciones: ${count}`);
  console.log(`Teselas nuevas con atracciones: ${Object.keys(newTiles).length}`);
  
  // Merge con teselas existentes
  const finalIndex = new Set(existingIndex);
  
  for (const [key, attractions] of Object.entries(newTiles)) {
    const [x, y] = key.split('/');
    const filePath = path.join(OUTPUT_DIR, ZOOM.toString(), x, `${y}.json`);
    
    // Leer tesela existente si existe
    let existingPois = [];
    if (fs.existsSync(filePath)) {
      existingPois = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
    
    // Merge: agregar atracciones a los POIs existentes
    const mergedPois = [...existingPois, ...attractions];
    
    // Crear directorio y escribir tesela mergeada
    const dir = path.join(OUTPUT_DIR, ZOOM.toString(), x);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(mergedPois));
    
    finalIndex.add(key);
    mergedCount++;
  }
  
  // Actualizar index.json
  fs.writeFileSync(INDEX_FILE, JSON.stringify([...finalIndex]));
  console.log(`Teselas mergeadas: ${mergedCount}`);
  console.log(`Index final: ${finalIndex.size} teselas`);
  console.log('¡Teselas generadas y mergeadas!');
});

console.log('Leyendo PBF...');
createReadStream(PBF_FILE).pipe(parser);
