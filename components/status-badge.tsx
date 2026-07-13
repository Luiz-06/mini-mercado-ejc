export function PaymentBadge({ method }: { method: string }) {
  const kind =
    method === "Fiado"
      ? "warning"
      : method === "PIX"
        ? "success"
        : method.includes("Crédito")
          ? "info"
          : "";
  return <span className={`badge ${kind}`}>{method}</span>;
}

export function StockBadge({
  stock,
  minimum,
}: {
  stock: number;
  minimum: number;
}) {
  if (stock === 0) return <span className="badge danger">Sem estoque</span>;
  if (stock <= minimum)
    return <span className="badge warning">Estoque baixo</span>;
  return <span className="badge success">Disponível</span>;
}
