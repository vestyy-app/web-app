import ProUpgrade from "@/components/pro/ProUpgrade"
import { getProUpgradeReturnPath } from "@/lib/pro-upgrade"

export default async function ProUpgradePage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>
}) {
  const { returnTo } = await searchParams
  return <ProUpgrade returnTo={getProUpgradeReturnPath(returnTo)} />
}
