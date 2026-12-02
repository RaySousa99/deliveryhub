# Publicação sem Docker

## Caminho guiado recomendado para VPS nova

O fluxo simplificado agora está em [Leia-me-Primeiro.html](../Leia-me-Primeiro.html).
Depois de enviar o pacote limpo à pasta pessoal do usuário SSH, execute
`sudo bash "$HOME/DeliveryHub/instalar.sh" SEU_DOMINIO` e conclua pelo navegador.
Requisitos, proteções e limites: [INSTALADOR.md](INSTALADOR.md).
O guia manual detalhado foi preservado em [Manual-Tecnico.html](../Manual-Tecnico.html).

## Caminho manual alternativo

Para o passo a passo ilustrado, abra [Leia-me-Primeiro.html](../Leia-me-Primeiro.html)
na raiz. O arquivo [CONFIGURAR-HOSPEDAGEM.env](../CONFIGURAR-HOSPEDAGEM.env)
explica cada opção em texto simples. Copie-o para `.env.production` no servidor
e preencha essa cópia. O modelo em `deploy/production.env.example` é equivalente.

O projeto tem configuração para uma VPS Linux com PostgreSQL, Python, Node.js,
systemd e Caddy. Nada foi contratado ou publicado: ainda não existe domínio nem
servidor de hospedagem. Os arquivos em `deploy/` são modelos preparados para esse
ambiente, e precisam ser validados nele antes de atender clientes.

## Instalação

1. Contrate a VPS e registre o domínio. Aponte o DNS para o IP público. Libere
   HTTP/HTTPS (80/443) e restrinja o SSH. Não exponha PostgreSQL, 3000 ou 8000.
2. Instale PostgreSQL, Python compatível com o projeto, suporte a venv, Node.js
   compatível com Next 15, npm e Caddy pelos repositórios oficiais. Confira a
   compatibilidade das dependências no servidor escolhido.
3. Crie um usuário de serviço `deliveryhub`, sem privilégios administrativos, e
   coloque o projeto em `/opt/deliveryhub`, com propriedade desse usuário. Crie
   banco e usuário PostgreSQL exclusivos. Não copie `node_modules`, `.venv`,
   `.next`, `.local` nem arquivos de desenvolvimento.
4. Copie `CONFIGURAR-HOSPEDAGEM.env` para `.env.production` e preencha os
   valores. Restrinja a leitura ao usuário do serviço (`chmod 600`). Use a URL
   completa da API, `https://SEU_DOMINIO/api/v1`, antes do build do frontend.
5. Execute `bash deploy/preparar-producao.sh` como `deliveryhub`. Ele instala as
   dependências, aplica migrações, cria o cache compartilhado no PostgreSQL,
   protege arquivos antigos, compila o frontend e ativa o backup diário.
6. Como administrador do servidor, copie `deploy/deliveryhub-*.service` e
   `deploy/deliveryhub-monitor.timer` para `/etc/systemd/system/`, execute
   `systemctl daemon-reload` e depois:

   ```bash
   systemctl enable --now deliveryhub-api deliveryhub-web deliveryhub-backup deliveryhub-monitor.timer
   ```

7. Coloque `deploy/Caddyfile` em `/etc/caddy/Caddyfile`. Defina
   `DELIVERYHUB_DOMAIN=SEU_DOMINIO` no ambiente do serviço Caddy (um override
   `[Service]` com `Environment=DELIVERYHUB_DOMAIN=...`). Valide com
   `caddy validate --config /etc/caddy/Caddyfile`, usando o mesmo ambiente, e
   recarregue o serviço. O Caddy gerencia o certificado HTTPS quando o domínio
   e as portas estiverem corretamente acessíveis.
   `deploy/configurar-dominio.py` gera esse override a partir de
   `DELIVERYHUB_DOMAIN` do `.env.production`, sem imprimir as outras variáveis;
   a etapa 10 do manual HTML mostra como instalar o arquivo gerado.
