"use client";
import { useActionState, useState } from "react";
import {
  roles,
  rights,
  areas,
  presets,
  delegate,
  current,
  can,
  type Role,
  type Access,
} from "@/lib/staff";
import { manageStaff } from "./actions";
type Person = {
  user_id: string;
  display_name: string;
  username: string;
  preset: Role;
  permissions: string[];
  staff_status: string;
  active: boolean;
  expires_at: string | null;
  login_at: string | null;
  must_change: boolean;
};
const labels = [
  "Manage schedules",
  "Manage events",
  "Manage announcements",
  "Manage temple services",
  "Manage gallery",
  "Manage team profiles",
  "Change temple settings",
  "Publish permitted content",
  "Archive permitted content",
  "Permanently delete content",
  "Handle pooja requests",
  "View analytics",
  "Manage lower accounts",
  "View activity logs",
];
function status(p: Person) {
  return p.staff_status === "active" && !current(p)
    ? "expired"
    : p.staff_status;
}
function Editor({ admin, p }: { admin: Access; p?: Person }) {
  const [role, setRole] = useState<Role>(p?.preset ?? "Viewer");
  const [caps, setCaps] = useState(p?.permissions ?? presets.Viewer);
  return (
    <>
      <div className="staff-row">
        <label>
          Name
          <input
            required
            name="name"
            defaultValue={p?.display_name}
            maxLength={90}
          />
        </label>
        {!p && (
          <label>
            Username
            <input
              required
              name="username"
              pattern={"[a-zA-Z0-9_\\-]{3,48}"}
              placeholder="temple-media"
            />
          </label>
        )}
        <label>
          Preset
          <select
            name="preset"
            value={role}
            onChange={(e) => {
              const r = e.target.value as Role;
              setRole(r);
              setCaps(presets[r].filter((k) => can(admin, k)));
            }}
          >
            {roles
              .filter((r) => delegate(admin, r, []))
              .map((r) => (
                <option key={r}>{r}</option>
              ))}
          </select>
        </label>
        <label>
          Expires at end of day (UTC)
          <input
            name="expires"
            type="date"
            defaultValue={p?.expires_at?.slice(0, 10)}
          />
        </label>
      </div>
      {["Content", "Publishing", "Administration"].map((group, i) => (
        <fieldset key={group}>
          <legend>{group}</legend>
          <div className="staff-row">
            {[areas, rights.slice(7, 10), rights.slice(10)][i]
              .filter((k) => delegate(admin, role, [k]))
              .map((k) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    name="permissions"
                    value={k}
                    checked={caps.includes(k)}
                    onChange={(e) =>
                      setCaps(
                        e.target.checked
                          ? [...caps, k]
                          : caps.filter((c) => c !== k),
                      )
                    }
                  />{" "}
                  {labels[rights.indexOf(k)]}
                </label>
              ))}
          </div>
        </fieldset>
      ))}
      <p className="muted">
        Without publishing access, changes go to Draft reviews. Archive and
        delete also require publishing access.
      </p>
      <button
        className="button primary"
        name="op"
        value={p ? "edit" : "create"}
      >
        {p ? "Save permissions" : "Create account"}
      </button>
    </>
  );
}
export default function Directory({
  admin,
  people,
}: {
  admin: Access;
  people: Person[];
}) {
  const [query, search] = useState(""),
    [role, filter] = useState(""),
    [state, show] = useState("");
  const [result, action, busy] = useActionState(manageStaff, {
    message: "",
    password: "",
  });
  const list = people.filter(
    (p) =>
      (!role || p.preset === role) &&
      (!state || status(p) === state) &&
      (p.display_name + " " + p.username)
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <div className="staff">
      <div className="staff-row">
        <input
          aria-label="Search staff"
          placeholder="Search names or usernames"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select aria-label="Role" onChange={(e) => filter(e.target.value)}>
          <option value="">All roles</option>
          {roles.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <select aria-label="Status" onChange={(e) => show(e.target.value)}>
          <option value="">All statuses</option>
          {["active", "suspended", "former", "expired"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div role="status">
        {busy
          ? "Updating…"
          : result.message && (
              <div className="notice">
                {result.message}{" "}
                {result.password && (
                  <strong>
                    <code>{result.password}</code>
                  </strong>
                )}
              </div>
            )}
      </div>
      {[undefined, ...list].map((p) => {
        const editable = !p || delegate(admin, p.preset, p.permissions);
        return (
          <details key={p?.user_id ?? "new"}>
            <summary>
              {p ? (
                <>
                  <strong>{p.display_name}</strong> @{p.username}{" "}
                  <span>
                    {p.preset}
                    {p.preset !== "Owner" &&
                    rights.some(
                      (k) =>
                        presets[p.preset].includes(k) !==
                        p.permissions.includes(k),
                    )
                      ? " · Customized"
                      : ""}
                  </span>{" "}
                  <span>{status(p)}</span>{" "}
                  {p.must_change && "Password change required"}
                  <small>
                    Last login ·{" "}
                    {p.login_at
                      ? new Date(p.login_at).toLocaleString()
                      : "No recorded login"}
                  </small>
                </>
              ) : (
                <strong>＋ Create account</strong>
              )}
            </summary>
            {editable ? (
              <form
                action={action}
                onSubmit={(e) => {
                  const b = (e.nativeEvent as SubmitEvent)
                    .submitter as HTMLButtonElement;
                  if (
                    !confirm(
                      b.textContent +
                        " for " +
                        (p?.display_name ?? "this new staff member") +
                        "?" +
                        (b.value === "transfer"
                          ? " You will lose ownership and be signed out."
                          : ""),
                    )
                  )
                    e.preventDefault();
                }}
              >
                <fieldset disabled={busy}>
                  <input type="hidden" name="id" value={p?.user_id ?? ""} />
                  <Editor admin={admin} p={p} />
                  {p && (
                    <div className="staff-controls">
                      {Object.entries({
                        reset: "Reset password",
                        active: "Reactivate",
                        suspended: "Suspend",
                        former: "Deactivate",
                        transfer: "Transfer ownership",
                      })
                        .filter(
                          ([k]) =>
                            k !== p.staff_status &&
                            (k !== "transfer" ||
                              (admin.role === "Owner" &&
                                p.preset === "Trusted Admin" &&
                                current(p) &&
                                !p.must_change)),
                        )
                        .map(([k, text]) => (
                          <button
                            className="button secondary"
                            formNoValidate
                            key={k}
                            name="op"
                            value={k}
                          >
                            {text}
                          </button>
                        ))}
                    </div>
                  )}
                </fieldset>
              </form>
            ) : (
              <p>This account is outside your management permissions.</p>
            )}
          </details>
        );
      })}
      {!list.length && <p>No matching staff.</p>}
    </div>
  );
}
