import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { config } from "dotenv";

const args = process.argv.slice(2);
const requested = args.shift();
const environment = requested === "prod" ? "production" : requested;

if (environment !== "sandbox" && environment !== "production") {
  console.error(
    "Uso: node scripts/run-env.mjs <sandbox|prod> [--check] <comando> [args...]",
  );
  process.exit(1);
}

const envFile = environment === "production" ? ".env.prod" : ".env.sandbox";
const exampleFile =
  environment === "production" ? ".env.prod.example" : ".env.sandbox.example";

if (!existsSync(envFile)) {
  const hasInjectedEnv =
    process.env.DATABASE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.WOMPI_PUBLIC_KEY;

  if (!hasInjectedEnv) {
    console.error(
      `No existe ${envFile}. Copia ${exampleFile} a ${envFile} y completa los valores (o inyecta las variables en el proceso).`,
    );
    process.exit(1);
  }

  console.log(
    `[env] ${environment} ← variables inyectadas (${envFile} no existe)`,
  );
} else {
  const loaded = config({ path: envFile });
  if (loaded.error) {
    console.error(`No se pudo leer ${envFile}.`, loaded.error);
    process.exit(1);
  }
  console.log(`[env] ${environment} ← ${envFile}`);
}

const isCheck = args[0] === "--check";
const command = args.filter((arg) => arg !== "--");

if (isCheck) {
  process.exit(checkEnvironment());
}

if (command.length === 0) {
  console.error(
    "Uso: node scripts/run-env.mjs <sandbox|prod> <comando> [args...]",
  );
  process.exit(1);
}

const child = spawn(command[0], command.slice(1), {
  stdio: "inherit",
  env: process.env,
  shell: process.platform === "win32",
});

child.on("error", (error) => {
  console.error(`No se pudo ejecutar ${command[0]}.`, error);
  process.exit(1);
});

child.on("exit", (code, signal) => {
  if (signal) {
    console.error(`Proceso terminado por ${signal}.`);
    process.exit(1);
  }
  process.exit(code ?? 1);
});

function checkEnvironment() {
  const required = [
    ["DATABASE_URL", true],
    ["NEXT_PUBLIC_SITE_URL", false],
    ["WOMPI_ENV", false],
    ["WOMPI_PUBLIC_KEY", true],
    ["WOMPI_PRIVATE_KEY", true],
    ["WOMPI_INTEGRITY_SECRET", true],
    ["WOMPI_EVENTS_SECRET", true],
    ["WHATSAPP_PHONE_NUMBER_ID", true],
    ["WHATSAPP_ACCESS_TOKEN", true],
    ["SELLER_WHATSAPP_NUMBERS", true],
    ["CRON_SECRET", true],
  ];

  const missing = [];
  const warnings = [];

  console.log(`\nVariables de ${environment} (${envFile}):`);
  for (const [name, secret] of required) {
    const value = process.env[name];
    if (!value) {
      missing.push(name);
      console.log(`  [missing] ${name}`);
      continue;
    }
    console.log(`  [ok] ${name}: ${secret ? "configurado" : value}`);
  }

  const expectedWompiEnv = environment === "sandbox" ? "sandbox" : "production";
  if (process.env.WOMPI_ENV && process.env.WOMPI_ENV !== expectedWompiEnv) {
    warnings.push(
      `WOMPI_ENV es "${process.env.WOMPI_ENV}" pero el entorno es "${environment}".`,
    );
  }
  if (process.env.NEXT_PUBLIC_SITE_URL?.includes("TU-DOMINIO")) {
    warnings.push("Cambia NEXT_PUBLIC_SITE_URL por el dominio real.");
  }
  if (
    process.env.DATABASE_URL?.includes("user:password") ||
    process.env.DATABASE_URL?.includes("@host:")
  ) {
    warnings.push("Cambia DATABASE_URL por la cadena de conexión real.");
  }
  if (
    environment === "sandbox" &&
    process.env.NEXT_PUBLIC_SITE_URL?.includes("://") &&
    !process.env.NEXT_PUBLIC_SITE_URL.includes("localhost")
  ) {
    warnings.push(
      "En sandbox se recomienda NEXT_PUBLIC_SITE_URL=http://localhost:3000.",
    );
  }

  for (const warning of warnings) {
    console.log(`  [warn] ${warning}`);
  }

  if (missing.length > 0) {
    console.log(`\nFaltan ${missing.length} variables obligatorias.`);
    return 1;
  }

  console.log("\nEntorno listo.");
  return 0;
}
