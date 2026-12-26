import type { Metadata } from 'next';
import { Closing } from '@/components/landing/Closing';
import { DepartmentStory } from '@/components/landing/DepartmentStory';
import { Goals } from '@/components/landing/Goals';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { NoSlotReasons } from '@/components/landing/NoSlotReasons';
import { Questions } from '@/components/landing/Questions';
import { Repair } from '@/components/landing/Repair';
import { Rules } from '@/components/landing/Rules';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteHeader } from '@/components/site/SiteHeader';

export const metadata: Metadata = {
  title: 'VivaGrid: viva timetables for college departments',
};

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <DepartmentStory />
        <HowItWorks />
        <Goals />
        <Repair />
        <NoSlotReasons />
        <Rules />
        <Questions />
        <Closing />
      </main>
      <SiteFooter />
    </>
  );
}
