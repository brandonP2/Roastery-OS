"use client";

import { useRouter } from "next/navigation";
import CuppingForm from "@/app/components/cupping/CuppingForm";
import type { CreateCuppingSessionRequest } from "@/lib/schemas";

interface NewCuppingSessionClientProps {
  roastOptions: { id: string; coffee_origin: string; date: string }[];
}

export default function NewCuppingSessionClient({
  roastOptions,
}: NewCuppingSessionClientProps) {
  const router = useRouter();

  async function handleSubmit(data: CreateCuppingSessionRequest): Promise<void> {
    const res = await fetch("/api/cupping/sessions", {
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
          : "Failed to save session.";
      throw new Error(message);
    }

    const result: { id: string } = await res.json();
    setTimeout(() => {
      router.push(`/cupping/${result.id}`);
    }, 1500);
  }

  return (
    <div className="max-w-4xl">
      <h1 className="text-lg font-semibold text-slate-900 mb-6">
        New Cupping Session
      </h1>
      <CuppingForm roastOptions={roastOptions} onSubmit={handleSubmit} />
    </div>
  );
}
