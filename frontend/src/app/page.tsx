import { ChatPanel } from "@/components/home/ChatPanel";
import { RecentMeetings } from "@/components/home/RecentMeetings";
import { WelcomeSection } from "@/components/home/WelcomeSection";

export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <WelcomeSection />
      <ChatPanel />
      <RecentMeetings />
    </div>
  );
}
