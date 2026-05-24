"use client";

import { useEffect, useState } from "react";
import { SellForm } from "./SellForm";

export function SellFormGate() {
  const [loggedIn, setLoggedIn] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    fetch("/api/v1/me", { credentials: "include" })
      .then((r) => setLoggedIn(r.ok))
      .catch(() => setLoggedIn(false));
  }, []);

  if (loggedIn === undefined || !loggedIn) return null;
  return <SellForm />;
}
