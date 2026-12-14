"use client";

import { sectionAllowed, type Access } from "@/lib/staff";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChartColumn,
  CalendarDays,
  ClipboardList,
  FileText,
  HandCoins,
  Images,
  LayoutDashboard,
  Settings,
  UserRound,
  Users,
} from "lucide-react";

const editorialLinks = [
  ["Dashboard", "/admin", LayoutDashboard],
  ["Schedule", "/admin/schedule", CalendarDays],
  ["Events & notices", "/admin/content", FileText],
  ["Gallery", "/admin/gallery", Images],
  ["Our Team", "/admin/team", UserRound],
  ["Service requests", "/admin/requests", ClipboardList],
  ["Draft reviews", "/admin/drafts", FileText],
  ["Staff & Permissions", "/admin/users", Users],
  ["Activity log", "/admin/logs", ClipboardList],
  ["Settings", "/admin/settings", Settings],
] as const;

const futureLinks = [["Donations", "/admin/donations", HandCoins]] as const;

function NavLink({
  name,
  href,
  Icon,
  pathname,
  future = false,
}: {
  name: string;
  href: string;
  Icon: typeof LayoutDashboard;
  pathname: string;
  future?: boolean;
}) {
  const active = pathname === href;
  return (
    <Link
      className={
        `${active ? "active" : ""}${future ? " future" : ""}`.trim() ||
        undefined
      }
      aria-current={active ? "page" : undefined}
      href={href}
    >
      <Icon size={17} aria-hidden="true" />
      {name}
      {future && <span className="admin-nav-soon">Soon</span>}
    </Link>
  );
}

export function AdminNav({
  admin,
  impact,
}: {
  admin: Access;
  impact: boolean;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin navigation">
      {editorialLinks
        .filter(([, href]) => sectionAllowed(admin, href.split("/")[2] ?? ""))
        .map(([name, href, Icon]) => (
          <NavLink
            name={name}
            href={href}
            Icon={Icon}
            pathname={pathname}
            key={href}
          />
        ))}
      {impact && (
        <NavLink
          name="Analytics & Impact"
          href="/admin/analytics"
          Icon={ChartColumn}
          pathname={pathname}
        />
      )}
      {admin.role === "Owner" && (
        <>
          <div className="admin-nav-future-label">Coming later</div>
          {futureLinks.map(([name, href, Icon]) => (
            <NavLink
              name={name}
              href={href}
              Icon={Icon}
              pathname={pathname}
              future
              key={href}
            />
          ))}
        </>
      )}
    </nav>
  );
}
