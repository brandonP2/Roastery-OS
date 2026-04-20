"use client";

import { useRouter } from "next/navigation";
import OrderForm from "@/app/components/orders/OrderForm";
import type { CreateOrderRequest } from "@/lib/schemas";

interface NewOrderPageClientProps {
  lotOptions: { id: string; origin: string; current_weight_kg: number }[];
}

export default function NewOrderPageClient({ lotOptions }: NewOrderPageClientProps) {
  const router = useRouter();

  async function handleSubmit(data: CreateOrderRequest): Promise<void> {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const body: unknown = await res.json().catch(() => ({}));
      const message =
        body !== null &&
        typeof body === "object" &&
        "error" in body &&
        typeof (body as { error: unknown }).error === "string"
          ? (body as { error: string }).error
          : "Failed to create order.";
      throw new Error(message);
    }

    setTimeout(() => {
      router.push("/orders");
    }, 1500);
  }

  return (
    <div className="max-w-4xl">
      <h1 className="text-lg font-semibold text-slate-900 mb-6">New Order</h1>
      <OrderForm lotOptions={lotOptions} onSubmit={handleSubmit} />
    </div>
  );
}
