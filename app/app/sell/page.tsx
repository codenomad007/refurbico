import { SellFormGate } from "./SellFormGate";
import { SellGate } from "./SellGate";

export default function SellPage() {
  return (
    <div className="container" style={{ maxWidth: 900 }}>
      <section className="hero" style={{ marginTop: 10 }}>
        <h1 style={{ margin: "0 0 10px" }}>Sell on Refurbico</h1>
        <p className="muted" style={{ lineHeight: 1.7 }}>
          MVP supports two sale modes per listing: <b>Direct</b> (chat + negotiate) and{" "}
          <b>Assured</b> (inspection + payment protection + delivery in Pune + Mumbai).
        </p>
        <p className="muted" style={{ lineHeight: 1.7 }}>
          Sellers are segmented as <b>Individual</b> or <b>Pro</b> (refurbisher/power seller). Buyers
          can filter by seller type, verified sellers, and assured-eligible items.
        </p>
        <SellGate />
        <SellFormGate />
        <div className="panel" style={{ marginTop: 16 }}>
          <div className="rowTitle">Premium: Apply as an Assured Seller</div>
          <div className="muted" style={{ marginTop: 6, lineHeight: 1.7, fontSize: 14 }}>
            If you want Refurbico pickup + condition checks + nationwide delivery support, apply for
            premium service. (Next step: application flow + verification rules in Super Admin.)
          </div>
        </div>
      </section>
    </div>
  );
}

