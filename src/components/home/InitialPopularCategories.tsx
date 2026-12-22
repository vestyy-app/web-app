import PopularCategories from "./PopularCategories"
import { getCategoriesAction } from "@/lib/actions/profile"

export default async function InitialPopularCategories() {
  const result = await getCategoriesAction()
  return (
    <PopularCategories initialCategories={result.success ? result.data : []} />
  )
}
