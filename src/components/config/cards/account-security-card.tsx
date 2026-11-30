"use client";

import {
  Fragment,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useId,
  useState,
} from "react";

import {
  type CardRendererProps,
  registerSettingsCard,
} from "@/components/config/card-registry";
import styles from "@/components/config/settings.module.css";
import { observePromise } from "@/lib/async";
import {
  useChangeAccountPassword,
  useConsoleSession,
  validatePasswordChangeInput,
} from "@/lib/hooks/use-account-password";
import { SETTINGS_CARDS, type SettingsCardMeta } from "@/lib/settings/catalog";
import {
  SETTINGS_FIELD_COPY,
  SETTINGS_TEXT_COPY,
  splitCopyLines,
} from "@/lib/settings/copy";

const ACCOUNT_CARD_ID = "account";

function renderAccountSecurityCard(props: CardRendererProps) {
  return <AccountSecurityCard {...props} />;
}

/** Register the console account security card renderer in the settings registry. */
export function registerAccountSecurityCard(): void {
  registerSettingsCard(ACCOUNT_CARD_ID, renderAccountSecurityCard);
}

registerAccountSecurityCard();

type AccountSecurityCardProps = {
  readonly card?: SettingsCardMeta;
  readonly registerDraftController?: CardRendererProps["registerDraftController"];
};

type PasswordFieldSpec = {
  readonly autoComplete: "current-password" | "new-password";
  readonly fieldKey:
    | "console-account.current-password"
    | "console-account.new-password"
    | "console-account.confirm-password";
  readonly onChange: (value: string) => void;
  readonly placeholderKey:
    | "console-account.current-password.placeholder"
    | "console-account.new-password.placeholder"
    | "console-account.confirm-password.placeholder";
  readonly value: string;
};

/**
 * Console administrator password-change card (`C09` / `account`). Reads the
 * active username from `/api/auth/session` and submits changes directly to
 * `/api/auth/change-password`.
 */
