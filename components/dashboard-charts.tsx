"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { money } from "@/lib/format";

interface SalesPoint {
  time: string;
  value: number;
}
interface PaymentPoint {
  name: string;
  value: number;
  color: string;
}

export function SalesChart({ data }: { data: SalesPoint[] }) {
  if (!data.length)
    return <div className="empty">Ainda não há vendas hoje.</div>;
  return (
    <div style={{ height: 235, width: "100%" }}>
      <ResponsiveContainer>
        <BarChart
          data={data}
          margin={{ top: 10, right: 5, bottom: 0, left: -20 }}
        >
          <CartesianGrid
            vertical={false}
            stroke="var(--border)"
            strokeDasharray="3 3"
          />
          <XAxis
            dataKey="time"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted)", fontSize: 10 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted)", fontSize: 10 }}
          />
          <Tooltip
            formatter={(value) => money(Number(value))}
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 10,
              fontSize: 11,
            }}
          />
          <Bar
            dataKey="value"
            fill="#25875e"
            radius={[5, 5, 0, 0]}
            maxBarSize={30}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PaymentChart({ data }: { data: PaymentPoint[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (!data.length)
    return <div className="empty">Ainda não há pagamentos hoje.</div>;
  return (
    <div
      style={{
        height: 235,
        display: "grid",
        gridTemplateColumns: "1fr 105px",
        alignItems: "center",
      }}
    >
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={52}
            outerRadius={78}
            paddingAngle={3}
            stroke="none"
          >
            {data.map((item) => (
              <Cell key={item.name} fill={item.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) => money(Number(value))}
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 10,
              fontSize: 11,
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div style={{ display: "grid", gap: 12 }}>
        {data.map((item) => (
          <div key={item.name} style={{ fontSize: 10 }}>
            <span
              style={{
                display: "inline-block",
                width: 7,
                height: 7,
                borderRadius: 4,
                background: item.color,
                marginRight: 6,
              }}
            />
            {item.name}
            <b
              style={{ display: "block", margin: "3px 0 0 15px", fontSize: 12 }}
            >
              {Math.round((item.value / total) * 100)}%
            </b>
          </div>
        ))}
      </div>
    </div>
  );
}
