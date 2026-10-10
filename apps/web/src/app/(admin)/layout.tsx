// Admin shell: sidebar navigation plus the session guard that redirects non-admins to /login.
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { requireAdminSession } from "@/lib/supabase-server-session";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/drivers", label: "Drivers" },
  { href: "/subscriptions", label: "Subscriptions" },
  { href: "/rides", label: "Rides" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdminSession();
  if (!admin) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r border-gray-200 bg-white p-4">
        <div className="mb-6 px-2 text-lg font-bold text-brand-600">Bajaaj Admin</div>
        <nav className="space-y-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-brand-50 hover:text-brand-700"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-8 px-2 text-xs text-gray-400">{admin.full_name}</div>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
