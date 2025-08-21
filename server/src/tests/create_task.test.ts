import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tasksTable } from '../db/schema';
import { type CreateTaskInput } from '../schema';
import { createTask } from '../handlers/create_task';
import { eq } from 'drizzle-orm';

// Simple test input
const testInput: CreateTaskInput = {
  title: 'Test Task'
};

describe('createTask', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a task', async () => {
    const result = await createTask(testInput);

    // Basic field validation
    expect(result.title).toEqual('Test Task');
    expect(result.completed).toEqual(false);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save task to database', async () => {
    const result = await createTask(testInput);

    // Query using proper drizzle syntax
    const tasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, result.id))
      .execute();

    expect(tasks).toHaveLength(1);
    expect(tasks[0].title).toEqual('Test Task');
    expect(tasks[0].completed).toEqual(false);
    expect(tasks[0].created_at).toBeInstanceOf(Date);
  });

  it('should create task with correct default values', async () => {
    const result = await createTask({
      title: 'Another Test Task'
    });

    // Verify defaults are applied correctly
    expect(result.completed).toBe(false);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.id).toBeGreaterThan(0);
  });

  it('should handle special characters in title', async () => {
    const specialTitle = 'Task with special chars: !@#$%^&*()';
    const result = await createTask({
      title: specialTitle
    });

    expect(result.title).toEqual(specialTitle);

    // Verify in database
    const tasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, result.id))
      .execute();

    expect(tasks[0].title).toEqual(specialTitle);
  });

  it('should create multiple tasks with unique IDs', async () => {
    const task1 = await createTask({ title: 'First Task' });
    const task2 = await createTask({ title: 'Second Task' });

    expect(task1.id).not.toEqual(task2.id);
    expect(task1.title).toEqual('First Task');
    expect(task2.title).toEqual('Second Task');

    // Verify both tasks exist in database
    const allTasks = await db.select().from(tasksTable).execute();
    expect(allTasks).toHaveLength(2);
  });
});