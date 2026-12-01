import { Prisma } from '@prisma/client';

type TokenVersionClient = {
  $queryRaw<T = unknown>(
    query: TemplateStringsArray,
    ...values: unknown[]
  ): Prisma.PrismaPromise<T>;
};

/**
 * Incremento atomico de user_token_version.
 * La primera vez deja version = 1; despues suma 1 en el propio UPDATE.
 * No consulta y luego escribe: evita perder un bump concurrente.
 */
export async function incrementUserTokenVersion(
  tx: TokenVersionClient,
  userId: string,
): Promise<number> {
  const rows = await tx.$queryRaw<Array<{ version: number }>>`
    INSERT INTO user_token_version (user_id, version, updated_at)
    VALUES (${userId}::uuid, 1, now())
    ON CONFLICT (user_id) DO UPDATE
    SET version = user_token_version.version + 1,
        updated_at = now()
    RETURNING version`;
  return Number(rows[0]?.version ?? 0);
}
