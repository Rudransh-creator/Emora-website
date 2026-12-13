import { HeroStage } from "@/components/home/HeroStage";
import { ProblemSection } from "@/components/home/ProblemSection";
import { ButtonsSection } from "@/components/home/ButtonsSection";
import { JourneySection } from "@/components/home/JourneySection";
import { MissionSection } from "@/components/home/MissionSection";
import { InsideSection } from "@/components/home/InsideSection";
import { AppSection } from "@/components/home/AppSection";
import { SpecsSection } from "@/components/home/SpecsSection";
import { ContactSection, Footer } from "@/components/home/ContactSection";
import { ChatAssistant } from "@/components/home/ChatAssistant";
import { ScrollRail } from "@/components/home/ScrollRail";

export default function Home() {
  return (
    <>
      <main>
        <HeroStage />
        <ProblemSection />
        <ButtonsSection />
        <JourneySection />
        <MissionSection />
        <InsideSection />
        <AppSection />
        <SpecsSection />
        <ContactSection />
      </main>
      <Footer />
      <ScrollRail />
      <ChatAssistant />
    </>
  );
}
