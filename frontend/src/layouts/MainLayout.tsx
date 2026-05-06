import React from 'react';
import { Outlet } from 'react-router-dom';
import ScheduleChatbotButton from '../components/chat/ScheduleChatbotButton';
import Navbar from '../components/layout/Navbar';

const MainLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-grow">
        <Outlet />
      </main>
      <footer className="bg-white border-t border-gray-100 py-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-sm font-bold text-slate-900">© 2026 Hanshin Global Bridge</p>
          <p className="mt-2 text-xs text-slate-400 font-medium tracking-wide uppercase">한신대학교 내국인 및 외국인 유학생 교류 플랫폼</p>
        </div>
      </footer>
      <ScheduleChatbotButton />
    </div>
  );
};

export default MainLayout;
