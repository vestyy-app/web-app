import StoreSettings from "@/components/pro/StoreSettings"

export default async function StoreSettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const [{ slug }, { tab }] = await Promise.all([params, searchParams])
  return <StoreSettings key={slug} slug={slug} defaultTab={tab} />
}
