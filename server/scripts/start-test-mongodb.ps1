$ErrorActionPreference = "Stop"

$serverRoot = Join-Path $env:ProgramFiles "MongoDB\Server"
$mongodPath = Get-ChildItem -Path $serverRoot -Filter "mongod.exe" -File -Recurse -ErrorAction SilentlyContinue |
  Sort-Object -Property FullName -Descending |
  Select-Object -First 1 -ExpandProperty FullName

if (-not $mongodPath) {
  throw "MongoDB Server was not found under $serverRoot."
}

if (Get-NetTCPConnection -LocalPort 27018 -State Listen -ErrorAction SilentlyContinue) {
  throw "Port 27018 is already in use. Stop only the process you intend to replace before retrying."
}

$dataPath = Join-Path $env:LOCALAPPDATA "RentLoop\mongo-rs0"
$logDirectory = Join-Path $env:LOCALAPPDATA "RentLoop\logs"
$logPath = Join-Path $logDirectory "mongo-rs0.log"
New-Item -ItemType Directory -Force -Path $dataPath, $logDirectory | Out-Null

& $mongodPath --dbpath $dataPath --port 27018 --bind_ip 127.0.0.1 --replSet rs0 --logpath $logPath --logappend
