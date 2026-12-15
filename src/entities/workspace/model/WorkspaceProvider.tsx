import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import type { ProjectDraft } from '@/entities/project/model/types';
import type { Task } from '@/entities/task/model/types';
import { workspaceDatabase } from '@/shared/db/database';
import { createId } from '@/shared/lib/id';

import { WorkspaceContext } from './workspaceContext';
import type { WorkspaceContextValue } from './workspaceContext';

const SELECTED_PROJECT_KEY = 'takt-selected-project';

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<WorkspaceContextValue['projects']>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const tasksRef = useRef<Task[]>([]);
  tasksRef.current = tasks;

  useEffect(() => {
    let isActive = true;

    workspaceDatabase
      .getWorkspace()
      .then((workspace) => {
        if (!isActive) return;

        setProjects(workspace.projects);
        setTasks(workspace.tasks);

        const savedProjectId = localStorage.getItem(SELECTED_PROJECT_KEY);
        const initialProject = workspace.projects.some(({ id }) => id === savedProjectId)
          ? savedProjectId
          : workspace.projects[0]?.id || null;
        setSelectedProjectId(initialProject);
      })
      .catch(() => {
        if (isActive)
          setError('Не удалось открыть локальную базу данных. Обновите страницу.');
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, []);

  const selectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    localStorage.setItem(SELECTED_PROJECT_KEY, projectId);
  };

  const createProject = async (draft: ProjectDraft) => {
    const project = { ...draft, id: createId(), createdAt: new Date().toISOString() };

    try {
      await workspaceDatabase.putProject(project);
      setProjects((current) => [...current, project]);
      selectProject(project.id);
    } catch {
      setError('Не удалось создать проект. Попробуйте ещё раз.');
    }
  };

  const updateProject = async (projectId: string, draft: ProjectDraft) => {
    const project = projects.find((item) => item.id === projectId);
    if (!project) return;

    try {
      const updatedProject = { ...project, ...draft };
      await workspaceDatabase.putProject(updatedProject);
      setProjects((current) =>
        current.map((item) => (item.id === projectId ? updatedProject : item)),
      );
    } catch {
      setError('Не удалось сохранить изменения проекта.');
    }
  };

  const deleteProject = async (projectId: string) => {
    try {
      await workspaceDatabase.deleteProject(projectId);
      const remainingProjects = projects.filter(({ id }) => id !== projectId);
      setProjects(remainingProjects);
      setTasks((current) => current.filter((task) => task.projectId !== projectId));

      if (selectedProjectId === projectId) {
        const nextProjectId = remainingProjects[0]?.id || null;
        setSelectedProjectId(nextProjectId);
        if (nextProjectId) localStorage.setItem(SELECTED_PROJECT_KEY, nextProjectId);
        else localStorage.removeItem(SELECTED_PROJECT_KEY);
      }
    } catch {
      setError('Не удалось удалить проект.');
    }
  };

  const createTask = async (title: string) => {
    if (!selectedProjectId) return;

    const projectTasks = tasksRef.current.filter(
      (task) => task.projectId === selectedProjectId,
    );
    const task: Task = {
      id: createId(),
      projectId: selectedProjectId,
      title,
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
      order: Math.max(-1, ...projectTasks.map((item) => item.order)) + 1,
      comments: [],
    };

    try {
      await workspaceDatabase.putTask(task);
      setTasks((current) => [...current, task]);
    } catch {
      setError('Не удалось создать задачу.');
    }
  };

  const saveTask = async (updatedTask: Task, errorMessage: string) => {
    try {
      await workspaceDatabase.putTask(updatedTask);
      setTasks((current) =>
        current.map((task) => (task.id === updatedTask.id ? updatedTask : task)),
      );
    } catch {
      setError(errorMessage);
    }
  };

  const updateTask = async (taskId: string, title: string) => {
    const task = tasksRef.current.find((item) => item.id === taskId);
    if (task) await saveTask({ ...task, title }, 'Не удалось изменить задачу.');
  };

  const deleteTask = async (taskId: string) => {
    try {
      await workspaceDatabase.deleteTask(taskId);
      setTasks((current) => current.filter(({ id }) => id !== taskId));
    } catch {
      setError('Не удалось удалить задачу.');
    }
  };

  const toggleTask = async (taskId: string) => {
    const task = tasksRef.current.find((item) => item.id === taskId);
    if (!task) return;

    await saveTask(
      {
        ...task,
        completed: !task.completed,
        completedAt: task.completed ? null : new Date().toISOString(),
      },
      'Не удалось изменить статус задачи.',
    );
  };

  const reorderTasks = async (orderedIds: string[]) => {
    const idsToReorder = new Set(orderedIds);
    const reorderedTasks = orderedIds
      .map((id) => tasksRef.current.find((task) => task.id === id))
      .filter((task): task is Task => Boolean(task));
    if (reorderedTasks.length !== orderedIds.length) return;

    let nextIndex = 0;
    const allProjectTasks = tasksRef.current
      .filter((task) => task.projectId === selectedProjectId)
      .sort((a, b) => a.order - b.order);
    const nextTasks = allProjectTasks.map((task) =>
      idsToReorder.has(task.id) ? reorderedTasks[nextIndex++] : task,
    );
    const changedTasks = nextTasks
      .map((task, order) => ({ ...task, order }))
      .filter((task, order) => task.order !== nextTasks[order].order);

    try {
      await workspaceDatabase.putTasks(changedTasks);
      setTasks((current) =>
        current.map((task) => changedTasks.find(({ id }) => id === task.id) || task),
      );
    } catch {
      setError('Не удалось сохранить новый порядок задач.');
    }
  };

  const addComment = async (taskId: string, text: string) => {
    const task = tasksRef.current.find((item) => item.id === taskId);
    if (!task) return;

    await saveTask(
      {
        ...task,
        comments: [
          ...task.comments,
          { id: createId(), text, createdAt: new Date().toISOString() },
        ],
      },
      'Не удалось добавить комментарий.',
    );
  };

  const deleteComment = async (taskId: string, commentId: string) => {
    const task = tasksRef.current.find((item) => item.id === taskId);
    if (!task) return;

    await saveTask(
      { ...task, comments: task.comments.filter(({ id }) => id !== commentId) },
      'Не удалось удалить комментарий.',
    );
  };

  const value: WorkspaceContextValue = {
    projects,
    tasks,
    selectedProjectId,
    isLoading,
    error,
    selectProject,
    createProject,
    updateProject,
    deleteProject,
    createTask,
    updateTask,
    deleteTask,
    toggleTask,
    reorderTasks,
    addComment,
    deleteComment,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
