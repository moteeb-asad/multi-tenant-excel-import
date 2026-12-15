"use client";

import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/text-field";
import { CompanyPicker } from "./company-picker";

export function LoginForm() {
  return (
    <form
      // Sign-in is not wired yet. Block the default submit so credentials
      // never end up in the URL.
      onSubmit={(event) => event.preventDefault()}
      className="mt-6 space-y-5 rounded-lg border border-line bg-surface p-6"
    >
      <CompanyPicker />
      <TextField
        id="email"
        name="email"
        type="email"
        label="Email"
        autoComplete="username"
      />
      <TextField
        id="password"
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
      />
      <Button type="submit" className="w-full">
        Sign in
      </Button>
    </form>
  );
}
