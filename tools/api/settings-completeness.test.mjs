import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { loadTypeScriptModule } from "./typescript-modules.mjs";

const worktreeRoot = process.cwd();
const reactUrl = new URL("../../node_modules/react/index.js", import.meta.url)
  .href;
const jsxRuntimeUrl = new URL(
  "../../node_modules/react/jsx-runtime.js",
  import.meta.url,
).href;

function toDataUrl(source) {
  return `data:text/javascript;base64,${Buffer.from(source, "utf8").toString("base64")}`;
}

const cssStubUrl = toDataUrl(
  "export default new Proxy({}, { get: (_target, prop) => String(prop) });",
);
const antdStubUrl = toDataUrl(`
  export const App = {
    useApp() {
      return {
        message: {
          success: () => Promise.resolve(),
          error: () => Promise.resolve(),
        },
      };
    },
  };
`);
const queryStubUrl = new URL("./react-query-stub.mjs", import.meta.url).href;

const copyUrl = loadTypeScriptModule("src/lib/settings/copy.ts");
const catalogUrl = loadTypeScriptModule("src/lib/settings/catalog.ts", {
  "./copy": copyUrl,
  "@/lib/settings/copy": copyUrl,
});
const auditUrl = loadTypeScriptModule("src/lib/http/audit.ts");
const clientUrl = toDataUrl(`
  export class ApiError extends Error {
    constructor(status, payload, message) {
      super(message || "");
      this.status = status;
      this.payload = payload;
    }
  }
  export async function apiFetch() { return {}; }
  export async function apiFetchWithMeta() { return { data: {}, headers: new Headers(), status: 200 }; }
  export function isSessionExpiredError() { return false; }
  export function isRevisionConflictError() { return false; }
  export function isUnknownOutcomeError() { return false; }
  export function formatStrongEtag(rev) { return \`"\${rev}"\`; }
`);
const asyncUrl = loadTypeScriptModule("src/lib/async.ts");
const constraintsUrl = loadTypeScriptModule("src/lib/settings/constraints.ts", {
  "@/lib/settings/catalog": catalogUrl,
});

const useConfigStubUrl = toDataUrl(`
  export function useConfigResources() { return { isPending: false, isError: false, data: [] }; }
  export function useConfigResourceDetails() { return []; }
  export function patchConfigField() { return Promise.resolve({}); }
  export function useUpdateConfigField() { return { mutateAsync: patchConfigField, isPending: false }; }
`);

const hookStubUrl = (exportsList) =>
  toDataUrl(
    exportsList
      .map((name) => `export function ${name}() { return {}; }`)
      .join("\n"),
  );

const useGroupAdmissionUrl = loadTypeScriptModule(
  "src/lib/hooks/use-group-admission.ts",
  {
    "@tanstack/react-query": queryStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/http/audit": auditUrl,
    "@/lib/http/client": clientUrl,
    "@/lib/settings/copy": copyUrl,
  },
);
const useAccountPasswordUrl = loadTypeScriptModule(
  "src/lib/hooks/use-account-password.ts",
  {
    "@tanstack/react-query": queryStubUrl,
    "@/lib/http/client": clientUrl,
    "@/lib/settings/copy": copyUrl,
  },
);
const useAgentProvidersUrl = loadTypeScriptModule(
  "src/lib/hooks/use-agent-providers.ts",
  {
    "@tanstack/react-query": queryStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/http/audit": auditUrl,
    "@/lib/http/client": clientUrl,
  },
);
const useAgentBindingsUrl = loadTypeScriptModule(
  "src/lib/hooks/use-agent-bindings.ts",
  {
    "@tanstack/react-query": queryStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/http/audit": auditUrl,
    "@/lib/http/client": clientUrl,
  },
);

