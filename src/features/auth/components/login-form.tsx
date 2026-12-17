"use client";

import { useActionState } from "react";
import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/text-field";
import { login } from "../server/actions";
import { CompanyPicker } from "./company-picker";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form
      action={action}
      // noValidate: the server schema is the one source of messages.
      noValidate
      className="mt-6 space-y-5 rounded-lg border border-line bg-surface p-6"
    >
      <CompanyPicker selected={state?.company} />
      <TextField
        id="email"
        name="email"
        type="email"
        label="Email"
        autoComplete="username"
        defaultValue={state?.email}
        error={state?.fieldErrors?.email}
      />
      <TextField
        id="password"
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        error={state?.fieldErrors?.password}
      />
      {state?.error ? (
        <p role="alert" className="text-[13px] text-red-700">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
