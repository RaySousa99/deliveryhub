$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$python = Join-Path $PSScriptRoot 'backend/.venv/Scripts/python.exe'
Write-Host 'Este comando autoriza o Gmail do administrador como remetente e envia um teste para essa conta.'
Write-Host 'Crie a senha de aplicativo em https://myaccount.google.com/apppasswords'
$segredoSeguro = Read-Host 'Senha de aplicativo do Gmail (entrada oculta)' -AsSecureString
$ponteiro = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($segredoSeguro)
try {
    $segredoEnvio = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ponteiro)
    $codigo = @'
import os,sys,re
from pathlib import Path
from smtplib import SMTPException
sys.path.insert(0,'backend');os.environ['DJANGO_SETTINGS_MODULE']='config.settings.local'
import django;django.setup()
from apps.accounts.models import User
from django.core.mail import get_connection,EmailMessage
senha=''.join(sys.stdin.read().split())
if len(senha)!=16 or not senha.isascii() or not senha.isalnum():
    raise SystemExit('Informe a senha de aplicativo de 16 caracteres gerada pelo Google.')
admin=User.objects.filter(is_active=True,is_superuser=True).order_by('pk').first()
if not admin or not admin.email.lower().endswith('@gmail.com'):
    raise SystemExit('Este assistente atende o Gmail do administrador. Configure outro provedor no ambiente quando necessario.')
try:
    with get_connection('django.core.mail.backends.smtp.EmailBackend',host='smtp.gmail.com',port=587,
                        username=admin.email,password=senha,use_tls=True,use_ssl=False,timeout=10,fail_silently=False) as conexao:
        resultado=EmailMessage('Teste de envio - DeliveryHub','O envio de e-mails do DeliveryHub foi autorizado. Nenhuma senha do sistema foi alterada.',
                               admin.email,[admin.email],connection=conexao).send(fail_silently=False)
        if resultado!=1:raise OSError('Envio nao aceito')
except (SMTPException,OSError):
    raise SystemExit('O Gmail nao aceitou o envio. Verifique a senha de aplicativo e a conexao. A configuracao anterior foi preservada.')
p=Path('.env.local');s=p.read_text(encoding='utf-8-sig')
valores={'EMAIL_BACKEND':'django.core.mail.backends.smtp.EmailBackend','EMAIL_HOST':'smtp.gmail.com','EMAIL_PORT':'587',
         'EMAIL_HOST_USER':admin.email,'EMAIL_HOST_PASSWORD':senha,'DEFAULT_FROM_EMAIL':admin.email,
         'EMAIL_USE_TLS':'True','EMAIL_USE_SSL':'False','EMAIL_TIMEOUT':'10'}
for chave,valor in valores.items():
    if re.search('^'+chave+'=',s,re.M):s=re.sub('^'+chave+'=.*$',chave+'='+valor,s,flags=re.M)
    else:s+='\n'+chave+'='+valor+'\n'
tmp=Path('.local/email-config.tmp');tmp.write_text(s,encoding='utf-8');tmp.replace(p)
print('Configuracao salva. Mensagem de teste aceita pelo Gmail; confira entrada e spam.')
'@
    $segredoEnvio | & $python -c $codigo
    if ($LASTEXITCODE -ne 0) { throw 'A configuracao do e-mail nao foi concluida.' }
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ponteiro)
    $segredoEnvio = $null
    $segredoSeguro.Dispose()
}

$arquivoPid = Join-Path $PSScriptRoot '.local/8000.pid'
if (Test-Path -LiteralPath $arquivoPid) {
    $processoApiId = [int](Get-Content -LiteralPath $arquivoPid)
    $processoApi = Get-CimInstance Win32_Process -Filter "ProcessId=$processoApiId" -ErrorAction SilentlyContinue
    if ($processoApi -and $processoApi.CommandLine -match 'manage.py.*runserver.*config.settings.local') {
        Get-CimInstance Win32_Process -Filter "ParentProcessId=$processoApiId" | Where-Object { $_.CommandLine -match 'manage.py.*runserver' } | ForEach-Object { Stop-Process -Id $_.ProcessId -ErrorAction SilentlyContinue }
        Stop-Process -Id $processoApiId -ErrorAction SilentlyContinue
    }
}
& (Join-Path $PSScriptRoot 'iniciar-local.ps1')
