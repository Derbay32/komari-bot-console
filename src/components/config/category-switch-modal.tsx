"use client";

import { useMemo } from "react";
import { Button, Modal } from "antd";

import { observeCallback } from "@/lib/async";
import { SETTINGS_TEXT_COPY } from "@/lib/settings/copy";

export type CategorySwitchModalProps = {
  readonly open: boolean;
  readonly isSaving: boolean;
  readonly title?: string;
  readonly description?: string;
  readonly onCancel: () => void;
  readonly onDiscardAndSwitch: () => void;
  readonly onSaveAndSwitch: () => Promise<void>;
};

/** Confirmation dialog shown when switching categories with unsaved drafts. */
export function CategorySwitchModal({
  open,
  isSaving,
  title = SETTINGS_TEXT_COPY.G12,
  description = SETTINGS_TEXT_COPY.G13,
  onCancel,
  onDiscardAndSwitch,
  onSaveAndSwitch,
}: CategorySwitchModalProps) {
  const handleSaveClick = useMemo(
    () => observeCallback(onSaveAndSwitch),
    [onSaveAndSwitch],
  );

  return (
    <Modal
      open={open}
      title={title}
      onCancel={isSaving ? undefined : onCancel}
      closable={!isSaving}
      mask={{ closable: !isSaving }}
      keyboard={!isSaving}
      destroyOnHidden
      footer={[
        <Button key="cancel" disabled={isSaving} onClick={onCancel}>
          {SETTINGS_TEXT_COPY.G14}
        </Button>,
        <Button
          key="discard"
          danger
          disabled={isSaving}
          onClick={onDiscardAndSwitch}
        >
          {SETTINGS_TEXT_COPY.G15}
        </Button>,
        <Button
          key="save"
          type="primary"
          loading={isSaving}
          onClick={handleSaveClick}
        >
          {SETTINGS_TEXT_COPY.G16}
        </Button>,
      ]}
    >
      <p>{description}</p>
    </Modal>
  );
}
