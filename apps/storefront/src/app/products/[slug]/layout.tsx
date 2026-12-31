import type { ReactNode } from 'react';
import { WaitForQuickData } from '../../../core/page-data';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <WaitForQuickData />
    </>
  );
}
