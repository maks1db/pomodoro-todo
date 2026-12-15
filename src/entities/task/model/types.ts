export interface TaskComment {
  id: string;
  text: string;
  createdAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  completed: boolean;
  createdAt: string;
  completedAt: string | null;
  order: number;
  comments: TaskComment[];
}
