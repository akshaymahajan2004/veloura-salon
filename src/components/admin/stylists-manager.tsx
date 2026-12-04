"use client";

import * as React from "react";
import { toast } from "sonner";
import { Edit2, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { ImageUploadField } from "@/components/admin/image-upload-field";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface ScheduleItem {
  dayOfWeek: number;
  isWorking: boolean;
  startTime: string;
  endTime: string;
}

interface StylistRow {
  id: string;
  name: string;
  role: string;
  bio: string;
  portraitUrl: string | null;
  specializations: string[];
  experienceLabel: string | null;
  instagramUrl: string | null;
  isActive: boolean;
  services: { serviceId: string }[];
  schedules: ScheduleItem[];
  timeOffs: { id: string; startAt: string; endAt: string; reason: string | null }[];
}

export function StylistsManager() {
  const [stylists, setStylists] = React.useState<StylistRow[]>([]);
  const [services, setServices] = React.useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<StylistRow | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [name, setName] = React.useState("");
  const [role, setRole] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [portraitUrl, setPortraitUrl] = React.useState("");
  const [specializationsText, setSpecializationsText] = React.useState("");
  const [experienceLabel, setExperienceLabel] = React.useState("");
  const [instagramUrl, setInstagramUrl] = React.useState("");
  const [isActive, setIsActive] = React.useState(true);
  const [serviceIds, setServiceIds] = React.useState<string[]>([]);
  const [schedules, setSchedules] = React.useState<ScheduleItem[]>([]);

  const loadData = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/stylists");
      const data = (await res.json()) as {
        stylists?: StylistRow[];
        services?: { id: string; name: string }[];
      };
      setStylists(data.stylists ?? []);
      setServices(data.services ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/stylists");
        const data = (await res.json()) as {
          stylists?: StylistRow[];
          services?: { id: string; name: string }[];
        };
        if (!active) return;
        setStylists(data.stylists ?? []);
        setServices(data.services ?? []);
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
    setRole("Senior Stylist");
    setBio("");
    setPortraitUrl("/images/stylist-arjun.jpg");
    setSpecializationsText("");
    setExperienceLabel("");
    setInstagramUrl("");
    setIsActive(true);
    setServiceIds(services.map((s) => s.id));
    setSchedules(
      [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
        dayOfWeek,
        isWorking: dayOfWeek !== 1,
        startTime: "10:00",
        endTime: "20:00",
      }))
    );
    setModalOpen(true);
  };

  const openEdit = (st: StylistRow) => {
    setEditing(st);
    setName(st.name);
    setRole(st.role);
    setBio(st.bio);
    setPortraitUrl(st.portraitUrl || "");
    setSpecializationsText(st.specializations.join(", "));
    setExperienceLabel(st.experienceLabel || "");
    setInstagramUrl(st.instagramUrl || "");
    setIsActive(st.isActive);
    setServiceIds(st.services.map((s) => s.serviceId));
    setSchedules(
      [0, 1, 2, 3, 4, 5, 6].map((day) => {
        const found = st.schedules.find((s) => s.dayOfWeek === day);
        return (
          found ?? {
            dayOfWeek: day,
            isWorking: day !== 1,
            startTime: "10:00",
            endTime: "20:00",
          }
        );
      })
    );
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        role,
        bio,
        portraitUrl: portraitUrl.trim() || null,
        specializations: specializationsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        experienceLabel: experienceLabel.trim() || null,
        instagramUrl: instagramUrl.trim() || null,
        isActive,
        serviceIds,
        ...(editing ? { schedules } : {}),
      };

      const res = await fetch(
        editing ? `/api/admin/stylists/${editing.id}` : "/api/admin/stylists",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) {
        toast.error("Failed to save stylist.");
        return;
      }
      toast.success(editing ? "Artist & schedule updated." : "Artist added.");
      setModalOpen(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="eyebrow-label block">Team</span>
          <h1 className="font-display text-4xl text-[#F1EDE5] mt-1">
            Artists &amp; Weekly Schedules
          </h1>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>Add Artist</span>
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-[#A5A1A0]">Loading artists...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {stylists.map((st) => (
            <div key={st.id} className="p-6 bg-[#141418] border border-white/12 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl text-[#F1EDE5]">{st.name}</h2>
                  <p className="text-xs uppercase tracking-[0.14em] text-[#C6A574]">{st.role}</p>
                </div>
                <Badge variant={st.isActive ? "success" : "error"}>
                  {st.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <p className="text-sm text-[#A5A1A0] line-clamp-2">{st.bio}</p>
              <div className="text-xs text-[#A5A1A0]">
                Services: {st.services.length} · Working days:{" "}
                {st.schedules
                  .filter((s) => s.isWorking)
                  .map((s) => DAY_NAMES[s.dayOfWeek])
                  .join(", ")}
              </div>
              <Button variant="outline" size="sm" onClick={() => openEdit(st)}>
                <Edit2 className="h-3.5 w-3.5" />
                <span>Edit Profile &amp; Schedule</span>
              </Button>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit: ${editing.name}` : "Add Artist"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label required>Full Name</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label required>Role</Label>
              <Input required value={role} onChange={(e) => setRole(e.target.value)} />
            </div>
          </div>

          <div>
            <Label required>Biography</Label>
            <Textarea required value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>

          <ImageUploadField label="Portrait" value={portraitUrl} onChange={setPortraitUrl} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Specializations (comma-separated)</Label>
              <Input
                value={specializationsText}
                onChange={(e) => setSpecializationsText(e.target.value)}
              />
            </div>
            <div>
              <Label>Background / Note</Label>
              <Input
                value={experienceLabel}
                onChange={(e) => setExperienceLabel(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label>Qualified Services</Label>
            <div className="flex flex-wrap gap-2">
              {services.map((s) => (
                <label
                  key={s.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 border border-white/15 bg-[#19191E] text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={serviceIds.includes(s.id)}
                    onChange={(e) =>
                      setServiceIds((prev) =>
                        e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)
                      )
                    }
                    className="accent-[#C87940]"
                  />
                  <span>{s.name}</span>
                </label>
              ))}
            </div>
          </div>

          {editing && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <Label>Weekly Schedule</Label>
              <div className="space-y-2">
                {schedules.map((sc, idx) => (
                  <div
                    key={sc.dayOfWeek}
                    className="grid grid-cols-4 items-center gap-2 text-xs bg-[#19191E] p-2 border border-white/10"
                  >
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sc.isWorking}
                        onChange={(e) =>
                          setSchedules((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, isWorking: e.target.checked } : item
                            )
                          )
                        }
                        className="accent-[#C87940]"
                      />
                      <span>{DAY_NAMES[sc.dayOfWeek]}</span>
                    </label>
                    <Input
                      type="time"
                      disabled={!sc.isWorking}
                      value={sc.startTime}
                      onChange={(e) =>
                        setSchedules((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, startTime: e.target.value } : item
                          )
                        )
                      }
                      className="h-9 text-xs"
                    />
                    <Input
                      type="time"
                      disabled={!sc.isWorking}
                      value={sc.endTime}
                      onChange={(e) =>
                        setSchedules((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, endTime: e.target.value } : item
                          )
                        )
                      }
                      className="h-9 text-xs"
                    />
                    <span className="text-right text-[#A5A1A0]">
                      {sc.isWorking ? "Working" : "Off"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#C87940]"
            />
            <span>Active on Public Site</span>
          </label>

          <Button type="submit" variant="primary" isLoading={saving} className="w-full">
            Save Artist
          </Button>
        </form>
      </Modal>
    </div>
  );
}
