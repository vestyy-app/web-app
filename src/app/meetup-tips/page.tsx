import InformationPage, {
  informationMetadata,
} from "@/components/information/InformationPage"

export function generateMetadata() {
  return informationMetadata("meetupTips")
}

export default function Page() {
  return <InformationPage page="meetupTips" />
}
