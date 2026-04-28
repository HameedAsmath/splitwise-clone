"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

type GroupFormData = {
  name: string;
  description: string;
  currency: string;
};

type GroupFormProps = {
  initialData?: Partial<GroupFormData>;
  onSubmit: (data: GroupFormData) => void;
  isLoading?: boolean;
  submitLabel?: string;
};

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "JPY", "CAD", "AUD"];

export default function GroupForm({
  initialData,
  onSubmit,
  isLoading,
  submitLabel = "Create group",
}: GroupFormProps) {
  const [form, setForm] = useState<GroupFormData>({
    name: initialData?.name ?? "",
    description: initialData?.description ?? "",
    currency: initialData?.currency ?? "USD",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Group name"
        placeholder="Trip to Bali, Apartment, etc."
        value={form.name}
        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        required
      />
      <Input
        label="Description (optional)"
        placeholder="What is this group for?"
        value={form.description}
        onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
      />
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-gray-700">Currency</label>
        <select
          value={form.currency}
          onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" fullWidth loading={isLoading}>
        {submitLabel}
      </Button>
    </form>
  );
}
