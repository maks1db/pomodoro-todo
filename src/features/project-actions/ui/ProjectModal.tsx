import { useState } from 'react';

import type { Project } from '@/entities/project/model/types';
import { useWorkspace } from '@/entities/workspace/model/useWorkspace';
import { Modal } from '@/shared/ui/Modal';

const PROJECT_COLORS = ['#789c68', '#d69a5d', '#6e8fb3', '#a47fae', '#c77568'];

interface ProjectModalProps {
  project?: Project;
  onClose: () => void;
}

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  const { createProject, updateProject } = useWorkspace();
  const [name, setName] = useState(project?.name || '');
  const [color, setColor] = useState(project?.color || PROJECT_COLORS[0]);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;

    setIsSaving(true);
    const draft = { name: name.trim(), color };
    if (project) await updateProject(project.id, draft);
    else await createProject(draft);
    setIsSaving(false);
    onClose();
  };

  return (
    <Modal
      title={project ? 'Настройки проекта' : 'Новый проект'}
      description={
        project
          ? 'Измените название или цвет проекта.'
          : 'Введите название и выберите цвет проекта.'
      }
      onClose={onClose}
      className="modal--small"
    >
      <form onSubmit={handleSubmit}>
        <label className="field">
          <span>Название</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Например, Личные планы"
            maxLength={70}
            autoFocus
            required
          />
        </label>
        <fieldset className="color-field">
          <legend>Цвет проекта</legend>
          <div className="color-options">
            {PROJECT_COLORS.map((option) => (
              <button
                key={option}
                className={`color-option ${color === option ? 'color-option--selected' : ''}`}
                style={{ '--project-color': option } as React.CSSProperties}
                type="button"
                onClick={() => setColor(option)}
                aria-label={`Выбрать цвет ${option}`}
                aria-pressed={color === option}
              />
            ))}
          </div>
        </fieldset>
        <div className="modal__actions">
          <button className="button button--secondary" type="button" onClick={onClose}>
            Отмена
          </button>
          <button className="button button--primary" type="submit" disabled={isSaving}>
            {project ? 'Сохранить' : 'Создать проект'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
