"use client";

import { ReactNode, useId, useState } from "react";
import Icon from "@/components/site/Icon";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import type { MessageKey } from "@/lib/i18n/messages";

interface Props {
  name: string;
  label: string;
  type?: "text" | "email" | "password";
  placeholder?: string;
  autoComplete: string;
  problem?: MessageKey;
  onLeave: (value: string) => void;
  onType: (value: string) => void;
  /** Stays under the field, also while there is a problem. */
  children?: ReactNode;
}

export default function AuthField({ name, label, type = "text", placeholder, autoComplete, problem, onLeave, onType, children }: Props) {
  const { t } = useI18n();
  const id = useId();
  const [shown, setShown] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="vk-auth-field">
      <div className="vk-auth-box">
        <div>
          <label htmlFor={id}>{label}</label>
          <input
            id={id}
            name={name}
            type={shown ? "text" : type}
            placeholder={placeholder}
            autoComplete={autoComplete}
            autoCapitalize={type === "text" ? "words" : "none"}
            spellCheck={false}
            required
            aria-invalid={!!problem}
            aria-describedby={`${id}-problem ${id}-note`}
            onBlur={(event) => onLeave(event.target.value)}
            onChange={(event) => onType(event.target.value)}
          />
        </div>
        {isPassword && (
          <button type="button" className="vk-icon-button" aria-label={t(shown ? "auth.hide" : "auth.show")} onClick={() => setShown(!shown)}>
            <Icon name={shown ? "eye-off" : "eye"} size={22} />
          </button>
        )}
      </div>
      {problem && <p id={`${id}-problem`} className="vk-auth-problem">{t(problem)}</p>}
      {children && <div id={`${id}-note`}>{children}</div>}
    </div>
  );
}
