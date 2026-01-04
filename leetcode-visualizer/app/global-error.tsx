'use client';

import * as React from 'react';

import { Button } from '@/components/ui/button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <main className="mx-auto flex min-h-screen max-w-xl flex-col items-start justify-center gap-4 p-6">
          <h1 className="text-lg font-semibold">App crashed</h1>
          <p className="text-sm opacity-80">This is a global error boundary. You can retry or reload.</p>
          <div className="flex items-center gap-2">
            <Button onClick={reset}>Try again</Button>
            <Button variant="secondary" onClick={() => window.location.reload()}>
              Reload
            </Button>
          </div>
        </main>
      </body>
    </html>
  );
}
