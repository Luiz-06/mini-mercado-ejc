# Publicação

A aplicação usa `data/database.json` como banco. Na hospedagem, esse arquivo precisa ficar em um **disco persistente**.

> Não publique na Vercel, Netlify ou em serviço sem disco persistente: os dados podem sumir após uma reinicialização. Use apenas **uma instância** da aplicação.

## Antes de publicar

Execute na pasta do projeto:

```bash
npm ci
npm run typecheck
npm run lint
npm run build
```

Envie o projeto para um repositório no GitHub.

## Publicar no Render

1. No Render, escolha **New > Web Service** e conecte o repositório.
2. Use estes comandos:

```text
Build Command: npm ci && npm run build
Start Command: npm start
```

3. Em **Environment**, cadastre:

```text
SESSION_SECRET=uma-chave-grande-e-aleatoria
DATABASE_PATH=/var/data/database.json
```

Gere a chave no seu computador com:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

4. Em **Advanced > Disk**, adicione um disco:

```text
Mount Path: /var/data
Size: 1 GB
```

O disco persistente exige um serviço pago compatível e evita que o JSON seja apagado em reinícios. Consulte a [documentação oficial do Render](https://render.com/docs/disks).

5. Mantenha **uma única instância** e clique em **Create Web Service**.

## Primeiro acesso

```text
E-mail: admin@ejc.com
Senha: 123456
```

Assim que entrar:

1. Abra **Configurações** e altere a senha.
2. Abra **Usuários** e cadastre os vendedores.
3. Revise os produtos e o estoque.
4. Faça uma venda de teste.

## Atualizações e backup

- Um novo deploy não apaga `/var/data/database.json`.
- Ative e acompanhe os snapshots do disco no Render.
- Antes do evento, guarde uma cópia de `database.json` fora da hospedagem.
- Nunca publique duas instâncias usando esse banco JSON.

Para usar Google Sheets, adicione também as três variáveis `GOOGLE_*` mostradas em `.env.example`.
