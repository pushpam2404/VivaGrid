import { FirstTimetableSection } from '@/components/landing/FirstTimetableSection';
import { HeroSection } from '@/components/landing/HeroSection';
import { RulesSection } from '@/components/landing/RulesSection';
import { StudentPreviewSection } from '@/components/landing/StudentPreviewSection';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteHeader } from '@/components/site/SiteHeader';

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <HeroSection />
        <StudentPreviewSection />
        <FirstTimetableSection />
        <RulesSection />
      </main>
      <SiteFooter />
    </>
  );
}
