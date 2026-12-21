# One-off: pull the article body + meta out of the old WordPress export
# into content/articles/<lang>__<slug>.html (clean HTML) and .json (meta).
param([string]$Root = (Split-Path -Parent $PSScriptRoot))

$utf8 = New-Object System.Text.UTF8Encoding $false
$slugs = @(
  '2025te-mimari-tasarim-mekan-kurgusu-malzeme-dili-ve-cagdas-mimarligin-yeni-yonelimleri',
  'iso-19650-ile-insaat-sektorunde-dijital-standartlar-donemi',
  '2025te-dunya-insaat-sektorunde-dijitallesme-ulkeler-ne-yapiyor-gelecek-nereye-gidiyor',
  '2025-bim-zorunlulugu-ve-dijital-proje-yonetiminde-yeni-donem'
)
$outDir = Join-Path $Root 'content\articles'
New-Item -ItemType Directory -Force $outDir | Out-Null

function Get-Balanced([string]$html, [int]$start) {
  # returns inner html of the <div ...> that starts at $start
  $open = $html.IndexOf('>', $start) + 1
  $depth = 1; $i = $open
  $rx = New-Object System.Text.RegularExpressions.Regex '<(/?)div\b', 'IgnoreCase'
  while ($depth -gt 0) {
    $m = $rx.Match($html, $i)
    if (-not $m.Success) { break }
    if ($m.Groups[1].Value -eq '/') { $depth-- } else { $depth++ }
    $i = $m.Index + 2
    if ($depth -eq 0) { return $html.Substring($open, $m.Index - $open) }
  }
  return ''
}

foreach ($lang in @('tr', 'en')) {
  foreach ($slug in $slugs) {
    $path = if ($lang -eq 'en') { Join-Path $Root "en\$slug\index.html" } else { Join-Path $Root "$slug\index.html" }
    if (-not (Test-Path $path)) { Write-Host "missing $path"; continue }
    $html = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)

    $title = [regex]::Match($html, '<h1[^>]*entry-title[^>]*>([\s\S]*?)</h1>').Groups[1].Value.Trim()
    $image = [regex]::Match($html, 'og:image" content="[^"]*?(wp-content/[^"]+)"').Groups[1].Value
    $date = [regex]::Match($html, 'article:published_time" content="([^"]+)"').Groups[1].Value
    $desc = [regex]::Match($html, 'name="description" content="([^"]*)"').Groups[1].Value

    $idx = $html.IndexOf('<div class="entry-content"')
    if ($idx -lt 0) { Write-Host "no body $path"; continue }
    $body = Get-Balanced $html $idx

    # clean up: drop scripts/styles, wrappers, attributes
    $body = [regex]::Replace($body, '<(script|style|noscript)[\s\S]*?</\1>', '', 'IgnoreCase')
    $body = [regex]::Replace($body, '<!--[\s\S]*?-->', '')
    $body = [regex]::Replace($body, '</?(div|span|section|figure|figcaption|font)\b[^>]*>', '', 'IgnoreCase')
    $body = [regex]::Replace($body, '<img\b[^>]*>', '', 'IgnoreCase')
    $body = [regex]::Replace($body, '<(p|h2|h3|h4|ul|ol|li|strong|em|b|i|blockquote|table|thead|tbody|tr|td|th)\b[^>]*>', '<$1>', 'IgnoreCase')
    $body = [regex]::Replace($body, '<a\b[^>]*href="(https?://[^"]+)"[^>]*>', '<a href="$1" target="_blank" rel="noopener">', 'IgnoreCase')
    $body = [regex]::Replace($body, '<a\b(?![^>]*target=)[^>]*>', '', 'IgnoreCase')
    $body = [regex]::Replace($body, '<p>\s*(&nbsp;)?\s*</p>', '')
    $body = [regex]::Replace($body, '\n\s*\n+', "`n").Trim()

    $base = Join-Path $outDir ($lang + '__' + $slug)
    [IO.File]::WriteAllText($base + '.html', $body, $utf8)
    $meta = [ordered]@{ title = [System.Net.WebUtility]::HtmlDecode($title); image = $image; date = $date; desc = [System.Net.WebUtility]::HtmlDecode($desc) }
    [IO.File]::WriteAllText($base + '.json', ($meta | ConvertTo-Json), $utf8)
    Write-Host ("ok {0} {1} ({2} chars)" -f $lang, $slug, $body.Length)
  }
}
