"use client";

import type { ReactNode } from "react";
import { useState } from "react";

type TabId = "about" | "details" | "buying";

export function ListingDetailTabs({
  aboutPanel,
  detailsPanel,
  buyingPanel
}: {
  aboutPanel: ReactNode;
  detailsPanel: ReactNode;
  buyingPanel: ReactNode;
}) {
  const [tab, setTab] = useState<TabId>("about");

  const tabs: { id: TabId; label: string }[] = [
    { id: "about", label: "About this item" },
    { id: "details", label: "Details & condition" },
    { id: "buying", label: "Buying safely" }
  ];

  return (
    <div className="listingDetailTabs">
      <div className="listingTabsBar" role="tablist" aria-label="Listing sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`listingTab${tab === t.id ? " listingTabActive" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="listingTabPanel" role="tabpanel">
        {tab === "about" ? aboutPanel : null}
        {tab === "details" ? detailsPanel : null}
        {tab === "buying" ? buyingPanel : null}
      </div>
    </div>
  );
}
