$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$pythonPacote = Join-Path $PSScriptRoot 'backend\.venv\Scripts\python.exe'
if (!(Test-Path -LiteralPath $pythonPacote)) {
    throw 'Python do projeto nao encontrado. Instale as dependencias locais ou use python deploy/preparar_pacote.py.'
}
& $pythonPacote (Join-Path $PSScriptRoot 'deploy\preparar_pacote.py')
if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel preparar o pacote de entrega.' }
Write-Host 'Entregue ao cliente o ZIP da pasta entrega. Os dados reais da loja nao fazem parte desse pacote.'
