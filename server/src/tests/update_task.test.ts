import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tasksTable } from '../db/schema';
import { type UpdateTaskInput, type CreateTaskInput } from '../schema';
import { updateTask } from '../handlers/update_task';
import { eq } from 'drizzle-orm';

// Test inputs
const testCreateInput: CreateTaskInput = {
  title: 'Test Task for Update'
};

describe('updateTask', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update task completion status to true', async () => {
    // Create a task first
    const createdTask = await db.insert(tasksTable)
      .values({
        title: testCreateInput.title,
        completed: false
      })
      .returning()
      .execute();

    const taskId = createdTask[0].id;

    // Update task to completed
    const updateInput: UpdateTaskInput = {
      id: taskId,
      completed: true
    };

    const result = await updateTask(updateInput);

    // Verify the result
    expect(result.id).toEqual(taskId);
    expect(result.title).toEqual(testCreateInput.title);
    expect(result.completed).toEqual(true);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update task completion status to false', async () => {
    // Create a completed task first
    const createdTask = await db.insert(tasksTable)
      .values({
        title: testCreateInput.title,
        completed: true
      })
      .returning()
      .execute();

    const taskId = createdTask[0].id;

    // Update task to not completed
    const updateInput: UpdateTaskInput = {
      id: taskId,
      completed: false
    };

    const result = await updateTask(updateInput);

    // Verify the result
    expect(result.id).toEqual(taskId);
    expect(result.title).toEqual(testCreateInput.title);
    expect(result.completed).toEqual(false);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save updated status to database', async () => {
    // Create a task first
    const createdTask = await db.insert(tasksTable)
      .values({
        title: testCreateInput.title,
        completed: false
      })
      .returning()
      .execute();

    const taskId = createdTask[0].id;

    // Update task
    const updateInput: UpdateTaskInput = {
      id: taskId,
      completed: true
    };

    await updateTask(updateInput);

    // Verify task was updated in database
    const tasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .execute();

    expect(tasks).toHaveLength(1);
    expect(tasks[0].id).toEqual(taskId);
    expect(tasks[0].title).toEqual(testCreateInput.title);
    expect(tasks[0].completed).toEqual(true);
    expect(tasks[0].created_at).toBeInstanceOf(Date);
  });

  it('should preserve task title and created_at when updating', async () => {
    // Create a task first
    const createdTask = await db.insert(tasksTable)
      .values({
        title: 'Important Task',
        completed: false
      })
      .returning()
      .execute();

    const taskId = createdTask[0].id;
    const originalTitle = createdTask[0].title;
    const originalCreatedAt = createdTask[0].created_at;

    // Update task completion status
    const updateInput: UpdateTaskInput = {
      id: taskId,
      completed: true
    };

    const result = await updateTask(updateInput);

    // Verify only completion status changed
    expect(result.id).toEqual(taskId);
    expect(result.title).toEqual(originalTitle);
    expect(result.completed).toEqual(true);
    expect(result.created_at).toEqual(originalCreatedAt);
  });

  it('should throw error when task does not exist', async () => {
    const updateInput: UpdateTaskInput = {
      id: 999, // Non-existent task ID
      completed: true
    };

    await expect(updateTask(updateInput)).rejects.toThrow(/task with id 999 not found/i);
  });

  it('should handle multiple status updates correctly', async () => {
    // Create a task first
    const createdTask = await db.insert(tasksTable)
      .values({
        title: 'Multi-update Task',
        completed: false
      })
      .returning()
      .execute();

    const taskId = createdTask[0].id;

    // First update: mark as completed
    let updateInput: UpdateTaskInput = {
      id: taskId,
      completed: true
    };

    let result = await updateTask(updateInput);
    expect(result.completed).toEqual(true);

    // Second update: mark as not completed
    updateInput = {
      id: taskId,
      completed: false
    };

    result = await updateTask(updateInput);
    expect(result.completed).toEqual(false);

    // Third update: mark as completed again
    updateInput = {
      id: taskId,
      completed: true
    };

    result = await updateTask(updateInput);
    expect(result.completed).toEqual(true);

    // Verify final state in database
    const tasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .execute();

    expect(tasks[0].completed).toEqual(true);
  });
});