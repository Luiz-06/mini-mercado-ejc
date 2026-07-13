# Testes rápidos

## 1. Verificação automática

```bash
npm ci
npm run typecheck
npm run lint
npm run build
npm start
```

Abra `http://localhost:3000`.

## 2. Login

- [ ] Entre com `admin@ejc.com` e senha `123456`.
- [ ] Uma senha errada deve ser recusada.
- [ ] Em **Configurações**, altere a senha e entre novamente.
- [ ] Cadastre um vendedor em **Usuários** e teste o acesso dele.

## 3. Produtos e estoque

- [ ] Cadastre e edite um produto.
- [ ] Faça uma entrada e uma saída de estoque.
- [ ] Confirme que o estoque nunca fica negativo.
- [ ] Atualize a página e confirme que os dados continuam lá.

## 4. Venda

- [ ] Abra o caixa.
- [ ] Faça uma venda em Dinheiro ou PIX.
- [ ] Confirme a venda na lista e a redução do estoque.
- [ ] Faça uma venda em **Fiado** e confirme a dívida.
- [ ] Quite o fiado.
- [ ] Cancele uma venda e confira a devolução do estoque.
- [ ] Feche o caixa.

## 5. Persistência

1. Pare o sistema com `Ctrl+C`.
2. Execute `npm start` novamente.
3. Confirme que vendas, clientes e estoque permanecem.
4. Verifique se `data/database.json` contém as alterações.

## 6. Antes de liberar

- [ ] Teste em um celular.
- [ ] Teste administrador e vendedor.
- [ ] Faça uma cópia de `data/database.json`.
- [ ] Na hospedagem, confirme `DATABASE_PATH` e o disco persistente.
- [ ] Altere a senha inicial.

Se todos os itens passarem, siga `PUBLICACAO.md`.
