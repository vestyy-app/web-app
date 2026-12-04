import InformationPage, {
  informationMetadata,
} from "@/components/information/InformationPage"

export function generateMetadata() {
  return informationMetadata("terms")
}

export default function Page() {
  return <InformationPage page="terms" />
}
