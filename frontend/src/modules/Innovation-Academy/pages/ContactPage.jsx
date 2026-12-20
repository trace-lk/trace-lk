import React, { useEffect } from 'react';
import ContactSection from '../components/home/ContactSection';

export default function ContactPage() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-trace-royal-tint">
      <main className="flex-1 flex flex-col justify-center">
        <ContactSection />
      </main>
    </div>
  );
}

