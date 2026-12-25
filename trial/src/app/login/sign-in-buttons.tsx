"use client";

import { useState } from "react";

import { backend } from "@/lib/backend/browser";

export function SignInButtons({ hasTestSignIn }: { hasTestSignIn: boolean }) {
  const [problem, setProblem] = useState<string>();

  async function signInWithGoogle() {
    const { data, error } = await backend().auth.signIn.social({
      provider: "google",
      callbackURL: `${location.origin}/today`,
    });
    if (data?.url) location.assign(data.url);
    else setProblem(error?.message ?? "Google sign-in did not start.");
  }

  function openTestSignIn() {
    location.assign(
      backend().auth.hostedSignInUrl({
        redirectUri: `${location.origin}/today`,
      }),
    );
  }

  return (
    <>
      <button onClick={signInWithGoogle}>Continue with Google</button>
      {hasTestSignIn && (
        <p>
          <button onClick={openTestSignIn}>Local test sign-in</button>
        </p>
      )}
      {problem && <p role="alert">{problem}</p>}
    </>
  );
}
