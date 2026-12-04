import InformationPage, {
  informationMetadata,
} from "@/components/information/InformationPage"

export function generateMetadata() {
  return informationMetadata("trust")
}

export default function Page() {
  return <InformationPage page="trust" />
}
