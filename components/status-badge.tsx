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
