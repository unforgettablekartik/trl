import type { Metadata } from 'next';
import TRLBookSummaryGenerator from "../components/TRLBookSummaryGenerator";

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default function Page() {
  return <TRLBookSummaryGenerator />;
}
