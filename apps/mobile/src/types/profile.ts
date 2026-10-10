// TypeScript shape of a row in the `profiles` table as used by the mobile app.
import type { UserRole, AccountStatus } from "@bajaaj/shared";

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  phone: string | null;
  status: AccountStatus;
  preferred_language: "en" | "so" | "am";
}
