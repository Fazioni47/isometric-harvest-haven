import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

/** The address the page was opened at, on the server (first render) and in the browser. */
export const currentHost = createIsomorphicFn()
  .server(() => getRequestHeader("x-forwarded-host") ?? getRequestHeader("host") ?? "")
  .client(() => window.location.host);
