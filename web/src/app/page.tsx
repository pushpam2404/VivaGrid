import { DepartmentStory } from '@/components/landing/DepartmentStory';
import { FirstTimetableSection } from '@/components/landing/FirstTimetableSection';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteHeader } from '@/components/site/SiteHeader';

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <DepartmentStory />
        <FirstTimetableSection />
      </main>
      <SiteFooter />
    </>
  );
}
