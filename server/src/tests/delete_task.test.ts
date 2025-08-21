import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tasksTable } from '../db/schema';
import { type DeleteTaskInput } from '../schema';
import { deleteTask } from '../handlers/delete_task';
import { eq } from 'drizzle-orm';

// Simple test input
const testInput: DeleteTaskInput = {
  id: 1,
};

describe('deleteTask', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an existing task successfully', async () => {
    // First, create a task to delete
    const createResult = await db.insert(tasksTable)
      .values({
        title: 'Task to delete',
        completed: false
      })
      .returning()
      .execute();

    const taskId = createResult[0].id;

    // Delete the task
    const result = await deleteTask({ id: taskId });

    // Should return success
    expect(result.success).toBe(true);

    // Verify task is actually deleted from database
    const tasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .execute();

    expect(tasks).toHaveLength(0);
  });

  it('should return false when trying to delete non-existent task', async () => {
    // Try to delete a task that doesn't exist
    const result = await deleteTask({ id: 999 });

    // Should return false for non-existent task
    expect(result.success).toBe(false);
  });

  it('should handle multiple task deletions correctly', async () => {
    // Create multiple tasks
    const task1 = await db.insert(tasksTable)
      .values({ title: 'Task 1', completed: false })
      .returning()
      .execute();

    const task2 = await db.insert(tasksTable)
      .values({ title: 'Task 2', completed: true })
      .returning()
      .execute();

    // Delete first task
    const result1 = await deleteTask({ id: task1[0].id });
    expect(result1.success).toBe(true);

    // Delete second task
    const result2 = await deleteTask({ id: task2[0].id });
    expect(result2.success).toBe(true);

    // Verify both tasks are deleted
    const remainingTasks = await db.select()
      .from(tasksTable)
      .execute();

    expect(remainingTasks).toHaveLength(0);
  });

  it('should not affect other tasks when deleting specific task', async () => {
    // Create multiple tasks
    const task1 = await db.insert(tasksTable)
      .values({ title: 'Task 1', completed: false })
      .returning()
      .execute();

    const task2 = await db.insert(tasksTable)
      .values({ title: 'Task 2', completed: true })
      .returning()
      .execute();

    const task3 = await db.insert(tasksTable)
      .values({ title: 'Task 3', completed: false })
      .returning()
      .execute();

    // Delete only the middle task
    const result = await deleteTask({ id: task2[0].id });
    expect(result.success).toBe(true);

    // Verify only the correct task was deleted
    const remainingTasks = await db.select()
      .from(tasksTable)
      .execute();

    expect(remainingTasks).toHaveLength(2);
    
    const remainingIds = remainingTasks.map(task => task.id);
    expect(remainingIds).toContain(task1[0].id);
    expect(remainingIds).toContain(task3[0].id);
    expect(remainingIds).not.toContain(task2[0].id);
  });

  it('should delete completed tasks as well as incomplete ones', async () => {
    // Create a completed task
    const completedTask = await db.insert(tasksTable)
      .values({
        title: 'Completed task to delete',
        completed: true
      })
      .returning()
      .execute();

    // Delete the completed task
    const result = await deleteTask({ id: completedTask[0].id });

    // Should successfully delete completed task
    expect(result.success).toBe(true);

    // Verify task is deleted
    const tasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, completedTask[0].id))
      .execute();

    expect(tasks).toHaveLength(0);
  });
});