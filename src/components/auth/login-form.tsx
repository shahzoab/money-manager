"use client";

import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Brand } from "@/components/brand";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn, signUp } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export function LoginForm({
  registrationEnabled,
  googleEnabled,
  oauthError,
}: {
  registrationEnabled: boolean;
  googleEnabled: boolean;
  oauthError: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(
    oauthError
      ? "Google sign-in could not be completed. Please try again."
      : null,
  );

  async function handleSignIn(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    const { error } = await signIn.email({ email, password });
    setLoading(false);
    if (error) {
      toast.error(error.message ?? "Sign in failed");
    } else {
      router.push("/dashboard");
    }
  }

  async function handleSignUp(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    const { error } = await signUp.email({ email, password, name });
    setLoading(false);
    if (error) {
      toast.error(error.message ?? "Registration failed");
    } else {
      router.push("/dashboard");
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    setGoogleError(null);
    try {
      const { error } = await signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
        errorCallbackURL: "/login",
      });
      if (error) {
        setGoogleError(
          error.message ?? "Google sign-in failed. Please try again.",
        );
      }
    } catch {
      setGoogleError("Unable to connect to Google sign-in. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  }

  const [register, setRegister] = useState(false);
  const [visible, setVisible] = useState(false);
  const fieldClass =
    "h-12 min-h-12 rounded-xl pl-11 text-base lg:h-12 lg:rounded-xl lg:pl-11";
  const iconClass =
    "pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground";

  return (
    <main className="grid min-h-dvh bg-surface lg:grid-cols-2">
      <div className="flex flex-col px-6 py-6 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-12 sm:py-10">
        <header className="flex items-center justify-between">
          <Brand />
          <ThemeToggle />
        </header>
        <div className="mx-auto my-auto w-full max-w-[400px] py-8">
          <h1 className="text-4xl font-semibold tracking-[-0.05em] sm:text-[42px]">
            {register ? "Create an account" : "Welcome back"}
          </h1>
          <p className="mt-3 mb-8 text-[15px] text-muted-foreground">
            {register
              ? "Get started with Money Manager."
              : "Sign in to your Money Manager account."}
          </p>
          <form
            onSubmit={register ? handleSignUp : handleSignIn}
            className="space-y-5"
          >
            {register && (
              <div>
                <Label htmlFor="name">Name</Label>
                <div className="relative mt-2">
                  <UserRound className={iconClass} />
                  <Input
                    id="name"
                    autoComplete="name"
                    placeholder="Your name"
                    className={fieldClass}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                  />
                </div>
              </div>
            )}
            <div>
              <Label htmlFor="email">Email address</Label>
              <div className="relative mt-2">
                <Mail className={iconClass} />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={fieldClass}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative mt-2">
                <LockKeyhole className={iconClass} />
                <Input
                  id="password"
                  type={visible ? "text" : "password"}
                  autoComplete={register ? "new-password" : "current-password"}
                  placeholder={
                    register ? "At least 8 characters" : "Enter your password"
                  }
                  className={fieldClass + " pr-12 lg:pr-12"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={register ? 8 : undefined}
                  required
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground hover:text-foreground"
                  aria-label={visible ? "Hide password" : "Show password"}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <Button
              type="submit"
              className="mt-1 h-12 w-full rounded-xl text-[15px] max-lg:min-h-12"
              disabled={loading || googleLoading}
            >
              {register
                ? loading
                  ? "Creating account…"
                  : "Create account"
                : loading
                  ? "Signing in…"
                  : "Sign in"}
              <ArrowRight size={17} />
            </Button>
          </form>
          {googleEnabled && (
            <>
              <div className="my-6 flex items-center gap-4 text-sm text-muted-foreground">
                <span className="flex-1 border-t" /> or{" "}
                <span className="flex-1 border-t" />
              </div>
              <Button
                type="button"
                variant="outline"
                className="h-12 w-full gap-3 rounded-xl text-[15px] max-lg:min-h-12"
                onClick={handleGoogle}
                disabled={loading || googleLoading}
              >
                <svg aria-hidden width="19" height="19" viewBox="0 0 24 24">
                  <path
                    fill="#4285f4"
                    d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.94a5.08 5.08 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.29-4.75 3.29-8.09Z"
                  />
                  <path
                    fill="#34a853"
                    d="M12 23c2.97 0 5.46-.98 7.31-2.66l-3.57-2.76A6.6 6.6 0 0 1 12 18.63a6.6 6.6 0 0 1-6.17-4.56H2.15v2.84A11 11 0 0 0 12 23Z"
                  />
                  <path
                    fill="#fbbc05"
                    d="M5.83 14.07a6.6 6.6 0 0 1 0-4.14V7.09H2.15a11 11 0 0 0 0 9.82Z"
                  />
                  <path
                    fill="#ea4335"
                    d="M12 5.37a6 6 0 0 1 4.22 1.65l3.16-3.16A10.6 10.6 0 0 0 12 1a11 11 0 0 0-9.85 6.09l3.68 2.84A6.6 6.6 0 0 1 12 5.37Z"
                  />
                </svg>
                {googleLoading
                  ? "Connecting to Google…"
                  : "Continue with Google"}
              </Button>
            </>
          )}
          {googleError && (
            <p
              role="alert"
              className="mt-3 text-center text-sm text-destructive"
            >
              {googleError}
            </p>
          )}
          {registrationEnabled && (
            <p className="mt-8 text-center text-sm text-muted-foreground">
              {register ? "Already have an account?" : "Don’t have an account?"}{" "}
              <button
                type="button"
                className="font-semibold text-accent hover:underline"
                disabled={loading || googleLoading}
                onClick={() => {
                  setRegister(!register);
                  setVisible(false);
                  setPassword("");
                  setGoogleError(null);
                }}
              >
                {register ? "Sign in" : "Sign up"}
              </button>
            </p>
          )}
        </div>
      </div>
      <div
        aria-hidden
        className="login-landscape my-5 mr-5 hidden rounded-[26px] lg:block"
      />
    </main>
  );
}
