import type { Metadata } from "next";

import { UploadsPage } from "@/components/notebook/UploadsPage";

export const metadata: Metadata = { title: "Uploads" };

export default function Page() {
  return <UploadsPage />;
}
