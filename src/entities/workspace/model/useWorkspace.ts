import { useContext } from 'react';

import { WorkspaceContext } from './workspaceContext';

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);

  if (!context) {
    throw new Error('useWorkspace должен использоваться внутри WorkspaceProvider');
  }

  return context;
};
