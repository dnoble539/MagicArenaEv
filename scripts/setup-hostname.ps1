<#
.SYNOPSIS
  Macht die App unter http://magic-arena-ev.test erreichbar (Zeile in der hosts-Datei).
.DESCRIPTION
  Braucht Administratorrechte, beliebig oft wiederholbar. Aus einer normalen PowerShell im Projektordner:
    Start-Process powershell -Verb RunAs -ArgumentList "-NoExit -ExecutionPolicy Bypass -File ""$PWD\scripts\setup-hostname.ps1"""
  Mit -Remove hinter dem Dateinamen verschwindet der Eintrag wieder.
.PARAMETER Remove
  Entfernt nur die Zeile, die dieses Skript eingetragen hat.
.PARAMETER HostsPath
  Andere Datei, zum Ausprobieren.
#>
[CmdletBinding()]
param(
    [switch]$Remove,
    [string]$HostsPath = "$env:SystemRoot\System32\drivers\etc\hosts"
)

$ErrorActionPreference = 'Stop'
$address = '127.0.0.1'
$hostName = 'magic-arena-ev.test'
$ownLine = "$address $hostName # magic-arena-ev"
# Latin-1 bildet jedes Byte auf genau ein Zeichen ab, fremder Inhalt bleibt also unangetastet.
$latin1 = [Text.Encoding]::GetEncoding(28591)

function Stop-WithMessage([string]$Message) {
    Write-Host $Message -ForegroundColor Red
    exit 1
}

function Get-HostAddress([string]$Content) {
    foreach ($line in $Content -split '\r?\n') {
        $fields = @(($line -replace '#.*').Trim() -split '\s+')
        if ($fields.Count -gt 1 -and $fields[1..($fields.Count - 1)] -contains $hostName) { $fields[0] }
    }
}

if (-not (Test-Path -LiteralPath $HostsPath -PathType Leaf)) { Stop-WithMessage "Datei nicht gefunden: $HostsPath" }
$path = (Resolve-Path -LiteralPath $HostsPath).ProviderPath
$content = $latin1.GetString([IO.File]::ReadAllBytes($path))

try {
    if ($Remove) {
        $rest = $content -creplace "(?m)^$([regex]::Escape($ownLine))[ \t]*(\r?\n|\z)"
        if ($rest -ceq $content) {
            Write-Host "Nichts zu entfernen in $path"
            exit 0
        }
        $backup = "$path.magic-arena-ev.bak"
        [IO.File]::Copy($path, $backup, $true)
        [IO.File]::WriteAllBytes($path, $latin1.GetBytes($rest))
        Write-Host "Entfernt: $ownLine (vorheriger Stand: $backup)"
        exit 0
    }

    $found = @(Get-HostAddress $content)
    $foreign = @($found | Where-Object { $_ -ne $address })
    if ($foreign) { Stop-WithMessage "$hostName zeigt in $path schon auf $($foreign -join ', '). Bitte diese Zeile zuerst selbst entfernen." }
    if ($found) {
        Write-Host "Schon eingetragen: $address $hostName"
        exit 0
    }

    # Nur am Ende erweitern: Was schon in der Datei steht, wird nicht neu geschrieben.
    $newline = if ($content -match '(?<!\r)\n') { "`n" } else { "`r`n" }
    $separator = if ($content -and -not $content.EndsWith("`n")) { $newline }
    [IO.File]::AppendAllText($path, "$separator$ownLine$newline", [Text.Encoding]::ASCII)
    Write-Host "Eingetragen: $ownLine"
}
catch [UnauthorizedAccessException] {
    Stop-WithMessage "Keine Schreibrechte: $path`nBitte PowerShell als Administrator starten und das Skript noch einmal aufrufen."
}
