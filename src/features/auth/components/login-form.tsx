import { CircleAlert } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";

import { signInWithGoogle } from "../actions";
import { safeNextPath } from "../lib/safe-next-path";
import { GoogleSignInButton } from "./google-sign-in-button";

const ERROR_MESSAGES = {
  cancelled: "Sign-in was cancelled. You can try again whenever you like.",
  failed: "Google sign-in did not go through. Please try again.",
};

type LoginFormProps = {
  error?: string | string[];
  next?: string | string[];
};

export function LoginForm({ error, next }: LoginFormProps) {
  return (
    <form action={signInWithGoogle} className="flex flex-col gap-4">
      {error && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>
            {error === "cancelled"
              ? ERROR_MESSAGES.cancelled
              : ERROR_MESSAGES.failed}
          </AlertDescription>
        </Alert>
      )}
      <input type="hidden" name="next" value={safeNextPath(next)} />
      <GoogleSignInButton />
    </form>
  );
}
