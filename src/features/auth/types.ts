import type { COMPANIES } from "./constants";

export type Company = (typeof COMPANIES)[number];

// What the sign-in form shows after a failed attempt. `company` and `email`
// are sent back so the form can keep them (React clears the form after an action).
export type LoginState = {
  error?: string;
  fieldErrors?: { email?: string; password?: string };
  company?: string;
  email?: string;
};
