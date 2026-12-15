export const ROUTES = {
  home: "/",
  login: "/login",
  import: "/import",
  dashboard: "/dashboard",
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
