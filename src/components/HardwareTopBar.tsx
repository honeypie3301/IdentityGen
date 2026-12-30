import React from 'react';

export const HardwareTopBar: React.FC = () => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#D6D6D2] bg-[#F2F2F0] dark:border-[#2B2B28] dark:bg-[#141413]">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-4 py-2.5 sm:px-6 lg:px-8">
        <a
          href="#instrument"
          className="text-base font-bold tracking-tight text-[#161615] dark:text-[#F2F2F0] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D00]"
        >
          IdentityGen
        </a>
      </div>
    </header>
  );
};
