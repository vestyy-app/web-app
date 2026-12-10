import type { Category } from "@/lib/api/schemas"
import { categorySlug } from "@/lib/category-utils"

const localImages: Record<string, string> = {
  femme: "/categories/women.png",
  women: "/categories/women.png",
  homme: "/categories/men.png",
  men: "/categories/men.png",
  enfant: "/categories/kids.png",
  enfants: "/categories/kids.png",
  kids: "/categories/kids.png",
  children: "/categories/kids.png",
  maison: "/categories/house.png",
  home: "/categories/house.png",
  house: "/categories/house.png",
  accessoires: "/categories/accessories.png",
  accessories: "/categories/accessories.png",
}

export function getCategoryImage(
  category?: Category | null,
  rootCategory?: Category | null,
): string | null {
  return (
    (category && localImages[categorySlug(category.name)]) ||
    (rootCategory && localImages[categorySlug(rootCategory.name)]) ||
    category?.image ||
    rootCategory?.image ||
    null
  )
}
