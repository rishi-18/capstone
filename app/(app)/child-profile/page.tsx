import { ProfileManager } from "@/components/profile-manager";
import { SectionHeading } from "@/components/ui";

export default function ChildProfilePage() {
  return <div className="space-y-6"><SectionHeading eyebrow="Child profiles" title="Keep each child's observation context separate." description="Profiles are owned by the signed-in caregiver. Consent is captured separately before any media can be submitted." /><ProfileManager /></div>;
}
