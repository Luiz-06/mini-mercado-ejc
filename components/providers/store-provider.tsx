"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { toast } from "sonner";
import type {
  Customer,
  Debt,
  PaymentMethod,
  Product,
  Sale,
  SaleItem,
  Role,
} from "@/lib/types";

interface NewSale {
  customerName: string;
  phone: string;
  team: string;
  paymentMethod: PaymentMethod;
  items: SaleItem[];
}

interface StoreContextValue {
  products: Product[];
  customers: Customer[];
  sales: Sale[];
  debts: Debt[];
  seller: string;
  role: Role;
  createSale: (sale: NewSale) => Promise<Sale>;
  saveProduct: (
    product: Partial<Product> & Pick<Product, "name" | "price" | "stock">,
  ) => Promise<void>;
  toggleProduct: (id: string) => Promise<void>;
  adjustStock: (id: string, quantity: number, reason: string) => Promise<void>;
  payDebt: (
    id: string,
    method: Exclude<PaymentMethod, "Fiado">,
  ) => Promise<void>;
  cancelSale: (id: string, reason: string) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  findCustomer: (phone: string) => Customer | undefined;
  resetDemo: () => Promise<void>;
}

interface StoreResponse {
  products: Product[];
  customers: Customer[];
  sales: Sale[];
  debts: Debt[];
  seller: string;
  role: Role;
}

const StoreContext = createContext<StoreContextValue | null>(null);

async function responseBody(response: Response) {
  const body = (await response.json().catch(() => ({}))) as {
    error?: string;
    result?: unknown;
  };
  if (!response.ok) throw new Error(body.error || "Não foi possível salvar");
  return body;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [seller, setSeller] = useState("Usuário");
  const [role, setRole] = useState<Role>("seller");

  const loadStore = useCallback(async () => {
    const response = await fetch("/api/store", { cache: "no-store" });
    if (response.status === 401) return;
    if (!response.ok) throw new Error("Não foi possível carregar os dados");
    const data = (await response.json()) as StoreResponse;
    setProducts(data.products);
    setCustomers(data.customers);
    setSales(data.sales);
    setDebts(data.debts);
    setSeller(data.seller);
    setRole(data.role);
  }, []);

  useEffect(() => {
    void loadStore().catch(() => toast.error("Falha ao carregar o banco JSON"));
    const timer = window.setInterval(() => void loadStore(), 5000);
    const refresh = () => void loadStore();
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [loadStore]);

  const mutate = useCallback(
    async (payload: Record<string, unknown>) => {
      const response = await fetch("/api/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await responseBody(response);
      await loadStore();
      return body.result;
    },
    [loadStore],
  );

  const createSale = useCallback(
    async (sale: NewSale) =>
      (await mutate({ action: "createSale", sale })) as Sale,
    [mutate],
  );

  const saveProduct: StoreContextValue["saveProduct"] = async (product) => {
    await mutate({ action: "saveProduct", product });
  };
  const toggleProduct = async (id: string) => {
    await mutate({ action: "toggleProduct", id });
  };
  const adjustStock = async (id: string, quantity: number, reason: string) => {
    await mutate({ action: "adjustStock", id, quantity, reason });
  };
  const payDebt = async (
    id: string,
    method: Exclude<PaymentMethod, "Fiado">,
  ) => {
    await mutate({ action: "payDebt", id, method });
  };
  const cancelSale = async (id: string, reason: string) => {
    await mutate({ action: "cancelSale", id, reason });
  };
  const deleteProduct = async (id: string) => {
    await mutate({ action: "deleteProduct", id });
  };
  const findCustomer = (phone: string) =>
    customers.find(
      (customer) =>
        customer.phone.replace(/\D/g, "") === phone.replace(/\D/g, ""),
    );
  const resetDemo = async () => {
    await mutate({ action: "reset" });
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        customers,
        sales,
        debts,
        seller,
        role,
        createSale,
        saveProduct,
        toggleProduct,
        adjustStock,
        payDebt,
        cancelSale,
        deleteProduct,
        findCustomer,
        resetDemo,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside StoreProvider");
  return context;
}
