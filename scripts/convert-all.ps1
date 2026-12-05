<#
.SYNOPSIS
    Convert every uploaded .blend in 3dmodels/ into a web-ready .glb.

.DESCRIPTION
    Wraps scripts/convert-models.py with the per-model settings (scale, centring,
    output name) so the whole asset pipeline is one command:

        powershell -ExecutionPolicy Bypass -File scripts/convert-all.ps1

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts/convert-all.ps1 -Blender 'D:\Projects\newportfolio\tools\blender-5.3.0-windows-x64\blender.exe'
#>
param(
    [string]$Blender = ''
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

# ── locate blender ────────────────────────────────────────────────────────────
function Find-Blender {
    param([string]$Hint)

    if ($Hint) {
        if (Test-Path $Hint) { return (Resolve-Path $Hint).Path }
        throw "Blender not found at: $Hint"
    }

    $onPath = Get-Command blender -ErrorAction SilentlyContinue
    if ($onPath) { return $onPath.Source }

    $roots = @(
        "$root\tools",
        "$env:LOCALAPPDATA\Programs\Blender Foundation",
        'C:\Program Files\Blender Foundation'
    )
    foreach ($r in $roots) {
        if (-not (Test-Path $r)) { continue }
        $hit = Get-ChildItem -Path $r -Filter 'blender.exe' -Recurse -Depth 3 -ErrorAction SilentlyContinue |
            Sort-Object FullName -Descending | Select-Object -First 1
        if ($hit) { return $hit.FullName }
    }
    throw 'Blender not found. Pass -Blender <path to blender.exe>.'
}

$blenderExe = Find-Blender -Hint $Blender
Write-Output "blender: $blenderExe"

# ── the models to convert ─────────────────────────────────────────────────────
# scale 0.01 assumes Blender units of centimetres, which is what the stock
# rigged assets use; --center parks the model on the world origin.
$models = @(
    @{
        In      = '3dmodels\Human Skeleton Rigged\human-skeleton.blend'
        Out     = 'public\models\skeleton.glb'
        Scale   = 1.0
        Report  = 'public\models\skeleton.json'
        Extra   = @('--reset-pose')
    },
    @{
        In      = '3dmodels\Hands Rigged\Hands + armature.blend'
        Out     = 'public\models\hand-left.glb'
        Scale   = 0.17
        Report  = 'public\models\hand-left.json'
        Extra   = @('--only', 'Hand\.L$|Hand_Left')
    },
    @{
        In      = '3dmodels\Hands Rigged\Hands + armature.blend'
        Out     = 'public\models\hand-right.glb'
        Scale   = 0.17
        Report  = 'public\models\hand-right.json'
        Extra   = @('--only', 'Hand\.R$|Hand_Right')
    }
)

# The PC setup is optional — it only converts if the geometry file is present.
$pcCandidates = @(
    '3dmodels\pc\pc.blend',
    '3dmodels\pc.blend',
    '3dmodels\pc\PC.blend'
)
foreach ($c in $pcCandidates) {
    if (Test-Path $c) {
        $models += @{
            In      = $c
            Out     = 'public\models\pc.glb'
            Scale   = 0.01
            Report  = 'public\models\pc.json'
            Extra   = @()
        }
        break
    }
}

New-Item -ItemType Directory -Force -Path 'public\models' | Out-Null

$failed = @()
foreach ($m in $models) {
    if (-not (Test-Path $m.In)) {
        Write-Warning "skipping (not found): $($m.In)"
        continue
    }
    Write-Output ''
    Write-Output "=== $($m.In) -> $($m.Out)"
    $args = @(
        '--background',
        '--python', 'scripts\convert-models.py',
        '--',
        '--in', $m.In,
        '--out', $m.Out,
        '--scale', "$($m.Scale)",
        '--center',
        '--decimate', '0.22',
        '--report', $m.Report
    ) + $m.Extra
    & $blenderExe @args
    if ($LASTEXITCODE -ne 0) {
        $failed += $m.Out
        Write-Warning "FAILED: $($m.Out) (exit $LASTEXITCODE)"
    }
}

Write-Output ''
if ($failed.Count) {
    Write-Output "== failures: $($failed -join ', ')"
    exit 1
}
Write-Output '== all models converted'
Get-ChildItem 'public\models' -File | Select-Object Name, @{n='KB'; e = { [math]::Round($_.Length / 1KB, 1) } } |
    Format-Table -AutoSize | Out-String -Width 100
