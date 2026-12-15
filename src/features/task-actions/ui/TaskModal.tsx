import { useState } from 'react';

import { useWorkspace } from '@/entities/workspace/model/useWorkspace';
import type { Task } from '@/entities/task/model/types';
import { Modal } from '@/shared/ui/Modal';

interface TaskModalProps {
  task: Task;
  onClose: () => void;
}

export function TaskModal({ task, onClose }: TaskModalProps) {
  const { updateTask } = useWorkspace();
  const [title, setTitle] = useState(task.title);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    await updateTask(task.id, title.trim());
    onClose();
  };

  return (
    <Modal title="Изменить задачу" onClose={onClose} className="modal--small">
      <form onSubmit={handleSubmit}>
        <label className="field">
          <span>Название задачи</span>
          <textarea
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            rows={3}
            maxLength={240}
            autoFocus
            required
          />
        </label>
        <div className="modal__actions">
          <button className="button button--secondary" type="button" onClick={onClose}>
            Отмена
          </button>
          <button className="button button--primary" type="submit">
            Сохранить
          </button>
        </div>
      </form>
    </Modal>
  );
}
