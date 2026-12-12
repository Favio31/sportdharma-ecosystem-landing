#!/usr/bin/env python3
"""Genera public/pois/9/{x}/{y}.json - Optimizado para osmium 4.4.0"""
import json, math, shutil, sys, time
from pathlib import Path
import osmium

Z = 9
OUT = Path("public/pois")
KEEP = ("name", "opening_hours", "phone", "website", "fee", "access")
AMENITY = {"fuel": "fuel", "drinking_water": "water", "pharmacy": "pharmacy",
           "hospital": "hospital", "bicycle_repair_station": "bike"}
TOURISM = {"hotel": "hotel", "hostel": "hostel", "guest_house": "guest_house",
           "camp_site": "camping", "alpine_hut": "shelter", "wilderness_hut": "shelter"}

def get_tag(tags, key):
    """Acceso seguro a tags (evita bug de TagList.get en Windows)"""
    try:
        return tags.get(key)
    except:
        for t in tags:
            if t.k == key:
                return t.v
        return None

def category(tags):
    amenity = get_tag(tags, "amenity")
    if amenity in AMENITY:
        return AMENITY[amenity]
    if amenity == "shelter" and get_tag(tags, "shelter_type") != "public_transport":
        return "shelter"
    if get_tag(tags, "shop") == "bicycle":
        return "bike"
    return TOURISM.get(get_tag(tags, "tourism"))

def tile(lat, lon):
    n = 2 ** Z
    x = int((lon + 180) / 360 * n)
    y = int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
    return x, y

class POIHandler(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.pois = {}
        self.count = 0

    def node(self, n):
        self.count += 1
        if self.count % 50000 == 0:
            print(f"  Procesados: {self.count} nodos...", flush=True)
        
        # Verificar si tiene tags relevantes ANTES de procesar
        amenity = get_tag(n.tags, "amenity")
        shop = get_tag(n.tags, "shop")
        tourism = get_tag(n.tags, "tourism")
        
        if not (amenity or shop or tourism):
            return
        
        cat = category(n.tags)
        if not cat:
            return
        
        pos = (n.location.lat, n.location.lon)
        extra = {}
        for k in KEEP:
            v = get_tag(n.tags, k)
            if v:
                extra[k] = v
        
        ref = f"n{n.id}"
        self.pois[ref] = {"id": ref, "c": cat, "lat": round(pos[0], 6),
                          "lon": round(pos[1], 6), **extra}

    def way(self, w):
        amenity = get_tag(w.tags, "amenity")
        shop = get_tag(w.tags, "shop")
        tourism = get_tag(w.tags, "tourism")
        
        if not (amenity or shop or tourism):
            return
        
        cat = category(w.tags)
        if not cat:
            return
        
        pts = [(n.lat, n.lon) for n in w.nodes]
        if not pts:
            return
        
        lats, lons = zip(*pts)
        pos = ((min(lats) + max(lats)) / 2, (min(lons) + max(lons)) / 2)
        
        extra = {}
        for k in KEEP:
            v = get_tag(w.tags, k)
            if v:
                extra[k] = v
        
        ref = f"w{w.id}"
        self.pois[ref] = {"id": ref, "c": cat, "lat": round(pos[0], 6),
                          "lon": round(pos[1], 6), **extra}

def main(files):
    print(f"Procesando {len(files)} archivo(s)...")
    start = time.time()
    
    handler = POIHandler()
    for f in files:
        print(f"  Leyendo {f}...")
        handler.apply_file(f, locations=True)
    
    pois = handler.pois
    print(f"\nTotal: {len(pois)} POIs encontrados en {handler.count} nodos")
    
    if not pois:
        sys.exit("Sin POIs: no se sobrescribe la salida anterior")
    
    tiles = {}
    for p in pois.values():
        tiles.setdefault(tile(p["lat"], p["lon"]), []).append(p)
    
    shutil.rmtree(OUT / str(Z), ignore_errors=True)
    for (x, y), items in tiles.items():
        path = OUT / str(Z) / str(x) / f"{y}.json"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(items, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    
    index = sorted(f"{x}/{y}" for x, y in tiles)
    (OUT / "index.json").write_text(json.dumps(index), encoding="utf-8")
    
    elapsed = time.time() - start
    print(f"\n✓ {len(pois)} POIs en {len(tiles)} teselas ({elapsed:.1f}s)")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1:])
