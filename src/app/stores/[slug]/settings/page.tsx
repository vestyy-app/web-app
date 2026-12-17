import StoreSettings from "@/components/pro/StoreSettings"

export default async function StoreSettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return <StoreSettings key={slug} slug={slug} />
}
