"use client";

import { useEffect } from "react";

import { backend } from "@/lib/backend/browser";

/** Creating the client swaps the one-time code for a session and then opens the page asked for. */
export function FinishSignIn() {
  useEffect(() => {
    const isReturning = [...new URLSearchParams(location.search).keys()].some(
      (name) => name.startsWith("amplifygen3_"),
    );
    if (!isReturning) {
      location.replace("/today");
      return;
    }
    void backend()
      .auth.getSession()
      .then(({ data }) => {
        if (!data.session) location.replace("/login?error=failed");
      });
  }, []);

  return <p>Opening Cadence…</p>;
}
