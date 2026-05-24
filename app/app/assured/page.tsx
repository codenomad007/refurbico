export default function AssuredPage() {
  return (
    <div className="container" style={{ maxWidth: 900 }}>
      <section className="hero" style={{ marginTop: 10 }}>
        <h1 style={{ marginTop: 0 }}>
          Assured is the <span className="accent">trust layer</span>
        </h1>
        <p className="muted" style={{ lineHeight: 1.7 }}>
          Assured adds inspection, verification, payment protection, and delivery — launching in{" "}
          <b className="accent">Pune</b> + <b className="accent">Mumbai</b> (MVP). Sellers can opt in
          per listing; buyers can filter for assured-eligible items and verified sellers.
        </p>

        <div className="cardGrid" style={{ marginTop: 16 }}>
          <div className="card">
            <div className="cardTitle">Payment protection</div>
            <div className="muted" style={{ lineHeight: 1.7, fontSize: 14 }}>
              Buyer pays on-platform. Funds are held until inspection + buyer approval.
            </div>
          </div>
          <div className="card">
            <div className="cardTitle">Inspection report</div>
            <div className="muted" style={{ lineHeight: 1.7, fontSize: 14 }}>
              Serial/IMEI checks, cosmetic grade, functional tests, accessories verification.
            </div>
          </div>
          <div className="card">
            <div className="cardTitle">Hybrid ops</div>
            <div className="muted" style={{ lineHeight: 1.7, fontSize: 14 }}>
              Assign pickup/inspection to partner or in-house ops per city and availability.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

