$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$workerPidFile = '.local\backup-worker.pid'
if (Test-Path $workerPidFile) {
    $workerProcessId = [int](Get-Content -LiteralPath $workerPidFile)
    $workerProcess = Get-CimInstance Win32_Process -Filter "ProcessId=$workerProcessId" -ErrorAction SilentlyContinue
    if ($workerProcess -and $workerProcess.CommandLine -match 'manage.py.*agendar_backups.*config.settings.local') {
        & taskkill.exe /PID $workerProcessId /T /F
    }
    Remove-Item -LiteralPath $workerPidFile
}
foreach ($port in 3000,8000) {
    $pidFile = ".local\$port.pid"
    if (Test-Path $pidFile) {
        $savedPid = [int](Get-Content $pidFile)
        $process = Get-CimInstance Win32_Process -Filter "ProcessId=$savedPid"
        if ($process -and $process.CommandLine -and (($port -eq 8000 -and $process.CommandLine -match 'manage.py.*runserver.*config.settings.local') -or ($port -eq 3000 -and $process.CommandLine -match 'node_modules/next/dist/bin/next.*dev'))) {
            & taskkill.exe /PID $savedPid /T /F
        }
        Remove-Item -LiteralPath $pidFile
    }
}
$pgData = Join-Path $PSScriptRoot '.local\postgres'
& 'C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe' status -D $pgData *> $null
if ($LASTEXITCODE -eq 0) {
    & 'C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe' stop -D $pgData -m fast -w
}
