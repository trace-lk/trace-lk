import React, { useEffect, useState } from 'react';
import '../../common/tailwind-modules.css';
import HeroSection from './components/HeroSection';
import StorySection from './components/StorySection';
import PillarsSection from './components/PillarsSection';
import ImpactSection from './components/ImpactSection';
import GovernanceSection from './components/GovernanceSection';
import { MemberModal } from './components/Modals';

export default function App() {
  const [selectedMember, setSelectedMember] = useState(null);

  useEffect(() => {
    const prevScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'smooth';
    if (window.location.hash === '#pillars') {
      document.getElementById('pillars')?.scrollIntoView({ behavior: 'instant' });
    }
    return () => {
      document.documentElement.style.scrollBehavior = prevScrollBehavior;
    };
  }, []);

  const handleExploreFacilities = () => {
    const el = document.getElementById('pillars');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-trace-ink">
      <main className="flex-1">
        <HeroSection />
        <StorySection />
        <PillarsSection />
        <ImpactSection onExploreFacilities={handleExploreFacilities} />
        <GovernanceSection onSelectMember={setSelectedMember} />
      </main>

      <MemberModal
        member={selectedMember}
        onClose={() => setSelectedMember(null)}
      />
    </div>
  );
}

