import { PrismaClient } from "../generated/prisma/client";

// In Netlify's functions the bundled client cannot work out its own folder, so
// tell Prisma where next.config.ts placed the Linux query engine.
if (process.env.AWS_LAMBDA_FUNCTION_NAME) {
  process.env.PRISMA_QUERY_ENGINE_LIBRARY ??= `${process.cwd()}/src/generated/prisma/libquery_engine-rhel-openssl-3.0.x.so.node`;
}

/**
 * MongoDB has no date-only column type. These fields hold calendar days, so any
 * Date written to or compared against them is normalised to midnight UTC. That
 * keeps equality lookups and unique (user, day) keys working.
 */
const dateOnlyFields = new Set([
  "effectiveDate",
  "logDate",
  "workoutDate",
  "startDate",
  "endDate",
  "projectedEndDate",
  "actualEndDate",
  "contractStartDate",
  "contractEndDate",
  "assignedDate",
  "dueDate",
]);

function toUtcDay(value: Date) {
  if (Number.isNaN(value.getTime())) return value;
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
}

function normaliseDates(value: unknown, dateOnly = false): unknown {
  if (value instanceof Date) return dateOnly ? toUtcDay(value) : value;
  if (Array.isArray(value)) return value.map((item) => normaliseDates(item, dateOnly));
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, normaliseDates(child, dateOnly || dateOnlyFields.has(key))]),
    );
  }
  return value;
}

export function createPrismaClient() {
  return new PrismaClient().$extends({
    query: {
      $allModels: {
        $allOperations({ args, query }) {
          return query(normaliseDates(args) as typeof args);
        },
      },
    },
  });
}
