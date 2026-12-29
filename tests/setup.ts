if (process.env.NODE_ENV !== "test") {
  throw new Error("Integration tests must run with NODE_ENV=test");
}

const databaseUrl = process.env.DATABASE_URL ?? "";
if (!databaseUrl) {
  throw new Error(
    `Refusing to run destructive integration tests against non-test database: ${databaseUrl}`,
  );
}

const parsedUrl = new URL(databaseUrl);
const databaseName = decodeURIComponent(parsedUrl.pathname.replace(/^\//, ""));

if (process.env.NODE_ENV !== "test" || databaseName !== "EventTicket_Test") {
  throw new Error(
    "Integration tests must use the dedicated EventTicket_Test database",
  );
}
