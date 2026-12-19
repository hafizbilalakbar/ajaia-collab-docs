import Link from "next/link";
import { FileText } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#fafaf9] flex flex-col">
      <header className="px-6 py-5">
        <Link href="/" className="inline-flex items-center gap-2.5 text-stone-900">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
            <FileText className="h-5 w-5" />
          </div>
          <span className="text-[17px] font-semibold tracking-tight">Ajaia Docs</span>
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-[440px]">
          {children}
          <p className="mt-8 text-center text-xs text-stone-500">
            Ajaia Docs &middot; Create, organize, and collaborate on documents.
          </p>
        </div>
      </main>
    </div>
  );
}
