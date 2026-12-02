**Numeração de pedidos e PIX da loja**

Novos pedidos recebem números sequenciais, por exemplo `000001` e `000002`. A sequência continua após o maior número antigo reconhecido e usa bloqueio transacional para impedir duplicação em compras simultâneas. Pedidos antigos, inclusive os que receberam identificadores aleatórios, mantêm seus códigos e links.

O provedor padrão agora é `apps.payments.providers.manual.ManualPixProvider`. Ele utiliza a chave salva em **Configurações → Formas de pagamento → PIX**, o nome do beneficiário, o banco informado e o valor final do pedido. A chave é validada quanto ao formato; isso não consulta o registro bancário da chave. Não foi alterada a chave cadastrada pelo usuário.

O QR Code e o copia e cola são gerados a partir do mesmo payload BR Code, com valor, referência do pedido e CRC16. Nomes/cidades são normalizados para os campos do código. Os dados ficam salvos na transação para que uma alteração futura no cadastro não troque a cobrança de um pedido anterior. O PIX estático não recebe um prazo fictício de expiração.

Referência técnica: [Manual de Padrões para Iniciação do Pix — Banco Central](https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Regulamento_Pix/II_ManualdePadroesparaIniciacaodoPix.pdf).

No checkout, a mensagem orienta a pagar depois de finalizar o pedido e enviar o comprovante. Na confirmação, o cliente encontra o recebedor, chave, valor, QR Code, texto copia e cola, botão de cópia e botão para abrir o WhatsApp da loja com o número do pedido. O cliente anexa a imagem/PDF do comprovante na conversa.

O envio de comprovante não altera o status do pagamento automaticamente. A loja precisa conferir o crédito recebido; a geração do QR estático não integra confirmação automática com o banco.

O comando abaixo permite substituir somente PIX simulados ainda pendentes de pedidos não finalizados, preservando cobranças já pagas e pagamentos reais:

```powershell
backend\.venv\Scripts\python.exe backend\manage.py atualizar_pix_simulados --settings=config.settings.local
```

Na aplicação desta mudança, o comando encontrou zero transações elegíveis no banco local.

**Validação**

- 69 testes do backend passaram, incluindo sequência concorrente, preservação de números antigos, erros de chave, valor/CRC do payload e atualização seletiva de simulações.
- Um leitor independente (`zxing-cpp`, dependência de desenvolvimento) decodificou o PNG do QR Code e confirmou igualdade exata com o copia e cola.
- No navegador, um checkout PIX em banco de auditoria separado validou número numérico, instruções, valor, QR visível, cópia para a área de transferência e mensagem de comprovante. A navegação para WhatsApp foi interceptada no teste, sem envio externo.
- ESLint, TypeScript e compilação de produção passaram. Não foi realizado pagamento bancário real.

Os scripts de iniciar/parar continuam iguais. A inicialização aplica as migrações de sequência e dos dados de transação PIX.
