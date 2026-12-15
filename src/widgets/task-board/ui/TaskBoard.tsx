import { useEffect, useMemo, useRef, useState } from 'react';
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Check,
  CheckCheck,
  ClipboardList,
  GripVertical,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';

import { useWorkspace } from '@/entities/workspace/model/useWorkspace';
import type { Task } from '@/entities/task/model/types';
import { TaskModal } from '@/features/task-actions/ui/TaskModal';
import { TaskCommentsModal } from '@/features/task-comments/ui/TaskCommentsModal';
import { formatDate } from '@/shared/lib/date';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';

type TaskFilter = 'active' | 'completed' | 'all';

interface TaskRowProps {
  task: Task;
  onComments: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function TaskRow({ task, onComments, onEdit, onDelete }: TaskRowProps) {
  const { toggleTask } = useWorkspace();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: task.id,
    });

  return (
    <article
      ref={setNodeRef}
      className={`task-row ${task.completed ? 'task-row--completed' : ''} ${isDragging ? 'task-row--dragging' : ''}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        className="task-row__drag"
        type="button"
        aria-label="Перетащить задачу"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={18} />
      </button>
      <button
        className="task-checkbox"
        type="button"
        onClick={() => toggleTask(task.id)}
        aria-label={task.completed ? 'Возобновить задачу' : 'Завершить задачу'}
        aria-pressed={task.completed}
      >
        <Check size={15} strokeWidth={3} />
      </button>
      <button className="task-row__content" type="button" onClick={onComments}>
        <span className="task-row__title">{task.title}</span>
        <span className="task-row__meta">
          {task.completed && task.completedAt
            ? `Завершено ${formatDate(task.completedAt)}`
            : `Добавлено ${formatDate(task.createdAt)}`}
        </span>
      </button>
      <div className="task-row__actions">
        <button
          className={`icon-button ${task.comments.length ? 'has-comments' : ''}`}
          type="button"
          onClick={onComments}
          aria-label={`Комментарии: ${task.comments.length}`}
        >
          <MessageCircle size={17} />
          {task.comments.length > 0 && <span>{task.comments.length}</span>}
        </button>
        <button
          className="icon-button"
          type="button"
          onClick={onEdit}
          aria-label="Изменить задачу"
        >
          <Pencil size={16} />
        </button>
        <button
          className="icon-button icon-button--danger"
          type="button"
          onClick={onDelete}
          aria-label="Удалить задачу"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
}

export function TaskBoard({ focusComposerToken }: { focusComposerToken: number }) {
  const {
    tasks,
    selectedProjectId,
    createTask,
    reorderTasks,
    deleteTask: removeTask,
  } = useWorkspace();
  const [title, setTitle] = useState('');
  const [filter, setFilter] = useState<TaskFilter>('active');
  const [search, setSearch] = useState('');
  const [commentsTaskId, setCommentsTaskId] = useState<string | null>(null);
  const [editTaskId, setEditTaskId] = useState<string | null>(null);
  const [deleteTaskId, setDeleteTaskId] = useState<string | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    if (focusComposerToken > 0) inputRef.current?.focus();
  }, [focusComposerToken]);

  const projectTasks = useMemo(
    () =>
      tasks
        .filter((task) => task.projectId === selectedProjectId)
        .sort((a, b) => a.order - b.order),
    [tasks, selectedProjectId],
  );

  const visibleTasks = projectTasks.filter((task) => {
    const matchesFilter =
      filter === 'all' ||
      (filter === 'active' && !task.completed) ||
      (filter === 'completed' && task.completed);
    return (
      matchesFilter && task.title.toLowerCase().includes(search.trim().toLowerCase())
    );
  });

  const activeCount = projectTasks.filter((task) => !task.completed).length;
  const completedCount = projectTasks.length - activeCount;
  const progress = projectTasks.length
    ? Math.round((completedCount / projectTasks.length) * 100)
    : 0;
  const commentsTask = projectTasks.find(({ id }) => id === commentsTaskId);
  const editTask = projectTasks.find(({ id }) => id === editTaskId);
  const deleteTask = projectTasks.find(({ id }) => id === deleteTaskId);
  const draggedTask = projectTasks.find(({ id }) => id === draggedTaskId);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    await createTask(title.trim());
    setTitle('');
    setFilter('active');
    inputRef.current?.focus();
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setDraggedTaskId(null);
    if (!over || active.id === over.id) return;

    const oldIndex = visibleTasks.findIndex(({ id }) => id === active.id);
    const newIndex = visibleTasks.findIndex(({ id }) => id === over.id);
    const reorderedTasks = arrayMove(visibleTasks, oldIndex, newIndex);
    void reorderTasks(reorderedTasks.map(({ id }) => id));
  };

  const filters: { value: TaskFilter; label: string; count: number }[] = [
    { value: 'active', label: 'Активные', count: activeCount },
    { value: 'completed', label: 'Выполненные', count: completedCount },
    { value: 'all', label: 'Все задачи', count: projectTasks.length },
  ];

  return (
    <section className="task-board" aria-label="Список задач">
      <form className="task-composer" onSubmit={handleSubmit}>
        <span className="task-composer__icon">
          <Plus size={21} />
        </span>
        <input
          ref={inputRef}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Добавить новую задачу…"
          maxLength={240}
          aria-label="Название новой задачи"
        />
        <button className="button button--primary" type="submit" disabled={!title.trim()}>
          Добавить
        </button>
      </form>

      <div className="task-board__toolbar">
        <div className="task-filters" role="tablist" aria-label="Фильтр задач">
          {filters.map((item) => (
            <button
              key={item.value}
              className={filter === item.value ? 'is-active' : ''}
              type="button"
              role="tab"
              aria-selected={filter === item.value}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
              <span>{item.count}</span>
            </button>
          ))}
        </div>
        <label className="task-search">
          <Search size={16} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Найти"
            aria-label="Найти задачу"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Очистить поиск"
            >
              <X size={14} />
            </button>
          )}
        </label>
      </div>

      {projectTasks.length > 0 && (
        <div className="task-progress">
          <div className="task-progress__track">
            <span style={{ width: `${progress}%` }} />
          </div>
          <span>
            {completedCount} из {projectTasks.length} · {progress}%
          </span>
        </div>
      )}

      <div className="task-list">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={({ active }: DragStartEvent) =>
            setDraggedTaskId(String(active.id))
          }
          onDragCancel={() => setDraggedTaskId(null)}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={visibleTasks} strategy={verticalListSortingStrategy}>
            {visibleTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onComments={() => setCommentsTaskId(task.id)}
                onEdit={() => setEditTaskId(task.id)}
                onDelete={() => setDeleteTaskId(task.id)}
              />
            ))}
          </SortableContext>
          <DragOverlay>
            {draggedTask && (
              <div className="task-row task-row--overlay">
                <GripVertical size={18} />
                <span>{draggedTask.title}</span>
              </div>
            )}
          </DragOverlay>
        </DndContext>

        {visibleTasks.length === 0 && (
          <div className="task-list-empty">
            {search || projectTasks.length === 0 ? (
              <>
                <span className="empty-illustration">
                  {search ? <Search size={30} /> : <ClipboardList size={30} />}
                </span>
                <h3>{search ? 'Ничего не найдено' : 'Здесь появятся ваши задачи'}</h3>
                <p>
                  {search
                    ? 'Попробуйте изменить запрос или выбрать другой фильтр.'
                    : 'Добавьте первую задачу в этот проект.'}
                </p>
                {!search && (
                  <button
                    className="button button--secondary button--small"
                    type="button"
                    onClick={() => inputRef.current?.focus()}
                  >
                    <Plus size={16} />
                    Добавить задачу
                  </button>
                )}
              </>
            ) : (
              <>
                <span className="empty-illustration empty-illustration--success">
                  <CheckCheck size={30} />
                </span>
                <h3>
                  {filter === 'active' ? 'Нет активных задач' : 'Нет выполненных задач'}
                </h3>
                <p>
                  {filter === 'active'
                    ? 'Все задачи в этом проекте завершены.'
                    : 'Завершённые задачи будут храниться здесь.'}
                </p>
              </>
            )}
          </div>
        )}
      </div>

      {commentsTask && (
        <TaskCommentsModal task={commentsTask} onClose={() => setCommentsTaskId(null)} />
      )}
      {editTask && <TaskModal task={editTask} onClose={() => setEditTaskId(null)} />}
      {deleteTask && (
        <ConfirmDialog
          title="Удалить задачу?"
          description={`«${deleteTask.title}» и все комментарии к ней будут удалены без возможности восстановления.`}
          confirmLabel="Удалить задачу"
          onClose={() => setDeleteTaskId(null)}
          onConfirm={async () => {
            await removeTask(deleteTask.id);
            setDeleteTaskId(null);
          }}
        />
      )}
    </section>
  );
}
