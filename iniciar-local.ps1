$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$localDir = Join-Path $PSScriptRoot '.local'
$pgBin = 'C:\Program Files\PostgreSQL\18\bin'
$pgData = Join-Path $localDir 'postgres'
$python = Join-Path $PSScriptRoot 'backend\.venv\Scripts\python.exe'
if (!(Test-Path '.env.local') -or !(Test-Path "$pgData\PG_VERSION")) {
    throw 'Ambiente local ainda nao configurado. Consulte LEIA-ME-LOCAL.md.'
}
& "$pgBin\pg_ctl.exe" status -D $pgData *> $null
if ($LASTEXITCODE -ne 0) {
    & "$pgBin\pg_ctl.exe" start -D $pgData -l "$localDir\postgres.log" -w
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao iniciar PostgreSQL. Veja .local\postgres.log.' }
}
& $python backend/manage.py migrate --settings=config.settings.local --noinput
if ($LASTEXITCODE -ne 0) { throw 'Falha ao aplicar migracoes.' }
& $python backend/manage.py proteger_backups --settings=config.settings.local
if ($LASTEXITCODE -ne 0) { throw 'Falha ao proteger arquivos de backup antigos.' }
& $python backend/manage.py proteger_documentos --settings=config.settings.local
if ($LASTEXITCODE -ne 0) { throw 'Falha ao proteger anexos financeiros antigos.' }
& $python backend/manage.py configurar_cargos --settings=config.settings.local
if ($LASTEXITCODE -ne 0) { throw 'Falha ao verificar cargos iniciais.' }
$workerPidFile = Join-Path $localDir 'backup-worker.pid'
$workerAtivo = $false
if (Test-Path $workerPidFile) {
    $workerProcessId = [int](Get-Content -LiteralPath $workerPidFile)
    $workerProcess = Get-CimInstance Win32_Process -Filter "ProcessId=$workerProcessId" -ErrorAction SilentlyContinue
    $workerAtivo = $workerProcess -and $workerProcess.CommandLine -match 'manage.py.*agendar_backups.*config.settings.local'
}
if (!$workerAtivo) {
    $worker = Start-Process -FilePath $python -ArgumentList '-u','manage.py','agendar_backups','--settings=config.settings.local' -WorkingDirectory "$PSScriptRoot\backend" -WindowStyle Hidden -RedirectStandardOutput "$localDir\backup-worker.log" -RedirectStandardError "$localDir\backup-worker-error.log" -PassThru
    $worker.Id | Set-Content -LiteralPath $workerPidFile
}
foreach ($port in 8000,3000) {
    if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) {
        Write-Host "Porta $port ja esta em uso; servico nao sera iniciado novamente."
        continue
    }
    if ($port -eq 8000) {
        $process = Start-Process -FilePath $python -ArgumentList 'manage.py','runserver','127.0.0.1:8000','--settings=config.settings.local','--noreload' -WorkingDirectory "$PSScriptRoot\backend" -WindowStyle Hidden -RedirectStandardOutput "$localDir\backend.log" -RedirectStandardError "$localDir\backend-error.log" -PassThru
    } else {
        $node = (Get-Command node.exe).Source
        $process = Start-Process -FilePath $node -ArgumentList 'node_modules/next/dist/bin/next','dev','--hostname','127.0.0.1' -WorkingDirectory "$PSScriptRoot\frontend" -WindowStyle Hidden -RedirectStandardOutput "$localDir\frontend.log" -RedirectStandardError "$localDir\frontend-error.log" -PassThru
    }
    $process.Id | Set-Content "$localDir\$port.pid"
}
foreach ($port in 8000,3000) {
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) {
            $ready = $true
            break
        }
        Start-Sleep -Seconds 1
    }
    if (!$ready) { throw "Servico na porta $port nao iniciou. Consulte os logs em .local." }
}
Write-Host 'Sistema: http://localhost:3000'
Write-Host 'API: http://localhost:8000/api/v1/docs/'
Write-Host 'Logs em .local. Para encerrar: .\parar-local.ps1'
