param(
    [int]$Port = 8765,
    [switch]$NoOpen
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = [System.IO.Path]::GetFullPath((Split-Path -Parent $scriptDir))

$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".webmanifest" = "application/manifest+json; charset=utf-8"
    ".svg"  = "image/svg+xml"
    ".png"  = "image/png"
    ".ico"  = "image/x-icon"
}

$attendanceFile = [System.IO.Path]::GetFullPath((Join-Path $rootDir "data\presenze.local.json"))
$goalsFile = [System.IO.Path]::GetFullPath((Join-Path $rootDir "data\obiettivi.local.json"))
$trophiesFile = [System.IO.Path]::GetFullPath((Join-Path $rootDir "data\trofei.local.json"))

function Send-JsonResponse {
    param(
        [System.Net.HttpListenerContext]$Context,
        [int]$StatusCode,
        [string]$JsonText
    )
    $Context.Response.StatusCode = $StatusCode
    $Context.Response.ContentType = "application/json; charset=utf-8"
    $Context.Response.Headers.Add("Cache-Control", "no-store")
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($JsonText)
    $Context.Response.ContentLength64 = $bytes.Length
    $Context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $Context.Response.OutputStream.Close()
}

$listener = New-Object System.Net.HttpListener
$prefix = "http://127.0.0.1:$Port/"
$listener.Prefixes.Add($prefix)
$listener.Start()

Write-Host "Server locale Dinamica Sport avviato su $prefix"
Write-Host "Archivio presenze locale: $attendanceFile"
Write-Host "Archivio obiettivi locale: $goalsFile"
Write-Host "Archivio trofei locale: $trophiesFile"
Write-Host "Premi CTRL+C per chiudere."

if (-not $NoOpen) {
    Start-Process $prefix
}

