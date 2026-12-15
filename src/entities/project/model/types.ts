export interface Project {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export type ProjectDraft = Pick<Project, 'name' | 'color'>;
