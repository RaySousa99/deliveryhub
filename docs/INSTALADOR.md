# Instalador guiado para VPS nova

O cliente recebe o ZIP `entrega/DeliveryHub-Instalacao.zip`, extrai e envia a pasta
`DeliveryHub` por SFTP para a pasta pessoal do usuário SSH na VPS. Com DNS apontado
e portas 80/443 acessíveis, executa uma vez:

```bash
sudo bash "$HOME/DeliveryHub/instalar.sh" loja.suaempresa.com.br
```

O script exige Ubuntu 24.04 LTS, root via sudo, amd64/arm64 e portas 80, 443, 3000,
8000 e 8765 livres. É destinado a servidor novo. Instala os pacotes do sistema,
Node.js 24 oficial com checksum, PostgreSQL e Caddy. Cria banco/usuário e chaves
exclusivas, grava `.env.production` privado, registra os serviços temporários e
mostra `https://DOMINIO/instalar` com código exclusivo de 24 horas.

O domínio é escolhido no comando inicial porque o HTTPS precisa estar disponível
antes de digitar senhas na interface. O instalador não contrata VPS, altera DNS
no fornecedor nem libera o firewall do painel de hospedagem. Uma hospedagem que
apenas executa PHP/arquivos estáticos não é compatível com este roteiro.

## Fluxo pelo navegador

1. Código exclusivo do terminal.
2. Empresa, nome/sobrenome, e-mail, WhatsApp opcional e senha do administrador.
3. Horário de backup e retenção; Gmail/senha de aplicativo opcionais.
4. Confirmação e instalação com progresso.

O processamento roda como `deliveryhub`, sem root. Instala dependências Python,
migrações e cache, prepara o site, valida a senha, cria o primeiro administrador,
configura a agenda e gera uma cópia inicial. Senhas do formulário passam pelo stdin
do comando de configuração; não são colocadas no argv, URLs ou arquivo da fila.

Uma falha de autorização Gmail não impede o acesso à loja: o dono deve conferir e
corrigir o remetente em Configurações > E-mail. O instalador não envia mensagens
de teste. A etapa usa somente autenticação no SMTP para conferir a autorização.

## Publicação e encerramento

Um executor root separado, com comandos e caminhos fixos, recebe apenas o sinal
de que a preparação terminou. Ele inicia serviços, confere saúde da API e resposta
do frontend, valida o Caddy final e publica a loja. Os modelos usados nessa etapa
ficam numa cópia root protegida em `/usr/local/lib/deliveryhub-installer`.

Só depois da ativação bem-sucedida é criado o marcador root
`/var/lib/deliveryhub-installer/installed.json`. O instalador e o acionador são
desabilitados. O Caddy final responde HTTP 410 a `/instalar` e subcaminhos.
Mesmo que a limpeza de um serviço falhe, o marcador e o bloqueio do proxy impedem
reabrir a instalação pela web. Reiniciar a VPS não inicia nova instalação.

A interface temporária usa loopback 127.0.0.1:8765 atrás do HTTPS do Caddy,
cookie Secure/HttpOnly/SameSite Strict, CSRF, origem exata, CSP sem scripts inline,
limite de requisição e conexões, expiração e limite de tentativas do código.
Páginas de status não mostram logs, caminhos privados nem senhas.

## Falhas e retomada

No erro, o usuário revisa os dados e tenta novamente com o mesmo e-mail e senha.
Uma conta já criada não tem sua senha substituída; a retomada precisa comprovar
a senha existente. A instalação não continua sobre um administrador de outra
pessoa. O processamento não depende da aba ficar aberta.

Se o código expirou antes de concluir e não há instalação em andamento:

```bash
sudo python3 /usr/local/lib/deliveryhub-installer/renovar_codigo.py
```

Para diagnóstico técnico, sem compartilhar credenciais:

```bash
sudo tail -n 60 /var/lib/deliveryhub-installer/work/instalacao.log
sudo journalctl -u deliveryhub-installer.service -n 40 --no-pager
sudo journalctl -u deliveryhub-installer-finalize.service -n 40 --no-pager
```

O bootstrap não sobrescreve `.env.production`, banco/usuário existentes nem uma
preparação anterior. Uma falha durante a preparação inicial dos pacotes/servidor
pode exigir diagnóstico pelo técnico; não apague pastas ou bancos para repetir.
Migração de uma loja existente segue outro processo, preservando dados e chaves.

## Gerar a entrega

Na máquina de desenvolvimento:

```powershell
powershell -ExecutionPolicy Bypass -File .\Preparar-Pacote.ps1
```

Ou use `python deploy/preparar_pacote.py`. O ZIP é criado atomicamente em `entrega/`,
com caminhos iniciados por `DeliveryHub/`. Exclui dados, arquivos de ambiente reais,
dependências, caches e relatórios internos. Recusa modelos com chaves/senhas reais
preenchidas e links simbólicos. O pacote de código não é um backup de uma loja.

O guia principal é [Leia-me-Primeiro.html](../Leia-me-Primeiro.html), com quatro
passos. A instalação manual antiga foi preservada em
[Manual-Tecnico.html](../Manual-Tecnico.html).

## Validação e limites

Nesta entrega: **216 testes do backend e 18 testes específicos do instalador
aprovados**, além do fluxo de navegador HTTPS isolado e da leitura offline do
manual em 390 e 1440 pixels. Logs locais de desenvolvimento:
`.local/installer-all-backend-tests.log`, `.local/installer-complete-tests.log`
e `.local/installer-browser-tests.log`.

- Testes independentes de protocolo, CSRF/origem, expiração, cookie seguro,
  concorrência, segredos no stdin, falhas, retomada e bloqueio após conclusão.
- Testes do comando Django para criação, senha, retomada, agenda e backup inicial.
- Testes do executor privilegiado com filesystem/comandos simulados: a loja só
  é publicada após API/frontend saudáveis; falhas não marcam conclusão; falha
  de limpeza não reabre a instalação.
- Navegador com HTTPS local e dados fictícios: código recusado/correto, telas
  390/1440, erro simulado, retomada, conclusão e HTTP 410, sem erro JavaScript.
- Sintaxe Bash/Python/JavaScript conferida. Nenhum banco real foi restaurado,
  nenhum e-mail externo enviado e nenhum serviço de produção Linux foi iniciado
  pela execução desses testes no Windows.

**Ainda precisa ser validado em uma VPS Ubuntu 24.04 real:** instalação dos pacotes,
emissão do certificado público, serviços systemd, pedidos no domínio final e
reinicialização. Não havia uma VPS contratada disponível para essa etapa.
Backups externos, alertas externos e manutenção continuam dependendo do serviço
e do responsável escolhidos pelo cliente.
