# Recuperação de senha e envio de e-mail

O cliente e o administrador podem solicitar recuperação nas respectivas telas de
login. As mensagens têm versões em texto e HTML, link correspondente à área e prazo
de uma hora. O link deixa de funcionar após redefinir a senha. As sessões anteriores
deixam de autenticar depois da mudança; a recuperação não desativa o segundo fator.

Um único remetente envia para clientes e administradores de qualquer domínio.
Cada recuperação é endereçada ao e-mail da conta recuperada. O endereço do destinatário
não escolhe o serviço SMTP. O cadastro do endereço não concede autorização para enviar por ele.

## Configuração pelo painel

Os e-mails de recuperação usam o nome de **Dados da Empresa** no remetente e no
assunto: `Nome da Empresa | Recuperar senha`. O administrador recebe texto próprio
para o painel; o cliente recebe texto para sua conta. A identidade visual acompanha
as cores e a logo em imagem ou texto configuradas na loja.

O HTML possui layout responsivo, botão de recuperação, prazo de validade, link
alternativo e contato da loja quando cadastrado. A versão em texto também é enviada.
Logos em imagem são otimizadas e incorporadas na mensagem, para não depender de URLs
locais ou de carregamento externo; se o arquivo não puder ser lido, o nome da empresa
continua identificando a mensagem. O nome e o assunto dos testes de envio também
identificam a empresa.

Após criar o primeiro administrador, o sistema abre a etapa opcional **Configurar envio
de e-mails**. A conta já está criada e autenticada: o botão **Configurar depois** permite
continuar mesmo se a autorização do Google não estiver pronta. Não é necessário criar
novamente o administrador.

Para instalações existentes, entre em **Configurações > E-mail** com o administrador
principal. Funcionários não recebem acesso à credencial, mesmo que possam editar outros
dados da empresa.

1. Confira o **E-mail remetente**, preenchido inicialmente com o endereço do administrador.
   Pode ser outra conta Gmail ou Google Workspace autorizada da loja.
2. Use **Criar senha de aplicativo no Google**, logo abaixo do campo da senha. O link abre
   outra aba. A Conta Google precisa oferecer essa opção e ter verificação em duas etapas.
3. Cole a senha de aplicativo de 16 caracteres. Espaços entre os grupos são aceitos.
4. **Testar envio** envia exclusivamente ao e-mail do administrador conectado. O teste
   ainda não salva a autorização; aceitação SMTP não garante entrega na caixa de entrada.
5. **Salvar configuração** valida a conexão e guarda a credencial cifrada. O envio de
   recuperação passa a usar a conta salva, sem reiniciar a API. Uma falha de conexão ou de
   autenticação preserva a configuração anterior.

A senha salva nunca volta para o navegador. O campo fica vazio e permite testar a conta
salva ou informar outra senha para substituir a autorização. Para trocar o remetente,
informe uma nova senha correspondente à conta escolhida.

**Remover autorização** exige confirmação e apaga a credencial local. O envio fica
desativado até uma nova configuração, inclusive quando existir uma credencial antiga
no ambiente. A revogação da senha no Google pode ser feita na própria Conta Google.

O modo local pode enviar mensagens reais com internet e autorização válida. Os links
apontam para `FRONTEND_URL`: com `localhost`, abra-os no computador que executa o sistema.
Na hospedagem, use o endereço público da loja.

## Proteção e precedência

A configuração do painel tem precedência sobre o ambiente. Se nunca foi salva/removida
no painel, o envio continua usando as opções SMTP existentes em `.env.local` ou no servidor.

`accounts.ConfiguracaoEmail` guarda somente a senha cifrada, sem histórico do segredo.
Esse modelo é excluído do backup JSON comum da aplicação. Nenhum segredo de SMTP é
retornado pela API pública nem pela consulta administrativa; o teste não aceita um
destinatário arbitrário e o servidor SMTP usado pelo formulário é fixo do Gmail.

Opcionalmente, defina `EMAIL_ENCRYPTION_KEY` com uma chave Fernet exclusiva. Sem ela,
a chave é derivada da `DJANGO_SECRET_KEY` com finalidade própria para SMTP. Preserve a
chave utilizada em armazenamento protegido ao mover a instalação: mudá-la exige
informar novamente a senha de aplicativo. Backups completos de infraestrutura também
precisam ter controle de acesso próprio.

## Alternativa por PowerShell e ambiente

O assistente abaixo atende instalações que ainda utilizam a configuração do ambiente.
Para uma configuração já gerenciada pelo painel, use a aba **E-mail** para substituir
ou reautorizar a conta.

