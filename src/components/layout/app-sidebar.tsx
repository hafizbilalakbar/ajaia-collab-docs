import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  Home,
  FolderOpen,
  Users,
  Clock,
  Star,
  Trash2,
  Plus,
  LogOut,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { signOutAction } from "@/lib/actions/auth";
import type { Profile } from "@/types";

const navItems = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/documents", label: "My documents", icon: FolderOpen },
  { href: "/shared", label: "Shared with me", icon: Users },
  { href: "/recent", label: "Recent", icon: Clock },
  { href: "/starred", label: "Starred", icon: Star },
  { href: "/trash", label: "Trash", icon: Trash2 },
];

export function AppSidebar({
  profile,
  onNewDocument,
  onNavigate,
}: {
  profile: Profile;
  onNewDocument: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full w-[260px] flex-col border-r border-stone-200 bg-[#fcfcfb]">
      <div className="px-5 pt-5 pb-4">
        <Link href="/home" className="inline-flex items-center gap-2.5 text-stone-900" onClick={onNavigate}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-[16px] font-semibold tracking-tight leading-none">Ajaia Docs</span>
            <span className="mt-0.5 block text-[11px] text-stone-500">Workspace</span>
          </div>
        </Link>
      </div>

      <div className="px-3 pb-3">
        <button
          onClick={onNewDocument}
          className="flex w-full items-center gap-2 rounded-[10px] bg-brand px-3.5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-brand-hover"
        >
          <Plus className="h-4 w-4" />
          New document
        </button>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto">
        <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-400">
          Workspace
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || (item.href !== "/home" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-[10px] px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-stone-900/5 text-stone-900 font-medium"
                  : "text-stone-600 hover:bg-stone-900/[0.04] hover:text-stone-900"
              )}
            >
              <Icon className={cn("h-4 w-4", active ? "text-brand" : "text-stone-500")} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-stone-200 p-3">
        <div className="flex items-center gap-3 rounded-[10px] px-2 py-2">
          <Avatar name={profile.full_name} email={profile.email} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-stone-900">
              {profile.full_name || "User"}
            </p>
            <p className="truncate text-xs text-stone-500">{profile.email}</p>
          </div>
        </div>
        <form action={signOutAction} className="mt-1">
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-sm text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
