import type { ReactNode } from 'react';

interface AuthPageProps {
  title: string;
  intro?: string;
  children: ReactNode;
}

/** The narrow page around every sign-in form. */
export function AuthPage({ title, intro, children }: AuthPageProps) {
  return (
    <div className="page-width py-section">
      <div className="mx-auto max-w-sm">
        <h1 className="text-4xl">{title}</h1>
        {intro !== undefined && (
          <p className="mt-1 text-foreground-muted">{intro}</p>
        )}
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}
