"use client";

import { useMemo, useState } from "react";
import {
  Banknote,
  Check,
  CreditCard,
  Minus,
  Phone,
  Plus,
  QrCode,
  Search,
  ShoppingCart,
  WalletCards,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/page-heading";
import { useStore } from "@/components/providers/store-provider";
import { money, phoneMask } from "@/lib/format";
import {
  PAYMENT_METHODS,
  TEAMS,
  type PaymentMethod,
  type Product,
  type Sale,
  type SaleItem,
} from "@/lib/types";

const payIcons = {
  Dinheiro: Banknote,
  PIX: QrCode,
  Débito: CreditCard,
  Crédito: CreditCard,
  Fiado: WalletCards,
};

export default function NewSalePage() {
  const { products, createSale, findCustomer } = useStore();
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [team, setTeam] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("PIX");
  const [items, setItems] = useState<SaleItem[]>([]);
  const [completed, setCompleted] = useState<Sale | null>(null);
  const [finishing, setFinishing] = useState(false);

  const visible = useMemo(
    () =>
      products
        .filter(
          (product) =>
            product.active &&
            `${product.name} ${product.code}`
              .toLowerCase()
              .includes(search.toLowerCase()),
        )
        .sort((a, b) => Number(b.favorite) - Number(a.favorite)),
    [products, search],
  );
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const total = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0,
  );

  const lookup = (value: string) => {
    const formatted = phoneMask(value);
    setPhone(formatted);
    const customer = findCustomer(formatted);
    if (customer) {
      setName(customer.name);
      setTeam(customer.team);
    }
  };
  const add = (product: Product) =>
    setItems((current) => {
      const existing = current.find((item) => item.productId === product.id);
      if (existing?.quantity === product.stock) {
        toast.error("Estoque máximo atingido");
        return current;
      }
      return existing
        ? current.map((item) =>
            item.productId === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          )
        : [
            ...current,
            {
              productId: product.id,
              name: product.name,
              unitPrice: product.price,
              quantity: 1,
            },
          ];
    });
  const changeQuantity = (id: string, delta: number) =>
    setItems((current) => {
      const product = products.find((item) => item.id === id);
      if (!product) return current;
      return current
        .map((item) =>
          item.productId === id
            ? {
                ...item,
                quantity: Math.min(product.stock, item.quantity + delta),
              }
            : item,
        )
        .filter((item) => item.quantity > 0);
    });
  const finish = async () => {
    if (!name.trim() || phone.replace(/\D/g, "").length < 10 || !team)
      return toast.error("Informe cliente, telefone e equipe");
    if (!items.length) return toast.error("Adicione um produto");
    setFinishing(true);
    try {
      setCompleted(
        await createSale({
          customerName: name.trim(),
          phone,
          team,
          paymentMethod: payment,
          items,
        }),
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Não foi possível concluir",
      );
    } finally {
      setFinishing(false);
    }
  };
  const reset = () => {
    setName("");
    setPhone("");
    setTeam("");
    setPayment("PIX");
    setItems([]);
    setCompleted(null);
    setSearch("");
  };

  return (
    <main className="page">
      <PageHeading title="Vender" />
      <div className="sale-layout">
        <section>
          <div className="card sale-customer">
            <div className="field-grid">
              <div className="field">
                <label className="label">Telefone</label>
                <div className="search-wrap">
                  <Phone size={15} />
                  <input
                    className="input"
                    inputMode="tel"
                    placeholder="(00) 00000-0000"
                    value={phone}
                    onChange={(event) => lookup(event.target.value)}
                    autoFocus
                  />
                </div>
              </div>
              <div className="field">
                <label className="label">Cliente</label>
                <input
                  className="input"
                  placeholder="Nome"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
              <div className="field">
                <label className="label">Equipe</label>
                <select
                  className="select"
                  value={team}
                  onChange={(event) => setTeam(event.target.value)}
                >
                  <option value="">Selecione</option>
                  {TEAMS.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="card sale-products">
            <div className="search-wrap">
              <Search size={17} />
              <input
                className="input"
                placeholder="Buscar produto..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="product-grid">
              {visible.map((product) => (
                <button
                  className="product-tile"
                  key={product.id}
                  disabled={product.stock === 0}
                  onClick={() => add(product)}
                >
                  <div className="product-tile-name">{product.name}</div>
                  <div className="product-tile-price">{money(product.price)}</div>
                  <div className="product-tile-stock">
                    {product.stock ? `${product.stock} un.` : "Esgotado"}
                  </div>
                </button>
              ))}
            </div>
            {!visible.length && <div className="empty">Nenhum produto.</div>}
          </div>
        </section>
        <aside className="card sale-cart">
          <div className="card-header">
            <h2 className="card-title">
              <ShoppingCart size={16} /> Venda · {itemCount} itens
            </h2>
            {!!items.length && (
              <button className="button button-ghost" onClick={() => setItems([])}>
                Limpar
              </button>
            )}
          </div>
          {items.length ? (
            <div className="cart-list">
              {items.map((item) => (
                <div className="cart-item" key={item.productId}>
                  <div>
                    <div className="cart-item-name">{item.name}</div>
                    <div className="cart-item-price">
                      {money(item.unitPrice * item.quantity)}
                    </div>
                  </div>
                  <div className="quantity-control">
                    <button
                      onClick={() => changeQuantity(item.productId, -1)}
                      aria-label="Diminuir"
                    >
                      <Minus size={13} />
                    </button>
                    <b>{item.quantity}</b>
                    <button
                      onClick={() => changeQuantity(item.productId, 1)}
                      aria-label="Aumentar"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty">Toque em um produto para adicionar.</div>
          )}
          <div className="sale-payment">
            <label className="label">Pagamento</label>
            <div className="payment-grid">
              {PAYMENT_METHODS.map((method) => {
                const Icon = payIcons[method];
                return (
                  <button
                    key={method}
                    className={`payment-option ${payment === method ? "selected" : ""}`}
                    onClick={() => setPayment(method)}
                  >
                    <Icon size={17} />
                    {method}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="cart-footer">
            <div className="cart-total">
              <span>Total</span>
              <b>{money(total)}</b>
            </div>
            <button
              className="button button-primary button-lg"
              style={{ width: "100%" }}
              onClick={finish}
              disabled={finishing}
            >
              <Check size={19} /> {finishing ? "Salvando..." : "Finalizar"}
            </button>
          </div>
        </aside>
      </div>
      {completed && (
        <div className="modal-backdrop">
          <div className="modal" style={{ textAlign: "center" }}>
            <div className="modal-content" style={{ padding: 30 }}>
              <div className="success-check">
                <Check size={34} />
              </div>
              <h2 style={{ margin: 0 }}>Venda concluída</h2>
              <div style={{ fontSize: 30, fontWeight: 850, marginTop: 18 }}>
                {money(completed.total)}
              </div>
              <p className="text-muted">
                #{completed.number} · {completed.paymentMethod}
              </p>
            </div>
            <div className="modal-actions" style={{ justifyContent: "center" }}>
              <button
                className="button button-secondary"
                onClick={() => window.location.assign("/vendas")}
              >
                Ver vendas
              </button>
              <button className="button button-primary" onClick={reset}>
                Próxima venda
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