try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        $reqPath = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
        $method = $ctx.Request.HttpMethod.ToUpperInvariant()

        if ($reqPath -eq "api/local/attendance") {
            try {
                if ($method -eq "GET") {
                    if (Test-Path $attendanceFile -PathType Leaf) {
                        $raw = [System.IO.File]::ReadAllText($attendanceFile, [System.Text.Encoding]::UTF8)
                        if ([string]::IsNullOrWhiteSpace($raw)) {
                            Send-JsonResponse -Context $ctx -StatusCode 200 -JsonText '{"available":true,"data":null}'
                        } else {
                            Send-JsonResponse -Context $ctx -StatusCode 200 -JsonText ("{""available"":true,""data"":" + $raw + "}")
                        }
                    } else {
                        Send-JsonResponse -Context $ctx -StatusCode 200 -JsonText '{"available":true,"data":null}'
                    }
                    continue
                }

                if ($method -eq "POST") {
                    $reader = New-Object System.IO.StreamReader($ctx.Request.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    if ([string]::IsNullOrWhiteSpace($body)) {
                        Send-JsonResponse -Context $ctx -StatusCode 400 -JsonText '{"ok":false,"error":"Empty body"}'
                        continue
                    }

                    # Valida che il contenuto sia JSON valido prima di salvare
                    $null = $body | ConvertFrom-Json

                    $parentDir = Split-Path -Parent $attendanceFile
                    if (-not (Test-Path $parentDir)) {
                        New-Item -ItemType Directory -Path $parentDir -Force | Out-Null
                    }

                    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
                    $tmpFile = "$attendanceFile.tmp"
                    [System.IO.File]::WriteAllText($tmpFile, $body, $utf8NoBom)
                    Move-Item -Path $tmpFile -Destination $attendanceFile -Force

                    $savedAt = (Get-Date).ToUniversalTime().ToString("o")
                    Send-JsonResponse -Context $ctx -StatusCode 200 -JsonText ("{""ok"":true,""savedAt"":""" + $savedAt + """}")
                    continue
                }

                Send-JsonResponse -Context $ctx -StatusCode 405 -JsonText '{"ok":false,"error":"Method not allowed"}'
                continue
            } catch {
                $errMsg = ($_.Exception.Message -replace '\\', '\\' -replace '"', '\"' -replace "`r|`n", ' ')
                Send-JsonResponse -Context $ctx -StatusCode 500 -JsonText ("{""ok"":false,""error"":""" + $errMsg + """}")
                continue
            }
        }

        if ($reqPath -eq "api/local/goals") {
            try {
                if ($method -eq "GET") {
                    if (Test-Path $goalsFile -PathType Leaf) {
                        $raw = [System.IO.File]::ReadAllText($goalsFile, [System.Text.Encoding]::UTF8)
                        if ([string]::IsNullOrWhiteSpace($raw)) {
                            Send-JsonResponse -Context $ctx -StatusCode 200 -JsonText '{"available":true,"goals":[]}'
                        } else {
                            Send-JsonResponse -Context $ctx -StatusCode 200 -JsonText ("{""available"":true,""goals"":" + $raw + "}")
                        }
                    } else {
                        Send-JsonResponse -Context $ctx -StatusCode 200 -JsonText '{"available":true,"goals":[]}'
                    }
                    continue
                }

                if ($method -eq "POST") {
                    $reader = New-Object System.IO.StreamReader($ctx.Request.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    if ([string]::IsNullOrWhiteSpace($body)) {
                        Send-JsonResponse -Context $ctx -StatusCode 400 -JsonText '{"ok":false,"error":"Empty body"}'
                        continue
                    }

                    $null = $body | ConvertFrom-Json

                    $parentDir = Split-Path -Parent $goalsFile
                    if (-not (Test-Path $parentDir)) {
                        New-Item -ItemType Directory -Path $parentDir -Force | Out-Null
                    }

                    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
                    $tmpFile = "$goalsFile.tmp"
                    [System.IO.File]::WriteAllText($tmpFile, $body, $utf8NoBom)
                    Move-Item -Path $tmpFile -Destination $goalsFile -Force

                    $savedAt = (Get-Date).ToUniversalTime().ToString("o")
                    Send-JsonResponse -Context $ctx -StatusCode 200 -JsonText ("{""ok"":true,""savedAt"":""" + $savedAt + """}")
                    continue
                }

                Send-JsonResponse -Context $ctx -StatusCode 405 -JsonText '{"ok":false,"error":"Method not allowed"}'
                continue
            } catch {
                $errMsg = ($_.Exception.Message -replace '\\', '\\' -replace '"', '\"' -replace "`r|`n", ' ')
                Send-JsonResponse -Context $ctx -StatusCode 500 -JsonText ("{""ok"":false,""error"":""" + $errMsg + """}")
                continue
            }
        }

        if ($reqPath -eq "api/local/trophies") {
            try {
                if ($method -eq "GET") {
                    if (Test-Path $trophiesFile -PathType Leaf) {
                        $raw = [System.IO.File]::ReadAllText($trophiesFile, [System.Text.Encoding]::UTF8)
                        if ([string]::IsNullOrWhiteSpace($raw)) {
                            Send-JsonResponse -Context $ctx -StatusCode 200 -JsonText '{"available":true,"trophies":[]}'
                        } else {
                            Send-JsonResponse -Context $ctx -StatusCode 200 -JsonText ("{""available"":true,""trophies"":" + $raw + "}")
                        }
                    } else {
                        Send-JsonResponse -Context $ctx -StatusCode 200 -JsonText '{"available":true,"trophies":[]}'
                    }
                    continue
                }

                if ($method -eq "POST") {
                    $reader = New-Object System.IO.StreamReader($ctx.Request.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    if ([string]::IsNullOrWhiteSpace($body)) {
                        Send-JsonResponse -Context $ctx -StatusCode 400 -JsonText '{"ok":false,"error":"Empty body"}'
                        continue
                    }

                    $null = $body | ConvertFrom-Json

                    $parentDir = Split-Path -Parent $trophiesFile
                    if (-not (Test-Path $parentDir)) {
                        New-Item -ItemType Directory -Path $parentDir -Force | Out-Null
                    }

                    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
                    $tmpFile = "$trophiesFile.tmp"
                    [System.IO.File]::WriteAllText($tmpFile, $body, $utf8NoBom)
                    Move-Item -Path $tmpFile -Destination $trophiesFile -Force

                    $savedAt = (Get-Date).ToUniversalTime().ToString("o")
                    Send-JsonResponse -Context $ctx -StatusCode 200 -JsonText ("{""ok"":true,""savedAt"":""" + $savedAt + """}")
                    continue
                }

                Send-JsonResponse -Context $ctx -StatusCode 405 -JsonText '{"ok":false,"error":"Method not allowed"}'
                continue
            } catch {
                $errMsg = ($_.Exception.Message -replace '\\', '\\' -replace '"', '\"' -replace "`r|`n", ' ')
                Send-JsonResponse -Context $ctx -StatusCode 500 -JsonText ("{""ok"":false,""error"":""" + $errMsg + """}")
                continue
            }
        }

        if ([string]::IsNullOrWhiteSpace($reqPath)) { $reqPath = "index.html" }

        $safeRel = $reqPath -replace '/', [System.IO.Path]::DirectorySeparatorChar
        $fullPath = [System.IO.Path]::GetFullPath((Join-Path $rootDir $safeRel))

        if (-not $fullPath.StartsWith($rootDir, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $fullPath -PathType Leaf)) {
            $ctx.Response.StatusCode = 404
            $errBytes = [System.Text.Encoding]::UTF8.GetBytes("Not found")
            $ctx.Response.OutputStream.Write($errBytes, 0, $errBytes.Length)
            $ctx.Response.OutputStream.Close()
            continue
        }

        $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
        $ctx.Response.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
        $ctx.Response.Headers.Add("Cache-Control", "no-store")
        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
        $ctx.Response.ContentLength64 = $bytes.Length
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        $ctx.Response.OutputStream.Close()
    }
} finally {
    $listener.Stop()
    $listener.Close()
}

