import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trash2, Plus, CheckCircle2, Circle } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import { useState, useEffect, useCallback } from 'react';
import type { Task, CreateTaskInput } from '../../server/src/schema';

function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const loadTasks = useCallback(async () => {
    try {
      const result = await trpc.getTasks.query();
      setTasks(result);
    } catch (error) {
      console.error('Failed to load tasks:', error);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    setIsLoading(true);
    try {
      const createTaskData: CreateTaskInput = {
        title: newTaskTitle.trim()
      };
      const newTask = await trpc.createTask.mutate(createTaskData);
      setTasks((prev: Task[]) => [...prev, newTask]);
      setNewTaskTitle('');
    } catch (error) {
      console.error('Failed to create task:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleTask = async (task: Task) => {
    try {
      const updatedTask = await trpc.updateTask.mutate({
        id: task.id,
        completed: !task.completed
      });
      setTasks((prev: Task[]) =>
        prev.map((t: Task) => t.id === task.id ? updatedTask : t)
      );
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    try {
      await trpc.deleteTask.mutate({ id: taskId });
      setTasks((prev: Task[]) => prev.filter((t: Task) => t.id !== taskId));
    } catch (error) {
      console.error('Failed to delete task:', error);
    }
  };

  const completedTasks = tasks.filter((t: Task) => t.completed);
  const pendingTasks = tasks.filter((t: Task) => !t.completed);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="container mx-auto max-w-2xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            ✅ Todo App
          </h1>
          <p className="text-gray-600">Stay organized and get things done!</p>
        </div>

        {/* Task Creation Form */}
        <Card className="mb-6 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Plus className="h-5 w-5 text-blue-600" />
              Add New Task
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateTask} className="flex gap-2">
              <Input
                placeholder="What needs to be done? 🎯"
                value={newTaskTitle}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setNewTaskTitle(e.target.value)
                }
                className="flex-1"
                disabled={isLoading}
              />
              <Button 
                type="submit" 
                disabled={isLoading || !newTaskTitle.trim()}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isLoading ? 'Adding...' : 'Add Task'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Task Statistics */}
        {tasks.length > 0 && (
          <div className="flex gap-4 mb-6">
            <Badge variant="secondary" className="text-sm py-1 px-3">
              📋 Total: {tasks.length}
            </Badge>
            <Badge variant="default" className="text-sm py-1 px-3 bg-yellow-500">
              ⏳ Pending: {pendingTasks.length}
            </Badge>
            <Badge variant="default" className="text-sm py-1 px-3 bg-green-500">
              ✅ Completed: {completedTasks.length}
            </Badge>
          </div>
        )}

        {/* Tasks List */}
        <div className="space-y-4">
          {tasks.length === 0 ? (
            <Card className="shadow-md">
              <CardContent className="py-12 text-center">
                <div className="text-6xl mb-4">📝</div>
                <h3 className="text-lg font-medium text-gray-600 mb-2">
                  No tasks yet!
                </h3>
                <p className="text-gray-500">
                  Add your first task above to get started.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Pending Tasks */}
              {pendingTasks.length > 0 && (
                <div>
                  <h2 className="text-lg font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <Circle className="h-5 w-5 text-yellow-500" />
                    Pending Tasks
                  </h2>
                  {pendingTasks.map((task: Task) => (
                    <Card key={task.id} className="mb-3 shadow-sm hover:shadow-md transition-shadow">
                      <CardContent className="py-4">
                        <div className="flex items-center gap-3">
                          <Checkbox
                            checked={task.completed}
                            onCheckedChange={() => handleToggleTask(task)}
                            className="h-5 w-5"
                          />
                          <span className="flex-1 text-gray-800 font-medium">
                            {task.title}
                          </span>
                          <div className="flex items-center gap-2 text-sm text-gray-500">
                            <span>{task.created_at.toLocaleDateString()}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteTask(task.id)}
                              className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {/* Completed Tasks */}
              {completedTasks.length > 0 && (
                <div>
                  <h2 className="text-lg font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    Completed Tasks
                  </h2>
                  {completedTasks.map((task: Task) => (
                    <Card key={task.id} className="mb-3 shadow-sm bg-green-50 border-green-200">
                      <CardContent className="py-4">
                        <div className="flex items-center gap-3">
                          <Checkbox
                            checked={task.completed}
                            onCheckedChange={() => handleToggleTask(task)}
                            className="h-5 w-5"
                          />
                          <span className="flex-1 text-gray-600 line-through">
                            {task.title}
                          </span>
                          <div className="flex items-center gap-2 text-sm text-gray-500">
                            <span>{task.created_at.toLocaleDateString()}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteTask(task.id)}
                              className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Progress Indicator */}
        {tasks.length > 0 && (
          <Card className="mt-8 shadow-md bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
            <CardContent className="py-6 text-center">
              <div className="text-2xl font-bold text-blue-600 mb-2">
                {Math.round((completedTasks.length / tasks.length) * 100)}%
              </div>
              <p className="text-blue-700 font-medium">
                Progress Complete 🎉
              </p>
              <div className="w-full bg-blue-200 rounded-full h-2 mt-3">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${(completedTasks.length / tasks.length) * 100}%`
                  }}
                ></div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export default App;