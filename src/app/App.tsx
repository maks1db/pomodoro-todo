import { useEffect } from 'react';

import { WorkspacePage } from '@/pages/workspace/ui/WorkspacePage';

export function App() {
  useEffect(() => {
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };

    window.addEventListener('beforeunload', warnBeforeLeaving);
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving);
  }, []);

  return <WorkspacePage />;
}
