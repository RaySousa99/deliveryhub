$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$localDir = Join-Path $PSScriptRoot '.local'
$precisaIniciar = $false
foreach ($porta in 3000,8000) {
    if (!(Get-NetTCPConnection -State Listen -LocalPort $porta -ErrorAction SilentlyContinue)) {
        $precisaIniciar = $true
    }
}
$workerPidFile = Join-Path $localDir 'backup-worker.pid'
$workerAtivo = $false
if (Test-Path -LiteralPath $workerPidFile) {
    $workerProcessId = [int](Get-Content -LiteralPath $workerPidFile)
    $workerProcess = Get-CimInstance Win32_Process -Filter "ProcessId=$workerProcessId" -ErrorAction SilentlyContinue
    $workerAtivo = $workerProcess -and $workerProcess.CommandLine -match 'manage.py.*agendar_backups.*config.settings.local'
}
if ($precisaIniciar -or !$workerAtivo) {
    & (Join-Path $PSScriptRoot 'iniciar-local.ps1') *>> (Join-Path $localDir 'inicializacao-automatica.log')
}
& (Join-Path $PSScriptRoot 'backend\.venv\Scripts\python.exe') backend/manage.py verificar_operacao --settings=config.settings.local *> (Join-Path $localDir 'monitor-local.log')
if ($LASTEXITCODE -ne 0) { throw 'Verificacao operacional falhou. Consulte .local\monitor-local.log.' }
