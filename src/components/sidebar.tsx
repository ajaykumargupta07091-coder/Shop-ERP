"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Warehouse,
  ShoppingCart,
  Truck,
  Receipt,
  Users,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/login/actions";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-provider";
import { getTranslations } from "@/i18n";
import type { Locale } from "@/i18n/config";
import LanguageSwitcher from "@/components/language-switcher";

function buildNav(t: ReturnType<typeof getTranslations>) {
  const main = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard, roles: null },
    { href: "/products", label: t.nav.products, icon: Package, roles: null },
    { href: "/categories", label: t.nav.categories, icon: FolderTree, roles: null },
    { href: "/customers", label: t.nav.customers, icon: Users, roles: null },
    { href: "/suppliers", label: t.nav.suppliers, icon: Truck, roles: null },
    { href: "/sales", label: t.nav.sales, icon: Receipt, roles: null },
    { href: "/purchases", label: t.nav.purchases, icon: ShoppingCart, roles: null },
    { href: "/inventory", label: t.nav.inventory, icon: Warehouse, roles: null },
    { href: "/reports", label: t.nav.reports, icon: BarChart3, roles: null },
  ];
  const admin = [
    { href: "/users", label: t.nav.users, icon: Users, roles: ["ADMIN"] },
    { href: "/settings", label: t.nav.settings, icon: Settings, roles: ["ADMIN"] },
  ];
  return { main, admin };
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Sidebar({ role, userName, userEmail, locale }: { role: string; userName: string; userEmail: string; locale?: string }) {
  const loc = (locale === "hi" ? "hi" : "en") as Locale;
  const t = getTranslations(loc);
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(href + "/");
  }

  const nav = buildNav(t);
  const mainItems = nav.main;
  const adminItems = nav.admin.filter((item) => !item.roles || item.roles.includes(role));

  const displayName = userName?.trim() || "User";
  const initials = getInitials(displayName);
  const roleLabel = role ? role.charAt(0) + role.slice(1).toLowerCase() : "";

  function renderLink(item: { href: string; label: string; icon: typeof LayoutDashboard }) {
    const Icon = item.icon;
    const active = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileOpen(false)}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ease-out motion-reduce:transition-none",
          active
            ? "bg-sidebar-active text-white ring-1 ring-white/10"
            : "text-sidebar-foreground/80 hover:bg-sidebar-hover hover:text-sidebar-foreground",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-white/90 transition-opacity duration-150 ease-out motion-reduce:transition-none",
            active ? "opacity-100" : "opacity-0",
          )}
        />
        <Icon
          aria-hidden="true"
          className={cn(
            "h-[18px] w-[18px] shrink-0",
            active ? "text-white" : "text-sidebar-muted group-hover:text-sidebar-foreground",
          )}
        />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  }

  function renderContent(showClose: boolean) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex shrink-0 items-center justify-between px-3 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-600 font-bold text-white shadow-sm">
              G
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold text-sidebar-foreground">{t.common.appName}</div>
              <div className="text-xs text-sidebar-muted">{t.common.tagline}</div>
            </div>
          </div>
          {showClose && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-sidebar-muted transition-colors duration-150 hover:bg-sidebar-hover hover:text-sidebar-foreground motion-reduce:transition-none"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2" aria-label="Main navigation">
          <div className="space-y-0.5">{mainItems.map((item) => renderLink(item))}</div>

          {adminItems.length > 0 && (
            <div className="mt-4 border-t border-white/10 pt-3">
              <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted">
                {t.nav.admin}
              </div>
              <div className="space-y-0.5">{adminItems.map((item) => renderLink(item))}</div>
            </div>
          )}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-3">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-xs text-sidebar-muted">{t.common.theme}</span>
            <ThemeToggle />
          </div>
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-xs text-sidebar-muted">{t.common.language}</span>
            <LanguageSwitcher current={loc} />
          </div>

          <div className="mb-2 flex items-center gap-3 rounded-lg bg-white/5 px-2 py-2 ring-1 ring-white/10">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-xs font-semibold text-white ring-2 ring-white/10"
              aria-hidden="true"
            >
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-medium text-sidebar-foreground">{displayName}</span>
                {roleLabel && (
                  <span className="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sidebar-foreground/80">
                    {roleLabel}
                  </span>
                )}
              </div>
              <div className="truncate text-xs text-sidebar-muted">{userEmail}</div>
            </div>
          </div>

          <form action={logoutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors duration-150 hover:bg-sidebar-hover hover:text-sidebar-foreground motion-reduce:transition-none"
            >
              <LogOut className="h-[18px] w-[18px] shrink-0 text-sidebar-muted" />
              <span>{t.common.signOut}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 flex items-center justify-between bg-sidebar-bg px-4 py-3 text-sidebar-foreground shadow-md">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-600 font-bold text-white">G</div>
          <span className="text-sm font-semibold">{t.common.appName}</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-sidebar-hover"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 overflow-hidden bg-sidebar-bg shadow-xl">
            {renderContent(true)}
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:self-start md:shrink-0 md:flex-col bg-sidebar-bg text-sidebar-foreground border-r border-white/5">
        {renderContent(false)}
      </aside>
    </>
  );
}
