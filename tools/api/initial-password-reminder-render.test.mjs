import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

import { loadTypeScriptModule, toDataUrl } from "./typescript-modules.mjs";

// Observe the portal's open prop while using React's real server hook dispatcher.
const antdStub = toDataUrl(`
  import { createElement } from ${JSON.stringify(import.meta.resolve("react"))};
  export const Alert = "div";
  export const Button = "button";
  export const Typography = { Paragraph: "p" };
  export function Modal({ open }) {
    return createElement("span", { "data-modal-open": String(open) });
  }
`);
const { InitialPasswordReminder } = await import(
  loadTypeScriptModule("src/components/auth/initial-password-reminder.tsx", {
    react: import.meta.resolve("react"),
    "react/jsx-runtime": import.meta.resolve("react/jsx-runtime"),
    antd: antdStub,
    "@/lib/async": toDataUrl("export const observeCallback = (fn) => fn;"),
    "@/lib/hooks/use-initial-password-reminder": toDataUrl(
      "export const useDismissInitialPasswordReminder = () => ({ isPending: false });",
    ),
  })
);

describe("initial password reminder server rendering", () => {
  for (const [name, isRandomInitialPassword, reminderDismissed] of [
    ["eligible reminder", true, false],
    ["persistently dismissed reminder", true, true],
    ["non-initial password", false, false],
  ]) {
    it(`keeps the portal closed during SSR for ${name}`, () => {
      const html = renderToString(
        createElement(InitialPasswordReminder, {
          isRandomInitialPassword,
          reminderDismissed,
        }),
      );
      assert.equal(html, '<span data-modal-open="false"></span>');
    });
  }
});
