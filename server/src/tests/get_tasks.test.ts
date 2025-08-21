import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tasksTable } from '../db/schema';
import { getTasks } from '../handlers/get_tasks';

describe('getTasks', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no tasks exist', async () => {
    const result = await getTasks();

    expect(result).toEqual([]);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return all tasks from database', async () => {
    // Create test tasks
    await db.insert(tasksTable)
      .values([
        { title: 'Task 1', completed: false },
        { title: 'Task 2', completed: true },
        { title: 'Task 3', completed: false }
      ])
      .execute();

    const result = await getTasks();

    expect(result).toHaveLength(3);
    expect(result.map(task => task.title)).toContain('Task 1');
    expect(result.map(task => task.title)).toContain('Task 2');
    expect(result.map(task => task.title)).toContain('Task 3');
  });

  it('should return tasks with correct field types', async () => {
    // Create a test task
    await db.insert(tasksTable)
      .values({ title: 'Test Task', completed: true })
      .execute();

    const result = await getTasks();

    expect(result).toHaveLength(1);
    const task = result[0];

    expect(typeof task.id).toBe('number');
    expect(typeof task.title).toBe('string');
    expect(typeof task.completed).toBe('boolean');
    expect(task.created_at).toBeInstanceOf(Date);
    expect(task.title).toBe('Test Task');
    expect(task.completed).toBe(true);
  });

  it('should return tasks ordered by creation date (newest first)', async () => {
    // Create tasks with slight delay to ensure different timestamps
    await db.insert(tasksTable)
      .values({ title: 'First Task', completed: false })
      .execute();

    // Small delay to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    await db.insert(tasksTable)
      .values({ title: 'Second Task', completed: true })
      .execute();

    await new Promise(resolve => setTimeout(resolve, 10));

    await db.insert(tasksTable)
      .values({ title: 'Third Task', completed: false })
      .execute();

    const result = await getTasks();

    expect(result).toHaveLength(3);
    
    // Verify ordering - newest first
    expect(result[0].title).toBe('Third Task');
    expect(result[1].title).toBe('Second Task');
    expect(result[2].title).toBe('First Task');

    // Verify timestamps are in descending order
    expect(result[0].created_at >= result[1].created_at).toBe(true);
    expect(result[1].created_at >= result[2].created_at).toBe(true);
  });

  it('should handle both completed and incomplete tasks correctly', async () => {
    // Create mix of completed and incomplete tasks
    await db.insert(tasksTable)
      .values([
        { title: 'Incomplete Task 1', completed: false },
        { title: 'Completed Task 1', completed: true },
        { title: 'Incomplete Task 2', completed: false },
        { title: 'Completed Task 2', completed: true }
      ])
      .execute();

    const result = await getTasks();

    expect(result).toHaveLength(4);

    const completedTasks = result.filter(task => task.completed);
    const incompleteTasks = result.filter(task => !task.completed);

    expect(completedTasks).toHaveLength(2);
    expect(incompleteTasks).toHaveLength(2);

    // Verify boolean values are correct
    completedTasks.forEach(task => {
      expect(task.completed).toBe(true);
      expect(typeof task.completed).toBe('boolean');
    });

    incompleteTasks.forEach(task => {
      expect(task.completed).toBe(false);
      expect(typeof task.completed).toBe('boolean');
    });
  });

  it('should return tasks with valid created_at timestamps', async () => {
    const beforeCreation = new Date();
    
    await db.insert(tasksTable)
      .values({ title: 'Timestamped Task', completed: false })
      .execute();

    const afterCreation = new Date();
    const result = await getTasks();

    expect(result).toHaveLength(1);
    const task = result[0];

    expect(task.created_at).toBeInstanceOf(Date);
    expect(task.created_at >= beforeCreation).toBe(true);
    expect(task.created_at <= afterCreation).toBe(true);
  });
});