"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { login, logout } from "@/lib/auth/service";
import { SESSION_COOKIE, clientIp } from "@/lib/auth/session";

export interface LoginState { error?: string }

const MESSAGES: Record<string, string> = {
  invalid: "Email or password is incorrect.",
  locked: "This account is temporarily locked after repeated failed sign-ins. Try again in 15 minutes.",
  rate_limited: "Too many sign-in attempts. Please wait a few minutes and try again.",
  validation: "Enter a valid email address and password.",
};

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const h = await headers();
  const res = await login(
    { email: form.get("email"), password: form.get("password") },
    { ip: await clientIp(), userAgent: h.get("user-agent") },
  );
  if (!res.ok) return { error: MESSAGES[res.error] };
  (await cookies()).set(SESSION_COOKIE, res.token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/",
    maxAge: Number(process.env.SESSION_TTL_HOURS ?? 12) * 3600,
  });
  redirect("/app");
}

export async function logoutAction() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await logout(token);
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}
