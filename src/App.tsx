import React from 'react';
import { TvaritaProvider, useTvarita } from './context/TvaritaContext';
import { AuthGateway } from './components/AuthGateway';
import { TopHeader } from './components/TopHeader';
import { SellerWorkspace } from './components/SellerWorkspace';
import { CustomerPortal } from './components/CustomerPortal';

function TvaritaShell() {
  const { session } = useTvarita();

  if (!session.authenticated) {
    return <AuthGateway />;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <TopHeader />
      {session.activeRole === 'seller' ? <SellerWorkspace /> : <CustomerPortal />}
    </div>
  );
}

export default function App() {
  return (
    <TvaritaProvider>
      <TvaritaShell />
    </TvaritaProvider>
  );
}
