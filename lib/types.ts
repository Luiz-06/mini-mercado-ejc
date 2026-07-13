export type Role = "admin" | "seller";
export type PaymentMethod = "Dinheiro" | "PIX" | "Débito" | "Crédito" | "Fiado";

export interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  minStock: number;
  active: boolean;
  favorite: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  team: string;
  totalSpent: number;
  lastPurchase?: string;
}

export interface SaleItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface Sale {
  id: string;
  number: number;
  customerId: string;
  customerName: string;
  phone: string;
  team: string;
  paymentMethod: PaymentMethod;
  total: number;
  items: SaleItem[];
  seller: string;
  cashSessionId?: string;
  createdAt: string;
  status: "completed" | "cancelled";
}

export interface Debt {
  id: string;
  saleId: string;
  customerId: string;
  customerName: string;
  phone: string;
  team: string;
  amount: number;
  createdAt: string;
  status: "open" | "paid" | "cancelled";
  paidAt?: string;
  paidMethod?: Exclude<PaymentMethod, "Fiado">;
  receivedBy?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface CashSession {
  id: string;
  userId: string;
  operator: string;
  openedAt: string;
  openingAmount: number;
  closedAt?: string;
  closingAmount?: number;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  balanceAfter: number;
  reason: string;
  responsible: string;
  createdAt: string;
}

export interface Database {
  products: Product[];
  customers: Customer[];
  sales: Sale[];
  debts: Debt[];
  users: User[];
  cashSessions: CashSession[];
  stockMovements: StockMovement[];
}

export const TEAMS = [
  "Secretaria",
  "Batran",
  "Bate-papo",
  "Coordenação Geral",
  "Cozinha",
  "Garçons",
  "Lanche",
  "Liturgia",
  "Mini Mercado",
  "Ordem e Limpeza",
  "Sala",
  "Visitação",
  "Jovem Encontrista",
] as const;

export const PAYMENT_METHODS: PaymentMethod[] = [
  "Dinheiro",
  "PIX",
  "Débito",
  "Crédito",
  "Fiado",
];
