import type { Category } from "@/lib/api/schemas"

const localImages: Record<string, string> = {
  femme: "/categories/women.webp",
  women: "/categories/women.webp",
  homme: "/categories/men.webp",
  men: "/categories/men.webp",
  enfant: "/categories/kids.webp",
  enfants: "/categories/kids.webp",
  kids: "/categories/kids.webp",
  children: "/categories/kids.webp",
  maison: "/categories/house.webp",
  home: "/categories/house.webp",
  house: "/categories/house.webp",
  accessoires: "/categories/accessories.webp",
  accessories: "/categories/accessories.webp",
}

export function getCategoryImage(
  category?: Category | null,
  rootCategory?: Category | null,
): string | null {
  return (
    (category && localImages[category.code]) ||
    (rootCategory && localImages[rootCategory.code]) ||
    category?.image ||
    rootCategory?.image ||
    null
  )
}
