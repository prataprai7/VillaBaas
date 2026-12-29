"use client";

import { FormEvent, useRef, useState } from "react";
import type { ZodObject, ZodRawShape } from "zod";
import type { FormAnswer } from "@/lib/actions/auth-action";
import type { MessageKey } from "@/lib/i18n/messages";

/**
 * State of a log in or sign up form. The browser keeps what is typed, so
 * passwords filled in before the page is ready are not lost.
 */
export function useAuthForm(
  schema: ZodObject<ZodRawShape>,
  send: (values: Record<string, string>) => Promise<FormAnswer>,
  done: (answer: FormAnswer, values: Record<string, string>) => void
) {
  const formRef = useRef<HTMLFormElement>(null);
  const [problems, setProblems] = useState<Record<string, MessageKey | undefined>>({});
  const [failure, setFailure] = useState<MessageKey>();
  const [busy, setBusy] = useState(false);
  const [isDone, setIsDone] = useState(false); // and the next page is on its way

  const check = (name: string, value: string) => {
    const result = schema.shape[name].safeParse(value);
    setProblems((now) => ({ ...now, [name]: result.success ? undefined : (result.error.issues[0].message as MessageKey) }));
  };

  /** Shows what is wrong and puts the cursor in the first field that needs a change. */
  const point = (found: Record<string, MessageKey>) => {
    setProblems(found);
    const first = Object.keys(schema.shape).find((name) => found[name]);
    formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setFailure(undefined);

    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      const found: Record<string, MessageKey> = {};
      for (const issue of parsed.error.issues) found[String(issue.path[0])] ??= issue.message as MessageKey;
      return point(found);
    }

    setProblems({});
    setBusy(true);
    const answer = await send(values).catch((): FormAnswer => ({ ok: false, failure: "bk.failed" }));
    if (answer.ok) {
      if (answer.to) setIsDone(true);
      else setBusy(false);
      return done(answer, values);
    }
    setBusy(false);
    setFailure(answer.failure);
    if (answer.problems) point(answer.problems);
  };

  /** For each AuthField. */
  const field = (name: string) => ({
    name,
    problem: problems[name],
    onLeave: (value: string) => value && check(name, value),
    onType: (value: string) => problems[name] && check(name, value),
  });

  return { form: { ref: formRef, onSubmit, noValidate: true, method: "post" as const }, field, failure, busy, isDone };
}
