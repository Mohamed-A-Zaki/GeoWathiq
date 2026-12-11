/**
 * Query-key roots shared across features. A feature owns its own key factory,
 * but a mutation in one feature may need to invalidate another feature's data;
 * keeping the shared root here fixes that contract in one place (ARCH-030,
 * ARCH-032).
 */
export const dashboardKeys = {
  all: ['dashboard'] as const,
}
