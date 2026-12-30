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

const title = 'VivaGrid: viva timetables for college departments';

export const metadata: Metadata = {
  title,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: 'VivaGrid', title, url: '/' },
  twitter: { card: 'summary_large_image' },
};

const structuredData = {
  '@context': 'https://schema.org',
  name: 'VivaGrid',
  url: 'https://vivagrid.vercel.app/',
  description: 'Makes a project viva timetable from everyone’s free times. If an examiner drops out, it moves as few vivas as it can.',
  '@type': 'WebApplication',
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Any',
  isAccessibleForFree: true,
  author: {
    '@type': 'Person',
    '@id': 'https://pushpam-raj.vercel.app/#person',
    name: 'Pushpam Raj Satyarthi',
    url: 'https://pushpam-raj.vercel.app/',
  },
  sameAs: 'https://github.com/pushpam2404/VivaGrid',
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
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
