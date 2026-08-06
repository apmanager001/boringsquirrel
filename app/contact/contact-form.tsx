"use client";

import { useActionState, useRef, useState } from "react";
import Script from "next/script";
import { Send } from "lucide-react";
import { sendContactForm, type ContactFormState } from "@/app/contact/actions";

type TurnstileRenderOptions = {
  sitekey: string;
  callback: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
};

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: TurnstileRenderOptions,
      ) => string;
      reset: (widgetId: string) => void;
    };
  }
}

export function ContactForm({
  turnstileSiteKey,
}: {
  turnstileSiteKey?: string;
}) {
  const initialState: ContactFormState = {
    status: "idle",
    message: "",
  };

  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  async function contactFormAction(
    previousState: ContactFormState,
    formData: FormData,
  ) {
    const result = await sendContactForm(previousState, formData);

    // Turnstile tokens are single-use, so reset the widget and clear the
    // token, forcing a fresh challenge before the next submit attempt.
    setTurnstileToken(null);
    if (turnstileWidgetIdRef.current) {
      window.turnstile?.reset(turnstileWidgetIdRef.current);
    }

    return result;
  }

  const [state, formAction, pending] = useActionState(
    contactFormAction,
    initialState,
  );

  function renderTurnstileWidget() {
    if (
      !turnstileSiteKey ||
      !turnstileContainerRef.current ||
      !window.turnstile
    ) {
      return;
    }

    turnstileWidgetIdRef.current = window.turnstile.render(
      turnstileContainerRef.current,
      {
        sitekey: turnstileSiteKey,
        callback: (token) => setTurnstileToken(token),
        "expired-callback": () => setTurnstileToken(null),
        "error-callback": () => setTurnstileToken(null),
      },
    );
  }

  return (
    <form action={formAction} className="card-surface rounded-4xl p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-base-content/75">
            Name
          </span>
          <input
            name="name"
            type="text"
            className="input w-full rounded-2xl border border-base-300/20 bg-white/60"
            placeholder="Your name"
            required
          />
          {state.errors?.name ? (
            <span className="text-sm text-error">{state.errors.name}</span>
          ) : null}
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-semibold text-base-content/75">
            Email
          </span>
          <input
            name="email"
            type="email"
            className="input w-full rounded-2xl border border-base-300/20 bg-white/60"
            placeholder="you@example.com"
            required
          />
          {state.errors?.email ? (
            <span className="text-sm text-error">{state.errors.email}</span>
          ) : null}
        </label>
      </div>

      <label className="mt-5 grid gap-2">
        <span className="text-sm font-semibold text-base-content/75">
          Title
        </span>
        <input
          name="subject"
          type="text"
          className="input w-full rounded-2xl border border-base-300/20 bg-white/60"
          placeholder="What do you want to talk about?"
          required
        />
        {state.errors?.subject ? (
          <span className="text-sm text-error">{state.errors.subject}</span>
        ) : null}
      </label>

      <label className="mt-5 grid gap-2">
        <span className="text-sm font-semibold text-base-content/75">
          Message
        </span>
        <textarea
          name="message"
          rows={7}
          className="textarea w-full rounded-[1.4rem] border border-base-300/20 bg-white/60"
          placeholder="Tell me what you need, what you are building, or what you want to see next on the site."
          required
          minLength={20}
        />
        {state.errors?.message ? (
          <span className="text-sm text-error">{state.errors.message}</span>
        ) : null}
      </label>

      {turnstileSiteKey ? (
        <>
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
            strategy="afterInteractive"
            onReady={renderTurnstileWidget}
          />
          <div className="mt-5" ref={turnstileContainerRef} />
        </>
      ) : null}

      {state.message ? (
        <div
          className={`mt-5 rounded-[1.4rem] px-4 py-3 text-sm leading-7 ${
            state.status === "success"
              ? "bg-success/15 text-success"
              : "bg-error/15 text-error"
          }`}
        >
          {state.message}
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-end gap-4">
        <button
          type="submit"
          disabled={pending || (Boolean(turnstileSiteKey) && !turnstileToken)}
          className="btn btn-primary rounded-full px-6"
        >
          <Send className="size-4" />
          {pending ? "Sending..." : "Send message"}
        </button>
      </div>
    </form>
  );
}
