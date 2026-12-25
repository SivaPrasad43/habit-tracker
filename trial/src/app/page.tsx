import { FinishSignIn } from "./finish-sign-in";

/**
 * Every sign-in comes back here, and the server's start-up check asks for this page too, so it
 * has to stay small and must not wait for anything.
 */
export default function StartPage() {
  return <FinishSignIn />;
}
