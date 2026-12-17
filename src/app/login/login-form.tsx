"use client";
import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <label htmlFor="email" className="block text-xs font-medium">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required
          className="w-full h-10 rounded-lg border border-line bg-panel px-3 outline-none" />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-xs font-medium">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required
          className="w-full h-10 rounded-lg border border-line bg-panel px-3 outline-none" />
      </div>
      {state.error && <p role="alert" className="text-error-ink text-xs">{state.error}</p>}
      <button type="submit" disabled={pending}
        className="w-full h-10 rounded-lg bg-iris text-white font-medium shadow-card hover:bg-iris-600 disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
