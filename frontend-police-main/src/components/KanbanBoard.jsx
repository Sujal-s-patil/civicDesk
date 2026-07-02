import React, { useEffect, useRef, useState } from 'react';
import Sidebar from './Sidebar';
import { TaskCard } from './TaskCard';
import { getSessionUser } from '../api/client';
import { getComplaints, unassignOfficer, updateComplaintStatus } from '../api/policeApi';

const initialStatuses = ['Pending', 'In Progress', 'Resolved', 'Closed'];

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
                sessionStorage.setItem('userData', JSON.stringify({
                  ...userData,
                  complaint_id: null,
                  occupied: 0,
                }));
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
    <div className={`flex min-h-screen transition-all duration-300 ${sidebarExpanded ? 'pl-64' : 'pl-16'} bg-slate-100 dark:bg-slate-950`}>
      <Sidebar />
      <div className="flex grow gap-4 overflow-x-auto p-4 pt-6">
        {statuses.map((status) => (
          <Column
            key={status}
            status={status}
            tasks={tasks.filter((task) => task.status === status)}
            onTaskDrop={updateTaskOrder}
          />
        ))}
      </div>
    </div>
  );
};

const Column = ({ status, tasks, onTaskDrop }) => {
  const columnRef = useRef(null);
  const tasksContainerRef = useRef(null);
  const [dragOverIndex, setDragOverIndex] = useState(-1);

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
    <div
      ref={columnRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="flex h-full min-h-[70vh] w-72 flex-col rounded-[28px] bg-slate-100 p-4 shadow-lg dark:bg-slate-900"
    >
      <div className="mb-4 flex items-center justify-between gap-2 rounded-3xl bg-white/80 px-4 py-3 text-sm font-semibold uppercase text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-100">
        <span>{`${status.toUpperCase()} ${tasks.length}`}</span>
      </div>
      <div ref={tasksContainerRef} className="flex grow flex-col gap-3 overflow-y-auto">
        {dragOverIndex === 0 && tasks.length > 0 && <div className="h-1 rounded-full bg-indigo-500" />}
        {tasks.map((task, index) => (
          <React.Fragment key={task.id}>
            {index === 0 && dragOverIndex === 0 && <div className="h-1 rounded-full bg-indigo-500" />}
            <TaskCard task={task} />
            {dragOverIndex === index + 1 && <div className="h-1 rounded-full bg-indigo-500" />}
          </React.Fragment>
        ))}
        {dragOverIndex === tasks.length && tasks.length > 0 && <div className="h-1 rounded-full bg-indigo-500" />}
        {tasks.length === 0 && dragOverIndex === 0 && <div className="mt-1 h-1 rounded-full bg-indigo-500" />}
      </div>
    </div>
  );
};

export default KanbanBoard;
