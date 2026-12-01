$ErrorActionPreference = 'Continue'
$Root   = (Get-Location).Path
$OutDir = Join-Path $Root 'audit'
$SrcDir = Join-Path $Root 'src'
$PubDir = Join-Path $Root 'public'
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$Ignore     = @('node_modules','.git','dist','.astro','audit','.vercel','.netlify','.cache')
$ExtInteres = @('.astro','.ts','.js','.mjs','.md','.mdx','.css','.json','.yaml','.yml','.toml')
$utf8NoBom  = New-Object System.Text.UTF8Encoding($false)

function Read-Text([string]$Path) {
    try { return [System.IO.File]::ReadAllText($Path, [System.Text.Encoding]::UTF8) }
    catch { return '' }
}
function Write-Text([string]$Path, [string]$Text) {
    [System.IO.File]::WriteAllText($Path, $Text, $utf8NoBom)
}

function Get-FilesRecursively {
    param([string]$Path)
    if (-not (Test-Path $Path)) { return @() }
    Get-ChildItem -Path $Path -Recurse -File -ErrorAction SilentlyContinue |
        Where-Object {
            $rel   = $_.FullName.Substring($Root.Length).TrimStart('\','/')
            $parts = $rel -split '[\\/]'
            -not ($parts | Where-Object { $Ignore -contains $_ })
        }
}
function Get-RelPath([string]$Full) {
    $Full.Substring($Root.Length).TrimStart('\','/').Replace('\','/')
}
function Get-Frontmatter([string]$Content) {
    $m = [regex]::Match($Content, '(?s)^---\s*\r?\n(.*?)\r?\n---')
    if ($m.Success) { return $m.Groups[1].Value.Trim() } else { return '' }
}
function Get-Enlaces([string]$Content) {
    [regex]::Matches($Content, 'href=["'']([^"'']+)["'']') |
        ForEach-Object { $_.Groups[1].Value } |
        Where-Object { $_ -match '^(/|\./|\.\./)' } |
        Sort-Object -Unique
}
function Get-Imports([string]$Content) {
    [regex]::Matches($Content, 'from\s+["'']([^"'']+)["'']') |
        ForEach-Object { $_.Groups[1].Value } |
        Sort-Object -Unique
}
function Get-TextosVisibles([string]$Content) {
    [regex]::Matches($Content, '>([^<>{]{3,120})<') |
        ForEach-Object { ($_.Groups[1].Value -replace '\s+',' ').Trim() } |
        Where-Object { $_.Length -gt 3 } |
        Sort-Object -Unique |
        Select-Object -First 200
}

$files = @()
$files += Get-FilesRecursively $SrcDir
$files += Get-FilesRecursively $PubDir
$rootFiles = @('astro.config.mjs','astro.config.ts','astro.config.js',
               'tailwind.config.mjs','tailwind.config.js','tailwind.config.cjs','tailwind.config.ts',
               'package.json','README.md','LICENSE') |
    ForEach-Object { Join-Path $Root $_ } |
    Where-Object { Test-Path $_ }
$files += Get-ChildItem -Path $rootFiles -File -ErrorAction SilentlyContinue

$index = New-Object System.Collections.ArrayList
foreach ($f in $files) {
    try {
        $rel = Get-RelPath $f.FullName
        $ext = $f.Extension.ToLower()
        $item = [ordered]@{ ruta = $rel; ext = $ext; bytes = $f.Length }
        if ($ExtInteres -contains $ext) {
            $content = Read-Text $f.FullName
            $item.lineas = ($content -split "`n").Count
            if ($ext -in @('.astro','.md','.mdx')) {
                $item.frontmatter    = Get-Frontmatter $content
                $item.textosVisibles = @(Get-TextosVisibles $content)
            }
            $item.enlacesInternos = @(Get-Enlaces $content)
            $item.imports         = @(Get-Imports $content)
        }
        [void]$index.Add([pscustomobject]$item)
    } catch {
        Write-Host "  Aviso: $($f.FullName): $($_.Exception.Message)" -ForegroundColor Yellow
    }
}

$resumen = [ordered]@{
    generado      = (Get-Date).ToString('o')
    cwd           = $Root
    totalArchivos = $index.Count
    tipos         = @($index | Group-Object ext | ForEach-Object { @{ $_.Name = $_.Count } })
    archivos      = $index
}
Write-Text (Join-Path $OutDir 'resumen-proyecto.json') ($resumen | ConvertTo-Json -Depth 8)

$rutas = $index | Where-Object { $_.ext -in @('.astro','.md','.mdx') } |
    ForEach-Object { "- $($_.ruta)  ($($_.lineas) lineas)" }
Write-Text (Join-Path $OutDir 'rutas.txt') ($rutas -join "`r`n")

$sb = New-Object System.Text.StringBuilder
foreach ($f in $index | Where-Object { $_.textosVisibles -and $_.textosVisibles.Count -gt 0 }) {
    [void]$sb.AppendLine($f.ruta)
    foreach ($t in ($f.textosVisibles | Select-Object -First 30)) { [void]$sb.AppendLine("  - $t") }
    [void]$sb.AppendLine()
}
Write-Text (Join-Path $OutDir 'textos-visibles.txt') $sb.ToString()

foreach ($name in 'astro.config.mjs','astro.config.ts') {
    $p = Join-Path $Root $name
    if (Test-Path $p) { Copy-Item $p (Join-Path $OutDir $name) -Force }
}
foreach ($name in 'tailwind.config.mjs','tailwind.config.js','tailwind.config.cjs','tailwind.config.ts') {
    $p = Join-Path $Root $name
    if (Test-Path $p) { Copy-Item $p (Join-Path $OutDir "tailwind.$(Split-Path $p -Leaf)") -Force; break }
}
$pkg = Join-Path $Root 'package.json'
if (Test-Path $pkg) { Copy-Item $pkg (Join-Path $OutDir 'package.json') -Force }

try {
    $git = & git log -1 --pretty=format:"%h %ad %s" --date=short 2>$null
    Write-Text (Join-Path $OutDir 'git-info.txt') $git
} catch {
    Write-Text (Join-Path $OutDir 'git-info.txt') '(no es repo git)'
}

Write-Host "`nAuditoria completa en $OutDir  ($($index.Count) archivos indexados)" -ForegroundColor Green
Get-ChildItem $OutDir | ForEach-Object { Write-Host "   - $($_.Name)" }
