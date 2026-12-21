# Builds optimized JPEGs (two widths each) into assets/img from the sources
# listed in content/site.json, plus a manifest with aspect ratios.
# Windows PowerShell 5.1 / System.Drawing. Re-runs skip finished files.
param([string]$Root = (Split-Path -Parent $PSScriptRoot), [switch]$Force)

Add-Type -AssemblyName System.Drawing
$utf8 = New-Object System.Text.UTF8Encoding $false
$site = [IO.File]::ReadAllText((Join-Path $Root 'content\site.json'), [Text.Encoding]::UTF8) | ConvertFrom-Json
$out = Join-Path $Root 'assets\img'
New-Item -ItemType Directory -Force $out | Out-Null

$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$encParams = New-Object System.Drawing.Imaging.EncoderParameters 1
$encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]76)

function Resolve-Source([string]$rel) {
  $p = Join-Path $Root ($rel -replace '/', '\')
  if (Test-Path -LiteralPath $p) { return $p }
  # WordPress kept only resized copies of some files: pick the largest one
  $dir = Split-Path $p -Parent
  $name = [IO.Path]::GetFileNameWithoutExtension($p)
  $ext = [IO.Path]::GetExtension($p)
  if (-not (Test-Path -LiteralPath $dir)) { return $null }
  $best = $null; $bestW = 0
  Get-ChildItem -LiteralPath $dir -File | ForEach-Object {
    $m = [regex]::Match($_.Name, '^' + [regex]::Escape($name) + '-(\d+)x(\d+)' + [regex]::Escape($ext) + '$', 'IgnoreCase')
    if ($m.Success -and [int]$m.Groups[1].Value -gt $bestW) { $bestW = [int]$m.Groups[1].Value; $best = $_.FullName }
  }
  return $best
}

$manifest = [ordered]@{}
$manifestPath = Join-Path $out 'manifest.json'
if ((Test-Path $manifestPath) -and -not $Force) {
  $old = [IO.File]::ReadAllText($manifestPath) | ConvertFrom-Json
  $old.PSObject.Properties | ForEach-Object { $manifest[$_.Name] = $_.Value }
}

function Save-Resized([System.Drawing.Image]$img, [int]$w, [string]$file) {
  $h = [int][Math]::Round($img.Height * $w / $img.Width)
  $bmp = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.SmoothingMode = 'HighQuality'
  $g.PixelOffsetMode = 'HighQuality'
  $g.CompositingQuality = 'HighQuality'
  $g.Clear([System.Drawing.Color]::White)
  $attr = New-Object System.Drawing.Imaging.ImageAttributes
  $attr.SetWrapMode([System.Drawing.Drawing2D.WrapMode]::TileFlipXY)
  $g.DrawImage($img, (New-Object System.Drawing.Rectangle 0, 0, $w, $h), 0, 0, $img.Width, $img.Height, [System.Drawing.GraphicsUnit]::Pixel, $attr)
  $bmp.Save($file, $jpegCodec, $encParams)
  $g.Dispose(); $bmp.Dispose()
}

function Build([string]$key, [string]$rel, [int[]]$widths) {
  if (-not $rel) { return }
  $done = $true
  foreach ($w in $widths) { if (-not (Test-Path (Join-Path $out "$key-$w.jpg"))) { $done = $false } }
  if ($done -and $manifest.Contains($key) -and -not $Force) { return }
  $src = Resolve-Source $rel
  if (-not $src) { Write-Host "MISSING $key <- $rel"; return }
  if ($done -and -not $Force) {
    # outputs exist: only record the size
    $img = [System.Drawing.Image]::FromFile($src)
    $manifest[$key] = @($img.Width, $img.Height); $img.Dispose(); return
  }
  $img = [System.Drawing.Image]::FromFile($src)
  try {
    $made = @()
    foreach ($w in $widths) {
      $tw = [Math]::Min($w, $img.Width)
      Save-Resized $img $tw (Join-Path $out "$key-$w.jpg")
      $made += $tw
    }
    $manifest[$key] = @($img.Width, $img.Height)
    Write-Host ("ok {0}  {1}x{2}" -f $key, $img.Width, $img.Height)
  } finally { $img.Dispose() }
}

$big = @(800, 1600)

for ($i = 0; $i -lt $site.hero.Count; $i++) { Build "hero-$i" $site.hero[$i] @(900, 1920) }

foreach ($p in $site.projects) {
  Build "p-$($p.slug)" $p.cover $big
  foreach ($ph in $p.photos) {
    Build "p-$($p.slug)-$ph" ($p.dir + '/' + $ph + '.jpg') $big
  }
}
foreach ($s in $site.services) { Build "s-$($s.key)" $s.img $big }
Build 'about-1' $site.about.img1 $big
Build 'about-2' $site.about.img2 $big
$ai = 0
foreach ($a in $site.articles) { Build "a-$ai" $site.articleImages.$a $big; $ai++ }

[IO.File]::WriteAllText($manifestPath, ($manifest | ConvertTo-Json -Compress), $utf8)

# Logo: cut the red tree mark out of logo.JPEG and make the cream background transparent
$logoOut = Join-Path $out 'mark.png'
if (-not (Test-Path $logoOut) -or $Force) {
  $logo = [System.Drawing.Bitmap]::FromFile((Join-Path $Root 'logo.JPEG'))
  $sx = [double]$logo.Width / 741.0
  $rect = New-Object System.Drawing.Rectangle ([int](236 * $sx)), ([int](130 * $sx)), ([int](272 * $sx)), ([int](308 * $sx))
  $crop = $logo.Clone($rect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  for ($y = 0; $y -lt $crop.Height; $y++) {
    for ($x = 0; $x -lt $crop.Width; $x++) {
      $c = $crop.GetPixel($x, $y)
      # distance from the red brand colour decides alpha (soft edges)
      $red = [Math]::Max(0, [Math]::Min(255, (($c.R - $c.G) - 14) * 2.9))
      $a = [int][Math]::Max(0, [Math]::Min(255, $red))
      $crop.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($a, 176, 58, 52))
    }
  }
  $crop.Save($logoOut, [System.Drawing.Imaging.ImageFormat]::Png)
  # favicon-size copy
  $fav = New-Object System.Drawing.Bitmap 64, 64
  $g = [System.Drawing.Graphics]::FromImage($fav)
  $g.InterpolationMode = 'HighQualityBicubic'
  $scale = [Math]::Min(64.0 / $crop.Width, 64.0 / $crop.Height)
  $fw = [int]($crop.Width * $scale); $fh = [int]($crop.Height * $scale)
  $g.DrawImage($crop, [int]((64 - $fw) / 2), [int]((64 - $fh) / 2), $fw, $fh)
  $fav.Save((Join-Path $out 'favicon.png'), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $fav.Dispose(); $crop.Dispose(); $logo.Dispose()
  Write-Host 'ok logo mark'
}
