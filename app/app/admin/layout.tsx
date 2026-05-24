import Link from "next/link";

export const metadata = {
  title: "Super Admin — Refurbico"
};

const nav = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/listings", label: "Listings" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/bids", label: "Bids" },
  { href: "/admin/sold", label: "Sold / reserved" },
  { href: "/admin/orders", label: "Orders" }
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container" style={{ maxWidth: 1100 }}>
      <section className="hero" style={{ marginTop: 10 }}>
        <div className="topbar" style={{ marginBottom: 12 }}>
          <div>
            <div style={{ fontWeight: 1000, letterSpacing: "-0.3px" }}>Super Admin</div>
            <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
              Monitor listings, sellers, orders, and Assured ops (MVP).
            </div>
          </div>
          <Link className="rowCta" href="/">
            Back to site
          </Link>
        </div>

        <div className="panel" style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 0 }}>
          {nav.map((x) => (
            <Link key={x.href} className="chip" href={x.href}>
              {x.label}
            </Link>
          ))}
        </div>

        {children}
      </section>
    </div>
  );
}

