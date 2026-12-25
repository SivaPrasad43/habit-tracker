import type { Route } from "next";
import { useRouter } from "next/navigation";

/** The Navigation API. Missing in older browsers and in TypeScript's own types. */
type WindowWithNavigation = Window & { navigation?: { canGoBack: boolean } };

/**
 * Goes to the page someone came from. The fallback is for a page that was
 * opened directly, where going back would leave the app.
 */
export function useGoBack(fallback: Route) {
  const router = useRouter();

  return () => {
    const { navigation } = window as WindowWithNavigation;
    if (navigation?.canGoBack) router.back();
    else router.push(fallback);
  };
}
