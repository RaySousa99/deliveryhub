# DeliveryHub local, sem Docker

Manual completo de instalação e hospedagem, com caminhos, diagramas e comandos:
[Leia-me-Primeiro.html](Leia-me-Primeiro.html). Abra por duplo clique no navegador.
O guia principal agora explica o instalador pelo navegador para VPS nova Ubuntu
24.04. Os procedimentos manuais permanecem em [Manual-Tecnico.html](Manual-Tecnico.html).
O modelo comentado da hospedagem é [CONFIGURAR-HOSPEDAGEM.env](CONFIGURAR-HOSPEDAGEM.env).

Requer Node.js, Python 3.12 e os binarios do PostgreSQL 18 em `C:\Program Files\PostgreSQL\18\bin`.
As dependencias Python ficam em `backend/.venv`; as do frontend em `frontend/node_modules`.

## Iniciar

No PowerShell:

```powershell
cd F:\Projetos\DeliveryHub
powershell -ExecutionPolicy Bypass -File .\iniciar-local.ps1
```

Abra http://localhost:3000. Documentacao da API: http://localhost:8000/api/v1/docs/.
O script inicia os processos em segundo plano e aplica as migracoes.
Para acompanhar erros: `Get-Content .local\backend-error.log -Tail 50` ou `Get-Content .local\frontend-error.log -Tail 50`.

## Encerrar

```powershell
powershell -ExecutionPolicy Bypass -File .\parar-local.ps1
```

## Administrador

Crie uma conta com sua propria senha:

```powershell
backend\.venv\Scripts\python.exe backend\manage.py createsuperuser --settings=config.settings.local
```

## Ambiente e dados

O banco exclusivo deste projeto fica em `.local/postgres`, na porta 5433. A instancia ja instalada na porta 5432 nao e alterada.
As credenciais geradas ficam em `.env.local`. Preserve esse arquivo e a pasta `.local/postgres`; ambos estao ignorados pelo Git.
Esta instancia comeca vazia: os dados antigos dos containers Docker nao sao importados automaticamente.
O perfil `config.settings.local` usa cache e Channels em memoria, sem servidor Redis. E destinado a desenvolvimento em um unico processo.
O perfil Docker original continua disponivel.

Para reinstalar dependencias:

```powershell
py -3.12 -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements\dev.txt
cd frontend
npm ci
```

Para trabalhar com recarga automatica no backend, pare o backend iniciado pelo script e execute em um terminal:

```powershell
backend\.venv\Scripts\python.exe backend\manage.py runserver 127.0.0.1:8000 --settings=config.settings.local
```

Estes comandos sao para desenvolvimento; hospedagem exige configuracao propria de producao.

## Verificacoes

Para configurar dias, horarios, cidades atendidas, frete e bloqueios por CEP, consulte
[Horarios e entrega](docs/HORARIOS-E-ENTREGA.md). Sem cidade marcada, a entrega fica
indisponivel; o controle manual de abertura tem prioridade ate ativar o automatico.

```powershell
backend\.venv\Scripts\python.exe backend\manage.py test --settings=config.settings.local --noinput
cd frontend
npm run lint
npm run build
npm audit --omit=dev
```

O checkout usa protecao CSRF. Integracoes externas devem buscar primeiro
`GET /api/v1/accounts/csrf/`, preservar o cookie retornado e enviar o `csrfToken`
no cabecalho `X-CSRFToken` das requisicoes de escrita. O frontend ja faz isso.
Na hospedagem, configure `CSRF_TRUSTED_ORIGINS` e `CORS_ALLOWED_ORIGINS` com a origem real do frontend.

O acompanhamento de pedido visitante exige o cookie assinado criado na compra;
apenas conhecer o numero do pedido nao concede acesso. Clientes cadastrados podem
consultar seus pedidos apos login. Novos pedidos usam numeracao sequencial, como 000001 e 000002,
com bloqueio no banco para evitar duplicacao. Identificadores antigos sao preservados.

O PIX padrao usa a chave cadastrada em Formas de pagamento, o total do pedido e um QR Code
estatico. O cliente envia o comprovante pelo WhatsApp e a loja confere o recebimento manualmente.
Pedidos sem chave PIX valida sao rejeitados; nenhum pagamento e confirmado automaticamente.
O backup automatico funciona com um processo independente iniciado pelo script local,
sem Docker ou Redis. Agenda, retencao e resultados ficam em Configuracoes > Backup.
Veja [Backup e sistema](docs/BACKUP-E-SISTEMA.md) para operacao e hospedagem.
O segundo fator pode ser ativado em Configuracoes > Conta do Administrador (ou
Seguranca), com senha atual, aplicativo autenticador e confirmacao do codigo.
Guarde os codigos de recuperacao mostrados na ativacao. Preserve a chave
MFA_ENCRYPTION_KEY em uma copia privada; nao a publique no repositorio.

Para autorizar o envio de recuperacao pelo Gmail cadastrado do administrador,
use Configuracoes > E-mail, ou a etapa opcional depois do primeiro administrador.
O script `configurar-email-gmail.ps1` e uma alternativa para instalacoes geridas
pelo ambiente. Veja [recuperacao e envio de e-mail](docs/RECUPERACAO-DE-SENHA.md).

Os backups novos incluem dados, imagens e anexos em um ZIP privado. A agenda local
esta ativa diariamente as 03h, mantendo 14 copias automaticas. Para inicio ao entrar
no Windows e verificacao a cada cinco minutos, use `configurar-inicio-automatico.ps1`.
Para parar sem reinicio automatico, execute primeiro
`configurar-inicio-automatico.ps1 -Remover` e depois `parar-local.ps1`.
Isso depende do usuario conectado e do computador ligado. A publicacao, os servicos
Linux, o HTTPS e a copia externa estao descritos em [Publicacao](docs/PUBLICACAO.md).

Na versao 1.2.0, as sessoes sao revogaveis e as permissoes dos cargos sao aplicadas
na API e nos menus. A atualizacao das chaves exige novo login. Os anexos financeiros
sao privados.

Para testar a interface com frontend e backend ligados:

```powershell
cd frontend
npx playwright install chromium
npm run test:e2e
```

Se uma aba antiga mostrar erro de carregamento de modulos apos uma atualizacao,
abra http://localhost:3000/recuperar-cache. A pagina remove apenas caches estaticos
e o service worker antigo do sistema e volta para a loja, preservando cookies e
dados locais, como o carrinho. Em desenvolvimento, o service worker fica desativado
e seus caches antigos sao removidos automaticamente.
