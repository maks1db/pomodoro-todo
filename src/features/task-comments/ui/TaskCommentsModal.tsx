import { useState } from 'react';
import { Check, MessageCircle, Send, Trash2 } from 'lucide-react';

import { useWorkspace } from '@/entities/workspace/model/useWorkspace';
import type { Task } from '@/entities/task/model/types';
import { formatDateTime } from '@/shared/lib/date';
import { Modal } from '@/shared/ui/Modal';

interface TaskCommentsModalProps {
  task: Task;
  onClose: () => void;
}

export function TaskCommentsModal({ task, onClose }: TaskCommentsModalProps) {
  const { addComment, deleteComment, toggleTask } = useWorkspace();
  const [comment, setComment] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!comment.trim()) return;
    await addComment(task.id, comment.trim());
    setComment('');
  };

  return (
    <Modal title="Задача и комментарии" onClose={onClose} className="modal--comments">
      <div className="task-details">
        <div className={`task-details__title ${task.completed ? 'is-completed' : ''}`}>
          {task.title}
        </div>
        <button
          className={`status-button ${task.completed ? 'status-button--completed' : ''}`}
          type="button"
          onClick={() => toggleTask(task.id)}
        >
          <Check size={16} />
          {task.completed ? 'Вернуть в работу' : 'Отметить выполненной'}
        </button>
      </div>

      <div className="comments-section">
        <div className="comments-section__heading">
          <MessageCircle size={17} />
          <h3>Комментарии</h3>
          <span>{task.comments.length}</span>
        </div>

        <div className="comments-list">
          {task.comments.length === 0 ? (
            <div className="comments-empty">
              <MessageCircle size={28} strokeWidth={1.5} />
              <p>Комментариев пока нет</p>
              <span>Добавьте заметку, ссылку или детали задачи.</span>
            </div>
          ) : (
            task.comments.map((item) => (
              <article className="comment" key={item.id}>
                <div className="comment__avatar">Я</div>
                <div className="comment__body">
                  <div className="comment__meta">
                    <strong>Вы</strong>
                    <time>{formatDateTime(item.createdAt)}</time>
                    <button
                      className="icon-button icon-button--small"
                      type="button"
                      onClick={() => deleteComment(task.id, item.id)}
                      aria-label="Удалить комментарий"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p>{item.text}</p>
                </div>
              </article>
            ))
          )}
        </div>

        <form className="comment-form" onSubmit={handleSubmit}>
          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Напишите комментарий…"
            rows={3}
            maxLength={1000}
            aria-label="Новый комментарий"
          />
          <div>
            <span>{comment.length}/1000</span>
            <button
              className="button button--primary button--small"
              type="submit"
              disabled={!comment.trim()}
            >
              <Send size={15} />
              Отправить
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
