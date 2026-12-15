import { useState } from 'react';
import {
  AlertCircle,
  FolderPlus,
  Menu,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';

import { useWorkspace } from '@/entities/workspace/model/useWorkspace';
import { PomodoroPanel } from '@/features/pomodoro/ui/PomodoroPanel';
import { ProjectModal } from '@/features/project-actions/ui/ProjectModal';
import { formatToday } from '@/shared/lib/date';
import { pluralize } from '@/shared/lib/pluralize';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Sidebar } from '@/widgets/sidebar/ui/Sidebar';
import { TaskBoard } from '@/widgets/task-board/ui/TaskBoard';

export function WorkspacePage() {
  const { projects, tasks, selectedProjectId, isLoading, error, deleteProject } =
    useWorkspace();
  const [projectModal, setProjectModal] = useState<'create' | 'edit' | null>(null);
  const [showDeleteProject, setShowDeleteProject] = useState(false);
  const [showProjectActions, setShowProjectActions] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [focusComposerToken, setFocusComposerToken] = useState(0);

  const project = projects.find(({ id }) => id === selectedProjectId);
  const projectTasks = tasks.filter((task) => task.projectId === selectedProjectId);
  const activeCount = projectTasks.filter((task) => !task.completed).length;

  if (isLoading) {
    return (
      <div className="app-loading">
        <div className="brand-mark">✓</div>
        <strong>Такт</strong>
        <span className="loading-spinner" />
        <p>Открываем ваше рабочее пространство…</p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onCreateProject={() => setProjectModal('create')}
      />

      <main className="workspace">
        <header className="workspace-topbar">
          <div className="workspace-topbar__left">
            <button
              className="icon-button workspace-topbar__menu"
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Открыть меню"
            >
              <Menu size={21} />
            </button>
            <span>Рабочее пространство</span>
            {project && (
              <>
                <i>/</i>
                <strong>{project.name}</strong>
              </>
            )}
          </div>
          <time>{formatToday(new Date())}</time>
        </header>

        {error && (
          <div className="error-banner" role="alert">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {project ? (
          <div className="workspace-content">
            <section className="project-workspace">
              <header className="project-header">
                <div className="project-header__title">
                  <span
                    className="project-header__marker"
                    style={{ backgroundColor: project.color }}
                  />
                  <div>
                    <h1>{project.name}</h1>
                    <p>
                      {activeCount}{' '}
                      {pluralize(activeCount, [
                        'активная задача',
                        'активные задачи',
                        'активных задач',
                      ])}
                      {projectTasks.length > activeCount &&
                        ` · ${projectTasks.length - activeCount} выполнено`}
                    </p>
                  </div>
                </div>
                <div className="project-header__actions">
                  <button
                    className="button button--primary project-header__add"
                    type="button"
                    onClick={() => setFocusComposerToken((current) => current + 1)}
                  >
                    <Plus size={18} />
                    Новая задача
                  </button>
                  <div className="project-menu">
                    <button
                      className="button button--icon"
                      type="button"
                      onClick={() => setShowProjectActions((current) => !current)}
                      aria-label="Действия с проектом"
                      aria-expanded={showProjectActions}
                    >
                      <MoreHorizontal size={20} />
                    </button>
                    {showProjectActions && (
                      <>
                        <button
                          className="project-menu__backdrop"
                          type="button"
                          onClick={() => setShowProjectActions(false)}
                          aria-label="Закрыть меню проекта"
                        />
                        <div className="project-menu__dropdown">
                          <button
                            type="button"
                            onClick={() => {
                              setProjectModal('edit');
                              setShowProjectActions(false);
                            }}
                          >
                            <Pencil size={16} />
                            Изменить проект
                          </button>
                          <button
                            className="is-danger"
                            type="button"
                            onClick={() => {
                              setShowDeleteProject(true);
                              setShowProjectActions(false);
                            }}
                          >
                            <Trash2 size={16} />
                            Удалить проект
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </header>

              <TaskBoard focusComposerToken={focusComposerToken} />
            </section>
            <PomodoroPanel />
          </div>
        ) : (
          <div className="workspace-empty">
            <div className="workspace-empty__art">
              <span className="workspace-empty__circle workspace-empty__circle--one" />
              <span className="workspace-empty__circle workspace-empty__circle--two" />
              <FolderPlus size={45} strokeWidth={1.4} />
            </div>
            <h1>Создайте первый проект</h1>
            <p>
              В проекте можно добавлять задачи, менять их порядок и оставлять комментарии.
            </p>
            <button
              className="button button--primary button--large"
              type="button"
              onClick={() => setProjectModal('create')}
            >
              <Plus size={19} />
              Создать проект
            </button>
            <span className="workspace-empty__note">
              Все данные останутся на вашем устройстве
            </span>
          </div>
        )}
      </main>

      {projectModal === 'create' && (
        <ProjectModal onClose={() => setProjectModal(null)} />
      )}
      {projectModal === 'edit' && project && (
        <ProjectModal project={project} onClose={() => setProjectModal(null)} />
      )}
      {showDeleteProject && project && (
        <ConfirmDialog
          title="Удалить проект?"
          description={`Проект «${project.name}», все его задачи и комментарии будут удалены без возможности восстановления.`}
          confirmLabel="Удалить проект"
          onClose={() => setShowDeleteProject(false)}
          onConfirm={async () => {
            await deleteProject(project.id);
            setShowDeleteProject(false);
          }}
        />
      )}
    </div>
  );
}
