export interface SupportResource {
  id: string; name: string; category: string; city: string; state: string; address: string;
  contact: string; website: string; sourceName: string; sourceUrl: string; verifiedAt: string;
}

/** Informational seed records verified against the linked source on 2026-11-26. */
export const supportResources: SupportResource[] = [
  { id: "action-for-autism", name: "Action For Autism", category: "Autism support and education", city: "New Delhi", state: "Delhi", address: "Pocket 7 & 8, Jasola Vihar, New Delhi 110025", contact: "+91 11 4054 0991 / 0992", website: "https://www.autism-india.org/", sourceName: "Action For Autism contact page", sourceUrl: "https://www.autism-india.org/contact-us.php", verifiedAt: "2026-11-26" },
  { id: "niepmd", name: "NIEPMD (Divyangjan)", category: "Government disability support", city: "Chennai", state: "Tamil Nadu", address: "East Coast Road, Muttukadu, Kovalam Post, Chennai 603112", contact: "044 27472113 / 27472046; 1800 425 0345", website: "https://niepmd.tn.nic.in/", sourceName: "NIEPMD contact page", sourceUrl: "https://niepmd.tn.nic.in/contactus.php", verifiedAt: "2026-11-26" },
  { id: "niepid", name: "NIEPID (Divyangjan)", category: "Government disability support", city: "Secunderabad", state: "Telangana", address: "Manovikasnagar, Secunderabad, Telangana", contact: "See official contact directory", website: "https://niepid.nic.in/en/", sourceName: "NIEPID official website", sourceUrl: "https://niepid.nic.in/en/", verifiedAt: "2026-11-26" }
];
