import { Check, Database, Folder, Plus, X } from 'lucide-react';

import { useWorkspace } from '@/entities/workspace/model/useWorkspace';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateProject: () => void;
}

export function Sidebar({ isOpen, onClose, onCreateProject }: SidebarProps) {
  const { projects, tasks, selectedProjectId, selectProject } = useWorkspace();

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'is-visible' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <div className="brand-mark">
            <Check size={23} strokeWidth={3} />
          </div>
          <div>
            <strong>Такт</strong>
          </div>
          <button
            className="icon-button sidebar__close"
            type="button"
            onClick={onClose}
            aria-label="Закрыть меню"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar__section-heading">
          <span>Мои проекты</span>
          <span className="sidebar__count">{projects.length}</span>
          <button
            className="icon-button icon-button--small"
            type="button"
            onClick={onCreateProject}
            aria-label="Создать проект"
          >
            <Plus size={18} />
          </button>
        </div>

        <nav className="project-nav" aria-label="Проекты">
          {projects.map((project) => {
            const projectTasks = tasks.filter((task) => task.projectId === project.id);
            const activeCount = projectTasks.filter((task) => !task.completed).length;
            const isSelected = selectedProjectId === project.id;

            return (
              <button
                key={project.id}
                className={`project-nav__item ${isSelected ? 'is-active' : ''}`}
                type="button"
                style={{ '--project-color': project.color } as React.CSSProperties}
                onClick={() => {
                  selectProject(project.id);
                  onClose();
                }}
                aria-current={isSelected ? 'page' : undefined}
              >
                <span className="project-nav__icon">
                  <Folder size={17} fill="currentColor" />
                </span>
                <span className="project-nav__name">{project.name}</span>
                <span className="project-nav__count">{activeCount}</span>
              </button>
            );
          })}
        </nav>

        <button className="sidebar__new-project" type="button" onClick={onCreateProject}>
          <Plus size={17} />
          Новый проект
        </button>

        <div className="sidebar__spacer" />
        <div className="sidebar__storage">
          <Database size={15} />
          <div>
            <strong>Локальное хранение</strong>
            <span>IndexedDB · только на устройстве</span>
          </div>
          <i title="Данные сохранены локально" />
        </div>
      </aside>
    </>
  );
}
