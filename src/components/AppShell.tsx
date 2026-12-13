"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart2,
  ClipboardList,
  LayoutGrid,
  Menu,
  Plus,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import type { DashboardStats, HealthStatus } from "@/lib/types";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const [s, h] = await Promise.all([api.dashboardStats(), api.health()]);
        if (mounted) {
          setStats(s);
          setHealth(h);
        }
      } catch {
        // backend may still be starting
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [pathname]);

  const activeCount = stats?.active_surveys ?? 0;

  const navItems = [
    {
      label: "Dashboard",
      shortLabel: "Home",
      href: "/",
      icon: LayoutGrid,
      match: (p: string) => p === "/",
    },
    {
      label: "Field Surveys",
      shortLabel: "Surveys",
      href: "/surveys",
      icon: ClipboardList,
      badge: `${activeCount} Active`,
      match: (p: string) => p.startsWith("/surveys") && p !== "/surveys/new",
    },
    {
      label: "Questions Builder",
      shortLabel: "Questions",
      href: "/questions",
      icon: SlidersHorizontal,
      match: (p: string) => p.startsWith("/questions"),
    },
    {
      label: "Participants",
      shortLabel: "People",
      href: "/participants",
      icon: Users,
      match: (p: string) => p.startsWith("/participants"),
    },
    {
      label: "Feature Analytics",
      shortLabel: "Analytics",
      href: "/analytics",
      icon: BarChart2,
      match: (p: string) => p.startsWith("/analytics"),
    },
  ];

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-6">
      <div>
        <div className="mb-5 px-3">
          <p className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
            Validation Platform
          </p>
        </div>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between rounded-full px-4 py-2.5 text-[14px] font-medium transition-colors ${
                  active
                    ? "bg-[#0A0A0A] text-white shadow-sm"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${active ? "text-white" : "text-zinc-500"}`} />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      active
                        ? "bg-zinc-800 text-zinc-200"
                        : "bg-zinc-100 text-zinc-600"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 px-1">
          <Link
            href="/surveys/new"
            onClick={() => setMobileOpen(false)}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-zinc-900 bg-white px-4 py-2.5 text-[13px] font-semibold text-zinc-950 transition-colors hover:bg-zinc-950 hover:text-white"
          >
            <Plus className="h-4 w-4" />
            New Field Survey
          </Link>
        </div>
      </div>

      <div className="space-y-2 rounded-2xl border border-zinc-200 bg-zinc-50/80 p-3.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-medium text-zinc-600">Database</span>
          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              health?.database_backend === "neon_postgres"
                ? "text-zinc-950"
                : "text-zinc-500"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                health
                  ? health.database_backend === "neon_postgres"
                    ? "bg-emerald-500"
                    : "bg-amber-500"
                  : "bg-zinc-300"
              }`}
            />
            {health
              ? health.database_backend === "neon_postgres"
                ? "Neon Postgres"
                : "Local SQLite"
              : "Connecting..."}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="font-medium text-zinc-600">Gemini AI</span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-900">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                health?.gemini_configured ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {health?.gemini_configured ? "Flash Ready" : "Key Missing"}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAFAFA] text-zinc-950">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-zinc-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] border-r border-zinc-200 bg-white shadow-xl">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 rounded-full p-2 text-zinc-500 hover:bg-zinc-100"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold tracking-wider text-zinc-950 uppercase">
              Validation Platform
            </span>
            {health && (
              <span
                className={`h-2 w-2 rounded-full ${
                  health.database_backend === "neon_postgres"
                    ? "bg-emerald-500"
                    : "bg-amber-500"
                }`}
                title={health.database_backend}
              />
            )}
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/surveys/new"
              className="inline-flex items-center gap-1 rounded-full bg-[#0A0A0A] px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              New
            </Link>
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-zinc-200 p-2 text-zinc-700 hover:bg-zinc-100"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-8 sm:py-8 lg:pb-8">
          {children}
        </main>

        {/* Mobile Bottom Tab Bar */}
        <nav className="fixed right-0 bottom-0 left-0 z-40 flex items-center justify-around border-t border-zinc-200 bg-white/95 px-2 py-1.5 backdrop-blur-md lg:hidden">
          {navItems.slice(0, 4).map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-w-[60px] flex-col items-center gap-0.5 rounded-2xl px-3 py-1.5 text-[11px] font-medium transition-colors ${
                  active ? "bg-[#0A0A0A] text-white" : "text-zinc-500"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
