"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  Check,
  CreditCard,
  Minus,
  PackageSearch,
  Phone,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingCart,
  Star,
  UserRound,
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
  const router = useRouter();
  const { products, createSale, findCustomer } = useStore();
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [team, setTeam] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("PIX");
  const [items, setItems] = useState<SaleItem[]>([]);
  const [completed, setCompleted] = useState<Sale | null>(null);
  const visible = useMemo(
    () =>
      products
        .filter(
          (p) =>
            p.active &&
            (p.name + p.category + p.code)
              .toLowerCase()
              .includes(search.toLowerCase()),
        )
        .sort((a, b) => Number(b.favorite) - Number(a.favorite)),
    [products, search],
  );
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
      toast.success("Cliente encontrado", {
        description: `${customer.name} • ${customer.team}`,
      });
    }
  };
  const add = (product: Product) =>
    setItems((current) => {
      const existing = current.find((item) => item.productId === product.id);
      if (existing && existing.quantity >= product.stock) {
        toast.error("Limite do estoque atingido");
        return current;
      }
      if (existing)
        return current.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      return [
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
      const product = products.find((p) => p.id === id)!;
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
  const playSuccess = () => {
    try {
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.frequency.setValueAtTime(660, context.currentTime);
      oscillator.frequency.setValueAtTime(880, context.currentTime + 0.09);
      gain.gain.setValueAtTime(0.08, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.22);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.22);
    } catch {
      /* Som é um reforço opcional. */
    }
  };
  const finish = async () => {
    if (!name.trim() || phone.replace(/\D/g, "").length < 10 || !team)
      return toast.error("Preencha nome, telefone e equipe");
    if (!items.length) return toast.error("Adicione pelo menos um produto");
    try {
      const sale = await createSale({
        customerName: name.trim(),
        phone,
        team,
        paymentMethod: payment,
        items,
      });
      setCompleted(sale);
      playSuccess();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Não foi possível concluir",
      );
    }
  };
  const newSale = () => {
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
      <PageHeading
        title="Nova venda"
        description="Preencha o cliente, adicione os produtos e finalize."
      />
      <div className="sale-layout">
        <section>
          <div className="card sale-customer">
            <div className="section-kicker">
              <UserRound size={16} color="var(--brand)" /> Dados do cliente
            </div>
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
                    onChange={(e) => lookup(e.target.value)}
                    autoFocus
                  />
                </div>
              </div>
              <div className="field">
                <label className="label">Nome</label>
                <input
                  className="input"
                  placeholder="Nome da pessoa"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="label">Equipe</label>
                <select
                  className="select"
                  value={team}
                  onChange={(e) => setTeam(e.target.value)}
                >
                  <option value="">Selecione a equipe</option>
                  {TEAMS.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="card sale-products">
            <div className="section-kicker">
              <PackageSearch size={16} color="var(--brand)" /> Adicionar
              produtos
            </div>
            <div className="search-wrap">
              <Search size={17} />
              <input
                className="input"
                placeholder="Busque pelo nome ou código do produto..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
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
                  {product.favorite && (
                    <Star
                      className="favorite-star"
                      size={14}
                      fill="currentColor"
                    />
                  )}
                  <div className="product-tile-name">{product.name}</div>
                  <span
                    className={`badge ${product.stock === 0 ? "danger" : product.stock <= product.minStock ? "warning" : "success"}`}
                    style={{ marginTop: 7 }}
                  >
                    {product.stock === 0
                      ? "Esgotado"
                      : `${product.stock} disponíveis`}
                  </span>
                  <div className="product-tile-price">
                    {money(product.price)}
                  </div>
                  <div className="product-tile-stock">{product.category}</div>
                </button>
              ))}
            </div>
            {!visible.length && (
              <div className="empty">Nenhum produto encontrado.</div>
            )}
          </div>
        </section>
        <aside className="card sale-cart">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <ShoppingCart
                  size={16}
                  style={{
                    display: "inline",
                    marginRight: 7,
                    verticalAlign: -3,
                  }}
                />
                Resumo da venda
              </h2>
              <div className="card-subtitle">
                {items.reduce((sum, item) => sum + item.quantity, 0)} itens
                selecionados
              </div>
            </div>
            {items.length > 0 && (
              <button
                className="button button-ghost"
                onClick={() => setItems([])}
              >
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
                      {money(item.unitPrice)} cada •{" "}
                      <b>{money(item.unitPrice * item.quantity)}</b>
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
            <div className="empty">
              <ShoppingCart
                size={30}
                style={{ margin: "0 auto 10px", opacity: 0.35 }}
              />
              Seu carrinho está vazio.
              <br />
              <small>Toque em um produto para adicionar.</small>
            </div>
          )}
          <div
            style={{
              padding: "15px 18px",
              borderTop: "1px solid var(--border)",
            }}
          >
            <label className="label">Forma de pagamento</label>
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
              <span>Total da venda</span>
              <b>{money(total)}</b>
            </div>
            <button
              className="button button-primary button-lg"
              style={{ width: "100%" }}
              onClick={finish}
            >
              <Check size={19} /> Finalizar venda
            </button>
          </div>
        </aside>
      </div>
      {completed && (
        <div className="modal-backdrop">
          <div className="modal" style={{ textAlign: "center" }}>
            <div className="modal-content" style={{ padding: 30 }}>
              <div className="success-check">
                <Check size={36} strokeWidth={3} />
              </div>
              <h2 style={{ margin: 0, fontSize: 23 }}>Venda concluída!</h2>
              <p className="text-muted" style={{ fontSize: 13 }}>
                Venda #{completed.number} registrada com sucesso.
              </p>
              <div
                style={{ fontSize: 32, fontWeight: 850, margin: "22px 0 5px" }}
              >
                {money(completed.total)}
              </div>
              <span className="badge success">{completed.paymentMethod}</span>
              {completed.paymentMethod === "Fiado" && (
                <div className="demo-note" style={{ textAlign: "left" }}>
                  A dívida foi criada automaticamente e já aparece na tela de
                  cobranças.
                </div>
              )}
            </div>
            <div className="modal-actions" style={{ justifyContent: "center" }}>
              <button
                className="button button-secondary"
                onClick={() => window.print()}
              >
                <Printer size={16} /> Imprimir
              </button>
              <button
                className="button button-secondary"
                onClick={() => router.push("/vendas")}
              >
                Ver vendas
              </button>
              <button className="button button-primary" onClick={newSale}>
                Nova venda
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
