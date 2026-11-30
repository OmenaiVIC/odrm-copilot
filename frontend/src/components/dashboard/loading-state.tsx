'use client';

import { useEffect, useState } from 'react';

interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label = 'Loading...' }: LoadingStateProps) {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsSlow(true), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center gap-2 text-center" aria-busy="true">
      <p className="text-gray-500 font-medium animate-pulse">
        {isSlow ? 'Waking physics engine...' : label}
      </p>
      {isSlow && (
        <p className="text-xs text-gray-400 max-w-xs">
          The demo backend is starting up. This can take up to a minute.
        </p>
      )}
    </div>
  );
}
