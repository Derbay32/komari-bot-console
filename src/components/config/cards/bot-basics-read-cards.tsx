"use client";

import { Fragment } from "react";

import type { ConfigResourceDetail } from "@/lib/hooks/use-config";
import { getFieldsForCard, type SettingsFieldSpec } from "@/lib/settings/catalog";
import {
  SETTINGS_FIELD_COPY,
  SETTINGS_TEXT_COPY,
  splitCopyLines,
} from "@/lib/settings/copy";
import styles from "@/components/config/settings.module.css";

type ReadCardProps = {
  readonly detail: ConfigResourceDetail;
};

export function BotInfoReadCard({ detail }: ReadCardProps) {
  return (
    <ReadOnlyGenericCard
      cardId="bot-info"
      title={SETTINGS_TEXT_COPY["card.bot-info.title"]}
      description={SETTINGS_TEXT_COPY["card.bot-info.description"]}
      detail={detail}
    />
  );
}

export function FavorabilityReadCard({ detail }: ReadCardProps) {
  return (
    <ReadOnlyGenericCard
      cardId="favorability"
      title={SETTINGS_TEXT_COPY["card.favorability.title"]}
      description={SETTINGS_TEXT_COPY["card.favorability.description"]}
      detail={detail}
    />
  );
}

function ReadOnlyGenericCard({
  cardId,
  title,
  description,
  detail,
}: {
  cardId: string;
  title: string;
  description: string;
  detail: ConfigResourceDetail;
}) {
  const fields = getFieldsForCard(cardId);

  return (
    <article
      className={styles.card}
      data-card-id={cardId}
      data-card-availability="read-only"
    >
      <div className={styles.cardHead}>
        <h3 className={styles.cardTitle}>{title}</h3>
      </div>
      <p className={styles.cardDescription}>
        <CopyText text={description} />
      </p>
      <div className={styles.fields}>
        {fields.map((field) => (
          <ReadOnlyFieldRow
            key={field.key}
            field={field}
            value={field.fieldName ? detail.values[field.fieldName] : undefined}
          />
        ))}
      </div>
    </article>
  );
}

function ReadOnlyFieldRow({
  field,
  value,
}: {
  field: SettingsFieldSpec;
  value: unknown;
}) {
  const copy = SETTINGS_FIELD_COPY[field.key];
  const controlId = `field-${field.key.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  const helpId = `${controlId}-help`;
  const hasDescription = copy.description.length > 0;

  if (field.kind === "toggle") {
    const checked = typeof value === "boolean" ? value : false;
    return (
      <div
        className={`${styles.field} ${styles.fieldToggle}`}
        data-field-key={field.key}
        data-field-kind={field.kind}
      >
        <div className={styles.fieldText}>
          <label className={styles.fieldLabel} htmlFor={controlId}>
            {copy.label}
          </label>
          {hasDescription ? (
            <p className={styles.fieldHelp} id={helpId}>
              <CopyText text={copy.description} />
            </p>
          ) : null}
        </div>
        <div className={styles.control}>
          <button
            id={controlId}
            type="button"
            className={styles.switch}
            role="switch"
            aria-checked={checked}
            aria-label={copy.label}
            aria-describedby={hasDescription ? helpId : undefined}
            disabled
          />
        </div>
      </div>
    );
  }

  if (field.kind === "number") {
    const numValue = typeof value === "number" && Number.isFinite(value) ? String(value) : "";
    return (
      <div
        className={`${styles.field}${field.wide ? ` ${styles.fieldWide}` : ""}`}
        data-field-key={field.key}
        data-field-kind={field.kind}
      >
        <div className={styles.fieldText}>
          <label className={styles.fieldLabel} htmlFor={controlId}>
            {copy.label}
          </label>
          {hasDescription ? (
            <p className={styles.fieldHelp} id={helpId}>
              <CopyText text={copy.description} />
            </p>
          ) : null}
        </div>
        <div className={styles.control}>
          <input
            id={controlId}
            type="number"
            className={styles.numberInput}
            value={numValue}
            readOnly
            aria-describedby={hasDescription ? helpId : undefined}
          />
        </div>
      </div>
    );
  }

  const textValue = typeof value === "string" ? value : "";
  return (
    <div
      className={`${styles.field}${field.wide ? ` ${styles.fieldWide}` : ""}`}
      data-field-key={field.key}
      data-field-kind={field.kind}
    >
      <div className={styles.fieldText}>
        <label className={styles.fieldLabel} htmlFor={controlId}>
          {copy.label}
        </label>
        {hasDescription ? (
          <p className={styles.fieldHelp} id={helpId}>
            <CopyText text={copy.description} />
          </p>
        ) : null}
      </div>
      <div className={styles.control}>
        <input
          id={controlId}
          type="text"
          className={styles.textInput}
          value={textValue}
          readOnly
          aria-describedby={hasDescription ? helpId : undefined}
        />
      </div>
    </div>
  );
}

export function CopyText({ text }: { text: string }) {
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