export function AccountSecurityCard({
  card = SETTINGS_CARDS.find((item) => item.id === ACCOUNT_CARD_ID),
  registerDraftController,
}: AccountSecurityCardProps) {
  const sessionQuery = useConsoleSession();
  const changePassword = useChangeAccountPassword();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [succeeded, setSucceeded] = useState(false);

  const idPrefix = useId();
  const isDirty =
    currentPassword.length > 0 ||
    newPassword.length > 0 ||
    confirmPassword.length > 0;
  const isSaving = changePassword.isPending;

  const discard = useCallback(() => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setErrorMessage(null);
  }, []);

  const submitPasswordChange = useCallback(async (): Promise<boolean> => {
    if (isSaving || succeeded) {
      return false;
    }

    const validationError = validatePasswordChangeInput({
      confirmPassword,
      currentPassword,
      newPassword,
    });

    if (validationError) {
      setErrorMessage(validationError);
      return false;
    }

    setErrorMessage(null);

    try {
      await changePassword.mutateAsync({
        confirmPassword,
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSucceeded(true);
      redirectToLogin();
      return true;
    } catch (error) {
      setErrorMessage(
        error instanceof Error && error.message.trim()
          ? error.message
          : SETTINGS_TEXT_COPY["account.failure"],
      );
      return false;
    }
  }, [
    changePassword,
    confirmPassword,
    currentPassword,
    isSaving,
    newPassword,
    succeeded,
  ]);

  useEffect(() => {
    if (!registerDraftController || !isDirty) {
      return;
    }

    return registerDraftController({
      cardId: card?.id ?? ACCOUNT_CARD_ID,
      discard,
      isDirty: true,
      save: submitPasswordChange,
    });
  }, [card?.id, discard, isDirty, registerDraftController, submitPasswordChange]);

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    observePromise(submitPasswordChange());
  }

  const cardId = card?.id ?? ACCOUNT_CARD_ID;
  const title = card
    ? SETTINGS_TEXT_COPY[card.titleKey]
    : SETTINGS_TEXT_COPY["card.account.title"];
  const description = card
    ? SETTINGS_TEXT_COPY[card.descriptionKey]
    : SETTINGS_TEXT_COPY["card.account.description"];

  const username = sessionQuery.data?.username ?? "";
  const usernameCopy = SETTINGS_FIELD_COPY["console-account.username"];
  const usernameId = `${idPrefix}-username`;
  const usernameHelpId = `${usernameId}-help`;

  const passwordFields: readonly PasswordFieldSpec[] = [
    {
      autoComplete: "current-password",
      fieldKey: "console-account.current-password",
      onChange: (value) => {
        setCurrentPassword(value);
        setErrorMessage(null);
      },
      placeholderKey: "console-account.current-password.placeholder",
      value: currentPassword,
    },
    {
      autoComplete: "new-password",
      fieldKey: "console-account.new-password",
      onChange: (value) => {
        setNewPassword(value);
        setErrorMessage(null);
      },
      placeholderKey: "console-account.new-password.placeholder",
      value: newPassword,
    },
    {
      autoComplete: "new-password",
      fieldKey: "console-account.confirm-password",
      onChange: (value) => {
        setConfirmPassword(value);
        setErrorMessage(null);
      },
      placeholderKey: "console-account.confirm-password.placeholder",
      value: confirmPassword,
    },
  ];

  return (
    <article
      className={styles.card}
      data-card-id={cardId}
      data-card-availability="editable"
    >
      <div className={styles.cardHead}>
        <h3 className={styles.cardTitle}>{title}</h3>
        {isDirty ? (
          <span className={styles.statusText}>{SETTINGS_TEXT_COPY.G04}</span>
        ) : null}
      </div>
      <p className={styles.cardDescription}>
        <MultiLineText text={description} />
      </p>
      <p className={styles.cardNotice}>
        <MultiLineText text={SETTINGS_TEXT_COPY["account.session-notice"]} />
      </p>
      <p className={styles.cardNotice}>
        <MultiLineText text={SETTINGS_TEXT_COPY["account.password-rules"]} />
      </p>

      <form noValidate onSubmit={handleSubmit}>
        <div className={styles.fields}>
          <div
            className={styles.field}
            data-field-key="console-account.username"
            data-field-kind="readonly"
          >
            <div className={styles.fieldText}>
              <label className={styles.fieldLabel} htmlFor={usernameId}>
                {usernameCopy.label}
              </label>
              <p className={styles.fieldHelp} id={usernameHelpId}>
                <MultiLineText text={usernameCopy.description} />
              </p>
            </div>
            <div className={styles.control}>
              <input
                id={usernameId}
                type="text"
                className={styles.textInput}
                value={username}
                placeholder={
                  sessionQuery.isPending
                    ? SETTINGS_TEXT_COPY["settings.loading"]
                    : undefined
                }
                readOnly
                autoComplete="username"
                aria-describedby={usernameHelpId}
              />
            </div>
          </div>

          {passwordFields.map((spec) => (
            <PasswordFieldRow
              key={spec.fieldKey}
              idPrefix={idPrefix}
              disabled={isSaving || succeeded}
              spec={spec}
            />
          ))}
        </div>

        <div className={styles.cardFooter}>
          <button
            type="submit"
            className={styles.saveBtn}
            disabled={isSaving || succeeded}
          >
            {isSaving
              ? SETTINGS_TEXT_COPY["account.saving"]
              : SETTINGS_TEXT_COPY["settings.save"]}
          </button>
          {errorMessage ? (
            <span className={styles.statusError} role="alert">
              {errorMessage}
            </span>
          ) : succeeded ? (
            <span className={styles.statusText} role="status">
              <MultiLineText text={SETTINGS_TEXT_COPY["account.success"]} />
            </span>
          ) : sessionQuery.isError ? (
            <span className={styles.statusError} role="alert">
              {sessionQuery.error instanceof Error &&
              sessionQuery.error.message.trim()
                ? sessionQuery.error.message
                : SETTINGS_TEXT_COPY["account.failure"]}
            </span>
          ) : null}
        </div>
      </form>
    </article>
  );
}

function PasswordFieldRow({
  disabled,
  idPrefix,
  spec,
}: {
  readonly disabled: boolean;
  readonly idPrefix: string;
  readonly spec: PasswordFieldSpec;
}) {
  const copy = SETTINGS_FIELD_COPY[spec.fieldKey];
  const controlId = `${idPrefix}-${spec.fieldKey}`;
  const helpId = `${controlId}-help`;

  return (
    <div
      className={styles.field}
      data-field-key={spec.fieldKey}
      data-field-kind="password"
    >
      <div className={styles.fieldText}>
        <label className={styles.fieldLabel} htmlFor={controlId}>
          {copy.label}
        </label>
        <p className={styles.fieldHelp} id={helpId}>
          <MultiLineText text={copy.description} />
        </p>
      </div>
      <div className={styles.control}>
        <input
          id={controlId}
          type="password"
          className={styles.textInput}
          value={spec.value}
          placeholder={SETTINGS_TEXT_COPY[spec.placeholderKey]}
          autoComplete={spec.autoComplete}
          disabled={disabled}
          aria-describedby={helpId}
          onChange={(event) => spec.onChange(event.target.value)}
        />
      </div>
    </div>
  );
}

function MultiLineText({ text }: { readonly text: string }) {
  const lines = splitCopyLines(text);
  return (
    <>
      {lines.map((line, index) => (
        <Fragment key={`${index}-${line}`}>
          {index > 0 ? <br /> : null}
          {line}
        </Fragment>
      ))}
    </>
  );
}

function redirectToLogin() {
  if (typeof window === "undefined" || window.location.pathname === "/login") {
    return;
  }

  window.location.replace("/login");
}
