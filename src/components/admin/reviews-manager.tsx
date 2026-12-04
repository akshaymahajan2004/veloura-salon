"use client";

import * as React from "react";
import { toast } from "sonner";
import { Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";

interface ReviewRow {
  id: string;
  customerName: string;
  rating: number;
  reviewText: string;
  source: string | null;
  isApproved: boolean;
  isVisible: boolean;
}

export function ReviewsManager() {
  const [reviews, setReviews] = React.useState<ReviewRow[]>([]);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [customerName, setCustomerName] = React.useState("");
  const [rating, setRating] = React.useState("5");
  const [source, setSource] = React.useState("Google Review");
  const [reviewText, setReviewText] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    const res = await fetch("/api/admin/reviews");
    const data = (await res.json()) as { reviews?: ReviewRow[] };
    setReviews(data.reviews ?? []);
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      const res = await fetch("/api/admin/reviews");
      const data = (await res.json()) as { reviews?: ReviewRow[] };
      if (active) setReviews(data.reviews ?? []);
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          rating: Number(rating),
          source: source.trim() || null,
          reviewText,
          isApproved: true,
          isVisible: true,
        }),
      });
      if (!res.ok) {
        toast.error("Unable to add verified review.");
        return;
      }
      toast.success("Verified client review published.");
      setModalOpen(false);
      setCustomerName("");
      setReviewText("");
      await load();
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (r: ReviewRow) => {
    await fetch(`/api/admin/reviews/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVisible: !r.isVisible, isApproved: true }),
    });
    await load();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this review?")) return;
    await fetch(`/api/admin/reviews/${id}`, { method: "DELETE" });
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="eyebrow-label block">Social Proof</span>
          <h1 className="font-display text-4xl text-[#F1EDE5] mt-1">Genuine Client Reviews</h1>
        </div>
        <Button variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>Add Verified Review</span>
        </Button>
      </div>

      {reviews.length === 0 ? (
        <EmptyState
          title="No Client Reviews Yet"
          description="Only add genuine reviews received from real studio clients. No fabricated reviews are preloaded."
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="p-5 bg-[#141418] border border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-[#F1EDE5]">{r.customerName}</span>
                  <Badge variant={r.isVisible ? "success" : "default"}>
                    {r.isVisible ? "Visible" : "Hidden"}
                  </Badge>
                  {r.source && <span className="text-xs text-[#A5A1A0]">{r.source}</span>}
                </div>
                <p className="text-sm text-[#D5CFC6]">&ldquo;{r.reviewText}&rdquo;</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="outline" size="sm" onClick={() => toggleVisibility(r)}>
                  {r.isVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{r.isVisible ? "Hide" : "Publish"}</span>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(r.id)}>
                  <Trash2 className="h-4 w-4 text-[#E57B79]" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Genuine Client Review">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Label required>Client Name</Label>
              <Input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div>
              <Label>Rating</Label>
              <Select value={rating} onChange={(e) => setRating(e.target.value)}>
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Source (e.g. Google Review, Verified Guest)</Label>
            <Input value={source} onChange={(e) => setSource(e.target.value)} />
          </div>
          <div>
            <Label required>Review Text</Label>
            <Textarea required value={reviewText} onChange={(e) => setReviewText(e.target.value)} />
          </div>
          <Button type="submit" variant="primary" isLoading={saving} className="w-full">
            Save Review
          </Button>
        </form>
      </Modal>
    </div>
  );
}
