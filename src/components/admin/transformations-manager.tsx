"use client";

import * as React from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { ImageUploadField } from "@/components/admin/image-upload-field";

interface TransformationRow {
  id: string;
  title: string;
  serviceType: string;
  beforeImageUrl: string;
  afterImageUrl: string;
  description: string | null;
}

export function TransformationsManager() {
  const [items, setItems] = React.useState<TransformationRow[]>([]);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [serviceType, setServiceType] = React.useState("");
  const [beforeImageUrl, setBeforeImageUrl] = React.useState("/images/transform-raw.jpg");
  const [afterImageUrl, setAfterImageUrl] = React.useState("/images/service-color.jpg");
  const [description, setDescription] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    const res = await fetch("/api/admin/transformations");
    const data = (await res.json()) as { items?: TransformationRow[] };
    setItems(data.items ?? []);
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      const res = await fetch("/api/admin/transformations");
      const data = (await res.json()) as { items?: TransformationRow[] };
      if (active) setItems(data.items ?? []);
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/transformations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, serviceType, beforeImageUrl, afterImageUrl, description }),
      });
      if (!res.ok) {
        toast.error("Failed to create transformation.");
        return;
      }
      toast.success("Transformation added.");
      setModalOpen(false);
      setTitle("");
      setServiceType("");
      setDescription("");
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this transformation?")) return;
    await fetch(`/api/admin/transformations/${id}`, { method: "DELETE" });
    toast.success("Transformation removed.");
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="eyebrow-label block">Comparisons</span>
          <h1 className="font-display text-4xl text-[#F1EDE5] mt-1">
            Before &amp; After Studies
          </h1>
        </div>
        <Button variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>Add Transformation</span>
        </Button>
      </div>

      <div className="space-y-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="p-5 bg-[#141418] border border-white/12 flex items-center justify-between gap-4"
          >
            <div>
              <span className="eyebrow-label block">{item.serviceType}</span>
              <h2 className="font-display text-2xl text-[#F1EDE5] mt-1">{item.title}</h2>
              {item.description && (
                <p className="text-xs text-[#A5A1A0] mt-1">{item.description}</p>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id)}>
              <Trash2 className="h-4 w-4 text-[#E57B79]" />
            </Button>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Before & After">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <Label required>Title</Label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Label required>Service Type</Label>
            <Input required value={serviceType} onChange={(e) => setServiceType(e.target.value)} />
          </div>
          <ImageUploadField label="Before Image" value={beforeImageUrl} onChange={setBeforeImageUrl} />
          <ImageUploadField label="After Image" value={afterImageUrl} onChange={setAfterImageUrl} />
          <div>
            <Label>Notes</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <Button type="submit" variant="primary" isLoading={saving} className="w-full">
            Save Transformation
          </Button>
        </form>
      </Modal>
    </div>
  );
}
