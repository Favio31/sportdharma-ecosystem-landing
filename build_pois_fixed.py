#!/usr/bin/env python3
"""Genera public/pois/9/{x}/{y}.json a partir de extractos .osm.pbf de Geofabrik.
Adaptado para osmium 4.4.0 (SimpleHandler)."""
import json, math, shutil, sys
from pathlib import Path
import osmium

Z = 9
OUT = Path("public/pois")
KEEP = ("name", "opening_hours", "phone", "website", "fee", "access")
AMENITY = {"fuel": "fuel", "drinking_water": "water", "pharmacy": "pharmacy",
           "hospital": "hospital", "bicycle_repair_station": "bike"}
FOOD_AMENITY = {"restaurant": "food", "cafe": "food", "fast_food": "food", "bar": "food", "pub": "food"}
FOOD_SHOP = {"supermarket": "food", "convenience": "food", "bakery": "food", "butcher": "food", "deli": "food"}
TOURISM = {"hotel": "hotel", "hostel": "hostel", "guest_house": "guest_house",
           "camp_site": "camping", "alpine_hut": "shelter", "wilderness_hut": "shelter"}

def category(t):
    amenity = t.get("amenity")
    if amenity in AMENITY:
        return AMENITY[amenity]
    if amenity in FOOD_AMENITY:
        return FOOD_AMENITY[amenity]
    if amenity == "shelter" and t.get("shelter_type") != "public_transport":
        return "shelter"
    shop = t.get("shop")
    if shop == "bicycle":
        return "bike"
    if shop in FOOD_SHOP:
        return FOOD_SHOP[shop]
    return TOURISM.get(t.get("tourism"))

def tile(lat, lon):
    n = 2 ** Z
    x = int((lon + 180) / 360 * n)
    y = int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
    return x, y

class POIHandler(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.pois = {}

    def node(self, n):
        self._process_node(n, f"n{n.id}")

    def way(self, w):
        if w.tags.get('area') == 'yes' or w.tags.get('building'):
            self._process_way(w, f"w{w.id}")

    def _process_node(self, o, ref):
        tags = dict(o.tags)
        cat = category(tags)
        if not cat:
            return
        pos = (o.location.lat, o.location.lon)
        extra = {k: tags[k] for k in KEEP if k in tags}
        self.pois[ref] = {"id": ref, "c": cat, "lat": round(pos[0], 6),
                          "lon": round(pos[1], 6), **extra}

    def _process_way(self, o, ref):
        tags = dict(o.tags)
        cat = category(tags)
        if not cat:
            return
        pts = [(n.lat, n.lon) for n in o.nodes]
        if not pts:
            return
        lats, lons = zip(*pts)
        pos = ((min(lats) + max(lats)) / 2, (min(lons) + max(lons)) / 2)
        extra = {k: tags[k] for k in KEEP if k in tags}
        self.pois[ref] = {"id": ref, "c": cat, "lat": round(pos[0], 6),
                          "lon": round(pos[1], 6), **extra}

def main(files):
    handler = POIHandler()
    for f in files:
        handler.apply_file(f, locations=True)
    pois = handler.pois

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
    print(f"{len(pois)} POIs en {len(tiles)} teselas")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1:])
