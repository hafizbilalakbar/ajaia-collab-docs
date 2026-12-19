"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import { Menu, Search, Plus, Upload } from "lucide-react";
import { AppSidebar } from "./app-sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Profile } from "@/types";
import { createDocumentAction } from "@/lib/actions/documents";

export function AppShell({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = React.useState("");

  // keep search in sync with URL
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    setSearch(params.get("q") || "");
  }, [pathname]);

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    const base = pathname === "/documents" || pathname === "/shared" || pathname === "/recent" || pathname === "/starred" || pathname === "/trash" || pathname === "/home"
      ? pathname
      : "/home";
    router.push(`${base}${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const handleNewDocument = async () => {
    // Use server action via form-like invocation
    const form = new FormData();
    await createDocumentAction(form);
  };

  return (
    <div className="min-h-screen bg-[#f7f7f5]">
      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-stone-900/30" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 shadow-xl">
            <AppSidebar
              profile={profile}
              onNewDocument={() => { setMobileOpen(false); void handleNewDocument(); }}
              onNavigate={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="flex min-h-screen">
        <div className="hidden lg:block lg:sticky lg:top-0 lg:h-screen">
          <AppSidebar profile={profile} onNewDocument={() => void handleNewDocument()} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-stone-200/80 bg-[#f7f7f5]/90 backdrop-blur-sm">
            <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
              <button
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <form onSubmit={onSearchSubmit} className="relative flex-1 max-w-xl">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search documents..."
                  className="h-10 pl-9 pr-3 bg-white"
                  aria-label="Search documents"
                />
              </form>

              <div className="ml-auto flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="hidden sm:inline-flex"
                  onClick={() => router.push("/home?upload=1")}
                >
                  <Upload className="h-4 w-4" />
                  Upload
                </Button>
                <Button size="sm" onClick={() => void handleNewDocument()}>
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">New document</span>
                  <span className="sm:hidden">New</span>
                </Button>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
