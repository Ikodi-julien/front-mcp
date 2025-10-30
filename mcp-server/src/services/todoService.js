import { syncDatabase } from '../models/index.js';
import {Todo, Category, Status, Message} from '../models/index.js';

const todoService = {
    create: async ({
        userId,
        description,
        priority,
        statusId,
        categoryId,
        rank,
        deadline,
    }) => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[todoService.create] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: `Database not connected. Cannot create todo: ${description}`,
                    },
                ],
            };
        }

        try {
            await Todo.create({
                userId,
                description,
                priority,
                statusId,
                categoryId,
                rank,
                deadline,
            });
            console.log(`[todoService.create] Created todo: ${description}`);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Created todo: ${description} (priority: ${priority}, statusId: ${statusId}, rank: ${rank}, deadline: ${deadline})`,
                    },
                ],
            };
        } catch (error) {
            console.error('[todoService.create] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error creating todo: ${error.message}`,
                    },
                ],
            };
        }
    },

    update: async ({
        todoId,
        description,
        priority,
        statusId,
        categoryId,
        rank,
        deadline,
    }) => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[todoService.update] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: `Database not connected. Cannot update todo ${todoId}`,
                    },
                ],
            };
        }

        try {
            const todo = await Todo.findByPk(todoId);
            if (!todo) {
                console.error(`[todoService.update] Todo with id ${todoId} not found`);
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Todo with id ${todoId} not found`,
                        },
                    ],
                };
            }

            const updateData = {};
            if (description !== undefined) updateData.description = description;
            if (priority !== undefined) updateData.priority = priority;
            if (statusId !== undefined) updateData.statusId = statusId;
            if (categoryId !== undefined) updateData.categoryId = categoryId;
            if (rank !== undefined) updateData.rank = rank;
            if (deadline !== undefined) updateData.deadline = deadline;

            await todo.update(updateData);
            console.log(`[todoService.update] Updated todo ${todoId}: ${todo.description}`);

            return {
                content: [
                    {
                        type: 'text',
                        text: `Updated todo ${todoId}: ${todo.description} (priority: ${todo.priority}, statusId: ${todo.statusId}, rank: ${todo.rank}, deadline: ${todo.deadline})`,
                    },
                ],
            };
        } catch (error) {
            console.error('[todoService.update] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error updating todo: ${error.message}`,
                    },
                ],
            };
        }
    },

    delete: async ({ todoId }) => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[todoService.delete] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: `Database not connected. Cannot delete todo ${todoId}`,
                    },
                ],
            };
        }

        try {
            const todo = await Todo.findByPk(todoId);
            if (!todo) {
                console.error(`[todoService.delete] Todo with id ${todoId} not found`);
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Todo with id ${todoId} not found`,
                        },
                    ],
                };
            }

            const description = todo.description;
            await todo.destroy();
            console.log(`[todoService.delete] Deleted todo ${todoId}: ${description}`);

            return {
                content: [
                    {
                        type: 'text',
                        text: `Deleted todo ${todoId}: ${description}`,
                    },
                ],
            };
        } catch (error) {
            console.error('[todoService.delete] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error deleting todo: ${error.message}`,
                    },
                ],
            };
        }
    },

    getAll: async ({ userId }) => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[todoService.getAll] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: `Database not connected. Cannot retrieve todos`,
                    },
                ],
            };
        }

        try {
            const whereClause = userId ? { userId } : {};
            const todos = await Todo.findAll({
                where: whereClause,
                include: [
                    {
                        model: Category,
                        as: 'Category',
                        attributes: ['id', 'name', 'value'],
                    },
                    {
                        model: Status,
                        as: 'Status',
                        attributes: ['id', 'name', 'value', 'rank'],
                    },
                    {
                        model: Message,
                        as: 'Messages',
                        attributes: ['id', 'content', 'createdAt'],
                    },
                ],
            });

            if (todos.length === 0) {
                console.log(`[todoService.getAll] No todos found${userId ? ` for user ${userId}` : ''}`);
                return {
                    content: [
                        {
                            type: 'text',
                            text: userId
                                ? `No todos found for user ${userId}`
                                : 'No todos found',
                        },
                    ],
                };
            }

            const todoList = todos
                .map((todo) => {
                    const categoryName = todo.Category?.name || 'N/A';
                    const statusName = todo.Status?.name || 'N/A';
                    const messageCount = todo.Messages?.length || 0;

                    return `- [${todo.id}] ${todo.description}
  Priority: ${todo.priority} | Status: ${statusName} | Category: ${categoryName} | Rank: ${todo.rank}
  Deadline: ${todo.deadline || 'N/A'} | Messages: ${messageCount}`;
                })
                .join('\n\n');

            console.log(`[todoService.getAll] Retrieved ${todos.length} todo(s)${userId ? ` for user ${userId}` : ''}`);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Found ${todos.length} todo(s):\n\n${todoList}`,
                    },
                ],
            };
        } catch (error) {
            console.error('[todoService.getAll] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error retrieving todos: ${error.message}`,
                    },
                ],
            };
        }
    },
};
export default todoService;
