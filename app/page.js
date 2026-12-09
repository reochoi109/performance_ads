import Dashboard from '../src/features/dashboard/dashboard.js';

export default async function Page({ searchParams }) {
  const { level } = await searchParams;
  return <Dashboard initialKind={level === 'adsets' || level === 'ads' ? level : 'campaigns'} />;
}
