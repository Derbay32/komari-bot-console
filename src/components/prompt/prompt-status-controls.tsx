"use client";

import type { PromptFooterStatusDisplay } from "@/lib/prompt/save-coordinator";
import styles from "@/components/prompt/prompt.module.css";

/** Semantic dirty/error indicator dot with screen-reader text. */
export function PromptStatusDot({
  isInvalid,
  isDirty,
}: {
  readonly isInvalid: boolean;
  readonly isDirty: boolean;
}) {
  if (!isInvalid && !isDirty) {
    return null;
  }

  const dotClass = isInvalid ? styles.errorDot : styles.dirtyDot;
  const dotTitle = isInvalid ? "存在未完成内容" : "有未保存更改";
  const srSuffix = isInvalid ? "，存在未完成内容" : "，有未保存更改";

  return (
    <>
      <span
        className={`${styles.statusDot} ${dotClass}`}
        title={dotTitle}
        aria-hidden="true"
      />
      <span className={styles.srOnly}>{srSuffix}</span>
    </>
  );
}

export type PromptActionFooterProps = {
  readonly className: string;
  readonly canSave: boolean;
  readonly canCancel: boolean;
  readonly isSaving: boolean;
  readonly isPullingLatest: boolean;
  readonly footerStatus: PromptFooterStatusDisplay;
  readonly onSave: () => void;
  readonly onCancel: () => void;
  readonly onPullLatest: () => void;
};

/** Unified bottom action bar shared by single-prompt and System One editors. */
export function PromptActionFooter({
  className,
  canSave,
  canCancel,
  isSaving,
  isPullingLatest,
  footerStatus,
  onSave,
  onCancel,
  onPullLatest,
}: PromptActionFooterProps) {
  const isBusy = isSaving || isPullingLatest;
  const footerToneClass =
    footerStatus.tone === "error"
      ? ` ${styles.footerStatusError}`
      : footerStatus.tone === "saved"
        ? ` ${styles.footerStatusSaved}`
        : "";

  return (
    <div className={className}>
      <button
        type="button"
        className={styles.saveBtn}
        disabled={!canSave || isBusy}
        onClick={onSave}
      >
        {isSaving ? "保存中..." : "保存"}
      </button>
      <button
        type="button"
        className={styles.secondaryBtn}
        disabled={!canCancel || isBusy}
        onClick={onCancel}
      >
        取消
      </button>
      {footerStatus.canPullLatest ? (
        <button
          type="button"
          className={styles.secondaryBtn}
          disabled={isBusy}
          onClick={onPullLatest}
        >
          {isPullingLatest ? "拉取中..." : "拉取最新内容"}
        </button>
      ) : null}
      <span
        className={`${styles.footerStatus}${footerToneClass}`}
        role="status"
        aria-live="polite"
      >
        {footerStatus.text}
      </span>
    </div>
  );
}
