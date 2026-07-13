"use client";

import { useMemo, useState } from "react";
import {
  Boxes,
  Edit3,
  PackagePlus,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/page-heading";
import { StockBadge } from "@/components/status-badge";
import { useStore } from "@/components/providers/store-provider";
import { money } from "@/lib/format";
import type { Product } from "@/lib/types";

export default function StockPage() {
  const { products, saveProduct, toggleProduct, adjustStock, deleteProduct } =
    useStore();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState<Product | null | "new">(null);
  const [adjusting, setAdjusting] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(0);
  const rows = useMemo(
    () =>
      products.filter(
        (p) =>
          `${p.name} ${p.code} ${p.category}`
            .toLowerCase()
            .includes(search.toLowerCase()) &&
          (filter === "all" ||
            (filter === "low" && p.stock <= p.minStock) ||
            (filter === "out" && p.stock === 0)),
      ),
    [products, search, filter],
  );
  const stockValue = products.reduce(
    (sum, product) => sum + product.price * product.stock,
    0,
  );
  const submitProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      await saveProduct({
        id: editing === "new" ? undefined : editing?.id,
        name: String(data.get("name")),
        category: String(data.get("category")),
        price: Number(data.get("price")),
        stock: Number(data.get("stock")),
        minStock: Number(data.get("minStock")),
      });
      toast.success(
        editing === "new" ? "Produto cadastrado" : "Produto atualizado",
      );
      setEditing(null);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar o produto",
      );
    }
  };
  return (
    <main className="page">
      <PageHeading
        title="Produtos e estoque"
        description="Controle o catálogo e as movimentações de estoque."
        action={
          <button
            className="button button-primary"
            onClick={() => setEditing("new")}
          >
            <PackagePlus size={16} /> Novo produto
          </button>
        }
      />
      <section
        className="stat-grid"
        style={{
          gridTemplateColumns: "repeat(4,minmax(0,1fr))",
          marginBottom: 15,
        }}
      >
        <article className="card stat-card">
          <div className="stat-label">Produtos ativos</div>
          <div className="stat-value">
            {products.filter((p) => p.active).length}
          </div>
        </article>
        <article className="card stat-card">
          <div className="stat-label">Itens em estoque</div>
          <div className="stat-value">
            {products.reduce((s, p) => s + p.stock, 0)}
          </div>
        </article>
        <article className="card stat-card">
          <div className="stat-label">Estoque baixo</div>
          <div className="stat-value" style={{ color: "var(--warning)" }}>
            {products.filter((p) => p.stock <= p.minStock).length}
          </div>
        </article>
        <article className="card stat-card">
          <div className="stat-label">Valor em estoque</div>
          <div className="stat-value">{money(stockValue)}</div>
        </article>
      </section>
      <div className="card">
        <div className="card-header" style={{ flexWrap: "wrap" }}>
          <div className="search-wrap" style={{ flex: "1 1 260px" }}>
            <Search size={16} />
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar produto, código ou categoria..."
            />
          </div>
          <select
            className="select"
            style={{ width: 160 }}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">Todos os produtos</option>
            <option value="low">Estoque baixo</option>
            <option value="out">Sem estoque</option>
          </select>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Produto</th>
                <th>Preço</th>
                <th>Estoque</th>
                <th>Status</th>
                <th>Ativo</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((product) => (
                <tr key={product.id}>
                  <td className="text-muted">{product.code}</td>
                  <td>
                    <b>{product.name}</b>
                    <div className="text-muted" style={{ fontSize: 10 }}>
                      {product.category}
                    </div>
                  </td>
                  <td>{money(product.price)}</td>
                  <td>
                    <b>{product.stock} un.</b>
                    <div className="text-muted" style={{ fontSize: 9 }}>
                      Mínimo: {product.minStock}
                    </div>
                  </td>
                  <td>
                    <StockBadge
                      stock={product.stock}
                      minimum={product.minStock}
                    />
                  </td>
                  <td>
                    <button
                      className={`badge ${product.active ? "success" : ""}`}
                      style={{ border: 0 }}
                      onClick={() =>
                        void toggleProduct(product.id).catch(() =>
                          toast.error("Não foi possível alterar o produto"),
                        )
                      }
                    >
                      {product.active ? "Ativo" : "Inativo"}
                    </button>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        className="icon-button"
                        title="Ajustar estoque"
                        onClick={() => {
                          setAdjusting(product);
                          setQuantity(0);
                        }}
                      >
                        <SlidersHorizontal size={14} />
                      </button>
                      <button
                        className="icon-button"
                        title="Editar produto"
                        onClick={() => setEditing(product)}
                      >
                        <Edit3 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {editing && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={submitProduct}>
            <div className="modal-head">
              <h2 className="card-title">
                {editing === "new" ? "Novo produto" : "Editar produto"}
              </h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => setEditing(null)}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <div className="field" style={{ marginBottom: 13 }}>
                <label className="label">Nome</label>
                <input
                  className="input"
                  name="name"
                  defaultValue={editing === "new" ? "" : editing.name}
                  required
                />
              </div>
              <div className="field" style={{ marginBottom: 13 }}>
                <label className="label">Categoria</label>
                <input
                  className="input"
                  name="category"
                  defaultValue={editing === "new" ? "" : editing.category}
                />
              </div>
              <div className="field-grid">
                <div className="field">
                  <label className="label">Preço (R$)</label>
                  <input
                    className="input"
                    name="price"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={editing === "new" ? "" : editing.price}
                    required
                  />
                </div>
                <div className="field">
                  <label className="label">Estoque</label>
                  <input
                    className="input"
                    name="stock"
                    type="number"
                    min="0"
                    defaultValue={editing === "new" ? 0 : editing.stock}
                    readOnly={editing !== "new"}
                    required
                  />
                </div>
                <div className="field">
                  <label className="label">Estoque mínimo</label>
                  <input
                    className="input"
                    name="minStock"
                    type="number"
                    min="0"
                    defaultValue={editing === "new" ? 5 : editing.minStock}
                    required
                  />
                </div>
              </div>
            </div>
            <div className="modal-actions">
              {editing !== "new" && (
                <button
                  type="button"
                  className="button button-danger"
                  onClick={async () => {
                    if (
                      !confirm(
                        `Excluir ${editing.name}? O histórico de vendas será mantido.`,
                      )
                    )
                      return;
                    try {
                      await deleteProduct(editing.id);
                      toast.success("Produto excluído");
                      setEditing(null);
                    } catch (error) {
                      toast.error(
                        error instanceof Error
                          ? error.message
                          : "Não foi possível excluir",
                      );
                    }
                  }}
                >
                  <Trash2 size={14} /> Excluir
                </button>
              )}
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setEditing(null)}
              >
                Cancelar
              </button>
              <button className="button button-primary">Salvar produto</button>
            </div>
          </form>
        </div>
      )}
      {adjusting && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <div>
                <h2 className="card-title">Ajustar estoque</h2>
                <div className="card-subtitle">
                  {adjusting.name} • Atual: {adjusting.stock} un.
                </div>
              </div>
              <button
                className="icon-button"
                onClick={() => setAdjusting(null)}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <label className="label">
                Quantidade (use negativo para saída)
              </label>
              <input
                className="input"
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
              />
              <label className="label" style={{ marginTop: 14 }}>
                Motivo do ajuste
              </label>
              <input
                className="input"
                id="stock-reason"
                placeholder="Ex.: Reposição do fornecedor"
              />
            </div>
            <div className="modal-actions">
              <button
                className="button button-secondary"
                onClick={() => setAdjusting(null)}
              >
                Cancelar
              </button>
              <button
                className="button button-primary"
                onClick={async () => {
                  const reason = (
                    document.getElementById("stock-reason") as HTMLInputElement
                  ).value;
                  if (!quantity || !reason)
                    return toast.error("Informe quantidade e motivo");
                  try {
                    await adjustStock(adjusting.id, quantity, reason);
                    toast.success("Estoque atualizado");
                    setAdjusting(null);
                  } catch (error) {
                    toast.error(
                      error instanceof Error
                        ? error.message
                        : "Não foi possível ajustar o estoque",
                    );
                  }
                }}
              >
                <Boxes size={15} /> Confirmar ajuste
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