const saveCoordinatorUrl = loadTypeScriptModule(
  "src/lib/settings/save-coordinator.ts",
  {
    "@/lib/hooks/use-config": useConfigStubUrl,
    "@/lib/http/client": clientUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/lib/settings/constraints": constraintsUrl,
    "@/lib/settings/copy": copyUrl,
  },
);
const cardRegistryUrl = loadTypeScriptModule(
  "src/components/config/card-registry.tsx",
  {},
);
const readCardsUrl = loadTypeScriptModule(
  "src/components/config/cards/bot-basics-read-cards.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/lib/settings/copy": copyUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const fieldStatusBadgesUrl = loadTypeScriptModule(
  "src/components/config/controls/field-status-badges.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/lib/settings/copy": copyUrl,
    "@/lib/settings/save-coordinator": saveCoordinatorUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const colorFieldControlUrl = loadTypeScriptModule(
  "src/components/config/controls/color-field-control.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const rewriteRulesControlUrl = loadTypeScriptModule(
  "src/components/config/controls/rewrite-rules-control.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/lib/settings/copy": copyUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const secretFieldControlUrl = loadTypeScriptModule(
  "src/components/config/controls/secret-field-control.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/lib/hooks/use-config": useConfigStubUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/lib/settings/copy": copyUrl,
    "@/lib/settings/save-coordinator": saveCoordinatorUrl,
    "@/components/config/cards/bot-basics-read-cards": readCardsUrl,
    "@/components/config/controls/field-status-badges": fieldStatusBadgesUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const stringListControlUrl = loadTypeScriptModule(
  "src/components/config/controls/string-list-control.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/lib/settings/copy": copyUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const segmentedControlUrl = loadTypeScriptModule(
  "src/components/config/controls/segmented-control.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const genericCardUrl = loadTypeScriptModule(
  "src/components/config/generic-settings-card.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    antd: antdStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/hooks/use-config": useConfigStubUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/lib/settings/constraints": constraintsUrl,
    "@/lib/settings/copy": copyUrl,
    "@/lib/settings/save-coordinator": saveCoordinatorUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/controls/color-field-control": colorFieldControlUrl,
    "@/components/config/controls/field-status-badges": fieldStatusBadgesUrl,
    "@/components/config/controls/rewrite-rules-control":
      rewriteRulesControlUrl,
    "@/components/config/controls/secret-field-control": secretFieldControlUrl,
    "@/components/config/controls/string-list-control": stringListControlUrl,
    "@/components/config/cards/bot-basics-read-cards": readCardsUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);

const botBasicsCardsUrl = loadTypeScriptModule(
  "src/components/config/cards/bot-basics-cards.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
  },
);
const accountSecurityCardUrl = loadTypeScriptModule(
  "src/components/config/cards/account-security-card.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    antd: antdStubUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/settings.module.css": cssStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/hooks/use-account-password": useAccountPasswordUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/lib/settings/copy": copyUrl,
  },
);
const groupAdmissionCardUrl = loadTypeScriptModule(
  "src/components/config/cards/group-admission-card.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    antd: antdStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/hooks/use-group-admission": useGroupAdmissionUrl,
    "@/lib/settings/copy": copyUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/controls/segmented-control": segmentedControlUrl,
    "@/components/config/controls/string-list-control": stringListControlUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const agentProviderCardUrl = loadTypeScriptModule(
  "src/components/config/cards/agent-provider-card.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    antd: antdStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/http/client": clientUrl,
    "@/lib/hooks/use-agent-providers": useAgentProvidersUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/cards/bot-basics-read-cards": readCardsUrl,
    "@/lib/settings/copy": copyUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const agentBindingsCardUrl = loadTypeScriptModule(
  "src/components/config/cards/agent-bindings-card.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    antd: antdStubUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/settings.module.css": cssStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/hooks/use-agent-bindings": useAgentBindingsUrl,
    "@/lib/http/client": clientUrl,
    "@/lib/settings/copy": copyUrl,
  },
);
const webSearchCardUrl = loadTypeScriptModule(
  "src/components/config/cards/web-search-card.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    antd: antdStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/hooks/use-config": useConfigStubUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/lib/settings/constraints": constraintsUrl,
    "@/lib/settings/copy": copyUrl,
    "@/lib/settings/save-coordinator": saveCoordinatorUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/cards/bot-basics-read-cards": readCardsUrl,
    "@/components/config/controls/field-status-badges": fieldStatusBadgesUrl,
    "@/components/config/controls/secret-field-control": secretFieldControlUrl,
    "@/components/config/controls/segmented-control": segmentedControlUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const sentryLogsCardUrl = loadTypeScriptModule(
  "src/components/config/cards/sentry-logs-card.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    antd: antdStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/hooks/use-config": useConfigStubUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/lib/settings/constraints": constraintsUrl,
    "@/lib/settings/copy": copyUrl,
    "@/lib/settings/save-coordinator": saveCoordinatorUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/cards/bot-basics-read-cards": readCardsUrl,
    "@/components/config/controls/field-status-badges": fieldStatusBadgesUrl,
    "@/components/config/controls/segmented-control": segmentedControlUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);

const chatAndDecisionUrl = loadTypeScriptModule(
  "src/lib/settings/sections/chat-and-decision.ts",
  {
    react: reactUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
    "@/lib/settings/constraints": constraintsUrl,
  },
);
const diagnosticsUrl = loadTypeScriptModule(
  "src/lib/settings/sections/diagnostics.ts",
  {
    react: reactUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/cards/sentry-logs-card": sentryLogsCardUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
    "@/lib/settings/constraints": constraintsUrl,
  },
);
const entertainmentUrl = loadTypeScriptModule(
  "src/lib/settings/sections/entertainment.ts",
  {
    react: reactUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/lib/settings/constraints": constraintsUrl,
    "@/lib/settings/save-coordinator": saveCoordinatorUrl,
  },
);
const knowledgeAndHelpUrl = loadTypeScriptModule(
  "src/lib/settings/sections/knowledge-and-help.ts",
  {
    react: reactUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
    "@/lib/settings/constraints": constraintsUrl,
    "@/lib/settings/save-coordinator": saveCoordinatorUrl,
  },
);
const modelAndMemoryUrl = loadTypeScriptModule(
  "src/lib/settings/sections/model-and-memory.ts",
  {
    react: reactUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
    "@/lib/settings/constraints": constraintsUrl,
  },
);
const summaryUrl = loadTypeScriptModule("src/lib/settings/sections/summary.ts", {
  react: reactUrl,
  "@/components/config/card-registry": cardRegistryUrl,
  "@/components/config/generic-settings-card": genericCardUrl,
  "@/lib/settings/constraints": constraintsUrl,
  "@/lib/settings/save-coordinator": saveCoordinatorUrl,
});
const webSearchSectionUrl = loadTypeScriptModule(
  "src/lib/settings/sections/web-search.ts",
  {
    react: reactUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/cards/web-search-card": webSearchCardUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
    "@/lib/settings/constraints": constraintsUrl,
  },
);

const registerAllUrl = loadTypeScriptModule(
  "src/components/config/cards/register-all.ts",
  {
    "@/components/config/cards/account-security-card": accountSecurityCardUrl,
    "@/components/config/cards/agent-bindings-card": agentBindingsCardUrl,
    "@/components/config/cards/agent-provider-card": agentProviderCardUrl,
    "@/components/config/cards/bot-basics-cards": botBasicsCardsUrl,
    "@/components/config/cards/group-admission-card": groupAdmissionCardUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/lib/settings/sections/chat-and-decision": chatAndDecisionUrl,
    "@/lib/settings/sections/diagnostics": diagnosticsUrl,
    "@/lib/settings/sections/entertainment": entertainmentUrl,
    "@/lib/settings/sections/knowledge-and-help": knowledgeAndHelpUrl,
    "@/lib/settings/sections/model-and-memory": modelAndMemoryUrl,
    "@/lib/settings/sections/summary": summaryUrl,
    "@/lib/settings/sections/web-search": webSearchSectionUrl,
  },
);

void hookStubUrl;

const copyMod = await import(copyUrl);
const catalogMod = await import(catalogUrl);
const registryMod = await import(cardRegistryUrl);
const registerAllMod = await import(registerAllUrl);

function collectSourceFiles(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
    } else if (
      entry.name.endsWith(".ts") ||
      entry.name.endsWith(".tsx")
    ) {
      files.push(fullPath);
    }
  }
  return files;
}

describe("KBC-27 settings completeness & contract audit", () => {
  it("registers all 42 catalog cards across all 10 categories in exact order", () => {
    registryMod.setCardRegistryInitializer(() => {
      registerAllMod.registerAllImplementedCards(registryMod.registerSettingsCard);
    });
    registryMod.ensureAllCardsRegistered();

    assert.deepEqual(
      catalogMod.SETTINGS_CATEGORIES.map((category) => category.id),
      ["C01", "C02", "C03", "C10", "C04", "C05", "C06", "C07", "C08", "C09"],
    );
    assert.equal(catalogMod.SETTINGS_CARDS.length, 42);

    const missingCards = catalogMod.SETTINGS_CARDS.filter(
      (card) => typeof registryMod.getRegisteredSettingsCard(card.id) !== "function",
    ).map((card) => card.id);
    assert.deepEqual(missingCards, []);
  });

  it("preserves all 439 copy records, 211 field specs, 5 example placeholders, and 7 backend secret fields", () => {
    const textKeys = Object.keys(copyMod.SETTINGS_TEXT_COPY);
    const fieldKeys = Object.keys(copyMod.SETTINGS_FIELD_COPY);
    assert.equal(textKeys.length, 228);
    assert.equal(fieldKeys.length, 211);
    assert.equal(textKeys.length + fieldKeys.length, 439);
    assert.equal(catalogMod.SETTINGS_FIELD_SPECS.length, 211);

    const placeholderKeys = textKeys.filter((key) =>
      key.startsWith("placeholder."),
    );
    assert.equal(placeholderKeys.length, 5);

    const passwordSpecs = catalogMod.SETTINGS_FIELD_SPECS.filter(
      (spec) => spec.kind === "password",
    );
    const backendSecretSpecs = passwordSpecs.filter(
      (spec) => spec.source !== "console",
    );
    assert.equal(passwordSpecs.length, 10);
    assert.equal(backendSecretSpecs.length, 7);

    const copyDocPath = path.join(
      worktreeRoot,
      "docs/acceptance/settings-ui-copy-production.md",
    );
    if (existsSync(copyDocPath)) {
      const actualSha = createHash("sha256")
        .update(readFileSync(copyDocPath))
        .digest("hex");
      assert.equal(copyMod.COPY_SOURCE_SHA256, actualSha);
    }
  });

  it("removes all v1 management config calls and reload endpoint references from src/", () => {
    const srcFiles = collectSourceFiles(path.join(worktreeRoot, "src"));
    for (const filePath of srcFiles) {
      const content = readFileSync(filePath, "utf8");
      const rel = path.relative(worktreeRoot, filePath);
      assert.equal(
        content.includes("/api/komari-management/config") ||
          content.includes("/komari-management/v1"),
        false,
        `Unexpected v1 config path in ${rel}`,
      );
      assert.equal(
        content.includes("useReloadConfig") ||
          content.includes("/config/reload"),
        false,
        `Unexpected config reload usage in ${rel}`,
      );
    }
  });
});
