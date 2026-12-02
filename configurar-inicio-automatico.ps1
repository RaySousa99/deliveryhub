param([switch]$Remover)
$ErrorActionPreference = 'Stop'
$nomeTarefa = 'DeliveryHub-Local'
if ($Remover) {
    Unregister-ScheduledTask -TaskName $nomeTarefa -Confirm:$false
    Write-Host 'Inicio automatico removido.'
    exit
}
$scriptTarefa = Join-Path $PSScriptRoot 'manter-local.ps1'
if (!(Test-Path -LiteralPath $scriptTarefa)) { throw 'Script de inicializacao nao encontrado.' }
$usuarioTarefa = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$argumentos = '-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + $scriptTarefa + '"'
$acao = New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -Argument $argumentos -WorkingDirectory $PSScriptRoot
$login = New-ScheduledTaskTrigger -AtLogOn -User $usuarioTarefa
$repeticao = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
$principal = New-ScheduledTaskPrincipal -UserId $usuarioTarefa -LogonType Interactive -RunLevel Limited
$opcoes = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 5) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName $nomeTarefa -Action $acao -Trigger @($login,$repeticao) -Principal $principal -Settings $opcoes -Description 'Inicia os servicos locais ao entrar no Windows e verifica a cada cinco minutos.' -Force | Out-Null
Write-Host 'DeliveryHub inicia ao entrar no Windows; verificacao a cada cinco minutos.'
Write-Host 'Para parar de forma persistente, remova a tarefa com: .\configurar-inicio-automatico.ps1 -Remover'
