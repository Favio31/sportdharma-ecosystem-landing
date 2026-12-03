# Extrae rutas ciclistas de OpenStreetMap y las convierte a GeoJSON
# Uso: .\extract-routes.ps1 -BBox "101.5,19.0,103.0,21.0" -Type bicycle -Output "public\data\routes"

param(
  [string]$BBox = "101.5,19.0,103.0,21.0",
  [ValidateSet("bicycle","hiking","foot")]
  [string]$Type = "bicycle",
  [string]$Output = "public\data\routes"
)

$overpassUrl = "https://overpass-api.de/api/interpreter"
$query = @"
[out:json][timeout:60];
(
  way["route"="$Type"]($BBox);
  relation["route"="$Type"]($BBox);
);
out body;
>;
out skel qt;
"@

Write-Host "Consultando Overpass API para rutas $Type en bbox $BBox..." -ForegroundColor Cyan
try {
  $response = Invoke-RestMethod -Uri $overpassUrl -Method Post -Body $query -ContentType "application/x-www-form-urlencoded" -TimeoutSec 90
  Write-Host "  Elementos recibidos: $($response.elements.Count)" -ForegroundColor Green
  
  # Procesar elementos
  $nodes = @{}
  $ways = @()
  foreach ($elem in $response.elements) {
    if ($elem.type -eq "node") {
      $nodes[$elem.id] = @{ lat = $elem.lat; lon = $elem.lon }
    } elseif ($elem.type -eq "way" -and $elem.tags.route -eq $Type) {
      $coords = $elem.nodes | ForEach-Object { @($nodes[$_].lon, $nodes[$_].lat) }
      $ways += @{
        type = "Feature"
        properties = @{
          id = "osm-$($elem.id)"
          name = $elem.tags.name ?? "Ruta $($elem.id)"
          difficulty = "medium"
          surface = "mixed"
          distance_km = 0
          ascent_m = 0
          author = "OpenStreetMap"
          license = "ODbL"
          updated = (Get-Date -Format "yyyy-MM-dd")
        }
        geometry = @{
          type = "LineString"
          coordinates = $coords
        }
      }
    }
  }
  
  if (-not (Test-Path $Output)) { New-Item -ItemType Directory -Path $Output -Force | Out-Null }
  $geojson = @{ type = "FeatureCollection"; features = $ways } | ConvertTo-Json -Depth 10
  $file = Join-Path $Output "osm-$Type.geojson"
  [IO.File]::WriteAllText($file, $geojson, (New-Object System.Text.UTF8Encoding $false))
  Write-Host ">>> Guardado: $file ($($ways.Count) rutas)" -ForegroundColor Green
} catch {
  Write-Error "Error: $_"
}