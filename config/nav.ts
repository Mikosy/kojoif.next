import {
  Building2,
  FileText,
  LayoutDashboard,
  ScrollText,
  Settings,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  ready: boolean;
};

const landlordNav: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard, ready: true },
  { label: "Properties", href: "/dashboard/properties", icon: Building2, ready: true },
  { label: "Tenants", href: "/dashboard/tenants", icon: Users, ready: true },
  { label: "Leases", href: "/dashboard/leases", icon: ScrollText, ready: true },
  { label: "Rent", href: "/dashboard/rent", icon: Wallet, ready: true },
  { label: "Repairs", href: "/dashboard/repairs", icon: Wrench, ready: true },
  { label: "Documents", href: "/dashboard/documents", icon: FileText, ready: true },
  { label: "Settings", href: "/dashboard/settings", icon: Settings, ready: true },
];

const tenantNav: NavItem[] = [
  { label: "Dashboard", href: "/portal", icon: LayoutDashboard, ready: true },
  { label: "Rent history", href: "/portal/rent", icon: Wallet, ready: false },
  { label: "Repairs", href: "/portal/repairs", icon: Wrench, ready: true },
  { label: "Documents", href: "/portal/documents", icon: FileText, ready: true },
];

// Menus are chosen by name so server pages only pass a plain string to client components.
export const navs = { landlord: landlordNav, tenant: tenantNav };
export type NavKey = keyof typeof navs;