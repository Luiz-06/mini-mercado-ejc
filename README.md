# Mini Mercado EJC

Sistema simples de vendas e controle de estoque para o Mini Mercado do Encontro de Jovens com Cristo.

A aplicação foi feita para ter poucas telas e um fluxo rápido: identificar o cliente, selecionar os produtos, escolher o pagamento e finalizar a venda.

## Funcionalidades

- Venda rápida com controle automático de estoque.
- Pagamentos em Dinheiro, PIX, Débito, Crédito ou Fiado.
- Busca de cliente pelo telefone.
- Histórico de vendas com filtros.
- Consulta por cliente, telefone, equipe, vendedor ou produto.
- Filtros por período, pagamento e status.
- Cadastro e ajuste de produtos.
- Registro e quitação de fiados.
- Cadastro de usuários vendedores.
- Banco de dados local em JSON.
- Exportação das vendas filtradas em CSV.

## Páginas

### Vender

Tela principal do sistema.

1. Informe telefone, nome e equipe do cliente.
2. Busque e selecione os produtos.
3. Ajuste as quantidades no carrinho.
4. Escolha a forma de pagamento.
5. Clique em **Finalizar**.

Ao finalizar, a venda é registrada e o estoque é reduzido automaticamente. Se o pagamento for Fiado, uma dívida também será criada.

### Vendas

Centraliza todas as consultas do sistema.

É possível filtrar por:

- hoje, últimos sete dias ou todo o período;
- forma de pagamento;
- vendas concluídas ou canceladas;
- fiados em aberto;
- cliente, telefone, equipe, vendedor ou produto.

Ao abrir uma venda, o administrador pode consultar os itens, cancelar a venda ou quitar um fiado. O botão **CSV** exporta apenas os resultados visíveis no filtro atual.

### Produtos

Permite consultar produtos e estoque.

Administradores também podem:

- cadastrar e editar produtos;
- ajustar a quantidade em estoque;
- ocultar um produto da tela de venda;
- excluir um produto sem apagar o histórico das vendas antigas.

### Ajustes

Disponível somente para administradores.

- Cadastro de vendedores.
- Alteração da própria senha.
- Restauração dos dados iniciais.

A restauração apaga vendas, clientes, dívidas e movimentos de estoque, mas mantém os usuários cadastrados.

## Perfis de acesso

| Função | Administrador | Vendedor |
|---|---:|---:|
| Criar vendas | Sim | Sim |
| Consultar vendas | Todas | Somente próprias |
| Consultar produtos | Sim | Sim |
| Alterar produtos e estoque | Sim | Não |
| Cancelar vendas | Sim | Não |
| Consultar e quitar fiados | Sim | Não |
| Cadastrar usuários | Sim | Não |
| Restaurar dados | Sim | Não |

## Primeiro acesso

```text
E-mail: admin@ejc.com
Senha: 123456
```

Depois de entrar, abra **Ajustes** e altere a senha inicial.

## Tecnologias

- Next.js 15
- React 19
- TypeScript
- Tailwind CSS
- Lucide React
- Arquivo JSON para persistência

## Instalação

Requisitos:

- Node.js 20 ou mais recente;
- npm.

Na pasta do projeto, execute:

```bash
npm install
```

Copie o arquivo de ambiente:

```powershell
Copy-Item .env.example .env.local
```

Edite `.env.local` e informe uma chave de sessão:

```text
SESSION_SECRET=uma-chave-grande-e-aleatoria
```

Para gerar uma chave:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Inicie o ambiente de desenvolvimento:

```bash
npm run dev
```

Abra `http://localhost:3000`.

## Banco de dados JSON

Os dados ficam em:

```text
data/database.json
```

O arquivo guarda:

- produtos;
- clientes;
- vendas;
- fiados;
- usuários;
- movimentos de estoque.

As senhas não são armazenadas em texto puro. A aplicação grava apenas hashes de senha.

O arquivo `data/database.seed.json` contém os dados usados pela função **Restaurar**. Para usar outro local de armazenamento, configure:

```text
DATABASE_PATH=/caminho/para/database.json
```

Se o arquivo indicado não existir, a aplicação cria uma cópia a partir do arquivo de dados iniciais.

## Backup

Com a aplicação parada, faça uma cópia do banco:

```powershell
Copy-Item data\database.json data\database.backup.json
```

Para restaurar manualmente:

1. Pare a aplicação.
2. Substitua `data/database.json` pelo arquivo de backup.
3. Inicie a aplicação novamente.

Guarde backups também fora do computador ou servidor principal.

## Comandos

| Comando | Finalidade |
|---|---|
| `npm run dev` | Inicia o desenvolvimento |
| `npm run typecheck` | Verifica os tipos TypeScript |
| `npm run lint` | Verifica a qualidade do código |
| `npm run build` | Gera a versão de produção |
| `npm start` | Inicia a versão compilada |

Para testar a versão de produção:

```bash
npm run build
npm start
```

## Estrutura principal

```text
app/
  api/                    Rotas de autenticação e dados
  (painel)/               Páginas Vender, Vendas, Produtos e Ajustes
components/               Componentes da interface
data/
  database.json           Banco em uso
  database.seed.json      Dados para restauração
lib/
  auth.ts                 Sessões e senhas
  database.ts             Leitura e gravação do JSON
  types.ts                Tipos do sistema
PUBLICACAO.md              Guia curto de hospedagem
TESTES.md                  Checklist de testes
```

## Publicação

O banco JSON precisa de um servidor com **disco persistente**. Plataformas com sistema de arquivos temporário podem apagar as vendas após reinícios ou novos deploys.

Regras importantes:

- configure `SESSION_SECRET`;
- configure `DATABASE_PATH` apontando para o disco persistente;
- execute somente uma instância da aplicação;
- mantenha backups do arquivo JSON;
- altere a senha inicial antes do uso real.

As instruções completas estão em [PUBLICACAO.md](PUBLICACAO.md).

## Testes

Antes de liberar uma nova versão:

```bash
npm run typecheck
npm run lint
npm run build
```

Depois, siga o checklist de [TESTES.md](TESTES.md).

## Limitações

O banco JSON foi escolhido para manter a instalação simples. Por isso:

- a aplicação deve rodar em uma única instância;
- o volume de dados deve ser pequeno ou médio;
- o arquivo precisa estar em disco persistente;
- não é a opção indicada para várias lojas ou grande quantidade de acessos simultâneos.

Se o sistema crescer além desse cenário, o próximo passo recomendado é migrar a persistência para PostgreSQL mantendo as mesmas telas.

## Solução de problemas

### Nenhum produto aparece na venda

Cadastre produtos em **Produtos** ou use **Ajustes → Restaurar** para carregar os produtos iniciais.

### Os dados desapareceram depois de publicar

Confirme se `DATABASE_PATH` aponta para um disco persistente. Não use armazenamento temporário para `database.json`.

### O vendedor não consegue alterar o estoque

Esse é o comportamento esperado. Somente administradores podem modificar produtos, estoque, usuários e fiados.

### O sistema não inicia com `npm start`

Gere primeiro a versão de produção:

```bash
npm run build
npm start
```
