"use client";

import * as React from "react";
import Image from "next/image";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { ImageUploadField } from "@/components/admin/image-upload-field";

interface GalleryRow {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  description: string | null;
  isFeatured: boolean;
  displayOrder: number;
}

export function GalleryManager() {
  const [items, setItems] = React.useState<GalleryRow[]>([]);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState("Haircut Styles");
  const [imageUrl, setImageUrl] = React.useState("/images/brand-craft.jpg");
  const [description, setDescription] = React.useState("");
  const [isFeatured, setIsFeatured] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    const res = await fetch("/api/admin/gallery");
    const data = (await res.json()) as { items?: GalleryRow[] };
    setItems(data.items ?? []);
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      const res = await fetch("/api/admin/gallery");
      const data = (await res.json()) as { items?: GalleryRow[] };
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
      const res = await fetch("/api/admin/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, category, imageUrl, description, isFeatured }),
      });
      if (!res.ok) {
        toast.error("Failed to save gallery image.");
        return;
      }
      toast.success("Gallery image added.");
      setModalOpen(false);
      setTitle("");
      setDescription("");
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Remove this gallery image?")) return;
    await fetch(`/api/admin/gallery/${id}`, { method: "DELETE" });
    toast.success("Image deleted.");
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="eyebrow-label block">Lookbook</span>
          <h1 className="font-display text-4xl text-[#F1EDE5] mt-1">Portfolio Gallery</h1>
        </div>
        <Button variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>Add Image</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((item) => (
          <div key={item.id} className="bg-[#141418] border border-white/12 overflow-hidden">
            <div className="relative aspect-[4/3] bg-[#0A0A0C]">
              <Image src={item.imageUrl} alt={item.title} fill className="object-cover" />
            </div>
            <div className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="champagne">{item.category}</Badge>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  aria-label={`Delete ${item.title}`}
                  className="text-[#E57B79] hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="font-display text-xl text-[#F1EDE5]">{item.title}</p>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Gallery Image">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <Label required>Title</Label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Label required>Category</Label>
            <Input required value={category} onChange={(e) => setCategory(e.target.value)} />
          </div>
          <ImageUploadField label="Image" value={imageUrl} onChange={setImageUrl} />
          <div>
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="accent-[#C87940]"
            />
            <span>Featured Frame</span>
          </label>
          <Button type="submit" variant="primary" isLoading={saving} className="w-full">
            Publish to Gallery
          </Button>
        </form>
      </Modal>
    </div>
  );
}
