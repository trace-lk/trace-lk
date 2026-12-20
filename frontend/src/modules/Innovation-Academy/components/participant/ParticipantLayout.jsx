import React from 'react';
import { Outlet } from 'react-router-dom';

export default function ParticipantLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-trace-iris-tint">
      {/* Main Participant Content */}
      <main className="flex-1 py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
