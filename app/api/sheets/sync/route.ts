import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getSessionUser } from "@/lib/auth";
import { readDatabase } from "@/lib/database";

export async function POST() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin")
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 });

  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!spreadsheetId || !email || !privateKey)
    return NextResponse.json(
      { error: "Integração não configurada" },
      { status: 503 },
    );

  try {
    const database = await readDatabase();
    const auth = new google.auth.JWT({
      email,
      key: privateKey,
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
    const sheets = google.sheets({ version: "v4", auth });
    const tabs: Array<[string, unknown[][]]> = [
      [
        "Vendas",
        [
          [
            "Número",
            "Data",
            "Cliente",
            "Telefone",
            "Equipe",
            "Pagamento",
            "Vendedor",
            "Total",
            "Status",
          ],
          ...database.sales.map((sale) => [
            sale.number,
            sale.createdAt,
            sale.customerName,
            sale.phone,
            sale.team,
            sale.paymentMethod,
            sale.seller,
            sale.total,
            sale.status,
          ]),
        ],
      ],
      [
        "Clientes",
        [
          ["Nome", "Telefone", "Equipe", "Total gasto", "Última compra"],
          ...database.customers.map((customer) => [
            customer.name,
            customer.phone,
            customer.team,
            customer.totalSpent,
            customer.lastPurchase,
          ]),
        ],
      ],
      [
        "Produtos",
        [
          ["Código", "Nome", "Categoria", "Preço", "Estoque", "Ativo"],
          ...database.products.map((product) => [
            product.code,
            product.name,
            product.category,
            product.price,
            product.stock,
            product.active,
          ]),
        ],
      ],
      [
        "Fiados",
        [
          ["Cliente", "Telefone", "Valor", "Status", "Data", "Pagamento"],
          ...database.debts.map((debt) => [
            debt.customerName,
            debt.phone,
            debt.amount,
            debt.status,
            debt.createdAt,
            debt.paidAt,
          ]),
        ],
      ],
      [
        "Estoque",
        [
          ["Data", "Produto", "Quantidade", "Saldo", "Motivo", "Responsável"],
          ...database.stockMovements.map((movement) => [
            movement.createdAt,
            movement.productName,
            movement.quantity,
            movement.balanceAfter,
            movement.reason,
            movement.responsible,
          ]),
        ],
      ],
    ];
    const metadata = await sheets.spreadsheets.get({ spreadsheetId });
    const existing = new Set(
      metadata.data.sheets?.map((sheet) => sheet.properties?.title),
    );
    const missing = tabs.filter(([title]) => !existing.has(title));
    if (missing.length)
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
          requests: missing.map(([title]) => ({
            addSheet: { properties: { title } },
          })),
        },
      });
    const ranges = tabs.map(([title]) => `'${title}'!A:Z`);
    await sheets.spreadsheets.values.batchClear({
      spreadsheetId,
      requestBody: { ranges },
    });
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId,
      requestBody: {
        valueInputOption: "USER_ENTERED",
        data: tabs.map(([title, values]) => ({
          range: `'${title}'!A1`,
          values,
        })),
      },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Google Sheets sync failed", error);
    return NextResponse.json(
      { error: "Falha na sincronização" },
      { status: 500 },
    );
  }
}
