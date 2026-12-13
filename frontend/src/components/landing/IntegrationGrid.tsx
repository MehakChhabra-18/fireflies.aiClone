import Image from "next/image";

import { SlackIcon } from "@/components/sidebar/BrandIcons";

const logos = [
  { name: "Notion", src: "/landing/logos/notion.svg" },
  { name: "Zoom", src: "/landing/logos/zoom.svg" },
  { name: "HubSpot", src: "/landing/logos/hubspot.svg" },
  { name: "Google Drive", src: "/landing/logos/googledrive.svg" },
  { name: "Google Sheets", src: "/landing/logos/googlesheets.svg" },
  { name: "Asana", src: "/landing/logos/asana.svg" },
  { name: "Jira", src: "/landing/logos/jira.svg" },
  { name: "Trello", src: "/landing/logos/trello.svg" },
  { name: "Dropbox", src: "/landing/logos/dropbox.svg" },
  { name: "GitHub", src: "/landing/logos/github.svg" },
  { name: "Gmail", src: "/landing/logos/gmail.svg" },
  { name: "Intercom", src: "/landing/logos/intercom.svg" },
  { name: "Mailchimp", src: "/landing/logos/mailchimp.svg" },
];

const tileClass =
  "flex h-14 items-center justify-center rounded-[12px] border border-white/5 bg-[#1b1b1b] px-2.5 transition-colors hover:bg-[#242424]";

export function IntegrationGrid() {
  return (
    <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 lg:grid-cols-7">
      {logos.map((logo) => (
        <div key={logo.name} title={logo.name} className={tileClass}>
          <Image
            src={logo.src}
            alt={`${logo.name} logo`}
            width={26}
            height={26}
            unoptimized
            className="h-6 w-6 object-contain"
          />
        </div>
      ))}
      <div title="Slack" className={tileClass}>
        <SlackIcon className="h-6 w-6" />
      </div>
    </div>
  );
}

export default IntegrationGrid;
