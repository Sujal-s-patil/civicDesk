import React, { useEffect, useRef, useState } from 'react';
import Sidebar from './Sidebar';
import { TaskCard } from './TaskCard';
import { getSessionUser } from '../api/client';
import { getComplaints, unassignOfficer, updateComplaintStatus } from '../api/policeApi';

const initialStatuses = ['Pending', 'In Progress', 'Resolved', 'Closed'];

const statusStyles = {
  Pending: {
    chip: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
    glow: 'from-amber-500/15 to-transparent',
    line: 'bg-amber-500',
  },
  'In Progress': {
    chip: 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300',
    glow: 'from-blue-500/15 to-transparent',
    line: 'bg-blue-500',
  },
  Resolved: {
    chip: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300',
    glow: 'from-emerald-500/15 to-transparent',
    line: 'bg-emerald-500',
  },
  Closed: {
    chip: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    glow: 'from-slate-400/10 to-transparent',
    line: 'bg-slate-400',
  },
};

const KanbanBoard = () => {
  const [tasks, setTasks] = useState([]);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [statuses] = useState(initialStatuses);

  useEffect(() => {
    let isMounted = true;

    const loadTasks = async () => {
      try {
        const data = await getComplaints();
        if (!isMounted) return;

        const formatted = (Array.isArray(data) ? data : []).map((task) => ({
          ...task,
          id: task.id ?? task.complaint_id,
        }));

        setTasks(formatted);
      } catch (error) {
        console.error('Error fetching tasks:', error);
      }
    };

    void loadTasks();

    return () => {
      isMounted = false;
    };
  }, []);

  const updateTaskOrder = (taskId, newStatus, dropIndex) => {
    setTasks((prevTasks) => {
      const tasksCopy = [...prevTasks];
      const taskIndex = tasksCopy.findIndex((t) => t.id === taskId);
      if (taskIndex === -1) return prevTasks;

      const task = { ...tasksCopy[taskIndex] };
      tasksCopy.splice(taskIndex, 1);

      const targetStatusTasks = tasksCopy.filter((t) => t.status === newStatus);
      let insertionIndex;

      if (dropIndex < 0 || dropIndex > targetStatusTasks.length) {
        const last = targetStatusTasks[targetStatusTasks.length - 1];
        insertionIndex = last ? tasksCopy.findIndex((t) => t.id === last.id) + 1 : tasksCopy.length;
      } else if (dropIndex === 0) {
        const first = targetStatusTasks[0];
        insertionIndex = first ? tasksCopy.findIndex((t) => t.id === first.id) : tasksCopy.length;
      } else {
        const precedingTask = targetStatusTasks[dropIndex - 1];
        insertionIndex = tasksCopy.findIndex((t) => t.id === precedingTask.id) + 1;
      }

      insertionIndex = Math.max(0, Math.min(tasksCopy.length, insertionIndex));
      tasksCopy.splice(insertionIndex, 0, { ...task, status: newStatus });

      return tasksCopy;
    });

    updateComplaintStatus(taskId, newStatus)
      .then(() => {
        if (newStatus === 'Closed') {
          unassignOfficer(taskId)
            .then(() => {
              const userData = getSessionUser();
              if (userData) {
                sessionStorage.setItem(
                  'userData',
                  JSON.stringify({
                    ...userData,
                    complaint_id: null,
                    occupied: 0,
                  })
                );
              }
            })
            .catch((err) => console.error('Error unassigning officers:', err));
        }
      })
      .catch((err) => console.error('Error updating task status:', err));
  };

  useEffect(() => {
    const handleSidebarStateChange = (e) => {
      if (e.detail && typeof e.detail.expanded === 'boolean') {
        setSidebarExpanded(e.detail.expanded);
      }
    };

    window.addEventListener('sidebarStateChange', handleSidebarStateChange);
    return () => window.removeEventListener('sidebarStateChange', handleSidebarStateChange);
  }, []);

  return (
    <div
      className={`min-h-screen bg-slate-100 text-slate-900 transition-all duration-300 dark:bg-slate-950 dark:text-slate-100 ${
        sidebarExpanded ? 'pl-64' : 'pl-16'
      }`}
    >
      <Sidebar />

      <main className="flex min-h-screen flex-col p-4 md:p-5">
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Complaint Dashboard</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Track, update, and move complaints across investigation stages.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {statuses.map((status) => {
              const count = tasks.filter((task) => task.status === status).length;
              return (
                <span
                  key={status}
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    statusStyles[status]?.chip ||
                    'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {status}: {count}
                </span>
              );
            })}
          </div>
        </div>

        <div className="grid min-h-[calc(100vh-120px)] grid-cols-1 gap-4 xl:grid-cols-4">
          {statuses.map((status) => (
            <Column
              key={status}
              status={status}
              tasks={tasks.filter((task) => task.status === status)}
              onTaskDrop={updateTaskOrder}
            />
          ))}
        </div>
      </main>
    </div>
  );
};

