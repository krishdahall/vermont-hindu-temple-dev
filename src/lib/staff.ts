export const roles = [
  "Owner",
  "Trusted Admin",
  "Admin",
  "Editor",
  "Viewer",
] as const;
export type Role = (typeof roles)[number];
export const areas = [
  "schedule",
  "event",
  "announcement",
  "service",
  "gallery",
  "team",
  "settings",
];
export const rights = [
  ...areas,
  "publish",
  "archive",
  "delete",
  "requests",
  "analytics",
  "staff",
  "logs",
];
export const presets: Record<Role, string[]> = {
  Owner: rights,
  "Trusted Admin": rights,
  Admin: rights.filter((x) => !["staff", "logs"].includes(x)),
  Editor: [
    "schedule",
    "event",
    "announcement",
    "service",
    "gallery",
    "publish",
    "archive",
    "analytics",
  ],
  Viewer: ["analytics"],
};
export type Access = { role: Role; permissions: string[]; demo: boolean };
export function can(a: Access, key: string) {
  if (a.demo) return false;
  if (a.role === "Owner") return true;
  if (["staff", "logs"].includes(key) && a.role !== "Trusted Admin")
    return false;
  return rights.includes(key) && a.permissions.includes(key);
}
export function delegate(a: Access, role: Role, permissions: string[]) {
  return (
    can(a, "staff") &&
    roles.indexOf(role) > roles.indexOf(a.role) &&
    permissions.every(
      (k) =>
        rights.includes(k) &&
        can(a, k) &&
        (!["staff", "logs"].includes(k) || role === "Trusted Admin"),
    )
  );
}
export function sectionAllowed(a: Access, key: string) {
  if (key === "") return true;
  if (key === "content")
    return ["event", "announcement", "service"].some((k) => can(a, k));
  if (key === "drafts") return areas.some((k) => can(a, k));
  if (key === "donations") return a.role === "Owner";
  return can(a, key === "users" ? "staff" : key);
}
export function current(p: {
  active: boolean;
  staff_status: string;
  expires_at: string | null;
}) {
  return (
    p.active &&
    p.staff_status === "active" &&
    (!p.expires_at || Date.parse(p.expires_at) > Date.now())
  );
}
