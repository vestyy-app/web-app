import Link from "next/link"
import { SearchIcon } from "@/components/shared/Icons"
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/components/ui/empty"

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Empty className="max-w-lg">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchIcon />
          </EmptyMedia>
          <EmptyTitle>
            <h1 className="text-6xl font-black tracking-tight">404</h1>
            <h2 className="mt-2 text-2xl font-bold">Page introuvable</h2>
          </EmptyTitle>
          <EmptyDescription>
            La page que vous recherchez n'existe pas ou a été déplacée.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link
            href="/"
            className="inline-block rounded-full bg-accent px-6 py-3 font-bold text-white transition hover:opacity-90"
          >
            Retour à l'accueil
          </Link>
        </EmptyContent>
      </Empty>
    </div>
  )
}