1. Na conta Google desse administrador, ative a verificação em duas etapas e crie
   uma [senha de aplicativo](https://support.google.com/mail/answer/185833?hl=pt-BR).
2. Na pasta do projeto, execute:

   ```powershell
   .\configurar-email-gmail.ps1
   ```

3. Cole a senha de aplicativo na entrada oculta. O assistente valida a conexão,
   envia um teste à própria conta e, se aceito pelo Gmail, salva a configuração
   privada e reinicia a API. Nenhuma senha de usuário do DeliveryHub é alterada.
4. Confira a caixa de entrada e o spam. Aceitação SMTP não garante chegada à caixa
   de entrada: filtros e o próprio provedor também participam da entrega.

O assistente usa o primeiro superusuário ativo cadastrado, que é o administrador
único identificado nesta instalação. Se trocar esse e-mail, será necessário autorizar
novamente a conta remetente. Não publique `.env.local` nem sua senha de aplicativo.

Se preferir configuração manual, os campos são `EMAIL_BACKEND`, `EMAIL_HOST`,
`EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `DEFAULT_FROM_EMAIL`,
`EMAIL_USE_TLS`, `EMAIL_USE_SSL` e `EMAIL_TIMEOUT`. O Gmail foi preparado com
`smtp.gmail.com`, porta 587 e TLS. `EMAIL_USE_SSL=False`; TLS e SSL simultâneos não
são válidos. As instruções oficiais estão na
[documentação do Google](https://support.google.com/a/answer/9003945).

## Diagnóstico

```powershell
# Valida o transporte sem enviar mensagem:
backend\.venv\Scripts\python.exe backend\manage.py validar_email --settings=config.settings.local

# Envia um teste a um destinatário autorizado:
backend\.venv\Scripts\python.exe backend\manage.py validar_email --settings=config.settings.local --destinatario seu-email@dominio.com
```

Após alterar o ambiente manualmente, reinicie a API. O backend local usa
`config.settings.local`; a hospedagem deve receber as mesmas credenciais válidas
no ambiente de produção e configurar `FRONTEND_URL` com a URL pública correta.

Sem credencial ou com falha no transporte, o sistema responde com indisponibilidade
(HTTP 503). O modo console não é considerado envio de recuperação. Falhas deixaram
de ser ocultadas; logs de diagnóstico não incluem senha SMTP nem token de recuperação.
As respostas para contas ausentes continuam genéricas e não geram mensagens.

## Testes realizados em 17/10/2026

- 19 testes específicos de recuperação passaram; a suíte completa de 166 testes
  Django também passou.
- SMTP real de protocolo em loopback recebeu e-mails multipart; não houve envio
  externo com esse servidor de teste.
- Em banco isolado, o navegador completou solicitação, captura SMTP, abertura do
  link, redefinição e login com a senha nova para cliente e administrador. A senha
  antiga e a reutilização do link foram recusadas.
- Testes cobriram link adulterado/expirado, contas inativas, restrição do pedido
  administrativo, senhas fracas/semelhantes, revogação de sessões e falhas SMTP.
- O frontend passou a distinguir senha recusada de link inválido, permitindo corrigir
  a senha sem solicitar outro link.
- Dez testes de interface, a compilação de produção, TypeScript e lint passaram.

**Pendência externa:** a senha de aplicativo não estava preenchida na verificação.
O fluxo foi testado, mas o envio pela conta Gmail real só pode ser validado após
essa autorização. Nenhuma senha da conta real foi redefinida nos testes.

## Validação da configuração pelo painel

- Suíte completa atualizada: **190 testes da API aprovados**.
- **18 testes de navegador aprovados na cópia de produção**, incluindo os cinco
  novos cenários de cadastro opcional, teste de envio, salvamento, substituição,
  remoção e restrição de acesso. O formulário foi conferido no celular e no computador.
- Compilação de produção, TypeScript, lint e consistência das migrações aprovados.
- SMTP restrito ao loopback validou o transporte com a autorização cifrada no banco,
  incluindo recuperação do cliente e do administrador nos respectivos destinatários.
- Foram verificadas preservação da configuração anterior diante de falha, recusa de
  destinatário arbitrário, exigência de CSRF, limite de tentativas, exclusão do segredo
  dos backups comuns e ausência de credencial nos retornos da API.
- A migração `accounts.0007_configuracaoemail` foi aplicada à instalação local.
  A API e o agendador foram reiniciados para carregar o novo código. Nenhuma senha
  Google foi preenchida nem foi enviada mensagem externa durante esses testes.
