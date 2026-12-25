import { SignInButtons } from "./sign-in-buttons";

export default function LoginPage() {
  return (
    <>
      <h1>Cadence trial</h1>
      <SignInButtons hasTestSignIn={process.env.NODE_ENV === "development"} />
    </>
  );
}
