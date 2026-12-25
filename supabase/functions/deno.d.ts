/** The part of Deno that the functions use, so the type check of the app covers them too. */
declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (request: Request) => Promise<Response>): void;
};
