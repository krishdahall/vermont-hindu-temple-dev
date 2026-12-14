export function PageHero({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return <section className="page-hero"><div className="shell"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{body}</p></div></section>;
}
