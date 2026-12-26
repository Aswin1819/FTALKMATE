import { useEffect } from 'react';
import {
  LandingHeader, Hero, LanguageStrip, HowItWorks, Features, PlusBand, LandingFooter,
} from '@/components/landing/Landing';

export default function Index() {
  useEffect(() => { document.title = 'Parley · Speak it to learn it'; }, []);
  return (
    <div className="min-h-screen overflow-x-hidden">
      <LandingHeader />
      <main>
        <Hero />
        <LanguageStrip />
        <HowItWorks />
        <Features />
        <PlusBand />
      </main>
      <LandingFooter />
    </div>
  );
}
