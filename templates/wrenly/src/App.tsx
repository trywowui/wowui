import { useEffect } from 'react';
import { startReveal } from '@/lib/reveal';
import { Banner } from '@/sections/Banner';
import { Navbar } from '@/sections/Navbar';
import { Hero } from '@/sections/Hero';
import { Logos } from '@/sections/Logos';
import { Proof } from '@/sections/Proof';
import { Platform } from '@/sections/Platform';
import { Systems } from '@/sections/Systems';
import { Workloads } from '@/sections/Workloads';
import { Benefits } from '@/sections/Benefits';
import { Ticker } from '@/sections/Ticker';
import { Industries } from '@/sections/Industries';
import { Closing } from '@/sections/Closing';
import { Footer } from '@/sections/Footer';

export function App() {
  useEffect(() => startReveal(), []);
  return (
    <>
      <Banner />
      <Navbar />
      <main id="main">
        <div className="text-[17px] leading-[1.55]">
          <Hero />
          <Logos />
          <Proof />
          <Platform />
          <Systems />
          <Workloads />
          <Benefits />
          <Ticker />
          <Industries />
          <Closing />
        </div>
      </main>
      <Footer />
    </>
  );
}
