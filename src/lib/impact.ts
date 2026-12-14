export const pages = ["home","schedule","events","announcements","services","gallery","team","visit","donate"] as const;
export const clicks = ["schedule","events","announcements","services","gallery","team","visit","donate","home","language","album","directions","github","pooja"] as const;

export function publicPath(path: string) {
  const match = /^\/(en|ne)(?:\/([a-z]+))?$/.exec(path);
  const page = match?.[2] || "home";
  if (!match || match[2] === "home" || !pages.some(key => key === page)) return null;
  return {locale: match[1], page};
}

export function liveSite(origin: string, target: string, environment?: string) {
  const url = new URL(origin);
  return url.protocol === "https:" && url.origin === new URL(target).origin &&
    environment === "production" && !/^(localhost|127\.|\[::1\])/.test(url.hostname);
}
