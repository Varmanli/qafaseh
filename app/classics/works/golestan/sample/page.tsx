import { notFound } from "next/navigation";
import { GolestanHome } from "@/components/classics/GolestanHome";
import { isGolestanReaderAvailable } from "@/lib/classics/golestan/local-editorial";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "گلستان سعدی | قفسه کهن",
  robots: { index: false, follow: false },
};

export default async function GolestanSamplePage() {
  if (!(await isGolestanReaderAvailable())) notFound();
  return <GolestanHome />;
}
