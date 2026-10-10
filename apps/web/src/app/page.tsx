// Root route: redirects to /dashboard (the admin layout then enforces login).
import { redirect } from "next/navigation";

export default function RootPage() {
  redirect("/dashboard");
}
