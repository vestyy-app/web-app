"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import Modal from "@/components/shared/Modal"
import { ArrowIcon } from "@/components/shared/Icons"

export default function ListingGallery({
  photos,
  legacyPhotos,
  title,
}: {
  photos: string[]
  legacyPhotos: string[]
  title: string
}) {
  const t = useTranslations("listingDetail")
  const [interactive, setInteractive] = useState(false)
  const [active, setActive] = useState<number | null>(null)
  const [failed, setFailed] = useState<string[]>([])
  const touchStart = useRef<{
    x: number
    y: number
  } | null>(null)
  const visible = photos.slice(0, 5)
  const count = visible.length
  const columns = count > 1 ? "grid-cols-4" : "grid-cols-1"

  useEffect(() => {
    setInteractive(true)
  }, [])

  function tileLayout(index: number) {
    if (count <= 1) return ""
    if (count === 2) return "col-span-2"
    if (index === 0) return "col-span-2 row-span-2"
    if (count === 3 || (count === 4 && index === 3)) return "col-span-2"
    return ""
  }

  const aspect =
    count === 2 ? "aspect-[8/5]" : count > 2 ? "aspect-square" : "aspect-[4/5]"

  useEffect(() => {
    if (active === null) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
      event.preventDefault()
      const rtl = document.documentElement.dir === "rtl"
      const direction = (event.key === "ArrowRight" ? 1 : -1) * (rtl ? -1 : 1)
      setActive((current) =>
        current === null
          ? null
          : (current + direction + photos.length) % photos.length,
      )
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [active, photos.length])

  function image(index: number, className: string) {
    const photo = photos[index]
    const source = failed.includes(photo) ? legacyPhotos[index] : photo
    const available = source && !failed.includes(source)
    return (
      <img
        src={available ? source : "/listing-image-unavailable.png"}
        alt={available ? title : ""}
        loading={index === 0 || active === index ? "eager" : "lazy"}
        className={className}
        onError={
          available
            ? () => setFailed((current) => [...new Set([...current, source])])
            : undefined
        }
      />
    )
  }

  function navigate(direction: number) {
    setActive((current) =>
      current === null
        ? null
        : (current + direction + photos.length) % photos.length,
    )
  }

  return (
    <>
      <div className="min-w-0 self-start overflow-hidden border border-black/10 bg-white">
        <div
          className={`grid gap-1 bg-[#e9ecf0] ${aspect} ${columns} ${
            count > 2 ? "grid-rows-2" : "grid-rows-1"
          }`}
        >
          {count === 0 ? (
            <img
              src="/listing-image-unavailable.png"
              alt=""
              className="size-full object-contain"
            />
          ) : (
            visible.map((photo, index) => (
              <button
                key={`${index}-${photo}`}
                type="button"
                aria-label={t("openPhoto", {
                  current: index + 1,
                  total: photos.length,
                })}
                aria-haspopup="dialog"
                disabled={!interactive}
                onClick={() => setActive(index)}
                className={`group relative min-h-0 min-w-0 cursor-zoom-in overflow-hidden focus-visible:z-10 focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-accent ${tileLayout(
                  index,
                )}`}
              >
                {image(
                  index,
                  "size-full object-cover transition duration-300 group-hover:scale-105 motion-reduce:transition-none",
                )}
                {index === 4 && photos.length > 5 && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/60 p-2 text-center font-bold text-white"
                  >
                    <span className="text-2xl">+{photos.length - 5}</span>
                    <span className="text-xs sm:text-sm">
                      {t("viewMorePhotos")}
                    </span>
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
      {active !== null && (
        <Modal title={title} size="full" onClose={() => setActive(null)}>
          <div className="flex h-full flex-col gap-3">
            <div
              className="relative flex min-h-0 flex-1 items-center justify-center"
              onClick={(event) => {
                if (event.target === event.currentTarget) setActive(null)
              }}
              onTouchStart={(event) => {
                const touch = event.touches[0]
                touchStart.current =
                  event.touches.length === 1
                    ? { x: touch.clientX, y: touch.clientY }
                    : null
              }}
              onTouchCancel={() => {
                touchStart.current = null
              }}
              onTouchEnd={(event) => {
                const start = touchStart.current
                touchStart.current = null
                if (!start) return
                const touch = event.changedTouches[0]
                const dx = touch.clientX - start.x
                if (
                  Math.abs(dx) > 50 &&
                  Math.abs(dx) > Math.abs(touch.clientY - start.y)
                ) {
                  const rtl =
                    event.currentTarget
                      .closest("[dir]")
                      ?.getAttribute("dir") === "rtl"
                  navigate((dx < 0 ? 1 : -1) * (rtl ? -1 : 1))
                }
              }}
            >
              {image(active, "max-h-full max-w-full object-contain")}
              {photos.length > 1 &&
                [-1, 1].map((direction) => (
                  <button
                    key={direction}
                    type="button"
                    aria-label={t(
                      direction === -1 ? "previousPhoto" : "nextPhoto",
                    )}
                    onClick={() => navigate(direction)}
                    className={`absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white hover:bg-black/90 focus-visible:outline-white ${
                      direction === -1 ? "start-0" : "end-0"
                    }`}
                  >
                    <ArrowIcon
                      aria-hidden="true"
                      className={`size-5 ${
                        direction === -1
                          ? "rotate-180 rtl:rotate-0"
                          : "rtl:rotate-180"
                      }`}
                    />
                  </button>
                ))}
            </div>
            <p
              aria-live="polite"
              aria-atomic="true"
              className="text-center text-sm"
            >
              {t("photoPosition", {
                current: active + 1,
                total: photos.length,
              })}
            </p>
            {photos.length > 1 && (
              <div className="flex shrink-0 gap-2 overflow-x-auto p-1">
                {photos.map((photo, index) => (
                  <button
                    key={`${index}-${photo}`}
                    type="button"
                    aria-label={t("openPhoto", {
                      current: index + 1,
                      total: photos.length,
                    })}
                    aria-pressed={index === active}
                    onClick={() => setActive(index)}
                    className={`size-14 shrink-0 overflow-hidden rounded-lg border-2 sm:size-16 ${
                      index === active
                        ? "border-white"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    {image(index, "size-full object-cover")}
                  </button>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
