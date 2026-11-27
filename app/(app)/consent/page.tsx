import { ConsentManager } from "@/components/consent-manager";
import { SectionHeading } from "@/components/ui";

export default function ConsentPage() {
  return <div className="space-y-6"><SectionHeading eyebrow="Consent" title="Record and review consent before media submission." description="Consent is profile-specific, versioned, and separate from caregiver notes or automated observations." /><ConsentManager /></div>;
}
