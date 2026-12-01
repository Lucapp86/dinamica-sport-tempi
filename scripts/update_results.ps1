<#
.SYNOPSIS
    Aggiorna i dati della squadra Dinamica Sport da nuotopiemonte-uisp.it e da eventuali CSV manuali,
    calcola categorie/tempi/PB e genera il file cifrato data/team-data.enc.json per la Web App.
#>
[CmdletBinding()]
param(
    [string]$Password = $env:TEAM_PASSWORD,
    [string]$ConfigPath = "",
    [string]$ManualCsvPath = "",
    [string]$ManualCsvUrl = $env:MANUAL_CSV_URL,
    [string]$OutputPath = "",
    [string]$PlaintextTestOutput = "",
    [switch]$SkipRemote,
    [switch]$Force
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = Split-Path -Parent $scriptDir
if (-not $ConfigPath) { $ConfigPath = Join-Path $rootDir "config.team.json" }
if (-not $ManualCsvPath) { $ManualCsvPath = Join-Path (Join-Path $rootDir "data") "manual_results.csv" }
if (-not $OutputPath) { $OutputPath = Join-Path (Join-Path $rootDir "data") "team-data.enc.json" }

try {
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor [System.Net.SecurityProtocolType]::Tls12
} catch {}

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Read-Utf8File([string]$Path) {
    return [System.IO.File]::ReadAllText($Path, [System.Text.Encoding]::UTF8)
}

function Write-Utf8File([string]$Path, [string]$Content) {
    $parent = Split-Path -Parent $Path
    if ($parent -and -not (Test-Path $parent)) {
        [void](New-Item -ItemType Directory -Path $parent -Force)
    }
    [System.IO.File]::WriteAllText($Path, $Content, $Utf8NoBom)
}

function Fetch-UrlUtf8([string]$Url) {
    $wc = New-Object System.Net.WebClient
    $wc.Encoding = [System.Text.Encoding]::UTF8
    $wc.Headers.Add("User-Agent", "DinamicaSport-Tracker/1.0 (+https://nuotopiemonte-uisp.it)")
    try {
        return $wc.DownloadString($Url)
    } finally {
        $wc.Dispose()
    }
}

function Clean-HtmlText([string]$HtmlFragment) {
    if ([string]::IsNullOrWhiteSpace($HtmlFragment)) { return "" }
    $noTags = [regex]::Replace($HtmlFragment, '<[^>]+>', ' ')
    $decoded = [System.Net.WebUtility]::HtmlDecode($noTags)
    return ([regex]::Replace($decoded, '\s+', ' ')).Trim()
}

function Normalize-Key([string]$Text) {
    if ([string]::IsNullOrWhiteSpace($Text)) { return "" }
    $decomposed = $Text.Normalize([System.Text.NormalizationForm]::FormD)
    $noDiacritics = [regex]::Replace($decomposed, '\p{Mn}+', '')
    $t = $noDiacritics.ToLowerInvariant().Trim()
    $t = [regex]::Replace($t, "['\u2019`".,\-]+", " ")
    $t = [regex]::Replace($t, '\s+', ' ')
    return $t.Trim()
}

function Format-TitleCase([string]$Text) {
    if ([string]::IsNullOrWhiteSpace($Text)) { return "" }
    $words = ($Text.Trim() -split '\s+')
    $out = foreach ($w in $words) {
        if ($w.Length -le 1) { $w.ToUpperInvariant() }
        else { $w.Substring(0, 1).ToUpperInvariant() + $w.Substring(1).ToLowerInvariant() }
    }
    return ($out -join ' ')
}

function Get-ObjectProp([object]$Obj, [string]$PropName) {
    if ($null -eq $Obj) { return $null }
    if ($Obj -is [System.Collections.IDictionary]) {
        if ($Obj.Contains($PropName)) { return $Obj[$PropName] }
        return $null
    }
    if ($null -ne $Obj.PSObject -and $null -ne $Obj.PSObject.Properties[$PropName]) {
        return $Obj.PSObject.Properties[$PropName].Value
    }
    return $null
}

function Parse-ItalianDateToIso([string]$RawDate) {
    if ([string]::IsNullOrWhiteSpace($RawDate)) { return "" }
    $s = $RawDate.Trim()
    if ($s -match '^(\d{4})-(\d{2})-(\d{2})') {
        return "$($Matches[1])-$($Matches[2])-$($Matches[3])"
    }
    if ($s -match '(\d{1,2})/(\d{1,2})/(\d{4})') {
        $d = $Matches[1].PadLeft(2, '0')
        $m = $Matches[2].PadLeft(2, '0')
        $y = $Matches[3]
        return "$y-$m-$d"
    }
    return $s
}

function Parse-SwimTime([string]$RawTime) {
    if ([string]::IsNullOrWhiteSpace($RawTime)) {
        return [pscustomobject]@{ timeCs = $null; formatted = ""; status = "" }
    }
    $s = $RawTime.Trim().ToUpperInvariant()
    $s = $s -replace '[\u2019\u2032]', "'" -replace '\u2033', '"' -replace ',', '.'
    $emDash = [string][char]0x2014
    if ($s -in @("S.T.", "ST", $emDash, "-", "N.D.", "ND")) {
        return [pscustomobject]@{ timeCs = $null; formatted = "S.T."; status = "ST" }
    }
    if ($s -match '^(SQ|DSQ|NP|DNS|RIT|DNF|SQUAL|ASS)') {
        return [pscustomobject]@{ timeCs = $null; formatted = $s; status = $s }
    }
    # Formato mm'ss.cc, mm:ss.cc, mm'ss"cc oppure mm.ss.cc
    if ($s -match "^(\d{1,2})[:'\u2019](\d{1,2})[.`"'](\d{1,2})$" -or $s -match '^(\d{1,2})\.(\d{2})\.(\d{1,2})$') {
        $min = [int]$Matches[1]
        $sec = [int]$Matches[2]
        $cs = [int]($Matches[3].PadRight(2, '0'))
        if ($sec -lt 60) {
            $totalCs = ($min * 6000) + ($sec * 100) + $cs
            $fmt = "{0:D2}'{1:D2}.{2:D2}" -f $min, $sec, $cs
            return [pscustomobject]@{ timeCs = $totalCs; formatted = $fmt; status = "OK" }
        }
    }
    # Formato solo secondi ss.cc (es. 34.50)
    if ($s -match '^(\d{1,3})\.(\d{1,2})$') {
        $totalSec = [int]$Matches[1]
        $cs = [int]($Matches[2].PadRight(2, '0'))
        $min = [math]::Floor($totalSec / 60)
        $sec = $totalSec % 60
        $totalCs = ($totalSec * 100) + $cs
        $fmt = "{0:D2}'{1:D2}.{2:D2}" -f [int]$min, [int]$sec, $cs
        return [pscustomobject]@{ timeCs = $totalCs; formatted = $fmt; status = "OK" }
    }
    return [pscustomobject]@{ timeCs = $null; formatted = $RawTime.Trim(); status = "UNKNOWN" }
}

function Normalize-CategoryAndGender([string]$MetaText, [string]$RawCategory = "", [string]$RawGender = "") {
    $combined = "$MetaText $RawCategory".Trim()
    $gender = $RawGender.Trim().ToUpperInvariant()
    if (-not $gender) {
        if ($combined -match '(?i)\bFemmin[ei]\b') { $gender = "F" }
        elseif ($combined -match '(?i)\bMasch[il]+\b') { $gender = "M" }
        elseif ($combined -match '(?i)\bMist[ao]\b|\bOpen\b') { $gender = "Mista" }
        elseif ($combined -match '/[Ff]\b|_F\b') { $gender = "F" }
        elseif ($combined -match '/[Mm]\b|_M\b') { $gender = "M" }
    }

    $cat = "Altro"
    if ($combined -match '(?i)Esordienti\s*C|Propaganda') { $cat = "Esordienti C/Propaganda" }
    elseif ($combined -match '(?i)Esordienti\s*B') { $cat = "Esordienti B" }
    elseif ($combined -match '(?i)Esordienti\s*A') { $cat = "Esordienti A" }
    elseif ($combined -match '(?i)\bRagazzi\b|Ragazzi/[FM]') { $cat = "Ragazzi" }
    elseif ($combined -match '(?i)\bJuniores\b|Juniores/[FM]') { $cat = "Juniores" }
    elseif ($combined -match '(?i)\bCadetti\b|Cadetti/[FM]') { $cat = "Cadetti" }
    elseif ($combined -match '(?i)\bSeniores\b|Seniores/[FM]') { $cat = "Seniores" }
    elseif ($combined -match '(?i)\bAssoluti\b|Assoluti/[FM]') { $cat = "Assoluti" }
    elseif ($combined -match '(?i)\bMaster') { $cat = "Master" }
    elseif (-not [string]::IsNullOrWhiteSpace($RawCategory)) {
        $cat = ($RawCategory -replace '(/[FM]|_[FM])$', '').Trim()
    }

    return [pscustomobject]@{
        category = $cat
        gender = $gender
    }
}

function Get-DefaultCategoryFromAge([int]$BirthYear, [string]$Gender = "M") {
    if ($BirthYear -ge 2018) { return "Esordienti C/Propaganda" }
    if ($BirthYear -eq 2017) { return "Esordienti B" }
    if ($BirthYear -eq 2016) {
        if ($Gender -eq "F") { return "Esordienti A" } else { return "Esordienti B" }
    }
    if ($BirthYear -eq 2015) { return "Esordienti A" }
    if ($BirthYear -eq 2014) {
        if ($Gender -eq "F") { return "Ragazzi" } else { return "Esordienti A" }
    }
    if ($BirthYear -in @(2012, 2013)) {
        if ($BirthYear -eq 2012 -and $Gender -eq "F") { return "Juniores" } else { return "Ragazzi" }
    }
    if ($BirthYear -in @(2010, 2011)) { return "Juniores" }
    if ($BirthYear -le 2008) { return "Assoluti" }
    return "Altro"
}

function Normalize-EventName([string]$RawEventTitle) {
    $clean = $RawEventTitle.Trim()
    # Es: "Gara 1 - 50 m Dorso" -> "50 m Dorso"
    $clean = [regex]::Replace($clean, '(?i)^Gara\s*\d+\s*[\u2014\u2013\-:]\s*', '').Trim()
    $clean = [regex]::Replace($clean, '\s+', ' ')
    # Normalizza "50m" o "50 Stile" -> "50 m Stile" (preservando eventuali staffette "4x50")
    $clean = [regex]::Replace($clean, '(?<![xX\d])(\d+)(?!\s*[xX\d])\s*(?:m\b\s*)?', '$1 m ')
    $clean = [regex]::Replace($clean, '\s+', ' ').Trim()
    # Capitalizzazione pulita dello stile
    $clean = [regex]::Replace($clean, '(?i)\bstile\s+libero\b', 'Stile libero')
    $clean = [regex]::Replace($clean, '(?i)\bdorso\b', 'Dorso')
    $clean = [regex]::Replace($clean, '(?i)\brana\b', 'Rana')
    $clean = [regex]::Replace($clean, '(?i)\bfarfalla\b|\bdelfino\b', 'Farfalla')
    $clean = [regex]::Replace($clean, '(?i)\bmisti\b', 'Misti')
    $clean = [regex]::Replace($clean, '(?i)\bmista\b', 'Mista')
    return $clean
}

function Normalize-RelayEventName([string]$RawEventTitle, [string]$Gender = "") {
    $ev = Normalize-EventName $RawEventTitle
    $isMixed = ($Gender -eq "Mista") -or ($ev -match '(?i)mistaffetta')
    $body = ([regex]::Replace($ev, '(?i)\b(?:mi)?staffetta\b', '')).Trim()
    $body = ([regex]::Replace($body, '\s+', ' ')).Trim()
    if ($body -notmatch '4\s*[xX]\s*\d+') {
        if ($body -match '^100\s*m\s+(.+)$') { $body = "4x25 m $($Matches[1])" }
        elseif ($body -match '^200\s*m\s+(.+)$') { $body = "4x50 m $($Matches[1])" }
        elseif ($body -match '^400\s*m\s+(.+)$') { $body = "4x100 m $($Matches[1])" }
    }
    $body = [regex]::Replace($body, '(\d+)\s*[xX]\s*(\d+)\s*(?:m\b\s*)?', '$1x$2 m ')
    $body = ([regex]::Replace($body, '\s+', ' ')).Trim()
    $prefix = if ($isMixed) { "Mistaffetta" } else { "Staffetta" }
    return "$prefix $body".Trim()
}

function Parse-RelayFormation([string]$RawText, [string]$ClubRegex = "dinamica\s+sport") {
    $t = [regex]::Replace($RawText, '\s+', ' ').Trim()
    $t = [regex]::Replace($t, "(?i)^(?:$ClubRegex)(?:\s+s\.?s\.?d\.?(?:\s+a\s+r\.?l\.?)?)?\s*[\u2014\u2013\-:]?\s*", "").Trim()
    # Rimuovi eventuale suffisso categoria finale aggiunto dal portale UISP (es. "Esordienti A/M", "Ragazzi", "Assoluti")
    $t = [regex]::Replace($t, '(?i)\s+(?:Esordienti\s*[ABC]|Ragazzi|Juniores|Cadetti|Seniores|Assoluti|Master)(?:/[FM]|_[FM])?$', '').Trim()

    $swimmers = New-Object System.Collections.Generic.List[string]
    if ($t -match '\b1\.\s*') {
        $legs = [regex]::Matches($t, '\b\d\.\s*([^/\d]+?)(?=\s*/\s*\d\.|$)')
        foreach ($lg in $legs) {
            $nm = Format-TitleCase ($lg.Groups[1].Value.Trim())
            if ($nm) { [void]$swimmers.Add($nm) }
        }
    } elseif ($t -match '\s-\s') {
        foreach ($part in ($t -split '\s+-\s+')) {
            $pClean = $part.Trim()
            if ($pClean -and $pClean -notmatch '^(?:[A-Z]|Squadra\s+[A-Z])$') {
                [void]$swimmers.Add((Format-TitleCase $pClean))
            }
        }
    }

    $label = if ([string]::IsNullOrWhiteSpace($t)) { "Dinamica Sport" } elseif ($t -match '^[A-Z]$') { "Squadra $t" } else { $t }
    return [pscustomobject]@{
        teamLabel = $label
        swimmers = [object[]]$swimmers.ToArray()
    }
}

function Detect-PoolLength([string]$Text, [string]$DefaultPool = "25m") {
    if ($Text -match '(?i)\b50\s*m\b|vasca\s*(?:lunga|50)') { return "50m" }
    if ($Text -match '(?i)\b25\s*m\b|vasca\s*(?:corta|25)') { return "25m" }
    return $DefaultPool
}

function Discover-MeetPages([string]$BaseUrl, [string]$AreaHtml, [string]$TargetHtml, [string]$TargetPath) {
    $meetMeta = @{}
    # Estrae info manifestazioni da /area-pubblica/
    $articleMatches = [regex]::Matches($AreaHtml, '<article[^>]*class="[^"]*slm-public-meet-row[^"]*"[^>]*>(.*?)</article>', 'Singleline')
    foreach ($am in $articleMatches) {
        $block = $am.Groups[1].Value
        $titleM = [regex]::Match($block, '<h3[^>]*>(.*?)</h3>', 'Singleline')
        $mutedM = [regex]::Match($block, '<div[^>]*class="[^"]*slm-muted[^"]*"[^>]*>(.*?)</div>', 'Singleline')
        $title = if ($titleM.Success) { Clean-HtmlText $titleM.Groups[1].Value } else { "" }
        $muted = if ($mutedM.Success) { Clean-HtmlText $mutedM.Groups[1].Value } else { "" }
        $dateIso = Parse-ItalianDateToIso $muted
        $city = ""
        if ($muted -match '\u00B7\s*(.+)$') { $city = $Matches[1].Trim() }

        $linkMatches = [regex]::Matches($block, 'href=["'']([^"'']*meet_id=(\d+)[^"'']*)["'']', 'IgnoreCase')
        foreach ($lm in $linkMatches) {
            $mid = $lm.Groups[2].Value
            if (-not $meetMeta.ContainsKey($mid)) {
                $meetMeta[$mid] = [pscustomobject]@{
                    meetId = $mid
                    title = $title
                    date = $dateIso
                    city = $city
                }
            }
        }
    }

    # Raccoglie tutti gli URL / select options della pagina target (startlist o risultati)
    $urls = New-Object System.Collections.Generic.List[string]
    $seen = New-Object System.Collections.Generic.HashSet[string]

    $optionMatches = [regex]::Matches($TargetHtml, '<option[^>]*value=["''](\d+)["''][^>]*>(.*?)</option>', 'IgnoreCase,Singleline')
    foreach ($om in $optionMatches) {
        $mid = $om.Groups[1].Value
        $optText = Clean-HtmlText $om.Groups[2].Value
        if (-not $meetMeta.ContainsKey($mid)) {
            $meetMeta[$mid] = [pscustomobject]@{
                meetId = $mid
                title = ($optText -replace '\s*[\u2014\u2013\-]\s*\d{2}/\d{2}/\d{4}.*$', '').Trim()
                date = Parse-ItalianDateToIso $optText
                city = ""
            }
        }
        $u = "$BaseUrl$TargetPath`?meet_id=$mid"
        if ($seen.Add($u)) { [void]$urls.Add($u) }
    }

    $escapedPath = [regex]::Escape($TargetPath.Trim('/'))
    $hrefMatches = [regex]::Matches($AreaHtml + "`n" + $TargetHtml, "href=[`"']([^`"']*$escapedPath/\?meet_id=[^`"']+)[`"']", 'IgnoreCase')
    foreach ($hm in $hrefMatches) {
        $u = [System.Net.WebUtility]::HtmlDecode($hm.Groups[1].Value)
        if ($u -notmatch 'print=1|admin-post\.php') {
            if ($seen.Add($u)) { [void]$urls.Add($u) }
        }
    }

    # Se risultati-uisp non ha ancora un <select>, prova comunque eventuali meet_id scoperti in area-pubblica
    if ($urls.Count -eq 0 -and $meetMeta.Count -gt 0) {
        foreach ($mid in $meetMeta.Keys) {
            $u = "$BaseUrl$TargetPath`?meet_id=$mid"
            if ($seen.Add($u)) { [void]$urls.Add($u) }
        }
    }

    return [pscustomobject]@{
        Urls = [object[]]$urls.ToArray()
        MeetMeta = $meetMeta
    }
}

function Parse-ClubRankings([string]$Html, [string]$MeetId, [string]$MeetTitle, [string]$MeetDate) {
    $rankings = New-Object System.Collections.Generic.List[object]
    if ([string]::IsNullOrWhiteSpace($Html)) { return @() }

    $chunks = [regex]::Split($Html, '(?=<div[^>]*class="[^"]*slm-card[^"]*")')
    $rankingCards = @($chunks | Where-Object { $_ -match '(?i)Classifica\s+societ' })

    foreach ($cHtml in $rankingCards) {
        $h2M = [regex]::Match($cHtml, '<h2[^>]*>(.*?)</h2>', 'Singleline')
        if (-not $h2M.Success) { continue }
        $title = Clean-HtmlText $h2M.Groups[1].Value
        if ($title -notmatch '(?i)Classifica\s+societ') { continue }
        if ($title -match '(?i)Master') { continue }

        $type = "Generale"
        if ($title -match '(?i)Giovani') { $type = "Giovani" }
        elseif ($title -match '(?i)Esordienti') { $type = "Esordienti" }
        elseif ($title -match '(?i)Assoluti') { $type = "Assoluti" }

        $tableM = [regex]::Match($cHtml, '<table[^>]*class="[^"]*slm-table[^"]*"[^>]*>(.*?)</table>', 'Singleline')
        if (-not $tableM.Success) { continue }
        $tHtml = $tableM.Groups[1].Value

        $rowMatches = [regex]::Matches($tHtml, '<tr[^>]*>(.*?)</tr>', 'Singleline')
        $rows = New-Object System.Collections.Generic.List[object]
        foreach ($rm in $rowMatches) {
            $rHtml = $rm.Groups[1].Value
            $tdMatches = [regex]::Matches($rHtml, '<td[^>]*>(.*?)</td>', 'Singleline')
            if ($tdMatches.Count -lt 2) { continue }
            $cells = @($tdMatches | ForEach-Object { Clean-HtmlText $_.Groups[1].Value })

            $pos = if ($cells.Count -ge 1) { $cells[0] } else { "" }
            $club = if ($cells.Count -ge 2) { $cells[1] } else { "" }
            $trophyPoints = if ($cells.Count -ge 3) { $cells[2] } else { "" }
            $cupPoints = if ($cells.Count -ge 4) { $cells[3] } else { "" }

            if (-not $club) { continue }

            [void]$rows.Add([ordered]@{
                position = $pos
                club = $club
                trophyPoints = $trophyPoints
                cupPoints = $cupPoints
            })
        }

        if ($rows.Count -gt 0) {
            [void]$rankings.Add([ordered]@{
                meetId = $MeetId
                meet = $MeetTitle
                date = $MeetDate
                title = $title
                type = $type
                rows = [object[]]$rows.ToArray()
            })
        }
    }
    return [object[]]$rankings.ToArray()
}

function Parse-SlmPage([string]$Html, [string]$SourceType, [string]$ClubRegex, [string]$DefaultPool, [hashtable]$MeetMetaById, [string]$PageUrl) {
    $records = New-Object System.Collections.Generic.List[object]
    $relays = New-Object System.Collections.Generic.List[object]
    $clubRankings = New-Object System.Collections.Generic.List[object]

    $meetId = ""
    if ($PageUrl -match 'meet_id=(\d+)') { $meetId = $Matches[1] }
    elseif ($Html -match '<option[^>]*value=["''](\d+)["''][^>]*selected') { $meetId = $Matches[1] }

    $meetTitle = ""
    $titleM = [regex]::Match($Html, '<p class="slm-eyebrow">Manifestazione</p>\s*<h2[^>]*>(.*?)</h2>', 'Singleline')
    if ($titleM.Success) { $meetTitle = Clean-HtmlText $titleM.Groups[1].Value }

    $pills = [regex]::Matches($Html, '<span class="slm-public-pill">(.*?)</span>', 'Singleline') | ForEach-Object { Clean-HtmlText $_.Groups[1].Value }
    $meetDate = ""
    $meetCity = ""
    $meetPool = $DefaultPool
    foreach ($p in $pills) {
        if (-not $meetDate -and $p -match '^\d{1,2}/\d{1,2}/\d{4}$') {
            $meetDate = Parse-ItalianDateToIso $p
        } elseif ($p -match '(?i)vasca|25\s*m|50\s*m') {
            $meetPool = Detect-PoolLength $p $DefaultPool
        } elseif (-not $meetCity -and $p -notmatch '^Pubblicat|^Aggiornat|\d{2}:\d{2}' -and $p.Length -lt 40) {
            $meetCity = $p
        }
    }

    if ($meetId -and $MeetMetaById.ContainsKey($meetId)) {
        $mm = $MeetMetaById[$meetId]
        if (-not $meetTitle -and $mm.Title) { $meetTitle = $mm.Title }
        if (-not $meetDate -and $mm.Date) { $meetDate = $mm.Date }
        if (-not $meetCity -and $mm.City) { $meetCity = $mm.City }
    }

    if ($SourceType -eq "official") {
        foreach ($cr in @(Parse-ClubRankings $Html $meetId $meetTitle $meetDate)) {
            [void]$clubRankings.Add($cr)
        }
    }

    $sections = @([regex]::Matches($Html, '<(?:details|section)[^>]*class="[^"]*slm-public-event[^"]*"[^>]*>(.*?)</(?:details|section)>', 'Singleline') | ForEach-Object { $_.Groups[1].Value })
    if ($sections.Count -eq 0 -and $Html -match '<table[^>]*class="[^"]*slm-(?:table|public-ranking|ranking)') {
        $chunks = [regex]::Split($Html, '(?=<div[^>]*class="[^"]*slm-event-title[^"]*"|<details[^>]*class="[^"]*slm-public-event[^"]*")')
        $sections = @($chunks | Where-Object { $_ -match '<table[^>]*class="[^"]*slm-(?:table|public-ranking|ranking)' -and $_ -notmatch '<p class="slm-eyebrow">Manifestazione</p>' -and $_ -notmatch '(?i)Classifica\s+societ' })
    }
    if ($sections.Count -eq 0) {
        return [pscustomobject]@{ Records = @(); Relays = @(); ClubRankings = [object[]]$clubRankings.ToArray() }
    }

    $isLive = ($Html -match '(?i)provvisori|risultati\s+live') -and ($Html -notmatch '(?i)risultati\s+ufficiali\s+pubblicati')

    foreach ($sec in $sections) {
        $evM = [regex]::Match($sec, '<div[^>]*class="[^"]*slm-event-title[^"]*"[^>]*>.*?<h2[^>]*>(.*?)</h2>(?:.*?<span[^>]*class="[^"]*slm-muted[^"]*"[^>]*>(.*?)</span>)?', 'Singleline')
        $rawEvent = if ($evM.Success) { Clean-HtmlText $evM.Groups[1].Value } else { "" }
        $rawMeta = if ($evM.Success) { Clean-HtmlText $evM.Groups[2].Value } else { "" }
        if (-not $rawEvent) {
            $sumTitleM = [regex]::Match($sec, 'class="[^"]*slm-event-summary-title[^"]*"[^>]*>(.*?)</span>', 'Singleline')
            if ($sumTitleM.Success) { $rawEvent = Clean-HtmlText $sumTitleM.Groups[1].Value }
            $sumMetaM = [regex]::Match($sec, 'class="[^"]*slm-event-summary-meta[^"]*"[^>]*>(.*?)</span>', 'Singleline')
            if ($sumMetaM.Success) { $rawMeta = Clean-HtmlText $sumMetaM.Groups[1].Value }
        }
        $eventName = Normalize-EventName $rawEvent
        $catInfo = Normalize-CategoryAndGender $rawMeta

        $tableMatches = [regex]::Matches($sec, '<table[^>]*class="[^"]*slm-(?:table|public-ranking|ranking)[^"]*"[^>]*>(.*?)</table>', 'Singleline')
        foreach ($tm in $tableMatches) {
            $tableHtml = $tm.Groups[1].Value
            $headers = @()
            $theadM = [regex]::Match($tableHtml, '<thead[^>]*>(.*?)</thead>', 'Singleline')
            if ($theadM.Success) {
                $headers = [regex]::Matches($theadM.Groups[1].Value, '<th[^>]*>(.*?)</th>', 'Singleline') | ForEach-Object {
                    Normalize-Key (Clean-HtmlText $_.Groups[1].Value)
                }
            }

            $tbodyHtml = $tableHtml
            $tbodyM = [regex]::Match($tableHtml, '<tbody[^>]*>(.*?)</tbody>', 'Singleline')
            if ($tbodyM.Success) { $tbodyHtml = $tbodyM.Groups[1].Value }

            $rowMatches = [regex]::Matches($tbodyHtml, '<tr[^>]*>(.*?)</tr>', 'Singleline')
            foreach ($rm in $rowMatches) {
                $rowHtml = $rm.Groups[1].Value
                $tdMatches = [regex]::Matches($rowHtml, '<td[^>]*>(.*?)</td>', 'Singleline')
                if ($tdMatches.Count -lt 4) { continue }

                $cells = @($tdMatches | ForEach-Object { Clean-HtmlText $_.Groups[1].Value })

                $rowMap = @{}
                for ($i = 0; $i -lt $cells.Count; $i++) {
                    $h = if ($i -lt $headers.Count) { $headers[$i] } else { "col$i" }
                    $rowMap[$h] = $cells[$i]
                }

                $club = ""
                foreach ($k in @("societa", "societa sportiva", "club", "squadra")) {
                    if ($rowMap.ContainsKey($k)) { $club = $rowMap[$k]; break }
                }
                if (-not $club -and $cells.Count -ge 4) { $club = $cells[3] }

                $competitorTd = [regex]::Match($rowHtml, '<td[^>]*class="[^"]*slm-competitor[^"]*"[^>]*>(.*?)</td>', 'Singleline')
                $athleteRaw = ""
                $tessera = ""
                if ($competitorTd.Success) {
                    $cHtml = $competitorTd.Groups[1].Value
                    $strM = [regex]::Match($cHtml, '<strong>(.*?)</strong>', 'Singleline')
                    if ($strM.Success) { $athleteRaw = Clean-HtmlText $strM.Groups[1].Value }
                    $codeM = [regex]::Match($cHtml, '<small[^>]*class="[^"]*slm-athlete-code[^"]*"[^>]*>(.*?)</small>', 'Singleline')
                    if ($codeM.Success) { $tessera = Clean-HtmlText $codeM.Groups[1].Value }
                }
                if (-not $athleteRaw) {
                    foreach ($k in @("atleta", "nominativo", "nuotatore", "staffetta")) {
                        if ($rowMap.ContainsKey($k)) { $athleteRaw = $rowMap[$k]; break }
                    }
                    if (-not $athleteRaw -and $cells.Count -ge 2) { $athleteRaw = $cells[1] }
                }

                $matchesClub = ($club -match $ClubRegex) -or ($athleteRaw -match $ClubRegex)
                if (-not $matchesClub) { continue }

                $year = ""
                foreach ($k in @("anno", "anno di nascita", "nascita")) {
                    if ($rowMap.ContainsKey($k)) { $year = $rowMap[$k]; break }
                }

                if (-not $tessera) {
                    foreach ($k in @("tessera", "codice tessera", "id")) {
                        if ($rowMap.ContainsKey($k)) { $tessera = $rowMap[$k]; break }
                    }
                }
                if ($tessera -in @([string][char]0x2014, "-", "N.D.")) { $tessera = "" }

                $timeTd = [regex]::Match($rowHtml, '<td[^>]*class="[^"]*slm-public-time[^"]*"[^>]*>(.*?)</td>', 'Singleline')
                $rawTime = ""
                $splitNotes = ""
                if ($timeTd.Success) {
                    $tHtml = $timeTd.Groups[1].Value
                    $splitsM = [regex]::Match($tHtml, '<div[^>]*class="[^"]*slm-splits-inline[^"]*"[^>]*>(.*?)</div>', 'Singleline')
                    if ($splitsM.Success) {
                        $splitNotes = Clean-HtmlText $splitsM.Groups[1].Value
                    }
                    $tOnly = Clean-HtmlText ($tHtml -replace '<div[^>]*class="[^"]*slm-splits-inline[^"]*".*$', '')
                    $rawTime = $tOnly
                }
                if (-not $rawTime) {
                    foreach ($k in @("tempo", "crono", "risultato", "tempo finale")) {
                        if ($rowMap.ContainsKey($k)) { $rawTime = $rowMap[$k]; break }
                    }
                }
                if (-not $rawTime) { $rawTime = $cells[$cells.Count - 1] }

                if ($rawTime -match '^(\d{1,2}[:''\u2019\.]\d{1,2}[.`"'']\d{1,2}|\d{1,3}\.\d{1,2})\s*(.*)$') {
                    $cleanT = $Matches[1]
                    if ($Matches[2] -and -not $splitNotes) { $splitNotes = $Matches[2].Trim() }
                    $rawTime = $cleanT
                }

                $pos = ""
                foreach ($k in @("pos", "pos ", "pos.", "posizione", "class", "cl")) {
                    if ($rowMap.ContainsKey($k)) { $pos = $rowMap[$k]; break }
                }
                if (-not $pos -and $cells.Count -ge 1 -and $cells[0] -match '^\d+$') {
                    $pos = $cells[0]
                }

                $notes = ""
                $sepDot = " " + [string][char]0x00B7 + " "
                foreach ($k in @("note", "stato", "punti")) {
                    if ($rowMap.ContainsKey($k) -and $rowMap[$k]) {
                        $notes = if ($notes) { "$notes$sepDot$($rowMap[$k])" } else { $rowMap[$k] }
                    }
                }
                if ($splitNotes) {
                    $notes = if ($notes) { "$notes$sepDot$splitNotes" } else { $splitNotes }
                }

                $parsedTime = Parse-SwimTime $rawTime

                # Verifica se e una staffetta (es. "Dinamica Sport s.s.d. a r.l. - A 1. ...")
                $isRelay = ($athleteRaw -match $ClubRegex) -or ($athleteRaw -match '\b1\.\s+.*\b2\.\s+') -or ($eventName -match '(?i)4x\d+|staffetta')
                if ($isRelay) {
                    $relayEvent = Normalize-RelayEventName $rawEvent $catInfo.gender
                    $formation = Parse-RelayFormation $athleteRaw $ClubRegex
                    [void]$relays.Add([pscustomobject]@{
                        meetId = $meetId
                        meet = $meetTitle
                        date = $meetDate
                        city = $meetCity
                        pool = $meetPool
                        event = $relayEvent
                        category = $catInfo.category
                        gender = $catInfo.gender
                        teamLabel = $formation.teamLabel
                        swimmers = $formation.swimmers
                        time = $parsedTime.formatted
                        timeCs = $parsedTime.timeCs
                        status = $parsedTime.status
                        position = $pos
                        notes = $notes
                        sourceType = $SourceType
                        isLive = $isLive
                    })
                    continue
                }

                [void]$records.Add([pscustomobject]@{
                    meetId = $meetId
                    meet = $meetTitle
                    date = $meetDate
                    city = $meetCity
                    pool = $meetPool
                    event = $eventName
                    category = $catInfo.category
                    gender = $catInfo.gender
                    athleteRaw = $athleteRaw
                    athleteName = Format-TitleCase $athleteRaw
                    birthYear = if ($year -match '^\d{4}$') { [int]$year } else { $null }
                    tessera = $tessera
                    club = $club
                    time = $parsedTime.formatted
                    timeCs = $parsedTime.timeCs
                    status = $parsedTime.status
                    position = $pos
                    notes = $notes
                    sourceType = $SourceType
                    isLive = $isLive
                    sourceUrl = $PageUrl
                })
            }
        }
    }

    return [pscustomobject]@{
        Records = [object[]]$records.ToArray()
        Relays = [object[]]$relays.ToArray()
        ClubRankings = [object[]]$clubRankings.ToArray()
    }
}

function Parse-ManualCsv([string]$CsvText, [string]$DefaultPool, [string]$DefaultClub, [string]$SourceType = "manual") {
    $records = New-Object System.Collections.Generic.List[object]
    $lines = @($CsvText -split "`r?`n" | Where-Object { -not [string]::IsNullOrWhiteSpace($_) -and -not $_.TrimStart().StartsWith('#') })
    if ($lines.Count -lt 2) { return @() }

    $delim = if (($lines[0] -split ';').Count -ge ($lines[0] -split ',').Count) { ';' } else { ',' }
    $rows = ($lines -join "`n") | ConvertFrom-Csv -Delimiter $delim
    foreach ($r in $rows) {
        $props = @{}
        foreach ($p in $r.PSObject.Properties) {
            $props[(Normalize-Key $p.Name)] = if ($null -ne $p.Value) { ([string]$p.Value).Trim() } else { "" }
        }
        $name = $props["atleta"]
        if (-not $name) { continue }

        $catInfo = Normalize-CategoryAndGender "" ($props["categoria"]) ($props["sesso"])
        $parsedTime = Parse-SwimTime ($props["tempo"])
        $pool = if ($props["vasca"]) { Detect-PoolLength $props["vasca"] $DefaultPool } else { $DefaultPool }
        $birthYear = if ($props["anno"] -match '^\d{4}$') { [int]$props["anno"] } else { $null }

        $rawEvent = [string]$props["gara"]
        $isRelay = ($name -match '(?i)^(?:Staffetta|Mistaffetta|Dinamica)') -or ($rawEvent -match '(?i)staffetta|mistaffetta|4\s*x\s*\d+')
        $eventName = if ($isRelay) { Normalize-RelayEventName $rawEvent $catInfo.gender } else { Normalize-EventName $rawEvent }
        $formation = if ($isRelay) { Parse-RelayFormation $name } else { $null }

        [void]$records.Add([pscustomobject]@{
            meetId = "manual"
            meet = if ($props["manifestazione"]) { $props["manifestazione"] } else { "Inserimento manuale" }
            date = Parse-ItalianDateToIso ($props["data"])
            city = $props["luogo"]
            pool = $pool
            event = $eventName
            category = $catInfo.category
            gender = $catInfo.gender
            isRelay = $isRelay
            teamLabel = if ($formation) { $formation.teamLabel } else { "" }
            swimmers = if ($formation) { $formation.swimmers } else { @() }
            athleteRaw = $name
            athleteName = Format-TitleCase $name
            birthYear = $birthYear
            tessera = if ($props["tessera"] -in @([string][char]0x2014, "-")) { "" } else { [string]$props["tessera"] }
            club = $DefaultClub
            time = $parsedTime.formatted
            timeCs = $parsedTime.timeCs
            status = $parsedTime.status
            position = $props["posizione"]
            notes = $props["note"]
            sourceType = $SourceType
            isLive = $false
            sourceUrl = ""
        })
    }
    return $records.ToArray()
}

function Parse-RosterCsv([string]$CsvText) {
    $athletes = New-Object System.Collections.Generic.List[object]
    $lines = @($CsvText -split "`r?`n" | Where-Object { -not [string]::IsNullOrWhiteSpace($_) -and -not $_.TrimStart().StartsWith('#') })
    if ($lines.Count -lt 2) { return @() }

    $delim = if (($lines[0] -split ';').Count -ge ($lines[0] -split ',').Count) { ';' } else { ',' }
    $rows = ($lines -join "`n") | ConvertFrom-Csv -Delimiter $delim
    foreach ($r in $rows) {
        $props = @{}
        foreach ($p in $r.PSObject.Properties) {
            $props[(Normalize-Key $p.Name)] = if ($null -ne $p.Value) { ([string]$p.Value).Trim() } else { "" }
        }
        $name = ""
        if ($props.ContainsKey("atleta") -and $props["atleta"]) {
            $name = $props["atleta"]
        } elseif ($props.ContainsKey("cognome") -and $props.ContainsKey("nome")) {
            $name = "$($props['cognome']) $($props['nome'])".Trim()
        } elseif ($props.ContainsKey("nominativo") -and $props["nominativo"]) {
            $name = $props["nominativo"]
        }
        if (-not $name) { continue }

        $gender = ""
        foreach ($k in @("sesso", "sex", "gender", "m f")) {
            if ($props.ContainsKey($k) -and $props[$k]) {
                $g = $props[$k].ToUpperInvariant()
                if ($g -in @("M", "MASCHIO", "MASCHILE")) { $gender = "M"; break }
                if ($g -in @("F", "FEMMINA", "FEMMINILE")) { $gender = "F"; break }
            }
        }

        $birthYear = $null
        foreach ($k in @("anno", "anno nascita", "anno di nascita")) {
            if ($props.ContainsKey($k) -and $props[$k] -match '^\d{4}$') {
                $birthYear = [int]$props[$k]
                break
            }
        }
        if (-not $birthYear) {
            foreach ($k in @("data nascita", "data di nascita", "nascita")) {
                if ($props.ContainsKey($k) -and $props[$k] -match '(\d{4})') {
                    $birthYear = [int]$Matches[1]
                    break
                }
            }
        }

        $tessera = ""
        foreach ($k in @("n tessera", "tessera", "codice tessera", "tessera uisp")) {
            if ($props.ContainsKey($k) -and $props[$k]) {
                $t = $props[$k]
                if ($t -notin @("-", [string][char]0x2014, "N.D.")) { $tessera = $t; break }
            }
        }

        $cat = ""
        foreach ($k in @("categoria", "cat")) {
            if ($props.ContainsKey($k) -and $props[$k]) {
                $catInfo = Normalize-CategoryAndGender "" $props[$k] $gender
                $cat = $catInfo.category
                break
            }
        }
        if (-not $cat -or $cat -eq "Altro") {
            if ($birthYear) {
                $cat = Get-DefaultCategoryFromAge $birthYear $gender
            }
        }

        [void]$athletes.Add([pscustomobject]@{
            athleteRaw = $name
            athleteName = Format-TitleCase $name
            birthYear = $birthYear
            gender = $gender
            tessera = $tessera
            category = $cat
        })
    }
    return $athletes.ToArray()
}

function Parse-CommentsCsv([string]$CsvText) {
    $comments = New-Object System.Collections.Generic.List[object]
    $lines = @($CsvText -split "`r?`n" | Where-Object { -not [string]::IsNullOrWhiteSpace($_) -and -not $_.TrimStart().StartsWith('#') })
    if ($lines.Count -lt 2) { return @() }

    $delim = if (($lines[0] -split ';').Count -ge ($lines[0] -split ',').Count) { ';' } else { ',' }
    $rows = ($lines -join "`n") | ConvertFrom-Csv -Delimiter $delim
    foreach ($r in $rows) {
        $props = @{}
        foreach ($p in $r.PSObject.Properties) {
            $props[(Normalize-Key $p.Name)] = if ($null -ne $p.Value) { ([string]$p.Value).Trim() } else { "" }
        }

        $athlete = ""
        foreach ($k in @("atleta", "nome", "nominativo", "nuotatore")) {
            if ($props.ContainsKey($k) -and $props[$k]) { $athlete = $props[$k]; break }
        }

        $date = ""
        foreach ($k in @("data", "data gara")) {
            if ($props.ContainsKey($k) -and $props[$k]) { $date = Parse-ItalianDateToIso $props[$k]; break }
        }

        $event = ""
        foreach ($k in @("gara", "evento", "distanza")) {
            if ($props.ContainsKey($k) -and $props[$k]) { $event = Normalize-EventName $props[$k]; break }
        }

        $text = ""
        foreach ($k in @("commento", "nota", "note", "commento tecnico", "feedback", "testo")) {
            if ($props.ContainsKey($k) -and $props[$k]) { $text = $props[$k]; break }
        }

        $author = "Coach"
        foreach ($k in @("allenatore", "coach", "autore")) {
            if ($props.ContainsKey($k) -and $props[$k]) { $author = $props[$k]; break }
        }

        if (-not $athlete -or -not $text) { continue }

        $id = if ($props.ContainsKey("id") -and $props["id"]) { $props["id"] } else { "c_" + [guid]::NewGuid().ToString("N").Substring(0, 12) }
        $updatedAt = if ($props.ContainsKey("updatedat") -and $props["updatedat"]) { $props["updatedat"] } else { (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssK") }

        [void]$comments.Add([pscustomobject]@{
            id = $id
            athleteRaw = $athlete
            athleteName = Format-TitleCase $athlete
            date = $date
            event = $event
            text = $text
            author = $author
            updatedAt = $updatedAt
        })
    }
    return $comments.ToArray()
}

function Build-Dataset(
    [object[]]$OfficialResults,
    [object[]]$ManualResults,
    [object[]]$StartlistEntries,
    [object[]]$Relays,
    [object]$Config,
    [object[]]$StartlistRelays = @(),
    [object[]]$RosterAthletes = @(),
    [object[]]$ClubRankings = @(),
    [object[]]$Comments = @(),
    [object]$Attendance = $null
) {
    $allResults = New-Object System.Collections.Generic.List[object]
    $seenResultKeys = New-Object System.Collections.Generic.HashSet[string]
    $allOfficialRelays = New-Object System.Collections.Generic.List[object]

    foreach ($rel in @($Relays)) {
        if ($null -ne $rel) { [void]$allOfficialRelays.Add($rel) }
    }

    foreach ($item in (@($OfficialResults) + @($ManualResults))) {
        if ($null -eq $item) { continue }
        $hasIsRelay = ($null -ne $item.PSObject.Properties["isRelay"]) -and [bool]$item.isRelay
        if ($hasIsRelay) {
            [void]$allOfficialRelays.Add($item)
            continue
        }
        $idKey = "{0}|{1}|{2}|{3}|{4}|{5}" -f (Normalize-Key $item.athleteRaw), $item.date, (Normalize-Key $item.meet), (Normalize-Key $item.event), $item.pool, $item.time
        if ($seenResultKeys.Add($idKey)) {
            [void]$allResults.Add($item)
        }
    }

    # Costruisce anagrafica atleti unificata (da risultati ufficiali + manuali + startlist + tesserati)
    $athletesByKey = @{}
    $tesseraToKey = @{}
    $nameYearToKey = @{}

    $resolveAthleteKey = {
        param($rec)
        $t = if ($rec.tessera) { $rec.tessera.Trim() } else { "" }
        $ny = "{0}|{1}" -f (Normalize-Key $rec.athleteRaw), $(if ($rec.birthYear) { $rec.birthYear } else { "" })
        if ($t -and $tesseraToKey.ContainsKey($t)) { return $tesseraToKey[$t] }
        if ($nameYearToKey.ContainsKey($ny)) { return $nameYearToKey[$ny] }
        $key = if ($t) { "t_$t" } else { "n_" + ($ny -replace '[^a-z0-9]+', '_') }
        if ($t) { $tesseraToKey[$t] = $key }
        $nameYearToKey[$ny] = $key
        return $key
    }

    $registerAthlete = {
        param($rec)
        $key = & $resolveAthleteKey $rec
        $recDate = if ($null -ne $rec.PSObject.Properties["date"] -and $rec.date) { [string]$rec.date } else { "" }
        if (-not $athletesByKey.ContainsKey($key)) {
            $athletesByKey[$key] = [ordered]@{
                id = $key
                name = $rec.athleteName
                birthYear = $rec.birthYear
                tessera = $rec.tessera
                gender = $rec.gender
                category = $rec.category
                _categoryDate = $recDate
            }
        } else {
            $a = $athletesByKey[$key]
            if (-not $a.birthYear -and $rec.birthYear) { $a.birthYear = $rec.birthYear }
            if (-not $a.tessera -and $rec.tessera) { $a.tessera = $rec.tessera }
            if (-not $a.gender -and $rec.gender -and $rec.gender -ne "Mista") { $a.gender = $rec.gender }
            # Aggiorna categoria se la data e piu recente; a parita di data (stessa gara) preferisci la categoria di fascia d'eta rispetto ad Assoluti
            if ($rec.category -and $rec.category -ne "Altro") {
                if (-not $a.category -or $a.category -eq "Altro") {
                    $a.category = $rec.category
                    $a._categoryDate = $recDate
                } elseif ($recDate -and $recDate -gt $a._categoryDate) {
                    $a.category = $rec.category
                    $a._categoryDate = $recDate
                } elseif ($recDate -and $recDate -eq $a._categoryDate -and $a.category -eq "Assoluti" -and $rec.category -ne "Assoluti") {
                    $a.category = $rec.category
                }
            }
        }
        return $key
    }

    $normalizedResults = New-Object System.Collections.Generic.List[object]
    foreach ($r in $allResults) {
        $aid = & $registerAthlete $r
        [void]$normalizedResults.Add([ordered]@{
            athleteId = $aid
            date = $r.date
            meet = $r.meet
            city = $r.city
            pool = $r.pool
            event = $r.event
            category = $r.category
            gender = $r.gender
            time = $r.time
            timeCs = $r.timeCs
            status = $r.status
            position = $r.position
            notes = $r.notes
            sourceType = $r.sourceType
            isLive = [bool]$r.isLive
        })
    }

    $normalizedEntries = New-Object System.Collections.Generic.List[object]
    $seenEntryKeys = New-Object System.Collections.Generic.HashSet[string]
    foreach ($e in @($StartlistEntries)) {
        if ($null -eq $e) { continue }
        $ek = "{0}|{1}|{2}|{3}" -f (Normalize-Key $e.athleteRaw), $e.date, (Normalize-Key $e.meet), (Normalize-Key $e.event)
        if (-not $seenEntryKeys.Add($ek)) { continue }
        $aid = & $registerAthlete $e
        [void]$normalizedEntries.Add([ordered]@{
            athleteId = $aid
            date = $e.date
            meet = $e.meet
            city = $e.city
            pool = $e.pool
            event = $e.event
            category = $e.category
            gender = $e.gender
            entryTime = $e.time
            entryTimeCs = $e.timeCs
        })
    }

    # Registra tutti i tesserati (anche se non ancora iscritti a gare)
    foreach ($ra in @($RosterAthletes)) {
        if ($null -eq $ra) { continue }
        [void](& $registerAthlete $ra)
    }

    $catOrder = @($Config.categoryOrder)
    $athletesOut = New-Object System.Collections.Generic.List[object]
    foreach ($a in ($athletesByKey.Values | Sort-Object {
        $idx = $catOrder.IndexOf($_.category)
        if ($idx -lt 0) { 999 } else { $idx }
    }, { $_.name })) {
        $a.Remove("_categoryDate")
        [void]$athletesOut.Add([pscustomobject]$a)
    }

    # Costruisce lookup nome atleta -> id per collegare i frazionisti delle staffette
    $athleteIdByNormName = @{}
    foreach ($ao in $athletesOut) {
        $nk = (Normalize-Key $ao.name) -replace '\s+', ''
        if (-not $athleteIdByNormName.ContainsKey($nk)) {
            $athleteIdByNormName[$nk] = $ao.id
        }
    }

    $normalizeRelayList = {
        param([object[]]$SourceList, [bool]$IsStartlist)
        $out = New-Object System.Collections.Generic.List[object]
        $seen = New-Object System.Collections.Generic.HashSet[string]
        foreach ($rel in @($SourceList)) {
            if ($null -eq $rel) { continue }
            $lbl = if ($null -ne $rel.PSObject.Properties["teamLabel"] -and $rel.teamLabel) { [string]$rel.teamLabel } else { "Dinamica Sport" }
            $rk = "{0}|{1}|{2}|{3}|{4}|{5}|{6}" -f $rel.date, (Normalize-Key $rel.meet), (Normalize-Key $rel.event), $rel.category, $rel.gender, $rel.pool, (Normalize-Key $lbl)
            if (-not $seen.Add($rk)) { continue }

            $swimmerList = if ($null -ne $rel.PSObject.Properties["swimmers"] -and $rel.swimmers) { @($rel.swimmers) } else { @() }
            $swimmerIds = New-Object System.Collections.Generic.List[string]
            foreach ($sw in $swimmerList) {
                $sk = (Normalize-Key ([string]$sw)) -replace '\s+', ''
                if ($athleteIdByNormName.ContainsKey($sk)) {
                    [void]$swimmerIds.Add($athleteIdByNormName[$sk])
                }
            }

            [void]$out.Add([ordered]@{
                date = $rel.date
                meet = $rel.meet
                city = $rel.city
                pool = $rel.pool
                event = $rel.event
                category = $rel.category
                gender = $rel.gender
                teamLabel = $lbl
                swimmers = [object[]]@($swimmerList)
                swimmerIds = [object[]]$swimmerIds.ToArray()
                time = $rel.time
                timeCs = $rel.timeCs
                status = $rel.status
                position = if ($IsStartlist) { "" } else { $rel.position }
                notes = if ($null -ne $rel.PSObject.Properties["notes"]) { [string]$rel.notes } else { "" }
                sourceType = if ($IsStartlist) { "startlist" } else { $rel.sourceType }
                isLive = if ($null -ne $rel.PSObject.Properties["isLive"]) { [bool]$rel.isLive } else { $false }
            })
        }
        return [object[]]$out.ToArray()
    }

    $sortedResults = [object[]]@($normalizedResults | Sort-Object date, event, athleteId)
    $sortedEntries = [object[]]@($normalizedEntries | Sort-Object date, event, athleteId)
    $sortedRelays = [object[]]@((& $normalizeRelayList $allOfficialRelays.ToArray() $false) | Sort-Object date, event, category)
    $sortedRelayEntries = [object[]]@((& $normalizeRelayList $StartlistRelays $true) | Sort-Object date, event, category)

    $seenClubRankingKeys = New-Object System.Collections.Generic.HashSet[string]
    $sortedClubRankings = New-Object System.Collections.Generic.List[object]
    foreach ($cr in @($ClubRankings)) {
        if ($null -eq $cr) { continue }
        $crKey = "{0}|{1}" -f $cr.meetId, $cr.type
        if ($seenClubRankingKeys.Add($crKey)) {
            [void]$sortedClubRankings.Add($cr)
        }
    }

    $normalizedComments = New-Object System.Collections.Generic.List[object]
    $seenCommentKeys = New-Object System.Collections.Generic.HashSet[string]
    foreach ($c in @($Comments)) {
        if ($null -eq $c) { continue }
        $aid = [string](Get-ObjectProp $c "athleteId")
        if (-not $aid) {
            $raw = [string](Get-ObjectProp $c "athleteRaw")
            if (-not $raw) { $raw = [string](Get-ObjectProp $c "athleteName") }
            $nameNorm = (Normalize-Key $raw) -replace '\s+', ''
            if ($athleteIdByNormName.ContainsKey($nameNorm)) {
                $aid = $athleteIdByNormName[$nameNorm]
            }
        }

        $cDate = [string](Get-ObjectProp $c "date")
        $rawEvent = [string](Get-ObjectProp $c "event")
        $cEvent = if ($rawEvent) { Normalize-EventName $rawEvent } else { "" }
        $cText = ([string](Get-ObjectProp $c "text")).Trim()
        if (-not $cText) { continue }

        $cKey = "{0}|{1}|{2}|{3}" -f $aid, $cDate, (Normalize-Key $cEvent), (Normalize-Key $cText)
        if (-not $seenCommentKeys.Add($cKey)) { continue }

        $rawId = [string](Get-ObjectProp $c "id")
        $cId = if ($rawId) { $rawId } else { "c_" + [guid]::NewGuid().ToString("N").Substring(0, 12) }
        $rawAuthor = [string](Get-ObjectProp $c "author")
        $cAuthor = if ($rawAuthor) { $rawAuthor } else { "Coach" }
        $rawUpdated = [string](Get-ObjectProp $c "updatedAt")
        $cUpdated = if ($rawUpdated) { $rawUpdated } else { (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssK") }
        $aName = [string](Get-ObjectProp $c "athleteName")
        if (-not $aName -and $aid -and $athletesByKey.ContainsKey($aid)) {
            $aName = $athletesByKey[$aid].name
        }

        [void]$normalizedComments.Add([ordered]@{
            id = $cId
            athleteId = $aid
            athleteName = $aName
            date = $cDate
            event = $cEvent
            text = $cText
            author = $cAuthor
            updatedAt = $cUpdated
        })
    }

    $coachPin = if ($null -ne $Config.PSObject.Properties["coachPin"] -and $Config.coachPin) { [string]$Config.coachPin } else { "2026" }
    $commentsApiUrl = if ($null -ne $Config.PSObject.Properties["commentsApiUrl"] -and $Config.commentsApiUrl) { [string]$Config.commentsApiUrl } else { "" }
    $attendanceApiUrl = if ($null -ne $Config.PSObject.Properties["attendanceApiUrl"] -and $Config.attendanceApiUrl) { [string]$Config.attendanceApiUrl } else { $commentsApiUrl }

    $outObj = [ordered]@{
        clubName = $Config.clubName
        sourceBaseUrl = $Config.sourceBaseUrl
        generatedAt = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssK")
        categoryOrder = $catOrder
        athletes = [object[]]$athletesOut.ToArray()
        results = $sortedResults
        entries = $sortedEntries
        relays = $sortedRelays
        relayEntries = $sortedRelayEntries
        clubRankings = [object[]]$sortedClubRankings.ToArray()
        comments = [object[]]$normalizedComments.ToArray()
        coachPin = $coachPin
        commentsApiUrl = $commentsApiUrl
        attendanceApiUrl = $attendanceApiUrl
    }
    if ($null -ne $Attendance) {
        $outObj["attendance"] = $Attendance
    }
    return $outObj
}

function Encrypt-DatasetJson([string]$PlaintextJson, [string]$Passphrase, [int]$Iterations = 150000) {
    if ([string]::IsNullOrEmpty($Passphrase)) {
        throw "Password squadra mancante. Passa -Password oppure imposta la variabile d'ambiente TEAM_PASSWORD."
    }

    $salt = New-Object byte[] 16
    $iv = New-Object byte[] 16
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($salt)
        $rng.GetBytes($iv)
    } finally {
        $rng.Dispose()
    }

    $passBytes = $Utf8NoBom.GetBytes($Passphrase)
    $kdf = New-Object System.Security.Cryptography.Rfc2898DeriveBytes($passBytes, $salt, $Iterations, [System.Security.Cryptography.HashAlgorithmName]::SHA256)
    try {
        $derived = $kdf.GetBytes(64)
    } finally {
        $kdf.Dispose()
    }

    $encKey = New-Object byte[] 32
    $macKey = New-Object byte[] 32
    [Array]::Copy($derived, 0, $encKey, 0, 32)
    [Array]::Copy($derived, 32, $macKey, 0, 32)

    $plainBytes = $Utf8NoBom.GetBytes($PlaintextJson)
    $aes = [System.Security.Cryptography.Aes]::Create()
    try {
        $aes.KeySize = 256
        $aes.Mode = [System.Security.Cryptography.CipherMode]::CBC
        $aes.Padding = [System.Security.Cryptography.PaddingMode]::PKCS7
        $aes.Key = $encKey
        $aes.IV = $iv
        $encryptor = $aes.CreateEncryptor()
        try {
            $cipherBytes = $encryptor.TransformFinalBlock($plainBytes, 0, $plainBytes.Length)
        } finally {
            $encryptor.Dispose()
        }
    } finally {
        $aes.Dispose()
    }

    $macInput = New-Object byte[] ($iv.Length + $cipherBytes.Length)
    [Array]::Copy($iv, 0, $macInput, 0, $iv.Length)
    [Array]::Copy($cipherBytes, 0, $macInput, $iv.Length, $cipherBytes.Length)

    $hmac = New-Object System.Security.Cryptography.HMACSHA256
    try {
        $hmac.Key = $macKey
        $macBytes = $hmac.ComputeHash($macInput)
    } finally {
        $hmac.Dispose()
    }

    return [ordered]@{
        version = 1
        alg = "PBKDF2-SHA256/AES-256-CBC/HMAC-SHA256"
        iterations = $Iterations
        salt = [Convert]::ToBase64String($salt)
        iv = [Convert]::ToBase64String($iv)
        mac = [Convert]::ToBase64String($macBytes)
        ciphertext = [Convert]::ToBase64String($cipherBytes)
        updatedAt = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssK")
    }
}

function Decrypt-DatasetJson([object]$Envelope, [string]$Passphrase) {
    $salt = [Convert]::FromBase64String([string]$Envelope.salt)
    $iv = [Convert]::FromBase64String([string]$Envelope.iv)
    $mac = [Convert]::FromBase64String([string]$Envelope.mac)
    $cipherBytes = [Convert]::FromBase64String([string]$Envelope.ciphertext)
    $iterations = if ($Envelope.iterations) { [int]$Envelope.iterations } else { 150000 }

    $passBytes = $Utf8NoBom.GetBytes($Passphrase)
    $kdf = New-Object System.Security.Cryptography.Rfc2898DeriveBytes($passBytes, $salt, $iterations, [System.Security.Cryptography.HashAlgorithmName]::SHA256)
    try {
        $derived = $kdf.GetBytes(64)
    } finally {
        $kdf.Dispose()
    }

    $encKey = New-Object byte[] 32
    $macKey = New-Object byte[] 32
    [Array]::Copy($derived, 0, $encKey, 0, 32)
    [Array]::Copy($derived, 32, $macKey, 0, 32)

    $macInput = New-Object byte[] ($iv.Length + $cipherBytes.Length)
    [Array]::Copy($iv, 0, $macInput, 0, $iv.Length)
    [Array]::Copy($cipherBytes, 0, $macInput, $iv.Length, $cipherBytes.Length)

    $hmac = New-Object System.Security.Cryptography.HMACSHA256
    try {
        $hmac.Key = $macKey
        $expectedMac = $hmac.ComputeHash($macInput)
    } finally {
        $hmac.Dispose()
    }

    if ($expectedMac.Length -ne $mac.Length) { throw "HMAC mismatch" }
    $diff = 0
    for ($i = 0; $i -lt $mac.Length; $i++) { $diff = $diff -bor ($expectedMac[$i] -bxor $mac[$i]) }
    if ($diff -ne 0) { throw "Password errata o dati corrotti (HMAC mismatch)" }

    $aes = [System.Security.Cryptography.Aes]::Create()
    try {
        $aes.KeySize = 256
        $aes.Mode = [System.Security.Cryptography.CipherMode]::CBC
        $aes.Padding = [System.Security.Cryptography.PaddingMode]::PKCS7
        $aes.Key = $encKey
        $aes.IV = $iv
        $decryptor = $aes.CreateDecryptor()
        try {
            $plainBytes = $decryptor.TransformFinalBlock($cipherBytes, 0, $cipherBytes.Length)
        } finally {
            $decryptor.Dispose()
        }
    } finally {
        $aes.Dispose()
    }

    return $Utf8NoBom.GetString($plainBytes)
}

function Get-DatasetFingerprint([object]$Dataset) {
    $relayEntries = if ($null -ne $Dataset.PSObject.Properties["relayEntries"]) { $Dataset.relayEntries } else { @() }
    $clubRankings = if ($null -ne $Dataset.PSObject.Properties["clubRankings"]) { $Dataset.clubRankings } else { @() }
    $comments = if ($null -ne $Dataset.PSObject.Properties["comments"]) { $Dataset.comments } else { @() }
    $attendance = if ($null -ne $Dataset.PSObject.Properties["attendance"]) { $Dataset.attendance } else { $null }
    $core = [ordered]@{
        clubName = $Dataset.clubName
        athletes = $Dataset.athletes
        results = $Dataset.results
        entries = $Dataset.entries
        relays = $Dataset.relays
        relayEntries = $relayEntries
        clubRankings = $clubRankings
        comments = $comments
        attendance = $attendance
    }
    return ($core | ConvertTo-Json -Depth 10 -Compress)
}

# === ESECUZIONE PRINCIPALE ===
if ($MyInvocation.InvocationName -ne '.') {
    $config = Read-Utf8File $ConfigPath | ConvertFrom-Json
    $localConfigPath = Join-Path $rootDir "config.local.json"
    if (Test-Path $localConfigPath) {
        try {
            $localConfig = Read-Utf8File $localConfigPath | ConvertFrom-Json
            foreach ($p in $localConfig.PSObject.Properties) {
                if ($null -ne $p.Value -and $p.Value -ne "") {
                    $config.($p.Name) = $p.Value
                }
            }
        } catch {}
    }
    $baseUrl = $config.sourceBaseUrl.TrimEnd('/')
    $clubRegex = $config.clubMatchRegex

    $officialResults = New-Object System.Collections.Generic.List[object]
    $startlistEntries = New-Object System.Collections.Generic.List[object]
    $relays = New-Object System.Collections.Generic.List[object]
    $startlistRelays = New-Object System.Collections.Generic.List[object]
    $manualResults = New-Object System.Collections.Generic.List[object]
    $clubRankings = New-Object System.Collections.Generic.List[object]
    $commentsList = New-Object System.Collections.Generic.List[object]

    if (-not $SkipRemote) {
        Write-Host "Scarico indice manifestazioni da $baseUrl..."
        $areaHtml = Fetch-UrlUtf8 "$baseUrl$($config.publicAreaPath)"
        $resultsIndexHtml = Fetch-UrlUtf8 "$baseUrl$($config.resultsPath)"
        $startlistIndexHtml = Fetch-UrlUtf8 "$baseUrl$($config.startlistPath)"

        # 1) Risultati ufficiali / live
        $resDiscovery = Discover-MeetPages $baseUrl $areaHtml $resultsIndexHtml $config.resultsPath
        $resParsedHome = Parse-SlmPage $resultsIndexHtml "official" $clubRegex $config.defaultPoolLength $resDiscovery.MeetMeta "$baseUrl$($config.resultsPath)"
        foreach ($r in $resParsedHome.Records) { [void]$officialResults.Add($r) }
        foreach ($rel in $resParsedHome.Relays) { [void]$relays.Add($rel) }
        foreach ($cr in $resParsedHome.ClubRankings) { [void]$clubRankings.Add($cr) }

        foreach ($u in $resDiscovery.Urls) {
            try {
                $html = Fetch-UrlUtf8 $u
                $parsed = Parse-SlmPage $html "official" $clubRegex $config.defaultPoolLength $resDiscovery.MeetMeta $u
                foreach ($r in $parsed.Records) { [void]$officialResults.Add($r) }
                foreach ($rel in $parsed.Relays) { [void]$relays.Add($rel) }
                foreach ($cr in $parsed.ClubRankings) { [void]$clubRankings.Add($cr) }
            } catch {
                Write-Warning "Impossibile leggere pagina risultati $u : $($_.Exception.Message)"
            }
        }

        # 2) Startlist pubbliche (anagrafica + iscrizioni + staffette iscritte)
        $slDiscovery = Discover-MeetPages $baseUrl $areaHtml $startlistIndexHtml $config.startlistPath
        $slUrls = if ($slDiscovery.Urls.Count -gt 0) { @($slDiscovery.Urls) } else { @("$baseUrl$($config.startlistPath)") }
        foreach ($u in ($slUrls | Select-Object -Unique)) {
            try {
                $html = Fetch-UrlUtf8 $u
                $parsed = Parse-SlmPage $html "startlist" $clubRegex $config.defaultPoolLength $slDiscovery.MeetMeta $u
                foreach ($r in $parsed.Records) { [void]$startlistEntries.Add($r) }
                foreach ($rel in $parsed.Relays) { [void]$startlistRelays.Add($rel) }
            } catch {
                Write-Warning "Impossibile leggere pagina startlist $u : $($_.Exception.Message)"
            }
        }
    }

    # 3) Eventuali dati storici/manuali locali o da Google Sheet CSV
    $dataDir = Join-Path $rootDir "data"
    if (Test-Path $dataDir) {
        $histFiles = @(Get-ChildItem -Path $dataDir -Filter "historical_*.csv" -ErrorAction SilentlyContinue | Sort-Object Name)
        foreach ($hf in $histFiles) {
            Write-Host "Carico storico locale da $($hf.Name)..."
            $hText = Read-Utf8File $hf.FullName
            foreach ($m in @(Parse-ManualCsv $hText $config.defaultPoolLength $config.clubName "historical")) {
                [void]$manualResults.Add($m)
            }
        }
    }
    if ($ManualCsvPath -and (Test-Path $ManualCsvPath)) {
        Write-Host "Carico dati manuali locali da $ManualCsvPath..."
        $csvText = Read-Utf8File $ManualCsvPath
        foreach ($m in @(Parse-ManualCsv $csvText $config.defaultPoolLength $config.clubName "manual")) {
            [void]$manualResults.Add($m)
        }
    }
    if (-not [string]::IsNullOrWhiteSpace($ManualCsvUrl)) {
        Write-Host "Carico dati manuali remoti da Google Sheets CSV..."
        try {
            $remoteCsv = Fetch-UrlUtf8 $ManualCsvUrl
            foreach ($m in @(Parse-ManualCsv $remoteCsv $config.defaultPoolLength $config.clubName "manual")) {
                [void]$manualResults.Add($m)
            }
        } catch {
            Write-Warning "Impossibile leggere MANUAL_CSV_URL: $($_.Exception.Message)"
        }
    }

    # 3b) Preserva eventuali record storici gia cifrati in team-data.enc.json (utile su GitHub Actions)
    $existingPlainDataset = $null
    if (Test-Path $OutputPath) {
        try {
            $existingEnv = Read-Utf8File $OutputPath | ConvertFrom-Json
            $existingPlainDataset = Decrypt-DatasetJson $existingEnv $Password | ConvertFrom-Json
            $existingAthletesById = @{}
            foreach ($ea in @($existingPlainDataset.athletes)) {
                $existingAthletesById[$ea.id] = $ea
            }
            foreach ($er in @($existingPlainDataset.results)) {
                if ($er.sourceType -eq "historical") {
                    $ea = if ($existingAthletesById.ContainsKey($er.athleteId)) { $existingAthletesById[$er.athleteId] } else { $null }
                    $aName = if ($ea) { $ea.name } else { $er.athleteId }
                    [void]$manualResults.Add([pscustomobject]@{
                        meetId = "historical"
                        meet = $er.meet
                        date = $er.date
                        city = $er.city
                        pool = $er.pool
                        event = $er.event
                        category = $er.category
                        gender = $er.gender
                        athleteRaw = $aName
                        athleteName = $aName
                        birthYear = if ($ea) { $ea.birthYear } else { $null }
                        tessera = if ($ea) { $ea.tessera } else { "" }
                        club = $config.clubName
                        time = $er.time
                        timeCs = $er.timeCs
                        status = $er.status
                        position = $er.position
                        notes = $er.notes
                        sourceType = "historical"
                        isLive = $false
                        sourceUrl = ""
                    })
                }
            }
            if ($null -ne $existingPlainDataset.PSObject.Properties["relays"]) {
                foreach ($erel in @($existingPlainDataset.relays)) {
                    if ($null -ne $erel.PSObject.Properties["sourceType"] -and $erel.sourceType -eq "historical") {
                        [void]$relays.Add($erel)
                    }
                }
            }
            if ($null -ne $existingPlainDataset.PSObject.Properties["clubRankings"]) {
                foreach ($ecr in @($existingPlainDataset.clubRankings)) {
                    if ($null -ne $ecr -and $ecr.type -ne "Master" -and $ecr.title -notmatch '(?i)Master') {
                        [void]$clubRankings.Add($ecr)
                    }
                }
            }
            if ($null -ne $existingPlainDataset.PSObject.Properties["comments"]) {
                foreach ($ec in @($existingPlainDataset.comments)) {
                    if ($null -ne $ec) {
                        [void]$commentsList.Add($ec)
                    }
                }
            }
        } catch {
            $existingPlainDataset = $null
        }
    }

    # 3c) Commenti tecnici da file CSV locali (data/commenti.csv, ecc.)
    $commentCandidates = @(
        (Join-Path $dataDir "commenti.csv"),
        (Join-Path $dataDir "comments.csv"),
        (Join-Path $rootDir "commenti.csv")
    ) + @(Get-ChildItem -Path $dataDir -Filter "*comment*.csv" -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })

    foreach ($cf in ($commentCandidates | Select-Object -Unique)) {
        if ($cf -and (Test-Path $cf)) {
            Write-Host "Carico commenti tecnici da $cf..."
            $cText = Read-Utf8File $cf
            foreach ($c in @(Parse-CommentsCsv $cText)) {
                [void]$commentsList.Add($c)
            }
        }
    }

    $commentsUrl = if ($null -ne $config.PSObject.Properties["commentsApiUrl"] -and $config.commentsApiUrl) { $config.commentsApiUrl } else { $env:COMMENTS_CSV_URL }
    if ($commentsUrl) {
        try {
            Write-Host "Verifico commenti remoti da $commentsUrl..."
            $remCommentsCsv = Fetch-UrlUtf8 $commentsUrl
            if ($remCommentsCsv -and $remCommentsCsv.Length -gt 10) {
                if ($remCommentsCsv.TrimStart().StartsWith('{') -or $remCommentsCsv.TrimStart().StartsWith('[')) {
                    $jsonParsed = $remCommentsCsv | ConvertFrom-Json
                    $rawItems = if ($jsonParsed.comments) { $jsonParsed.comments } else { $jsonParsed }
                    foreach ($jc in @($rawItems)) { [void]$commentsList.Add($jc) }
                } else {
                    foreach ($c in @(Parse-CommentsCsv $remCommentsCsv)) { [void]$commentsList.Add($c) }
                }
            }
        } catch {
            Write-Warning "Impossibile leggere commenti remoti: $($_.Exception.Message)"
        }
    }

    # 3c-bis) Presenze allenamenti dal cloud (Google Sheets) o da file locale PC / snapshot precedente
    $attendanceObj = $null
    if ($existingPlainDataset -and $null -ne $existingPlainDataset.PSObject.Properties["attendance"]) {
        $attendanceObj = $existingPlainDataset.attendance
    }
    $localAttPath = Join-Path $dataDir "presenze.local.json"
    if (Test-Path $localAttPath) {
        try {
            $localAttRaw = Read-Utf8File $localAttPath
            if ($localAttRaw -and $localAttRaw.Trim().StartsWith('{')) {
                $attendanceObj = $localAttRaw | ConvertFrom-Json
                Write-Host "Carico presenze locali da $localAttPath..."
            }
        } catch {
            Write-Warning "Impossibile leggere presenze locali: $($_.Exception.Message)"
        }
    }
    $attendanceUrl = if ($null -ne $config.PSObject.Properties["attendanceApiUrl"] -and $config.attendanceApiUrl) { $config.attendanceApiUrl } else { $commentsUrl }
    if ($attendanceUrl) {
        try {
            $sep = if ($attendanceUrl.Contains("?")) { "&" } else { "?" }
            $attEndpoint = "$attendanceUrl${sep}type=attendance"
            Write-Host "Verifico presenze remote da $attEndpoint..."
            $remAttRaw = Fetch-UrlUtf8 $attEndpoint
            if ($remAttRaw -and $remAttRaw.TrimStart().StartsWith('{')) {
                $attParsed = $remAttRaw | ConvertFrom-Json
                if ($null -ne $attParsed.PSObject.Properties["attendance"] -and $null -ne $attParsed.attendance) {
                    $attendanceObj = $attParsed.attendance
                    Write-Host "Presenze remote sincronizzate dal cloud."
                }
            }
        } catch {
            Write-Warning "Impossibile leggere presenze remote: $($_.Exception.Message)"
        }
    }

    # 3d) Anagrafica tesserati da export.csv / roster.csv / atleti.csv
    $rosterAthletes = New-Object System.Collections.Generic.List[object]
    $rosterCandidates = @(
        (Join-Path $dataDir "export.csv"),
        (Join-Path $rootDir "export.csv")
    ) + @(Get-ChildItem -Path $dataDir -Filter "*export*.csv" -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName }) +
        @(Get-ChildItem -Path $dataDir -Filter "*roster*.csv" -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName }) +
        @(Get-ChildItem -Path $dataDir -Filter "*atleti*.csv" -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })

    foreach ($rf in ($rosterCandidates | Select-Object -Unique)) {
        if ($rf -and (Test-Path $rf)) {
            Write-Host "Carico anagrafica atleti da $rf..."
            $rText = Read-Utf8File $rf
            foreach ($ra in @(Parse-RosterCsv $rText)) {
                [void]$rosterAthletes.Add($ra)
            }
        }
    }

    # Preserva anagrafica atleti da dataset precedente cifrato (utile su GitHub Actions)
    if ($existingPlainDataset -and $existingPlainDataset.athletes) {
        foreach ($ea in @($existingPlainDataset.athletes)) {
            [void]$rosterAthletes.Add([pscustomobject]@{
                athleteRaw = $ea.name
                athleteName = $ea.name
                birthYear = $ea.birthYear
                gender = $ea.gender
                tessera = $ea.tessera
                category = $ea.category
            })
        }
    }

    $dataset = Build-Dataset $officialResults.ToArray() $manualResults.ToArray() $startlistEntries.ToArray() $relays.ToArray() $config $startlistRelays.ToArray() $rosterAthletes.ToArray() $clubRankings.ToArray() $commentsList.ToArray() $attendanceObj
    $datasetJson = $dataset | ConvertTo-Json -Depth 10 -Compress

    if ($PlaintextTestOutput) {
        Write-Utf8File $PlaintextTestOutput ($dataset | ConvertTo-Json -Depth 10)
    }

    $skipWrite = $false
    if (-not $Force -and $null -ne $existingPlainDataset) {
        if ((Get-DatasetFingerprint $existingPlainDataset) -eq (Get-DatasetFingerprint $dataset)) {
            $skipWrite = $true
        }
    }

    if ($skipWrite) {
        Write-Host ("Nessuna modifica rispetto ai dati gia salvati (Atleti: {0} | Risultati: {1} | Iscrizioni: {2} | Commenti: {3} | Classifiche società: {4})." -f $dataset.athletes.Count, $dataset.results.Count, $dataset.entries.Count, $dataset.comments.Count, $dataset.clubRankings.Count)
    } else {
        $encryptedEnvelope = Encrypt-DatasetJson $datasetJson $Password
        $envelopeJson = $encryptedEnvelope | ConvertTo-Json -Depth 5
        Write-Utf8File $OutputPath $envelopeJson
        Write-Host ("Completato! Atleti: {0} | Risultati: {1} | Staffette: {2} | Iscrizioni: {3} | Staffette startlist: {4} | Commenti: {5} | Classifiche società: {6} -> {7}" -f $dataset.athletes.Count, $dataset.results.Count, $dataset.relays.Count, $dataset.entries.Count, $dataset.relayEntries.Count, $dataset.comments.Count, $dataset.clubRankings.Count, $OutputPath)
    }
}