const Column = ({ status, tasks, onTaskDrop }) => {
  const columnRef = useRef(null);
  const tasksContainerRef = useRef(null);
  const [dragOverIndex, setDragOverIndex] = useState(-1);

  const currentStyle = statusStyles[status] || {
    chip: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    glow: 'from-slate-400/10 to-transparent',
    line: 'bg-indigo-500',
  };

  const handleDragLeave = (e) => {
    if (!columnRef.current?.contains(e.relatedTarget)) {
      setDragOverIndex(-1);
    }
  };

  const handleDragOver = (e) => {
    if (!e.dataTransfer.types.includes('application/json')) return;

    e.preventDefault();
    e.stopPropagation();

    const tasksContainer = tasksContainerRef.current;
    if (!tasksContainer) return;

    const rect = tasksContainer.getBoundingClientRect();
    const scrollTop = tasksContainer.scrollTop;
    const y = e.clientY - rect.top + scrollTop;

    let newIndex = tasks.length;
    const taskElements = Array.from(tasksContainer.querySelectorAll('[data-task-id]'));

    for (let i = 0; i < taskElements.length; i++) {
      const card = taskElements[i];
      const cardTop = card.offsetTop;
      const cardHeight = card.offsetHeight;
      const cardMidY = cardTop + cardHeight / 2;

      if (y < cardMidY) {
        newIndex = i;
        break;
      }
    }

    if (newIndex !== dragOverIndex) {
      setDragOverIndex(newIndex);
    }
  };

  const handleDrop = (e) => {
    if (!e.dataTransfer.types.includes('application/json')) return;

    e.preventDefault();
    e.stopPropagation();

    try {
      const taskDataString = e.dataTransfer.getData('application/json');
      if (!taskDataString) {
        setDragOverIndex(-1);
        return;
      }

      const taskData = JSON.parse(taskDataString);
      const dropIndex = dragOverIndex === -1 ? tasks.length : dragOverIndex;
      const taskExists = tasks.some((task, index) => task.id === taskData.id && index === dropIndex);
      const taskOriginStatus = tasks.find((t) => t.id === taskData.id)?.status;

      if (!taskExists || taskOriginStatus !== status) {
        onTaskDrop(taskData.id, status, dropIndex);
      }
    } catch (error) {
      console.error('Drop error:', error);
    }

    setDragOverIndex(-1);
  };

  return (
    <section
      ref={columnRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="flex min-h-[72vh] min-w-0 flex-col overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className={`bg-gradient-to-r ${currentStyle.glow} px-4 pb-3 pt-4`}>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
              {status}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {tasks.length} complaint{tasks.length !== 1 ? 's' : ''}
            </p>
          </div>

          <span
            className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full px-3 text-xs font-bold ${currentStyle.chip}`}
          >
            {tasks.length}
          </span>
        </div>
      </div>

      <div
        ref={tasksContainerRef}
        className="flex flex-1 flex-col gap-3 overflow-y-auto px-3 pb-3"
      >
        {dragOverIndex === 0 && (
          <div className={`h-1.5 rounded-full ${currentStyle.line}`} />
        )}

        {tasks.length > 0 ? (
          tasks.map((task, index) => (
            <React.Fragment key={task.id}>
              <TaskCard task={task} />
              {dragOverIndex === index + 1 && (
                <div className={`h-1.5 rounded-full ${currentStyle.line}`} />
              )}
            </React.Fragment>
          ))
        ) : (
          <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center dark:border-slate-700 dark:bg-slate-950/40">
            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                No complaints
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Drag a complaint here to move it into {status}.
              </p>
            </div>
          </div>
        )}

        {dragOverIndex === tasks.length && tasks.length > 0 && (
          <div className={`h-1.5 rounded-full ${currentStyle.line}`} />
        )}
      </div>
    </section>
  );
};

export default KanbanBoard;