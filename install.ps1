$ErrorActionPreference = 'Stop'
$version = '0.1.1'
$base = "https://github.com/raindotdev/markitdown-desktop/releases/download/markdwn-v$version"
$machine = $env:PROCESSOR_ARCHITEW6432
if (-not $machine) { $machine = $env:PROCESSOR_ARCHITECTURE }
$arch = switch ($machine) {
    'AMD64' { 'x64' }
    'ARM64' { 'arm64' }
    default { throw 'markdwn supports 64-bit Windows on Intel/AMD or ARM.' }
}

$asset = "markdwn-windows-$arch-setup.exe"
$work = Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid().ToString())
$exe = Join-Path $work $asset
$checksum = "$exe.sha256"
New-Item -ItemType Directory -Path $work | Out-Null
try {
    Invoke-WebRequest -UseBasicParsing -Uri "$base/$asset" -OutFile $exe
    Invoke-WebRequest -UseBasicParsing -Uri "$base/$asset.sha256" -OutFile $checksum
    $expected = ((Get-Content -Raw -LiteralPath $checksum).Trim() -split '\s+')[0]
    if ($expected -ne (Get-FileHash -Algorithm SHA256 -LiteralPath $exe).Hash) {
        throw 'Checksum mismatch; nothing installed.'
    }
    Set-Content -LiteralPath $exe -Stream Zone.Identifier -Encoding ascii -Value "[ZoneTransfer]`r`nZoneId=3"
    $installer = Start-Process -FilePath $exe -Wait -PassThru
    if ($installer.ExitCode -ne 0) { throw "Installer exited with code $($installer.ExitCode)." }
} finally {
    Remove-Item -LiteralPath $work -Recurse -Force
}
