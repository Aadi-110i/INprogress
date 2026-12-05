<#
.SYNOPSIS
    Downscale and re-encode the uploaded PC textures for the web.

.DESCRIPTION
    The maps in 3dmodels/pc/texutre are 4k+ and weigh up to 10 MB each. This
    resizes them to a sensible maximum and writes JPEG/PNG into public/textures
    so the site ships something light.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts/optimize-textures.ps1
#>
param(
    [string]$Source = '3dmodels\pc\texutre',
    [string]$Dest = 'public\textures'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
New-Item -ItemType Directory -Force -Path $Dest | Out-Null

Add-Type -AssemblyName System.Drawing

$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
    Where-Object { $_.MimeType -eq 'image/jpeg' }

function Save-Optimized {
    param(
        [string]$Src,
        [string]$Out,
        [int]$MaxWidth = 1024,
        [int]$MaxHeight = 1024,
        [int]$Quality = 82,
        [switch]$KeepPng
    )

    if (-not (Test-Path $Src)) {
        Write-Warning "missing: $Src"
        return
    }

    $img = [System.Drawing.Image]::FromFile((Resolve-Path $Src))
    try {
        $scale = [Math]::Min($MaxWidth / $img.Width, $MaxHeight / $img.Height)
        if ($scale -gt 1) { $scale = 1 }
        $w = [Math]::Max(1, [int][Math]::Round($img.Width * $scale))
        $h = [Math]::Max(1, [int][Math]::Round($img.Height * $scale))

        $bmp = New-Object System.Drawing.Bitmap($w, $h)
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $g.Clear([System.Drawing.Color]::White)
        $g.DrawImage($img, 0, 0, $w, $h)
        $g.Dispose()

        $enc = [System.Drawing.Imaging.Encoder]::Quality
        $params = New-Object System.Drawing.Imaging.EncoderParameters(1)
        $params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter($enc, $Quality)

        if ($KeepPng) {
            $bmp.Save((Join-Path $Dest $Out), [System.Drawing.Imaging.ImageFormat]::Png)
        } else {
            $bmp.Save((Join-Path $Dest $Out), $jpegCodec, $params)
        }
        $bmp.Dispose()

        $size = [math]::Round((Get-Item (Join-Path $Dest $Out)).Length / 1KB, 1)
        Write-Output ("{0,-38} {1}x{2} -> {3} KB" -f $Out, $w, $h, $size)
    }
    finally {
        $img.Dispose()
    }
}

# name, source file, max width, max height, keep png
$jobs = @(
    @{ Out = 'keyboard-top.jpg';      Src = 'Workplace_rapoo_keyboard_top_d_2.jpg';      W = 1400; H = 600 }
    @{ Out = 'keyboard-opacity.png';  Src = 'Workplace_rapoo_keyboard_top_opacity.jpg';  W = 1400; H = 600; Png = $true }
    @{ Out = 'keyboard-side.jpg';     Src = 'Workplace_rapoo_keyboard_side_d_2.jpg';     W = 1024; H = 1024 }
    @{ Out = 'chair-leather.jpg';     Src = 'DXSEAT_leather.jpg';                        W = 1024; H = 1024 }
    @{ Out = 'chair-diffuse.jpg';     Src = 'DXSEAT_diff.jpg';                           W = 1024; H = 1024 }
    @{ Out = 'chair-logo.jpg';        Src = 'DXSEAT_logo_diff.jpg';                      W = 512;  H = 512 }
    @{ Out = 'chair-lightning.jpg';   Src = 'DXSEAT_lightning.jpg';                     W = 512;  H = 512 }
    @{ Out = 'tower-front.jpg';       Src = 'CMSF_front.jpg';                            W = 512;  H = 512 }
    @{ Out = 'tower-back.jpg';        Src = 'CMSF_back.jpg';                             W = 512;  H = 512 }
    @{ Out = 'screen-wallpaper.jpg';  Src = '1035096.png';                               W = 1280; H = 800 }
    @{ Out = 'carbon.jpg';            Src = 'gread.jpg';                                 W = 512;  H = 512 }
    @{ Out = 'leather.jpg';           Src = 'MS_leather_b.jpg';                          W = 1024; H = 1024 }
    @{ Out = 'acer-logo.jpg';         Src = 'Workplace_acer_logo_mask.jpg';              W = 512;  H = 512 }
)

foreach ($j in $jobs) {
    Save-Optimized -Src (Join-Path $Source $j.Src) -Out $j.Out -MaxWidth $j.W -MaxHeight $j.H -KeepPng:$([bool]$j.Png)
}

Write-Output ''
Write-Output '== public/textures'
Get-ChildItem $Dest -File | Sort-Object Name |
    Select-Object Name, @{n = 'KB'; e = { [math]::Round($_.Length / 1KB, 1) } } |
    Format-Table -AutoSize | Out-String -Width 100
