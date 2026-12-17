# Generates the whole static site (TR + EN) from content/site.json.
# Usage:  powershell -ExecutionPolicy Bypass -File scripts\build.ps1
# Keep this file ASCII-only: all Turkish text lives in content/*.json.
param([string]$Root = (Split-Path -Parent $PSScriptRoot))

$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding $false
function Read-Json($p) { [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8) | ConvertFrom-Json }

$site = Read-Json (Join-Path $Root 'content\site.json')
$man = Read-Json (Join-Path $Root 'assets\img\manifest.json')
$V = (Get-Date).ToString('yyyyMMddHHmm')
$C = $site.contact
$B = $site.brand
$script:written = 0

# ---------------------------------------------------------------- helpers
function Enc([string]$s) { if ($null -eq $s) { return '' }; [System.Net.WebUtility]::HtmlEncode($s) }
function Has([string]$key) { return $null -ne $man.$key }

function Img([string]$key, [string]$alt, [string]$sizes = '100vw', [switch]$Eager, [switch]$Hero, [string]$attrs = '') {
  if (-not (Has $key)) { return '' }
  $wh = $man.$key
  $w1 = 800; $w2 = 1600
  if ($Hero) { $w1 = 900; $w2 = 1920 }
  $ratioH = [int][Math]::Round(1600 * $wh[1] / $wh[0])
  $load = if ($Eager) { 'loading="eager" fetchpriority="high"' } else { 'loading="lazy"' }
  return '<img src="/assets/img/' + $key + '-' + $w1 + '.jpg" srcset="/assets/img/' + $key + '-' + $w1 + '.jpg ' + $w1 + 'w, /assets/img/' + $key + '-' + $w2 + '.jpg ' + $w2 + 'w" sizes="' + $sizes + '" width="1600" height="' + $ratioH + '" alt="' + (Enc $alt) + '" decoding="async" ' + $load + ' ' + $attrs + '>'
}
function ImgUrl([string]$key, [int]$w = 1600) { return '/assets/img/' + $key + '-' + $w + '.jpg' }

$icons = @{
  arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>'
  right = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  phone = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>'
  mail = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/></svg>'
  pin = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 7-8 12-8 12s-8-5-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>'
  insta = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.6" cy="6.4" r="1" fill="currentColor"/></svg>'
  wa = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-1 1.2-.4.2-.7.1a8.2 8.2 0 0 1-2.4-1.5 9 9 0 0 1-1.7-2.1c-.2-.3 0-.5.1-.6l.5-.6.3-.5v-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.1 1.1 0 0 0-.8.4 3.4 3.4 0 0 0-1 2.5 5.9 5.9 0 0 0 1.2 3.1 13.4 13.4 0 0 0 5.2 4.6c.7.3 1.3.5 1.7.6a4.2 4.2 0 0 0 1.9.1 3.1 3.1 0 0 0 2-1.4 2.5 2.5 0 0 0 .2-1.4c-.1-.1-.3-.2-.6-.3zM12 21.8a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4a9.8 9.8 0 1 1 8.3 4.6zm8.4-18.2A11.8 11.8 0 0 0 1.8 17.8L.1 24l6.3-1.7a11.8 11.8 0 0 0 5.6 1.4 11.8 11.8 0 0 0 8.4-20.1z"/></svg>'
}
function Btn([string]$href, [string]$label, [string]$cls = 'btn--red', [string]$extra = '') {
  return '<a class="btn ' + $cls + '" href="' + $href + '"' + $extra + '><span>' + (Enc $label) + '</span><span class="btn__ico">' + $icons.arrow + '</span></a>'
}

