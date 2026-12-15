import { openDB } from 'idb';
import type { DBSchema, IDBPDatabase } from 'idb';

import type { Project } from '@/entities/project/model/types';
import type { Task } from '@/entities/task/model/types';

interface TaktDatabase extends DBSchema {
  projects: {
    key: string;
    value: Project;
  };
  tasks: {
    key: string;
    value: Task;
    indexes: { byProject: string };
  };
}

let databasePromise: Promise<IDBPDatabase<TaktDatabase>> | null = null;

const getDatabase = () => {
  databasePromise ??= openDB<TaktDatabase>('takt-workspace', 1, {
    upgrade(database) {
      database.createObjectStore('projects', { keyPath: 'id' });
      const tasks = database.createObjectStore('tasks', { keyPath: 'id' });
      tasks.createIndex('byProject', 'projectId');
    },
  });

  return databasePromise;
};

export const workspaceDatabase = {
  async getWorkspace() {
    const database = await getDatabase();
    const [projects, tasks] = await Promise.all([
      database.getAll('projects'),
      database.getAll('tasks'),
    ]);

    return { projects, tasks };
  },

  async putProject(project: Project) {
    await (await getDatabase()).put('projects', project);
  },

  async deleteProject(projectId: string) {
    const database = await getDatabase();
    const transaction = database.transaction(['projects', 'tasks'], 'readwrite');
    const taskIndex = transaction.objectStore('tasks').index('byProject');
    const taskKeys = await taskIndex.getAllKeys(projectId);

    await Promise.all(
      taskKeys.map((key) => transaction.objectStore('tasks').delete(key)),
    );
    await transaction.objectStore('projects').delete(projectId);
    await transaction.done;
  },

  async putTask(task: Task) {
    await (await getDatabase()).put('tasks', task);
  },

  async putTasks(tasks: Task[]) {
    const database = await getDatabase();
    const transaction = database.transaction('tasks', 'readwrite');

    await Promise.all(tasks.map((task) => transaction.objectStore('tasks').put(task)));
    await transaction.done;
  },

  async deleteTask(taskId: string) {
    await (await getDatabase()).delete('tasks', taskId);
  },
};
