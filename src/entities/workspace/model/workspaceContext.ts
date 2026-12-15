import { createContext } from 'react';

import type { Project, ProjectDraft } from '@/entities/project/model/types';
import type { Task } from '@/entities/task/model/types';

export interface WorkspaceContextValue {
  projects: Project[];
  tasks: Task[];
  selectedProjectId: string | null;
  isLoading: boolean;
  error: string | null;
  selectProject: (projectId: string) => void;
  createProject: (draft: ProjectDraft) => Promise<void>;
  updateProject: (projectId: string, draft: ProjectDraft) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  createTask: (title: string) => Promise<void>;
  updateTask: (taskId: string, title: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  toggleTask: (taskId: string) => Promise<void>;
  reorderTasks: (orderedIds: string[]) => Promise<void>;
  addComment: (taskId: string, text: string) => Promise<void>;
  deleteComment: (taskId: string, commentId: string) => Promise<void>;
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);
