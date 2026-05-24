import Link from "next/link";

export const metadata = {
  title: "Terms & Conditions — Refurbico"
};

export default function TermsPage() {
  return (
    <div className="container" style={{ maxWidth: 900 }}>
      <section className="hero" style={{ marginTop: 10 }}>
        <h1 style={{ marginTop: 0 }}>Terms &amp; Conditions</h1>
        <p className="muted" style={{ lineHeight: 1.7 }}>
          This is a draft. We’ll replace with final legal text before launch.
        </p>

        <div className="panel">
          <div className="rowTitle">1) Marketplace modes</div>
          <div className="muted" style={{ marginTop: 8, lineHeight: 1.7, fontSize: 14 }}>
            Refurbico supports (a) Direct Deal where users transact independently, and (b) Refurbico
            Assured where Refurbico may coordinate inspection, payment protection, and delivery. The
            availability of Assured is city- and eligibility-dependent.
          </div>
        </div>

        <div className="panel">
          <div className="rowTitle">2) Eligibility &amp; verification</div>
          <div className="muted" style={{ marginTop: 8, lineHeight: 1.7, fontSize: 14 }}>
            Seller verification and Assured eligibility are determined by Refurbico based on internal
            checks (for example: item condition, documentation, risk signals, and city serviceability).
          </div>
        </div>

        <div className="panel">
          <div className="rowTitle">3) User responsibilities</div>
          <div className="muted" style={{ marginTop: 8, lineHeight: 1.7, fontSize: 14 }}>
            Users must provide accurate listing details, images, and condition information. Fraud,
            misrepresentation, or abuse may lead to account and listing restrictions.
          </div>
        </div>

        <div className="panel">
          <div className="rowTitle">4) Contact</div>
          <div className="muted" style={{ marginTop: 8, lineHeight: 1.7, fontSize: 14 }}>
            For questions, contact support. (Add email/phone in Super Admin settings later.)
          </div>
        </div>

        <div className="muted" style={{ marginTop: 14, fontSize: 13 }}>
          Back to <Link href="/">home</Link>.
        </div>
      </section>
    </div>
  );
}

