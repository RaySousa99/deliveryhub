# Horários e entrega — 17/10/2026

## Configurar o funcionamento

Em **Configurações > Horário de Funcionamento**, marque os dias da semana,
informe a abertura e o fechamento e clique em **Adicionar aos dias selecionados**.
Depois use **Salvar Alterações**. Cada dia também pode ser ajustado separadamente.
É possível cadastrar mais de um intervalo, por exemplo 08:00–12:00 e 14:00–22:00.
Um fechamento anterior à abertura representa a madrugada do dia seguinte.
Horários iguais ou sobrepostos são rejeitados antes de alterar os dados.

Use **Usar horários automaticamente** para que o Status da Loja siga a semana
cadastrada. Os controles manuais de abrir/fechar foram preservados e têm prioridade
até voltar ao automático. O servidor decide o status usando o fuso configurado;
checkout e painel seguem a mesma regra. A página do cliente atualiza o status
periodicamente, em até aproximadamente 20 segundos.

## Configurar a entrega

Em **Configurações > Entrega**:

1. Ative as entregas, informe a taxa padrão, pedido mínimo e tempo de entrega.
   Frete grátis acima de determinado valor é opcional. Salve a configuração.
2. Selecione o estado, busque e marque as cidades atendidas. As caixas de cidades
   são salvas imediatamente. Também é possível cadastrar uma cidade por um CEP dela.
3. Em **Bairros Não Atendidos**, adicione um CEP ou uma faixa inclusiva de CEPs.
   Deixe o CEP final vazio para bloquear apenas o inicial. Opcionalmente informe
   o bairro para bloquear também pelo nome, e restrinja o bloqueio a uma cidade.

Sem cidades marcadas, ou com o interruptor desligado, a entrega fica indisponível
no checkout e o servidor recusa pedidos de entrega. Retirada continua disponível.
CEPs de cidades não selecionadas e CEPs bloqueados são recusados antes de criar o
pedido ou reservar estoque. A taxa padrão é aplicada tanto na cotação quanto no
pedido; as regras de frete grátis e cupons continuam sendo respeitadas.

A cidade é identificada pelo código IBGE retornado na consulta do CEP; escrever
manualmente o nome de outra cidade não libera a compra. Bairro e município
informados também devem corresponder aos dados oficiais disponíveis para o CEP.
Se a consulta falhar e não houver resposta em cache, o pedido de entrega é recusado
com uma mensagem para tentar novamente. Respostas válidas ficam em cache por 24 horas.

## Dados existentes e aplicação

A migração `delivery.0003` cria as novas configurações e preserva a taxa, o mínimo,
o limite de frete grátis e o tempo da antiga área principal, quando existente.
Nenhuma cidade é selecionada automaticamente: o responsável deve marcar as cidades
que realmente atende para liberar a entrega. Os antigos bairros atendidos não são
convertidos em bloqueios. Pedidos existentes e controles manuais são preservados.

O ambiente local já recebeu a migração. Em outra instalação, execute as migrações
antes de iniciar a versão atualizada do backend.

## Validação

- 104 testes automatizados passaram, incluindo horários, virada do dia, status
  manual/automático, taxa, mínimo, cidades, CEPs, bloqueios, estoque e acesso ao painel.
- Build de produção do frontend, TypeScript e lint aprovados.
- Consulta real de cidades do estado de SP validada com 645 municípios, e consulta
  real de CEP validada. O cliente HTTP trata a resposta comprimida do IBGE.
- Testes no navegador usam banco isolado, sem alterar pedidos ou definir cidades
  e horários operacionais na base do usuário.
- Navegador aprovado para salvar intervalos em vários dias, ativar o automático,
  marcar/desmarcar cidade, salvar e cotar a taxa de R$ 9,50, cadastrar bloqueio
  por CEP, desligar a entrega e desabilitar sua opção no checkout de visitante.
  Nenhum erro JavaScript foi registrado nesse fluxo.

Referências das consultas: [ViaCEP](https://viacep.com.br/) e
[API de localidades do IBGE](https://servicodados.ibge.gov.br/api/docs/localidades).
