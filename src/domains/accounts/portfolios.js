export function groupPortfolios(accounts) {
  const groups = new Map();
  for (const entry of accounts) {
    const business = entry.details?.business;
    const key = business?.id || null;
    if (!groups.has(key)) groups.set(key, { business, accounts: [] });
    groups.get(key).accounts.push(entry);
  }
  return [...groups.values()];
}
