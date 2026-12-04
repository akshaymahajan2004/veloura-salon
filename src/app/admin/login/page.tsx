"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { adminLoginSchema } from "@/lib/validation/schemas";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";

type LoginFormValues = z.infer<typeof adminLoginSchema>;

export default function AdminLoginPage() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Sign in failed.");
        return;
      }
      toast.success("Welcome back to Studio Desk.");
      router.push("/admin/dashboard");
      router.refresh();
    } catch {
      toast.error("Network error during sign in.");
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#F1EDE5] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#141418] border border-white/15 p-8 sm:p-10 space-y-8">
        <div className="space-y-2 text-center">
          <div className="mx-auto h-10 w-10 rounded-full border border-white/15 bg-[#19191E] flex items-center justify-center text-[#C87940]">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="eyebrow-label block pt-2">Studio Desk</span>
          <h1 className="font-display text-3xl text-[#F1EDE5]">Admin Sign In</h1>
          <p className="text-xs text-[#A5A1A0]">
            Authorised studio personnel only. All sessions are audited.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <div>
            <Label htmlFor="admin-email" required>
              Email
            </Label>
            <Input
              id="admin-email"
              type="email"
              autoComplete="email"
              placeholder="admin@veloura.studio"
              error={errors.email?.message}
              {...register("email")}
            />
            <FieldError message={errors.email?.message} />
          </div>

          <div>
            <Label htmlFor="admin-password" required>
              Password
            </Label>
            <Input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••••••"
              error={errors.password?.message}
              {...register("password")}
            />
            <FieldError message={errors.password?.message} />
          </div>

          <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={isSubmitting}>
            Sign In
          </Button>
        </form>

        <div className="pt-4 border-t border-white/10 text-center">
          <Link href="/" className="text-xs uppercase tracking-[0.16em] text-[#A5A1A0] hover:text-[#F1EDE5]">
            &larr; Return to Public Site
          </Link>
        </div>
      </div>
    </div>
  );
}
