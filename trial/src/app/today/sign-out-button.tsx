"use client";

import { backend } from "@/lib/backend/browser";

export function SignOutButton() {
  async function signOut() {
    const { error } = await backend().auth.signOut();
    if (error) console.error("Could not end the session", error);
    location.assign("/login");
  }

  return <button onClick={signOut}>Sign out</button>;
}
