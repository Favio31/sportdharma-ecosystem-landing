import { createReadStream } from 'fs';
import osmium from 'osm-pbf-parser';

const parser = osmium();
let count = 0;

parser.on('data', (obj) => {
  count++;
  if (count <= 5) {
    console.log('TIPO:', obj.type);
    console.log('KEYS:', Object.keys(obj));
    console.log('OBJ:', JSON.stringify(obj).substring(0, 500));
    console.log('---');
  }
  if (count >= 100) parser.destroy();
});

parser.on('end', () => console.log('Total objetos:', count));

console.log('Leyendo PBF...');
createReadStream('laos-latest.osm.pbf').pipe(parser);
