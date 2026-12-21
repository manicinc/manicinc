import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/pageMetadata';

export const metadata: Metadata = {
  ...pageMetadata({ path: "/velvet", title: "Velvet Web: AI community for innovators", description: "Velvet Web is an AI-powered community for founders, creators and developers, built by Manic Agency.", image: "/velvet_web.png" }),
  robots: { index: false, follow: true },
};
  
  import VelvetHero from "@/components/VelvetHero";
  import VelvetFeatures from "@/components/VelvetFeatures";
  import VelvetPricing from "@/components/VelvetPricing";
  import DefaultLayout from "@/app/velvet/layout";
  
  export default function Home() {
    return (
      <DefaultLayout>
        <VelvetHero />
        <VelvetFeatures />
        <VelvetPricing />
      </DefaultLayout>
    );
  }
    
  
