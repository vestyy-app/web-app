import { Camera, Check, Bell } from "lucide-react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { getLatestListingsAction } from "@/lib/actions/listings"
import { getListingImageUrls } from "@/lib/listing-images"
import { useApiQuery } from "@/hooks/use-api-query"

const localPhotos = ["img_5", "img_2", "img_7", "img_4", "img_6", "img_9"].map(
  (name) => `/clothing/${name}.webp`,
)

export function useGiveawayPhotos(open: boolean) {
  const { data } = useApiQuery(() => getLatestListingsAction(0, 6), {
    loading: false,
    enabled: open,
    deps: [open],
  })
  return (
    data?.items.flatMap((item) =>
      item.coverAssetKey
        ? getListingImageUrls(
            {
              id: item.id,
              status: item.status,
              assetKeys: [item.coverAssetKey],
            },
            "mobile",
          )
        : [],
    ) ?? []
  )
}

interface PhotoProps {
  index: number
  urls: string[]
}
function Photo({ index, urls }: PhotoProps) {
  const [failed, setFailed] = useState<string>()
  const url = urls[index]
  const remote = url && failed !== url
  return (
    <Image
      fill
      alt=""
      className="object-cover"
      sizes="180px"
      unoptimized={!!remote}
      src={remote ? url : localPhotos[index]}
      onError={() => setFailed(url)}
    />
  )
}

export function PhotoStack({ urls, large = false }: PhotoStackProps) {
  return (
    <div
      aria-hidden="true"
      className={
        large
          ? "relative grid h-44 place-items-center"
          : "relative grid size-[72px] place-items-center"
      }
    >
      {[0, 1, 3].map((index, i) => (
        <div
          key={index}
          className={`absolute overflow-hidden border-white shadow-md ${
            large
              ? "h-36 w-26 rounded-2xl border-4"
              : "h-14 w-10 rounded-lg border-2"
          }`}
          style={{
            transform: `translateX(${(i - 1) * (large ? 48 : 14)}px) rotate(${(i - 1) * 15}deg)`,
          }}
        >
          <Photo index={index} urls={urls} />
        </div>
      ))}
    </div>
  )
}
interface PhotoStackProps {
  urls: string[]
  large?: boolean
}

export function GiveawayPhotos({ urls }: { urls: string[] }) {
  const t = useTranslations("home.giveaway")
  return (
    <div
      aria-hidden="true"
      className="flex h-[clamp(60px,10dvh,104px)] shrink-0 gap-2 overflow-hidden px-5 md:h-auto md:w-2/5 md:gap-3 md:p-4"
    >
      {[0, 1].map((column) => (
        <div
          key={column}
          className={`${
            column === 0 ? "contents" : "hidden"
          } md:flex md:min-w-0 md:flex-1 md:flex-col md:gap-3`}
        >
          {[0, 1, 2].map((row) => {
            const index = column * 3 + row
            return (
              <div
                key={index}
                className={`relative min-h-0 overflow-hidden rounded-2xl bg-[#ebebeb] min-w-0 flex-1 ${
                  (row + column) % 2 ? "md:grow-[1.45]" : ""
                }`}
              >
                <Photo index={index} urls={urls} />
                <span
                  dir="ltr"
                  className="absolute bottom-2 start-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-accent md:text-xs"
                >
                  {t("chance")}
                </span>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

interface StepProps {
  step: string
  urls: string[]
}
export function StepVisual({ step, urls }: StepProps) {
  return (
    <div
      aria-hidden="true"
      className="relative grid size-[72px] shrink-0 place-items-center"
    >
      {step === "publish" ? (
        <>
          <div className="relative size-16 overflow-hidden rounded-2xl">
            <Photo index={2} urls={urls} />
          </div>
          <span className="absolute end-0 bottom-0 grid size-8 place-items-center rounded-full bg-white shadow-md">
            <Camera size={18} />
          </span>
        </>
      ) : step === "chances" ? (
        <PhotoStack urls={urls} />
      ) : (
        <div className="relative grid size-16 place-items-center rounded-2xl bg-[#f6f6f6]">
          <Bell size={29} strokeWidth={1.6} />
          <span className="absolute end-1 top-1 grid size-5 place-items-center rounded-full bg-[#222] text-white ring-2 ring-white">
            <Check size={13} strokeWidth={3} />
          </span>
          <span className="absolute bottom-2 h-0.5 w-7 rounded-full bg-[#ccc]" />
        </div>
      )}
    </div>
  )
}