8. Garanta que Caddy consiga atravessar `/opt/deliveryhub/backend` e ler somente
   `media` e `staticfiles`. Os arquivos públicos devem ter leitura pública;
   `.env.production`, `private` e `private-documents` devem permanecer restritos.
   Não conceda leitura global recursiva no projeto. O proxy bloqueia também os
   caminhos legados de backups e comprovantes financeiros.

A configuração usa dois processos da API com cache compartilhado no banco para
não exigir Redis. O sistema atual usa HTTP; novos recursos de WebSocket entre
processos vão exigir outra configuração de canais. Ajuste recursos e quantidade
de processos após medir o consumo no servidor real.

## Transferir a loja atual

Antes de transferir, suspenda novos pedidos e alterações durante a cópia final.
Crie e baixe um ZIP recente em Configurações > Backup. Ele inclui dados, mídia
pública e documentos privados, mas não as chaves do ambiente nem a autorização
SMTP. Preserve as chaves de MFA e de criptografia usadas pela instalação antiga
em armazenamento seguro; elas não devem ser enviadas por conversa nem versionadas.

Use um banco de destino compatível e confira a restauração antes de abrir a loja.
O painel aceita pacotes de até 250 MB e o formato admite até 2 GB descompactados.
Para bases maiores, planeje backup nativo do PostgreSQL e cópia de arquivos.
A restauração reaplica registros do backup; registros posteriores não são apagados.
Reautorize o Gmail no painel de destino. Confira nome, logo, frete, horários,
pagamentos, usuários e URLs de recuperação antes de liberar acesso público.

## Operação e cópia externa

Os serviços reiniciam após falhas e iniciam com o servidor. O timer executa
`verificar_operacao` a cada cinco minutos e registra falhas no journal. Consulte:

```bash
systemctl status deliveryhub-api deliveryhub-web deliveryhub-backup
journalctl -u deliveryhub-monitor.service -n 50
curl --fail https://SEU_DOMINIO/api/v1/saude/
```

O endpoint retorna apenas `ok` ou `atencao`, sem informações internas. Verifica
banco, cache, espaço livre e execução recente dos backups. HTTP 503 requer
investigação; não causa reinicialização automática nem envia alertas a alguém.
Cadastre a URL em um monitor externo para receber avisos de indisponibilidade,
incluindo a queda completa da VPS. O canal de alerta depende da conta escolhida.
Não use este endpoint para decidir se deve remover o processo da API do ar:
um alerta de backup não deve interromper o recebimento de pedidos.

Para cópia em outro disco ou montagem privada, configure `BACKUP_EXTERNAL_ROOT`
para um diretório existente. O comando `copiar_backups_externos` transfere os
últimos 14 arquivos, confere SHA-256 e preserva as cópias anteriores se a
transferência falhar. O timer já chama esse comando. Ele não apaga arquivos
antigos no destino; acompanhe o espaço externo. Sem destino configurado, não há
cópia externa. Nuvem ou outro servidor precisam ser conectados separadamente.

## Validação antes de vender em produção

Na hospedagem final, valide login de cliente/admin, recuperação real recebida
por ambos, pedido com retirada e entrega, cidade/CEP recusado, valor do frete,
PIX/QR code e conferência manual do comprovante, horários, cancelamento/estoque,
backup, download e restauração em ambiente separado. Faça um piloto acompanhado
com uma loja e observe pedidos e logs durante operação real.

Os testes locais automatizados não medem a capacidade da futura VPS nem
confirmam uma transferência financeira PIX. O piloto e os testes no endereço
final ainda serão necessários.

## Início automático no Windows local

`configurar-inicio-automatico.ps1` registra uma tarefa no usuário atual, sem senha
armazenada. Ela inicia os serviços ao entrar no Windows e verifica a cada cinco
minutos. Não inicia antes de efetuar login, nem funciona com o computador desligado
ou suspenso. Consulte `.local/monitor-local.log` para os avisos. Para encerrar
permanentemente os serviços locais, remova a tarefa antes de usar `parar-local.ps1`:

```powershell
.\configurar-inicio-automatico.ps1 -Remover
.\parar-local.ps1
```

Referências: [Caddy reverse proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)
e [cache no banco do Django](https://docs.djangoproject.com/en/5.2/topics/cache/#database-caching).
