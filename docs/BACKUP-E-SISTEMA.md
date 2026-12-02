# Backup automático e informações do sistema — v1.2.0

## Configuração recomendada

O ambiente local está configurado para backup diário às **03:00**, no fuso
**America/Sao_Paulo**, mantendo os **14 arquivos automáticos mais recentes**.
Backups manuais não entram nessa limpeza. A exclusão de arquivos excedentes
acontece somente depois de um novo backup automático bem-sucedido; os registros
do histórico permanecem identificados como removidos pela retenção.

Em **Configurações > Backup**, é possível ativar/desativar a rotina, alterar o
horário, escolher diário ou semanal, selecionar o dia da semana e manter entre
2 e 90 cópias. Use **Salvar agendamento** para aplicar. O painel mostra a próxima
execução, o último sucesso automático e eventuais falhas, além do estado do agendador.

O horário sugerido evita o expediente habitual, mas deve ser ajustado se a loja
funcionar de madrugada. O servidor e o processo de agendamento precisam estar
ligados. Uma execução perdida é feita ao voltar, sem gerar uma cópia para cada
dia perdido. Falhas de criação recebem nova tentativa após 15 minutos. O bloqueio
no PostgreSQL impede que duas rotinas de backup/restauração executem simultaneamente.

## Conteúdo e armazenamento

Os novos backups são pacotes ZIP com `dados.json`, imagens da pasta de mídia,
documentos privados e um manifesto SHA-256 para cada arquivo. O pacote não inclui
código, dependências, variáveis de ambiente, sessões nem credenciais SMTP. Guarde
as chaves do ambiente separadamente e reautorize o remetente na nova instalação.
Backups JSON antigos continuam aceitos, contendo somente dados.

A restauração valida os caminhos e checksums antes de alterar o sistema. Em uma
falha de aplicação dos arquivos, reverte os arquivos já substituídos e a transação
do banco. Ela não remove registros ou uploads adicionais existentes no destino.
Limites: 250 MB no upload pelo painel e 2 GB descompactados. Para migrações,
suspenda alterações durante a cópia final para evitar mudanças nos uploads.

As cópias são gravadas fora da pasta pública de mídia, por padrão em
`backend/private/backups`. `BACKUP_ROOT` permite escolher outra pasta privada.
O download exige um administrador autenticado. Os arquivos antigos que estavam
em `media/backups` são transferidos pelo comando `proteger_backups`, com conferência
SHA-256 antes de remover o original. A mesma conferência é registrada nos backups
novos. Não configure o servidor web para expor a pasta privada.
Arquivos antigos sem registro no histórico são preservados em
`backend/private/backups/recuperados`, sem serem descartados.

A exportação usa uma transação com snapshot consistente no PostgreSQL e as chaves
naturais das referências do Django. A restauração reaplica os registros do
arquivo; não remove registros adicionais criados posteriormente. Restaure em uma
instalação compatível com os mesmos modelos/migrações e confira os dados antes de
colocar essa instalação em uso. A restauração foi testada em banco isolado;
nenhum backup foi restaurado sobre os dados reais nesta atualização.

Baixe periodicamente uma cópia e guarde fora da máquina do servidor. A rotina principal grava localmente. O comando `copiar_backups_externos` pode
replicar os pacotes para um diretório privado definido em `BACKUP_EXTERNAL_ROOT`,
com conferência SHA-256. Sem esse destino, não existe cópia externa. Consulte
[PUBLICACAO.md](PUBLICACAO.md) para serviços, monitoramento e armazenamento externo.

## Execução sem Docker

`iniciar-local.ps1` inicia o agendador automaticamente, junto com API e frontend.
`parar-local.ps1` encerra o processo. Os logs são
`.local/backup-worker.log` e `.local/backup-worker-error.log`.

Para outra instalação, aplique as migrações, proteja as cópias antigas e mantenha
este comando rodando como serviço, usando o módulo de configurações adequado:

```powershell
python manage.py migrate --settings=config.settings.prod
python manage.py proteger_backups --settings=config.settings.prod
python manage.py agendar_backups --settings=config.settings.prod
```

O processo confere a agenda a cada 30 segundos e não depende de Redis. Como
alternativa, um cron ou Agendador de Tarefas pode executar a cada minuto:

```powershell
python manage.py agendar_backups --once --settings=config.settings.prod
```

Na hospedagem, o responsável deve configurar o serviço ou tarefa para reiniciar
automaticamente com o servidor. O comando local só acompanha a execução do sistema;
não instala um serviço do Windows nem liga o computador sozinho.

## Informações do sistema

- **Versão:** 1.2.0, centralizada em `backend/config/release.json`, também usada
  na versão da documentação da API. O pacote frontend recebeu a mesma versão.
- **Última Atualização:** instante de registro desta versão, persistido no arquivo
  de release. Reiniciar o servidor ou alterar uma preferência não modifica a data.
- **Espaço em Disco:** total, livre e usado do volume onde as cópias são armazenadas,
  incluindo os outros arquivos daquele volume. A tela mostra uma barra percentual
  e atualiza a consulta a cada 30 segundos. Falhas de medição não geram valores fictícios.
- **Último Backup:** último registro de uma cópia criada com sucesso e ainda não expirada.

Ao aplicar uma versão futura, registre seus metadados e reinicie a API:

```powershell
python manage.py registrar_versao 1.1.1 --settings=config.settings.prod
```

## Verificações desta atualização

- 121 testes automatizados aprovados, incluindo exportação, restauração isolada,
  falha/repetição, retenção, agenda, exclusão mútua, armazenamento e download privado.
- TypeScript, lint e build de produção aprovados.
- Navegador: configuração semanal, criação manual, download com checksum, bloqueio
  de download anônimo, execução automática pendente, histórico, versão/data/disco.
  Nenhum erro JavaScript registrado.

Referências: [dumpdata e loaddata do Django](https://docs.djangoproject.com/en/5.0/ref/django-admin/)
e [isolamento de transações no PostgreSQL](https://www.postgresql.org/docs/current/transaction-iso.html).
