"use client";

import * as React from "react";
import { toast } from "sonner";
import { Edit2, Plus, Trash2 } from "lucide-react";
import { formatCurrency, formatDuration } from "@/lib/utils/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { ImageUploadField } from "@/components/admin/image-upload-field";

interface ServiceRow {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  category: { id: string; name: string };
  description: string;
  inclusions: string[];
  imageUrl: string | null;
  priceMinor: number;
  discountedPriceMinor: number | null;
  durationMinutes: number;
  bufferMinutes: number;
  isFeatured: boolean;
  bookingEnabled: boolean;
  isActive: boolean;
  displayOrder: number;
  stylistServices: { stylistId: string }[];
}

interface CategoryOption {
  id: string;
  name: string;
}

interface StylistOption {
  id: string;
  name: string;
}

export function ServicesManager({ currency }: { currency: string }) {
  const [services, setServices] = React.useState<ServiceRow[]>([]);
  const [categories, setCategories] = React.useState<CategoryOption[]>([]);
  const [stylists, setStylists] = React.useState<StylistOption[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ServiceRow | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [name, setName] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [inclusionsText, setInclusionsText] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState("");
  const [priceMajor, setPriceMajor] = React.useState("2400");
  const [discountMajor, setDiscountMajor] = React.useState("");
  const [durationMinutes, setDurationMinutes] = React.useState("60");
  const [bufferMinutes, setBufferMinutes] = React.useState("15");
  const [displayOrder, setDisplayOrder] = React.useState("0");
  const [isFeatured, setIsFeatured] = React.useState(false);
  const [bookingEnabled, setBookingEnabled] = React.useState(true);
  const [isActive, setIsActive] = React.useState(true);
  const [selectedStylistIds, setSelectedStylistIds] = React.useState<string[]>([]);

  const loadData = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/services");
      const data = (await res.json()) as {
        services?: ServiceRow[];
        categories?: CategoryOption[];
        stylists?: StylistOption[];
      };
      setServices(data.services ?? []);
      setCategories(data.categories ?? []);
      setStylists(data.stylists ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/services");
        const data = (await res.json()) as {
          services?: ServiceRow[];
          categories?: CategoryOption[];
          stylists?: StylistOption[];
        };
        if (!active) return;
        setServices(data.services ?? []);
        setCategories(data.categories ?? []);
        setStylists(data.stylists ?? []);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setCategoryId(categories[0]?.id ?? "");
    setDescription("");
    setInclusionsText("");
    setImageUrl("/images/brand-craft.jpg");
    setPriceMajor("2000");
    setDiscountMajor("");
    setDurationMinutes("60");
    setBufferMinutes("15");
    setDisplayOrder("0");
    setIsFeatured(false);
    setBookingEnabled(true);
    setIsActive(true);
    setSelectedStylistIds(stylists.map((s) => s.id));
    setModalOpen(true);
  };

  const openEdit = (s: ServiceRow) => {
    setEditing(s);
    setName(s.name);
    setCategoryId(s.categoryId);
    setDescription(s.description);
    setInclusionsText(s.inclusions.join("\n"));
    setImageUrl(s.imageUrl || "");
    setPriceMajor(String(Math.round(s.priceMinor / 100)));
    setDiscountMajor(
      s.discountedPriceMinor !== null ? String(Math.round(s.discountedPriceMinor / 100)) : ""
    );
    setDurationMinutes(String(s.durationMinutes));
    setBufferMinutes(String(s.bufferMinutes));
    setDisplayOrder(String(s.displayOrder));
    setIsFeatured(s.isFeatured);
    setBookingEnabled(s.bookingEnabled);
    setIsActive(s.isActive);
    setSelectedStylistIds(s.stylistServices.map((ss) => ss.stylistId));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        categoryId,
        description,
        inclusions: inclusionsText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
        imageUrl: imageUrl.trim() || null,
        priceMinor: Math.round(Number(priceMajor || 0) * 100),
        discountedPriceMinor: discountMajor.trim()
          ? Math.round(Number(discountMajor) * 100)
          : null,
        durationMinutes: Number(durationMinutes || 45),
        bufferMinutes: Number(bufferMinutes || 15),
        displayOrder: Number(displayOrder || 0),
        isFeatured,
        bookingEnabled,
        isActive,
        stylistIds: selectedStylistIds,
      };

      const res = await fetch(
        editing ? `/api/admin/services/${editing.id}` : "/api/admin/services",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Unable to save service.");
        return;
      }
      toast.success(editing ? "Service updated." : "Service created.");
      setModalOpen(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s: ServiceRow) => {
    if (!window.confirm(`Delete or archive "${s.name}"?`)) return;
    const res = await fetch(`/api/admin/services/${s.id}`, { method: "DELETE" });
    const data = (await res.json()) as { archived?: boolean; error?: string };
    if (!res.ok) {
      toast.error(data.error || "Action failed.");
      return;
    }
    toast.success(
      data.archived
        ? "Service archived (existing appointments preserved)."
        : "Service deleted."
    );
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="eyebrow-label block">Catalog</span>
          <h1 className="font-display text-4xl text-[#F1EDE5] mt-1">Services &amp; Rituals</h1>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>Add Service</span>
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-[#A5A1A0]">Loading services...</p>
      ) : (
        <div className="bg-[#141418] border border-white/12 divide-y divide-white/10">
          {services.map((s) => (
            <div
              key={s.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-2xl text-[#F1EDE5]">{s.name}</span>
                  <Badge variant="champagne">{s.category.name}</Badge>
                  {s.isFeatured && <Badge variant="copper">Featured</Badge>}
                  {!s.isActive && <Badge variant="error">Archived</Badge>}
                </div>
                <p className="text-xs text-[#A5A1A0]">
                  {formatCurrency(s.priceMinor, currency)} · {formatDuration(s.durationMinutes)} (+
                  {s.bufferMinutes}m buffer) · {s.stylistServices.length} qualified artist(s)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => openEdit(s)}>
                  <Edit2 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(s)}>
                  <Trash2 className="h-3.5 w-3.5 text-[#E57B79]" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit: ${editing.name}` : "Add New Service"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label required>Service Name</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label required>Category</Label>
              <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label required>Description</Label>
            <Textarea
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <Label>Inclusions (one per line)</Label>
            <Textarea
              value={inclusionsText}
              onChange={(e) => setInclusionsText(e.target.value)}
              placeholder="Consultation&#10;Botanical cleanse"
            />
          </div>

          <ImageUploadField label="Service Image" value={imageUrl} onChange={setImageUrl} />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <Label required>Price ({currency})</Label>
              <Input
                type="number"
                required
                value={priceMajor}
                onChange={(e) => setPriceMajor(e.target.value)}
              />
            </div>
            <div>
              <Label>Discount ({currency})</Label>
              <Input
                type="number"
                value={discountMajor}
                onChange={(e) => setDiscountMajor(e.target.value)}
              />
            </div>
            <div>
              <Label required>Duration (min)</Label>
              <Input
                type="number"
                required
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </div>
            <div>
              <Label>Buffer (min)</Label>
              <Input
                type="number"
                value={bufferMinutes}
                onChange={(e) => setBufferMinutes(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label>Qualified Artists</Label>
            <div className="flex flex-wrap gap-2">
              {stylists.map((st) => {
                const checked = selectedStylistIds.includes(st.id);
                return (
                  <label
                    key={st.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 border border-white/15 bg-[#19191E] text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        setSelectedStylistIds((prev) =>
                          e.target.checked ? [...prev, st.id] : prev.filter((id) => id !== st.id)
                        );
                      }}
                      className="accent-[#C87940]"
                    />
                    <span>{st.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-2 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="accent-[#C87940]"
              />
              <span>Featured</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={bookingEnabled}
                onChange={(e) => setBookingEnabled(e.target.checked)}
                className="accent-[#C87940]"
              />
              <span>Booking Enabled</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[#C87940]"
              />
              <span>Active</span>
            </label>
          </div>

          <Button type="submit" variant="primary" isLoading={saving} className="w-full">
            Save Service
          </Button>
        </form>
      </Modal>
    </div>
  );
}
