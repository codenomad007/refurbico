import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Help — Direct vs Refurbico Assured",
  description:
    "Understand the difference between Direct (peer-to-peer) listings and Refurbico Assured with inspection and delivery."
};

export default function HelpPage() {
  return (
    <div className="container" style={{ maxWidth: 820 }}>
      <section className="hero" style={{ marginTop: 10 }}>
        <h1 style={{ marginTop: 0 }}>Help: two ways to buy &amp; sell</h1>
        <p className="muted" style={{ lineHeight: 1.75, maxWidth: 780 }}>
          Every listing shows how the seller is offering to transact: <b>Direct</b> (you coordinate with the seller) or{" "}
          <b>Refurbico Assured</b> (where available, with inspection and safer checkout). You can read the seller&apos;s{" "}
          <span className="accent">sale mode</span> on the listing page.
        </p>

        <div className="panel" style={{ marginTop: 18 }}>
          <div className="rowTitle">Direct (peer-to-peer)</div>
          <ul className="muted" style={{ marginTop: 10, lineHeight: 1.75, fontSize: 14, paddingLeft: 18 }}>
            <li>
              <b>What it is:</b> OLX-style — you chat with the seller, agree on price, and arrange pickup or delivery
              yourselves.
            </li>
            <li>
              <b>Refurbico&apos;s role:</b> we provide discovery, chat, and (where live) bidding. We do{" "}
              <b>not</b> guarantee the item condition or hold your payment for a private meetup unless you explicitly use a
              future on-platform flow.
            </li>
            <li>
              <b>Best for:</b> local deals, negotiable prices, and when you&apos;re comfortable inspecting in person.
            </li>
          </ul>
        </div>

        <div className="panel" style={{ marginTop: 14 }}>
          <div className="rowTitle">Refurbico Assured</div>
          <ul className="muted" style={{ marginTop: 10, lineHeight: 1.75, fontSize: 14, paddingLeft: 18 }}>
            <li>
              <b>What it is:</b> a structured path with inspection, clearer condition reporting, payment protection, and
              delivery support — starting in <span className="accent">Pune + Mumbai</span> for this MVP.
            </li>
            <li>
              <b>Eligibility:</b> listings marked Assured-eligible have passed our initial rules; final availability still
              depends on city, category, and seller verification.
            </li>
            <li>
              <b>Best for:</b> higher-trust purchases when you want Refurbico in the loop, not only the seller.
            </li>
          </ul>
        </div>

        <div className="panel" style={{ marginTop: 14 }}>
          <div className="rowTitle">At a glance</div>
          <div style={{ marginTop: 12, overflowX: "auto" }}>
            <table className="helpTable" style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <thead>
                <tr>
                  <th className="helpTh"> </th>
                  <th className="helpTh">Direct</th>
                  <th className="helpTh">Assured</th>
                </tr>
              </thead>
              <tbody className="muted">
                <tr>
                  <td className="helpTd">
                    <b>Chat on platform</b>
                  </td>
                  <td className="helpTd">Yes — separate <b>direct</b> thread (you ↔ seller)</td>
                  <td className="helpTd">
                    Yes — on Assured-eligible listings, a separate <b>assured</b> thread includes Refurbico concierge in the
                    loop (not the same chat as direct)
                  </td>
                </tr>
                <tr>
                  <td className="helpTd">
                    <b>Inspection / report</b>
                  </td>
                  <td className="helpTd">Not included by default</td>
                  <td className="helpTd">Part of the Assured journey (where offered)</td>
                </tr>
                <tr>
                  <td className="helpTd">
                    <b>Payment &amp; disputes</b>
                  </td>
                  <td className="helpTd">Between you and the seller (MVP)</td>
                  <td className="helpTd">Refurbico-coordinated protection where enabled</td>
                </tr>
                <tr>
                  <td className="helpTd">
                    <b>Delivery scope</b>
                  </td>
                  <td className="helpTd" colSpan={2}>
                    Phones &amp; laptops may be couriered nationwide; other categories are often{" "}
                    <b>local-only</b> — see badges on browse and listing pages.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel" style={{ marginTop: 14 }}>
          <div className="rowTitle">Chat &amp; login</div>
          <p className="muted" style={{ marginTop: 8, lineHeight: 1.75, fontSize: 14 }}>
            Chats require a logged-in account. After logging in, open your account menu in the header and choose{" "}
            <b>Messages</b> to see your inbox. If you ever see the login screen while already signed in, try a normal
            refresh — and always use the same site URL you used to log in (for example stick to <code>localhost</code>{" "}
            or <code>127.0.0.1</code>, not both).
          </p>
          <p className="muted" style={{ marginTop: 12, lineHeight: 1.75, fontSize: 14 }}>
            <b>Direct chat</b> (buyer ↔ seller) and <b>Assured chat</b> (with concierge) are separate threads. On an
            Assured listing that is eligible, you can use either thread; on a direct-only listing, only direct chat
            applies. Your inbox labels each thread.
          </p>
        </div>

        <div className="muted" style={{ marginTop: 18, fontSize: 13 }}>
          More detail in <Link href="/terms">Terms &amp; Conditions</Link> · <Link href="/assured">Assured overview</Link>{" "}
          · <Link href="/browse">Browse listings</Link>
        </div>
      </section>
    </div>
  );
}
