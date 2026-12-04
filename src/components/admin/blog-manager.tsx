"use client";

import * as React from "react";
import { toast } from "sonner";
import { Edit2, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { ImageUploadField } from "@/components/admin/image-upload-field";

interface PostRow {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImageUrl: string | null;
  categoryId: string;
  category: { id: string; name: string };
  authorName: string;
  status: "DRAFT" | "PUBLISHED";
  seoTitle: string | null;
  seoDescription: string | null;
}

export function BlogManager() {
  const [posts, setPosts] = React.useState<PostRow[]>([]);
  const [categories, setCategories] = React.useState<{ id: string; name: string }[]>([]);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PostRow | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [excerpt, setExcerpt] = React.useState("");
  const [content, setContent] = React.useState("");
  const [coverImageUrl, setCoverImageUrl] = React.useState("/images/brand-craft.jpg");
  const [categoryId, setCategoryId] = React.useState("");
  const [authorName, setAuthorName] = React.useState("Arjun Mehta");
  const [status, setStatus] = React.useState<"DRAFT" | "PUBLISHED">("PUBLISHED");
  const [seoTitle, setSeoTitle] = React.useState("");
  const [seoDescription, setSeoDescription] = React.useState("");

  const load = React.useCallback(async () => {
    const res = await fetch("/api/admin/blog");
    const data = (await res.json()) as {
      posts?: PostRow[];
      categories?: { id: string; name: string }[];
    };
    setPosts(data.posts ?? []);
    setCategories(data.categories ?? []);
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      const res = await fetch("/api/admin/blog");
      const data = (await res.json()) as {
        posts?: PostRow[];
        categories?: { id: string; name: string }[];
      };
      if (!active) return;
      setPosts(data.posts ?? []);
      setCategories(data.categories ?? []);
    })();
    return () => {
      active = false;
    };
  }, []);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setExcerpt("");
    setContent("");
    setCoverImageUrl("/images/brand-craft.jpg");
    setCategoryId(categories[0]?.id ?? "");
    setAuthorName("Arjun Mehta");
    setStatus("PUBLISHED");
    setSeoTitle("");
    setSeoDescription("");
    setModalOpen(true);
  };

  const openEdit = (p: PostRow) => {
    setEditing(p);
    setTitle(p.title);
    setExcerpt(p.excerpt);
    setContent(p.content);
    setCoverImageUrl(p.coverImageUrl || "");
    setCategoryId(p.categoryId);
    setAuthorName(p.authorName);
    setStatus(p.status);
    setSeoTitle(p.seoTitle || "");
    setSeoDescription(p.seoDescription || "");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title,
        excerpt,
        content,
        coverImageUrl: coverImageUrl.trim() || null,
        categoryId,
        authorName,
        status,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
      };
      const res = await fetch(editing ? `/api/admin/blog/${editing.id}` : "/api/admin/blog", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        toast.error("Unable to save article.");
        return;
      }
      toast.success(editing ? "Article updated." : "Article saved.");
      setModalOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this article permanently?")) return;
    await fetch(`/api/admin/blog/${id}`, { method: "DELETE" });
    toast.success("Article deleted.");
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="eyebrow-label block">Editorial</span>
          <h1 className="font-display text-4xl text-[#F1EDE5] mt-1">Grooming Journal</h1>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>New Article</span>
        </Button>
      </div>

      <div className="bg-[#141418] border border-white/12 divide-y divide-white/10">
        {posts.map((p) => (
          <div
            key={p.id}
            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant={p.status === "PUBLISHED" ? "success" : "warning"}>
                  {p.status}
                </Badge>
                <span className="text-xs text-[#C6A574]">{p.category.name}</span>
              </div>
              <h2 className="font-display text-2xl text-[#F1EDE5]">{p.title}</h2>
              <p className="text-xs text-[#A5A1A0]">By {p.authorName}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => openEdit(p)}>
                <Edit2 className="h-3.5 w-3.5" />
                <span>Edit</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => handleDelete(p.id)}>
                <Trash2 className="h-4 w-4 text-[#E57B79]" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Article" : "Write New Article"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label required>Headline</Label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Author</Label>
              <Input required value={authorName} onChange={(e) => setAuthorName(e.target.value)} />
            </div>
            <div>
              <Label>Status</Label>
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value as "DRAFT" | "PUBLISHED")}
              >
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
              </Select>
            </div>
          </div>
          <ImageUploadField label="Cover Image" value={coverImageUrl} onChange={setCoverImageUrl} />
          <div>
            <Label required>Excerpt</Label>
            <Textarea required value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
          </div>
          <div>
            <Label required>Article Body</Label>
            <Textarea
              required
              className="min-h-[180px]"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>SEO Title</Label>
              <Input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
            </div>
            <div>
              <Label>SEO Description</Label>
              <Input value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} />
            </div>
          </div>
          <Button type="submit" variant="primary" isLoading={saving} className="w-full">
            Save Article
          </Button>
        </form>
      </Modal>
    </div>
  );
}
