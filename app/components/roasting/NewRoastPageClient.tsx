"use client";

import { useRouter } from "next/navigation";
import RoastForm from "@/app/components/roasting/RoastForm";
import type { SubmitRoastRequest } from "@/lib/schemas";

interface NewRoastPageClientProps {
  inventoryLots: { id: string; origin: string; farm_producer: string | null }[];
}

export default function NewRoastPageClient({
  inventoryLots,
}: NewRoastPageClientProps) {
  const router = useRouter();

  async function handleSubmit(data: SubmitRoastRequest): Promise<string> {
    const res = await fetch("/api/roasting/submit", {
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
          : "Failed to save roast.";
      throw new Error(message);
    }

    const result: { id: string } = await res.json();
    // Redirect to detail page after a brief moment (form shows success state first)
    setTimeout(() => {
      router.push(`/roasting/${result.id}`);
    }, 1500);
    return result.id;
  }

  return (
    <div className="max-w-6xl">
      <h1 className="text-lg font-semibold text-slate-900 mb-6">
        Log New Roast
      </h1>
      <RoastForm inventoryLots={inventoryLots} onSubmit={handleSubmit} />
    </div>
  );
}
