import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#fafaf9] flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-stone-600">
          <span className="text-lg font-semibold">404</span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Page not found</h1>
        <p className="mt-2 text-sm text-stone-500">The document or page you’re looking for doesn’t exist or you don’t have access.</p>
        <Link href="/home" className="mt-6 inline-flex h-10 items-center justify-center rounded-[10px] bg-[#1a5c4c] px-4 text-sm font-medium text-white hover:bg-[#164e40]">
          Go to documents
        </Link>
      </div>
    </div>
  );
}
