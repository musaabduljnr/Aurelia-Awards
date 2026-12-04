export type UserRole = "admin" | "voter";

export type VotingEventStatus = "draft" | "open" | "closed";

export type VoterIdStatus =
  | "unassigned"
  | "assigned_unpaid"
  | "payment_pending"
  | "active"
  | "suspended"
  | "revoked"
  | "expired";

export type PaymentStatus = "pending" | "verified" | "rejected";
export type PaymentMethod = "cash" | "bank_transfer" | "mobile_money" | "other";

export interface AppUser {
  id: string;
  email: string;
  fullName: string | null;
  role: UserRole;
  isSuspended: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProfile {
  userId: string;
  title: string | null;
  isSuperAdmin: boolean;
  isActive: boolean;
}

export interface AuthenticatedContext {
  user: AppUser;
  adminProfile: AdminProfile | null;
}

export interface Vendor {
  id: string;
  name: string;
  email: string | null;
  whatsapp: string;
  location: string | null;
  isActive: boolean;
}

export interface PlatformSettings {
  id: number;
  voterIdPriceCents: number;
  currency: "USD";
  updatedAt: string;
}