function Out-Page([string]$url, [string]$html) {
  $rel = $url.Trim('/')
  $dir = if ($rel) { Join-Path $Root ($rel -replace '/', '\') } else { $Root }
  New-Item -ItemType Directory -Force $dir | Out-Null
  [IO.File]::WriteAllText((Join-Path $dir 'index.html'), $html, $utf8)
  $script:written++
}

function FmtDate([string]$iso, $u) {
  if (-not $iso) { return '' }
  $d = [datetime]::Parse($iso.Substring(0, 10))
  $m = $u.months[$d.Month - 1]
  if ($u.lang -eq 'tr') { return "$($d.Day) $m $($d.Year)" } else { return "$m $($d.Day), $($d.Year)" }
}

# ---------------------------------------------------------------- data helpers
$langs = @('tr', 'en')
function U($lang) { return $site.ui.$lang }
function ProjUrl($p, $lang) { return (U $lang).paths.project + $p.slug + '/' }
function SvcUrl($s, $lang) { return (U $lang).paths.service + $s.slug.$lang + '/' }
function ArtUrl($slug, $lang) { return (U $lang).paths.article + $slug + '/' }
function CatName($p, $lang) { return $site.categories.($p.cat).$lang }

$articles = @{}
foreach ($lang in $langs) {
  $list = @()
  $i = 0
  foreach ($slug in $site.articles) {
    $base = Join-Path $Root ("content\articles\" + $lang + '__' + $slug)
    $meta = Read-Json ($base + '.json')
    $body = [IO.File]::ReadAllText($base + '.html', [Text.Encoding]::UTF8)
    $imgKey = "a-$i"
    if (-not (Has $imgKey)) { $imgKey = @('s-mimarlik', 's-yonetim', 's-cephe', 's-ic')[$i % 4] }
    $list += [pscustomobject]@{ slug = $slug; title = $meta.title; desc = $meta.desc; date = $meta.date; body = $body; img = $imgKey }
    $i++
  }
  $articles[$lang] = $list
}

# ---------------------------------------------------------------- layout
function Layout {
  param([string]$lang, [string]$url, [string]$title, [string]$desc, [string]$body, [string]$alt, [string]$og = 'hero-0', [string]$active = '')
  $u = U $lang
  $other = if ($lang -eq 'tr') { 'en' } else { 'tr' }
  $fullTitle = if ($title) { (Enc $title) + ' | ' + $B.full } else { $B.full + ' | ' + (Enc $u.brandSub) }
  if (-not $desc) { $desc = $u.metaDesc }
  $navKeys = @('projects', 'services', 'about', 'insights', 'contact')
  $nav = ($navKeys | ForEach-Object {
      $cur = if ($_ -eq $active) { ' aria-current="page"' } else { '' }
      '<a href="' + $u.paths.$_ + '"' + $cur + '>' + (Enc $u.nav.$_) + '</a>'
    }) -join ''
  $menu = (@('home') + $navKeys | ForEach-Object { '<li><a href="' + $u.paths.$_ + '"><span>' + (Enc $u.nav.$_) + '</span></a></li>' }) -join ''
  $svcLinks = ($site.services | ForEach-Object { '<li><a href="' + (SvcUrl $_ $lang) + '">' + (Enc $_.$lang.title) + '</a></li>' }) -join ''
  $pageLinks = (@('home') + $navKeys | ForEach-Object { '<li><a href="' + $u.paths.$_ + '">' + (Enc $u.nav.$_) + '</a></li>' }) -join ''
  $ogUrl = $C.siteUrl.TrimEnd('/') + $url
  $altUrl = $C.siteUrl.TrimEnd('/') + $alt
  $ogImg = 'https://kizilagac.netlify.app' + (ImgUrl $og 1600)

  return @"
<!DOCTYPE html>
<html lang="$($u.lang)">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>$fullTitle</title>
<meta name="description" content="$(Enc $desc)">
<meta name="theme-color" content="#0f0e0d">
<link rel="canonical" href="$ogUrl">
<link rel="alternate" hreflang="$($u.lang)" href="$ogUrl">
<link rel="alternate" hreflang="$((U $other).lang)" href="$altUrl">
<meta property="og:type" content="website">
<meta property="og:locale" content="$($u.locale)">
<meta property="og:site_name" content="$($B.full)">
<meta property="og:title" content="$fullTitle">
<meta property="og:description" content="$(Enc $desc)">
<meta property="og:image" content="$ogImg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/assets/site.css?v=$V">
<script>document.documentElement.classList.add('js')</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"></div>
<header class="hdr">
  <div class="wrap hdr__in">
    <a class="brand" href="$($u.paths.home)" aria-label="$($B.full)">
      <img src="/assets/img/mark.png" alt="" width="30" height="34">
      <span class="brand__txt"><span class="brand__name">$($B.name)</span><span class="brand__sub">$($B.sub)</span></span>
    </a>
    <nav class="nav" aria-label="Main">$nav</nav>
    <div class="hdr__end">
      <a class="lang" href="$alt" hreflang="$((U $other).lang)" aria-label="Language">$($u.otherLang)</a>
      $(Btn $u.paths.contact $u.ctaContact)
      <button class="burger" aria-label="Menu" aria-expanded="false"><span></span><span></span></button>
    </div>
  </div>
</header>
<div class="menu" aria-hidden="false">
  <ul class="menu__links">$menu</ul>
  <div class="menu__foot"><a href="$($C.phoneHref)">$($C.phone)</a><a href="mailto:$($C.email)">$($C.email)</a><a href="$alt">$($u.otherLang)</a></div>
</div>
<main id="main">
$body
</main>
<footer class="ftr">
  <div class="wrap">
    <div class="ftr__grid">
      <div class="ftr__about">
        <a class="brand" href="$($u.paths.home)"><img src="/assets/img/mark.png" alt="" width="30" height="34"><span class="brand__txt"><span class="brand__name">$($B.name)</span><span class="brand__sub">$($B.sub)</span></span></a>
        <p>$(Enc $u.footerText)</p>
        <div class="socials">
          <a href="$($C.instagram)" target="_blank" rel="noopener" aria-label="Instagram">$($icons.insta)</a>
          <a href="$($C.whatsapp)" target="_blank" rel="noopener" aria-label="WhatsApp">$($icons.wa)</a>
          <a href="$($C.phoneHref)" aria-label="$(Enc $u.phoneLabel)">$($icons.phone)</a>
        </div>
      </div>
      <div><h4>$(Enc $u.footerPages)</h4><ul>$pageLinks</ul></div>
      <div><h4>$(Enc $u.footerServices)</h4><ul>$svcLinks</ul></div>
      <div><h4>$(Enc $u.footerContact)</h4><ul>
        <li><a href="$($C.phoneHref)">$($C.phone)</a></li>
        <li><a href="mailto:$($C.email)">$($C.email)</a></li>
        <li><a href="$($C.instagram)" target="_blank" rel="noopener">@kizilagacinsaat</a></li>
        <li>$(Enc $u.address)</li>
      </ul></div>
    </div>
    <div class="ftr__word" aria-hidden="true">$($B.word)</div>
    <div class="ftr__bottom"><span>&copy; $((Get-Date).Year) $($B.full). $(Enc $u.rights)</span><span>$(Enc $u.brandSub)</span></div>
  </div>
</footer>
<a class="wa" href="$($C.whatsapp)" target="_blank" rel="noopener" aria-label="$(Enc $u.whatsapp)">$($icons.wa)</a>
<script src="/assets/site.js?v=$V" defer></script>
</body>
</html>
"@
}

# ---------------------------------------------------------------- shared blocks
function PHero {
  param($u, [string]$eyebrow, [string[]]$lines, [string]$lead = '', [string]$bg = '', [string]$crumbs = '', [string]$right = '', [switch]$Short)
  $cls = if ($Short) { 'phero phero--short' } else { 'phero' }
  $bgHtml = if ($bg -and (Has $bg)) { '<div class="phero__bg">' + (Img $bg '' '100vw' -Eager) + '</div>' } else { '' }
  $ln = ($lines | ForEach-Object { '<span class="ln"><span>' + (Enc $_) + '</span></span>' }) -join ''
  $leadHtml = if ($lead) { '<p class="lead intro-fade">' + (Enc $lead) + '</p>' } else { '' }
  return '<section class="' + $cls + '">' + $bgHtml + '<div class="wrap">' +
    '<div class="intro-fade crumbs">' + $crumbs + '</div>' +
    '<div class="eyebrow intro-fade" style="margin-top:18px">' + (Enc $eyebrow) + '</div>' +
    '<h1 class="display phero__title">' + $ln + '</h1>' +
    '<div class="phero__row">' + $leadHtml + $right + '</div></div></section>'
}

function CtaBlock($u) {
  return '<section class="cta"><div class="wrap">' +
    '<div class="eyebrow" data-r>' + (Enc $u.nav.contact) + '</div>' +
    '<h2 class="h2" data-r>' + (Enc $u.ctaTitle) + '</h2>' +
    '<p class="lead" data-r>' + (Enc $u.ctaText) + '</p>' +
    '<div class="cta__actions" data-r>' + (Btn $u.paths.contact $u.ctaButton) + (Btn $C.phoneHref $u.ctaCall 'btn--ghost') + '</div>' +
    '</div></section>'
}

function GroupOf([string]$ph) { return $ph.Split('-')[1] }
function GroupName([string]$g, $lang) { return $site.categories.$g.$lang }
function Groups($p) { return @($p.photos | ForEach-Object { GroupOf $_ } | Select-Object -Unique) }
function GroupPhotos($p, [string]$g) { return @($p.photos | Where-Object { (GroupOf $_) -eq $g }) }

# One photo tile: opens the lightbox, filterable by space
function PhotoTile($p, [string]$ph, $lang, [int]$i, [switch]$Wide) {
  $g = GroupOf $ph
  $key = "p-$($p.slug)-$ph"
  $wideAttr = if ($Wide) { ' data-wide' } else { '' }
  $wideCls = if ($Wide) { ' is-wide' } else { '' }
  $d = '{0:0.00}' -f (($i % 3) * 0.08)
  $sizes = if ($Wide) { '(max-width: 900px) 100vw, 66vw' } else { '(max-width: 900px) 100vw, 33vw' }
  $label = (GroupName $g $lang) + ' - ' + $p.$lang.title
  return '<button class="pcard ptile' + $wideCls + '" type="button" data-cat="' + $g + '"' + $wideAttr + ' data-lb="' + (ImgUrl $key) + '" data-r style="--d:' + $d + 's" aria-label="' + (Enc $label) + '">' +
    '<span class="pcard__img">' + (Img $key $label $sizes) + '<span class="wcard__tag">' + (Enc (GroupName $g $lang)) + '</span><span class="pcard__view">' + $icons.arrow + '</span></span></button>'
}

function ACard($a, $lang, [int]$i) {
  $u = U $lang
  $d = '{0:0.00}' -f ($i * 0.08)
  return '<a class="acard" href="' + (ArtUrl $a.slug $lang) + '" data-r style="--d:' + $d + 's">' +
    '<div class="acard__img">' + (Img $a.img $a.title '(max-width: 900px) 100vw, 33vw') + '</div>' +
    '<div class="acard__date">' + (FmtDate $a.date $u) + '</div><h3>' + (Enc $a.title) + '</h3>' +
    '<span class="link-arrow">' + (Enc $u.readMore) + $icons.right + '</span></a>'
}

function SRows($lang, [string]$exclude = '') {
  $u = U $lang
  $rows = ''
  $n = 0
  foreach ($s in $site.services) {
    $n++
    if ($s.key -eq $exclude) { continue }
    $rows += '<a class="srow" href="' + (SvcUrl $s $lang) + '" data-r>' +
      '<span class="srow__num">0' + $n + '</span><span class="srow__title">' + (Enc $s.$lang.title) + '</span>' +
      '<p>' + (Enc $s.$lang.short) + '</p><span class="srow__go">' + $icons.arrow + '</span>' +
      '<span class="srow__thumb">' + (Img "s-$($s.key)" '' '260px') + '</span></a>'
  }
  return '<div class="slist">' + $rows + '</div>'
}

# ================================================================ PAGES
foreach ($lang in $langs) {
  $u = U $lang
  $other = if ($lang -eq 'tr') { 'en' } else { 'tr' }
  $uo = U $other

  # ------------------------------------------------------------ HOME
  $slides = ''
  for ($i = 0; $i -lt $site.hero.Count; $i++) {
    $on = if ($i -eq 0) { ' is-on' } else { '' }
    if ($i -eq 0) {
      $im = Img "hero-$i" '' '100vw' -Eager -Hero
    } else {
      # later slides load after the page is idle
      $im = (Img "hero-$i" '' '100vw' -Hero) -replace ' src="', ' data-src="' -replace ' srcset="[^"]*"', ''
      $im = $im -replace 'data-src="([^"]*)-900\.jpg"', 'data-src="$1-1920.jpg"'
    }
    $slides += '<div class="hero__slide' + $on + '">' + $im + '</div>'
  }
  $barsHtml = (0..($site.hero.Count - 1) | ForEach-Object { '<button aria-label="Slide ' + ($_ + 1) + '"></button>' }) -join ''
  $marqueeItems = ''
  foreach ($r in 1..2) { foreach ($s in $site.services) { $marqueeItems += '<span class="marquee__item">' + (Enc $s.$lang.title) + '<i></i></span>' } }

  $stats = ''
  $k = 0
  foreach ($st in $u.stats) {
    $stats += '<div class="stat" data-r style="--d:' + ('{0:0.00}' -f ($k * 0.1)) + 's"><div class="stat__num"><span data-count="' + $st[0] + '">' + $st[0] + '</span><small>' + (Enc $st[1]) + '</small></div><div class="stat__label">' + (Enc $st[2]) + '</div></div>'
    $k++
  }

  $wcards = ''
  $fp = @($site.projects | Where-Object { $_.featured })[0]
  foreach ($g in (Groups $fp)) {
    $gp = GroupPhotos $fp $g
    $pick = $gp[0]
    $wcards += '<a class="wcard" href="' + (ProjUrl $fp $lang) + '#' + $g + '"><div class="wcard__img">' + (Img "p-$($fp.slug)-$pick" (GroupName $g $lang) '(max-width: 900px) 78vw, 34vw') +
      '<span class="wcard__tag">' + (Enc $fp.$lang.title) + '</span></div><div class="wcard__foot"><h3 class="wcard__title">' + (Enc (GroupName $g $lang)) + '</h3><span class="wcard__meta">' + $gp.Count + ' ' + (Enc $u.photos) + '</span></div></a>'
  }
  $workSub = '<p class="muted" style="margin:-8px 0 26px;max-width:420px">' + (Enc $fp.$lang.title) + ' &middot; ' + (Enc $fp.$lang.scope) + '</p>'

  $scards = ''
  $n = 0
  foreach ($s in $site.services) {
    $scards += '<a class="scard" href="' + (SvcUrl $s $lang) + '" style="--i:' + $n + '"><div class="scard__img">' + (Img "s-$($s.key)" $s.$lang.title '(max-width: 900px) 100vw, 50vw') + '</div>' +
      '<div class="scard__body"><span class="scard__num">0' + ($n + 1) + ' / 0' + $site.services.Count + '</span><h3 class="h3 scard__title">' + (Enc $s.$lang.title) + '</h3><p>' + (Enc $s.$lang.short) + '</p><span class="link-arrow">' + (Enc $u.discover) + $icons.right + '</span></div></a>'
    $n++
  }

  $steps = ''
  $n = 0
  foreach ($st in $u.process) {
    $n++
    $steps += '<div class="step" data-r style="--d:' + ('{0:0.00}' -f (($n - 1) * 0.1)) + 's"><div class="step__num">0' + $n + '</div><h3>' + (Enc $st[0]) + '</h3><p>' + (Enc $st[1]) + '</p></div>'
  }

  $acards = ''
  for ($i = 0; $i -lt 3; $i++) { $acards += ACard $articles[$lang][$i] $lang $i }

  $homeHtml = @"
<section class="hero">
  <div class="hero__slides">$slides</div>
  <div class="wrap hero__content">
    <div class="eyebrow hero__eyebrow intro-fade">$(Enc $u.heroEyebrow)</div>
    <h1 class="display hero__title"><span class="ln"><span>$(Enc $u.heroTitle[0])</span></span><span class="ln"><span>$(Enc $u.heroTitle[1])</span></span></h1>
    <div class="hero__bottom">
      <div class="intro-fade d2">
        <p class="lead">$(Enc $u.heroText)</p>
        <div class="hero__actions">$(Btn $u.paths.projects $u.ctaProjects)$(Btn $u.paths.contact $u.ctaContact 'btn--ghost')</div>
      </div>
      <div class="hero__meta intro-fade d2">
        <div class="hero__count"><b>01</b> <small>/ 0$($site.hero.Count)</small></div>
        <div class="hero__bars">$barsHtml</div>
      </div>
    </div>
  </div>
</section>
<div class="marquee" aria-hidden="true"><div class="marquee__track">$marqueeItems</div></div>
<section class="section section--paper">
  <div class="wrap">
    <div class="eyebrow">$(Enc $u.manifestoLabel)</div>
    <p class="manifesto__text">$(Enc $u.manifesto)</p>
    <div class="stats">$stats</div>
  </div>
</section>
<section class="work">
  <div class="work__pin">
    <div class="wrap work__intro work__intro--m">
        <div class="eyebrow">$(Enc $u.workLabel)</div>
        <h2 class="h2">$(Enc $u.workTitle)</h2>
        $workSub
        <a class="link-arrow" href="$($u.paths.projects)">$(Enc $u.allProjects)$($icons.right)</a>
      </div>
    <div class="work__track">
      <div class="work__intro">
        <div class="eyebrow">$(Enc $u.workLabel)</div>
        <h2 class="h2">$(Enc $u.workTitle)</h2>
        $workSub
        <a class="link-arrow" href="$($u.paths.projects)">$(Enc $u.allProjects)$($icons.right)</a>
      </div>
      $wcards
      <a class="work__end" href="$($u.paths.projects)"><span class="circle">$($icons.arrow)</span>$(Enc $u.allProjects)</a>
    </div>
    <div class="work__progress"><i></i></div>
  </div>
</section>
<section class="section section--ink2">
  <div class="wrap">
    <div class="section-head">
      <div><div class="eyebrow" data-r>$(Enc $u.servicesLabel)</div><h2 class="h2" data-r>$(Enc $u.servicesTitle)</h2></div>
      <p class="lead" data-r>$(Enc $u.servicesIntro)</p>
    </div>
    <div class="stack">$scards</div>
  </div>
</section>
<section class="section section--paper">
  <div class="wrap">
    <div class="section-head">
      <div><div class="eyebrow" data-r>$(Enc $u.processLabel)</div><h2 class="h2" data-r>$(Enc $u.processTitle)</h2></div>
      <p class="lead" data-r>$(Enc $u.bimText)</p>
    </div>
    <div class="process"><div class="process__line"><i></i></div>$steps</div>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="section-head">
      <div><div class="eyebrow" data-r>$(Enc $u.insightsLabel)</div><h2 class="h2" data-r>$(Enc $u.insightsTitle)</h2></div>
      <div data-r><a class="link-arrow" href="$($u.paths.insights)">$(Enc $u.allArticles)$($icons.right)</a></div>
    </div>
    <div class="agrid">$acards</div>
  </div>
</section>
$(CtaBlock $u)
"@
  Out-Page $u.paths.home (Layout -lang $lang -url $u.paths.home -title '' -desc $u.metaDesc -body $homeHtml -alt $uo.paths.home -active 'home')

  # ------------------------------------------------------------ PROJECTS
  $fp = @($site.projects | Where-Object { $_.featured })[0]
  $groups = Groups $fp
  $chipHtml = '<button class="chip is-on" aria-pressed="true" data-f="all">' + (Enc $u.all) + '<sup>' + $fp.photos.Count + '</sup></button>'
  foreach ($g in $groups) {
    $chipHtml += '<button class="chip" aria-pressed="false" data-f="' + $g + '">' + (Enc (GroupName $g $lang)) + '<sup>' + (GroupPhotos $fp $g).Count + '</sup></button>'
  }
  $grid = ''
  $i = 0
  foreach ($ph in $fp.photos) {
    if (($i % 7) -eq 0) { $grid += PhotoTile $fp $ph $lang $i -Wide } else { $grid += PhotoTile $fp $ph $lang $i }
    $i++
  }
  $metaLine = $fp.photos.Count.ToString() + ' ' + $u.photos + ' &middot; ' + $groups.Count + ' ' + $u.spaces
  $feat = '<section class="section tight-top" style="padding-top:clamp(56px,7vw,100px)"><div class="wrap"><a class="feat" href="' + (ProjUrl $fp $lang) + '" data-r="img">' +
    (Img "p-$($fp.slug)" $fp.$lang.title '100vw') +
    '<span class="feat__body"><span class="eyebrow">' + (Enc $u.featured) + '</span><span class="h2 feat__title">' + (Enc $fp.$lang.title) + '</span>' +
    '<span class="feat__meta">' + (Enc $fp.$lang.scope) + '<br>' + $metaLine + '</span>' +
    '<span class="btn btn--red"><span>' + (Enc $u.viewProject) + '</span><span class="btn__ico">' + $icons.arrow + '</span></span></span></a></div></section>'
  $crumb = '<a href="' + $u.paths.home + '">' + (Enc $u.nav.home) + '</a> / ' + (Enc $u.nav.projects)
  $body = (PHero $u $u.workLabel @($u.projectsTitle) $u.projectsIntro "p-$($fp.slug)-01-cephe" $crumb -Short) + $feat +
    '<section class="section tight-top"><div class="wrap"><div class="section-head"><div><div class="eyebrow" data-r>' + (Enc $u.byCategory) + '</div><h2 class="h2" data-r>' + (Enc $u.spacesTitle) + '</h2></div><p class="lead" data-r>' + (Enc $fp.$lang.story) + '</p></div>' +
    '<div class="filters" role="group">' + $chipHtml + '</div><div class="pgrid">' + $grid + '</div></div></section>' + (CtaBlock $u)
  Out-Page $u.paths.projects (Layout -lang $lang -url $u.paths.projects -title $u.projectsTitle -desc $u.projectsIntro -body $body -alt $uo.paths.projects -og "p-$($fp.slug)" -active 'projects')

  # ------------------------------------------------------------ PROJECT DETAIL
  foreach ($p in $site.projects) {
    $t = $p.$lang
    $pg = Groups $p
    $crumb = '<a href="' + $u.paths.home + '">' + (Enc $u.nav.home) + '</a> / <a href="' + $u.paths.projects + '">' + (Enc $u.nav.projects) + '</a> / ' + (Enc $t.title)
    $right = '<div class="intro-fade"><span class="wcard__tag" style="position:static">' + (Enc $t.type) + ' &middot; ' + $p.photos.Count + ' ' + (Enc $u.photos) + '</span></div>'
    $body = PHero $u $t.type @($t.title) $t.scope "p-$($p.slug)" $crumb $right

    $facts = ''
    foreach ($f in @(@($u.projectType, $t.type), @($u.scope, $t.scope), @($u.spacesLabel, ($pg | ForEach-Object { GroupName $_ $lang }) -join ', '))) {
      $facts += '<div class="fact" data-r><dt>' + (Enc $f[0]) + '</dt><dd>' + (Enc $f[1]) + '</dd></div>'
    }
    $jump = ''
    foreach ($g in $pg) { $jump += '<a class="chip" href="#' + $g + '" style="display:inline-flex;align-items:center">' + (Enc (GroupName $g $lang)) + '<sup>' + (GroupPhotos $p $g).Count + '</sup></a>' }

    $sections = ''
    $n = 0
    foreach ($g in $pg) {
      $n++
      $gal = ''
      foreach ($ph in (GroupPhotos $p $g)) {
        $key = "p-$($p.slug)-$ph"
        $gal += '<button data-lb="' + (ImgUrl $key) + '" data-r="img" aria-label="' + (Enc (GroupName $g $lang)) + '">' + (Img $key ((GroupName $g $lang) + ' - ' + $t.title) '(max-width: 900px) 100vw, 45vw') + '</button>'
      }
      $sections += '<div class="pgroup" id="' + $g + '"><div class="pgroup__head" data-r><span class="pgroup__num">0' + $n + '</span><h2 class="h3">' + (Enc (GroupName $g $lang)) + '</h2><span class="pcard__meta">' + (GroupPhotos $p $g).Count + ' ' + (Enc $u.photos) + '</span></div><div class="gallery">' + $gal + '</div></div>'
    }

    $body += '<section class="section"><div class="wrap">' +
      '<div class="scope"><div class="eyebrow" data-r>' + (Enc $u.featured) + '</div><p data-r>' + (Enc $t.story) + '</p></div>' +
      '<dl class="facts" style="margin:0 0 40px">' + $facts + '</dl>' +
      '<div class="filters" data-r>' + $jump + '</div>' + $sections + '</div></section>' + (CtaBlock $u)

    $url = ProjUrl $p $lang
    Out-Page $url (Layout -lang $lang -url $url -title $t.title -desc ($t.title + ' - ' + $t.scope) -body $body -alt (ProjUrl $p $other) -og "p-$($p.slug)" -active 'projects')
  }

  # ------------------------------------------------------------ SERVICES
  $bim = ''
  $n = 0
  foreach ($bm in $site.bim.$lang) {
    $n++
    $bim += '<div class="bimcard" data-r style="--d:' + ('{0:0.00}' -f (($n - 1) * 0.08)) + 's"><span>0' + $n + '</span><h3>' + (Enc $bm[0]) + '</h3><p>' + (Enc $bm[1]) + '</p></div>'
  }
  $bimSection = '<section class="section section--paper"><div class="wrap"><div class="section-head"><div><div class="eyebrow" data-r>BIM</div><h2 class="h2" data-r>' + (Enc $u.bimTitle) + '</h2></div><p class="lead" data-r>' + (Enc $u.bimText) + '</p></div><div class="bimgrid">' + $bim + '</div></div></section>'

  $crumb = '<a href="' + $u.paths.home + '">' + (Enc $u.nav.home) + '</a> / ' + (Enc $u.nav.services)
  $body = (PHero $u $u.servicesLabel @($u.servicesTitle) $u.servicesIntro 's-mimarlik' $crumb -Short) +
    '<section class="section"><div class="wrap">' + (SRows $lang) + '</div></section>' + $bimSection + (CtaBlock $u)
  Out-Page $u.paths.services (Layout -lang $lang -url $u.paths.services -title $u.nav.services -desc $u.servicesIntro -body $body -alt $uo.paths.services -og 's-mimarlik' -active 'services')

  foreach ($s in $site.services) {
    $t = $s.$lang
    $crumb = '<a href="' + $u.paths.home + '">' + (Enc $u.nav.home) + '</a> / <a href="' + $u.paths.services + '">' + (Enc $u.nav.services) + '</a> / ' + (Enc $t.title)
    $checks = ($t.list | ForEach-Object { '<li>' + (Enc $_) + '</li>' }) -join ''
    $body = (PHero $u $u.servicesLabel @($t.title) $t.short "s-$($s.key)" $crumb) +
      '<section class="section section--paper"><div class="wrap split"><div class="split__media" data-r="img">' + (Img "s-$($s.key)" $t.title '(max-width: 900px) 100vw, 50vw') + '</div>' +
      '<div><p class="prose-lg" data-r>' + (Enc $t.intro) + '</p><div class="eyebrow" style="margin-top:48px" data-r>' + (Enc $u.whatWeOffer) + '</div><ul class="checks" data-r>' + $checks + '</ul><p class="lead" data-r>' + (Enc $t.outro) + '</p><div style="margin-top:36px" data-r>' + (Btn $u.paths.contact $u.ctaContact) + '</div></div></div></section>' +
      $bimSection.Replace('section--paper', 'section--paper tight-top') +
      '<section class="section"><div class="wrap"><div class="section-head"><h2 class="h2" data-r>' + (Enc $u.otherServices) + '</h2></div>' + (SRows $lang $s.key) + '</div></section>' + (CtaBlock $u)
    $url = SvcUrl $s $lang
    Out-Page $url (Layout -lang $lang -url $url -title $t.title -desc $t.short -body $body -alt (SvcUrl $s $other) -og "s-$($s.key)" -active 'services')
  }

  # ------------------------------------------------------------ ABOUT
  $a = $site.about.$lang
  $paras = ($a.p | ForEach-Object { '<p>' + (Enc $_) + '</p>' }) -join ''
  $paras2 = ($a.p2 | ForEach-Object { '<p>' + (Enc $_) + '</p>' }) -join ''
  $vals = ''
  $n = 0
  foreach ($vv in $a.values) {
    $vals += '<div class="value" data-r style="--d:' + ('{0:0.00}' -f ($n * 0.08)) + 's"><h3>' + (Enc $vv[0]) + '</h3><p>' + (Enc $vv[1]) + '</p></div>'
    $n++
  }
  $crumb = '<a href="' + $u.paths.home + '">' + (Enc $u.nav.home) + '</a> / ' + (Enc $u.nav.about)
  $body = (PHero $u $u.aboutLabel @($a.title) '' 'about-1' $crumb) +
    '<section class="section section--paper"><div class="wrap split"><div class="about-imgs"><div class="a1" data-r="img">' + (Img 'about-1' '' '(max-width: 900px) 80vw, 40vw') + '</div><div class="a2" data-r="img" style="--d:.2s">' + (Img 'about-2' '' '(max-width: 900px) 50vw, 25vw') + '</div></div>' +
    '<div><div class="eyebrow" data-r>' + (Enc $u.aboutLabel) + '</div><p class="prose-lg" style="margin:24px 0 32px" data-r>' + (Enc $u.manifesto) + '</p><div class="stack-p muted" data-r>' + $paras + '</div></div></div>' +
    '<div class="wrap"><div class="stats">' + $stats + '</div></div></section>' +
    '<section class="section"><div class="wrap"><div class="section-head"><div><div class="eyebrow" data-r>' + (Enc $u.valuesTitle) + '</div><h2 class="h2" data-r>' + (Enc $a.title2) + '</h2></div><div class="stack-p lead" data-r>' + $paras2 + '</div></div><div class="values">' + $vals + '</div></div></section>' +
    (CtaBlock $u)
  Out-Page $u.paths.about (Layout -lang $lang -url $u.paths.about -title $u.nav.about -desc $a.p[0] -body $body -alt $uo.paths.about -og 'about-1' -active 'about')

  # ------------------------------------------------------------ INSIGHTS
  $all = ''
  for ($i = 0; $i -lt $articles[$lang].Count; $i++) { $all += ACard $articles[$lang][$i] $lang $i }
  $crumb = '<a href="' + $u.paths.home + '">' + (Enc $u.nav.home) + '</a> / ' + (Enc $u.nav.insights)
  $body = (PHero $u $u.insightsLabel @($u.insightsTitle) $u.insightsIntro '' $crumb -Short) +
    '<section class="section tight-top"><div class="wrap"><div class="agrid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">' + $all + '</div></div></section>' + (CtaBlock $u)
  Out-Page $u.paths.insights (Layout -lang $lang -url $u.paths.insights -title $u.nav.insights -desc $u.insightsIntro -body $body -alt $uo.paths.insights -active 'insights')

  for ($i = 0; $i -lt $articles[$lang].Count; $i++) {
    $art = $articles[$lang][$i]
    $crumb = '<a href="' + $u.paths.home + '">' + (Enc $u.nav.home) + '</a> / <a href="' + $u.paths.insights + '">' + (Enc $u.nav.insights) + '</a>'
    $moreA = ''
    $m = 0
    foreach ($o in $articles[$lang]) { if ($o.slug -ne $art.slug -and $m -lt 3) { $moreA += ACard $o $lang $m; $m++ } }
    $body = (PHero $u (FmtDate $art.date $u) @($art.title) '' '' $crumb -Short).Replace('phero__title', 'phero__title" style="font-size:clamp(40px,5.6vw,92px);line-height:1.02') +
      '<section class="section section--paper"><div class="wrap"><div class="article-cover" data-r="img">' + (Img $art.img $art.title '(max-width: 1100px) 100vw, 1100px') + '</div><article class="prose">' + $art.body + '</article></div></section>' +
      '<section class="section"><div class="wrap"><div class="section-head"><h2 class="h2" data-r>' + (Enc $u.insightsTitle) + '</h2></div><div class="agrid">' + $moreA + '</div></div></section>' + (CtaBlock $u)
    $url = ArtUrl $art.slug $lang
    Out-Page $url (Layout -lang $lang -url $url -title $art.title -desc $art.desc -body $body -alt (ArtUrl $art.slug $other) -og $art.img -active 'insights')
  }

  # ------------------------------------------------------------ CONTACT
  $f = $u.form
  $crumb = '<a href="' + $u.paths.home + '">' + (Enc $u.nav.home) + '</a> / ' + (Enc $u.nav.contact)
  $info = '<div class="cinfo">' +
    '<a href="' + $C.phoneHref + '" data-r><span class="ico">' + $icons.phone + '</span><span><small>' + (Enc $u.phoneLabel) + '</small><strong>' + $C.phone + '</strong></span></a>' +
    '<a href="' + $C.whatsapp + '" target="_blank" rel="noopener" data-r><span class="ico" style="background:#25d366">' + $icons.wa + '</span><span><small>WhatsApp</small><strong>' + (Enc $u.whatsapp) + '</strong></span></a>' +
    '<a href="mailto:' + $C.email + '" data-r><span class="ico">' + $icons.mail + '</span><span><small>' + (Enc $u.emailLabel) + '</small><strong>' + $C.email + '</strong></span></a>' +
    '<a href="' + $C.instagram + '" target="_blank" rel="noopener" data-r><span class="ico">' + $icons.insta + '</span><span><small>Instagram</small><strong>@kizilagacinsaat</strong></span></a>' +
    '<div data-r><span class="ico">' + $icons.pin + '</span><span><small>' + (Enc $u.addressLabel) + '</small><strong>' + (Enc $u.address) + '</strong></span></div></div>'
  $form = '<form class="form" name="contact" method="POST" action="' + $u.paths.contact + '?sent=1" data-netlify="true" netlify-honeypot="bot-field" data-r>' +
    '<input type="hidden" name="form-name" value="contact"><p class="hp"><label>Bot <input name="bot-field"></label></p>' +
    '<div class="field"><input id="f-name" name="name" required placeholder=" " autocomplete="name"><label for="f-name">' + (Enc $f.name) + '</label></div>' +
    '<div class="field"><input id="f-phone" name="phone" type="tel" placeholder=" " autocomplete="tel"><label for="f-phone">' + (Enc $f.phone) + '</label></div>' +
    '<div class="field full"><input id="f-email" name="email" type="email" required placeholder=" " autocomplete="email"><label for="f-email">' + (Enc $f.email) + '</label></div>' +
    '<div class="field full"><input id="f-subject" name="subject" placeholder=" "><label for="f-subject">' + (Enc $f.subject) + '</label></div>' +
    '<div class="field full"><textarea id="f-msg" name="message" required placeholder=" "></textarea><label for="f-msg">' + (Enc $f.message) + '</label></div>' +
    '<button class="btn btn--dark" type="submit"><span>' + (Enc $f.send) + '</span><span class="btn__ico">' + $icons.arrow + '</span></button>' +
    '<div class="form__ok" role="status">' + (Enc $f.sent) + '</div></form>'
  $body = (PHero $u $u.nav.contact @($u.contactTitle) $u.contactIntro '' $crumb -Short) +
    '<section class="section tight-top"><div class="wrap contact">' + $info + $form + '</div></section>'
  Out-Page $u.paths.contact (Layout -lang $lang -url $u.paths.contact -title $u.nav.contact -desc $u.contactIntro -body $body -alt $uo.paths.contact -active 'contact')
}

# ------------------------------------------------------------ 404
$u = U 'tr'
$body = '<section class="phero"><div class="wrap"><div class="eyebrow">404</div><h1 class="display phero__title"><span class="ln"><span>' + (Enc $u.notFound) + '</span></span></h1><div class="phero__row"><div>' + (Btn '/' $u.backHome) + ' &nbsp; ' + (Btn '/en/' 'Home (EN)' 'btn--ghost') + '</div></div></div></section>'
$html = Layout -lang 'tr' -url '/404/' -title '404' -desc $u.notFound -body $body -alt '/en/'
[IO.File]::WriteAllText((Join-Path $Root '404.html'), $html, $utf8)

Write-Host "Built $($script:written) pages + 404 (v$V)"
