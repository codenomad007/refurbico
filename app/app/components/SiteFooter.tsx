export function SiteFooter() {
  return (
    <footer className="siteFooter">
      <div className="container siteFooterInner">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "center" }}>
          <div className="muted" style={{ fontSize: 13 }}>
            <b>Refurbico</b> — Direct Deal + Assured (Pune + Mumbai MVP)
          </div>
          <div className="muted" style={{ fontSize: 13 }}>
            Assured: inspection · payment protection · delivery
          </div>
          <a className="muted" style={{ fontSize: 13 }} href="/help">
            Help
          </a>
          <a className="muted" style={{ fontSize: 13 }} href="/terms">
            Terms
          </a>
          <a className="muted" style={{ fontSize: 13 }} href="/sitemap.xml">
            Sitemap
          </a>
        </div>

        <div className="muted" style={{ fontSize: 13, marginTop: 10 }}>
          © {new Date().getFullYear()} Refurbico. Built for trust in Indian used marketplaces.
        </div>
      </div>
    </footer>
  );
}

