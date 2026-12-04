"use client";

import * as React from "react";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { Input, Label } from "@/components/ui/input";

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
}

export function ImageUploadField({ label, value, onChange }: ImageUploadFieldProps) {
  const [uploading, setUploading] = React.useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        toast.error(data.error || "Upload failed.");
        return;
      }
      onChange(data.url);
      toast.success("Image uploaded.");
    } catch {
      toast.error("Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/images/... or https://..."
          className="flex-1"
        />
        <label className="inline-flex items-center justify-center gap-2 px-4 h-11 border border-white/15 bg-[#19191E] hover:border-[#C87940] text-xs uppercase tracking-[0.14em] text-[#F1EDE5] cursor-pointer shrink-0">
          <Upload className="h-3.5 w-3.5 text-[#C6A574]" />
          <span>{uploading ? "Uploading..." : "Upload"}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="hidden"
            disabled={uploading}
            onChange={handleFile}
          />
        </label>
      </div>
    </div>
  );
}
