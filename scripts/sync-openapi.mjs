import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { spawn } from "node:child_process";
import { parseEnv } from "node:util";

const rootDir = process.cwd();
const repoRootDir = resolve(import.meta.dirname, "..");
const schemaOutputPath = join(rootDir, "openapi", "komari-management.json");
const typesOutputPath = join(rootDir, "src", "types", "komari-api.d.ts");

class HttpStatusError extends Error {
  constructor(status, url, detail = "") {
    const suffix = detail ? `（${detail}）` : "";
    super(`拉取 OpenAPI 失败，状态码 ${status}，地址：${url}${suffix}`);
    this.name = "HttpStatusError";
    this.status = status;
  }
}

async function main() {
  const fileEnv = await readEnvFiles(rootDir);
  const secret = await readLocalSecret();
  const envOpenapiUrl = readEnvValue(fileEnv, "KOMARI_OPENAPI_URL");
  const envApiOrigin = readEnvValue(fileEnv, "KOMARI_API_ORIGIN");
  const swaggerUrl = secret?.swagger_url?.trim() ?? "";
  const token =
    readEnvValue(fileEnv, "KOMARI_API_BEARER_TOKEN") ||
    secret?.secret?.trim() ||
    "";
  const openapiUrl =
    envOpenapiUrl ||
    deriveOpenapiUrl(swaggerUrl) ||
    deriveOpenapiUrlFromOrigin(envApiOrigin);

  if (!openapiUrl) {
    throw new Error(
      "无法确定 OpenAPI 地址，请在环境变量或 .env 中配置 KOMARI_OPENAPI_URL。",
    );
  }

  const schemaText = await downloadOpenapiSchema(openapiUrl, token);
  validateOpenapiSchema(schemaText, openapiUrl);

  await mkdir(dirname(schemaOutputPath), { recursive: true });
  await mkdir(dirname(typesOutputPath), { recursive: true });
  await writeFile(schemaOutputPath, schemaText, "utf8");
  await runOpenapiTypescript(schemaOutputPath, typesOutputPath);
  console.log(`OpenAPI 已同步到 ${schemaOutputPath}`);
  console.log(`类型声明已生成到 ${typesOutputPath}`);
}

async function readEnvFiles(dir) {
  const merged = {};
  for (const filename of [".env", ".env.local"]) {
    const parsed = await readOptionalEnvFile(join(dir, filename));
    Object.assign(merged, parsed);
  }
  return merged;
}

async function readOptionalEnvFile(filePath) {
  try {
    const raw = await readFile(filePath, "utf8");
    return parseEnv(raw);
  } catch (error) {
    if (isFileNotFound(error)) {
      return {};
    }
    throw error;
  }
}

function readEnvValue(fileEnv, key) {
  const fromProcess = process.env[key]?.trim();
  if (fromProcess) {
    return fromProcess;
  }
  const fromFile = fileEnv[key]?.trim();
  return fromFile || "";
}

async function readLocalSecret() {
  try {
    const raw = await readFile(join(rootDir, "secret.json"), "utf8");
    return JSON.parse(raw);
  } catch (error) {
    if (isFileNotFound(error)) {
      return null;
    }

    throw error;
  }
}

function isFileNotFound(error) {
  return (
    Boolean(error) &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

function deriveOpenapiUrl(swaggerUrl) {
  if (!swaggerUrl) {
    return "";
  }

  const url = new URL(swaggerUrl);
  url.hash = "";
  url.pathname = url.pathname.replace(/\/docs\/?$/, "/openapi.json");
  return url.toString();
}

function deriveOpenapiUrlFromOrigin(apiOrigin) {
  if (!apiOrigin) {
    return "";
  }

  return new URL("/api/openapi.json", apiOrigin).toString();
}

async function downloadOpenapiSchema(openapiUrl, token) {
  try {
    const response = await fetch(openapiUrl, {
      headers: token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : undefined,
    });

    const text = await response.text();
    if (!response.ok) {
      throw new HttpStatusError(response.status, openapiUrl, extractErrorDetail(text));
    }

    return text;
  } catch (error) {
    if (error instanceof HttpStatusError) {
      throw error;
    }
    return await downloadWithCurl(openapiUrl, token, error);
  }
}

function extractErrorDetail(text) {
  const trimmed = text.trim();
  if (!trimmed) {
    return "";
  }
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === "object" && typeof parsed.detail === "string") {
      return parsed.detail.trim();
    }
  } catch {
    // Fall back to plain-text preview below.
  }
  return trimmed.slice(0, 120);
}

function validateOpenapiSchema(schemaText, openapiUrl) {
  let parsed;
  try {
    parsed = JSON.parse(schemaText);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "JSON 解析失败";
    throw new Error(
      `地址 ${openapiUrl} 返回的不是合法的 OpenAPI 3.x JSON 文档（${reason}）`,
    );
  }

  const version =
    parsed && typeof parsed === "object" && typeof parsed.openapi === "string"
      ? parsed.openapi.trim()
      : "";
  if (!/^3\.\d+/.test(version)) {
    const detail = extractErrorDetail(schemaText);
    const suffix = detail ? `，返回内容：${detail}` : "";
    throw new Error(
      `地址 ${openapiUrl} 返回的不是有效的 OpenAPI 3.x Schema${suffix}`,
    );
  }
}

function downloadWithCurl(openapiUrl, token, originalError) {
  return new Promise((resolvePromise, reject) => {
    const args = ["-L", "--fail", "--silent", "--show-error"];

    if (token) {
      args.push("-H", `Authorization: Bearer ${token}`);
    }

    args.push(openapiUrl);

    const child = spawn("curl", args, {
      cwd: rootDir,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("exit", (code) => {
      if (code === 0) {
        resolvePromise(stdout);
        return;
      }

      reject(
        new Error(
          [
            originalError instanceof Error ? originalError.message : "fetch 下载失败",
            stderr.trim(),
          ]
            .filter(Boolean)
            .join("；"),
        ),
      );
    });

    child.on("error", reject);
  });
}

async function resolveOpenapiTypescriptCommand() {
  const binName =
    process.platform === "win32" ? "openapi-typescript.cmd" : "openapi-typescript";
  const localBin = join(repoRootDir, "node_modules", ".bin", binName);
  try {
    await access(localBin);
    return { command: localBin, baseArgs: [] };
  } catch {
    return {
      command: process.platform === "win32" ? "pnpm.cmd" : "pnpm",
      baseArgs: ["dlx", "openapi-typescript"],
    };
  }
}

async function runOpenapiTypescript(schemaPath, outputPath) {
  const { command, baseArgs } = await resolveOpenapiTypescriptCommand();
  await new Promise((resolvePromise, reject) => {
    const child = spawn(
      command,
      [...baseArgs, schemaPath, "-o", outputPath],
      {
        cwd: rootDir,
        stdio: "inherit",
      },
    );

    child.on("exit", (code) => {
      if (code === 0) {
        resolvePromise();
        return;
      }

      reject(new Error(`openapi-typescript 执行失败，退出码 ${code ?? "未知"}`));
    });

    child.on("error", reject);
  });
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
