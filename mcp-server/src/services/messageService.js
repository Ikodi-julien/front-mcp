import {Message, syncDatabase } from '../models/index.js';

const messageService = {
    create: async ({ todoId, content }) => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[messageService.create] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: `Database not connected. Cannot create message for todo ${todoId}`,
                    },
                ],
            };
        }

        try {
            const message = await Message.create({
                todo_id: todoId,
                content,
            });

            console.log(`[messageService.create] Created message for todo ${todoId} (id: ${message.id})`);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Created message: ${message.content} (id: ${message.id}, todo_id: ${message.todo_id})`,
                    },
                ],
            };
        } catch (error) {
            console.error('[messageService.create] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error creating message: ${error.message}`,
                    },
                ],
            };
        }
    },

    getAll: async ({ todoId }) => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[messageService.getAll] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: 'Database not connected. Cannot retrieve messages',
                    },
                ],
            };
        }

        try {
            const whereClause = todoId ? { todo_id: todoId } : {};
            const messages = await Message.findAll({
                where: whereClause,
                order: [['createdAt', 'ASC']],
            });

            if (messages.length === 0) {
                console.log(`[messageService.getAll] No messages found${todoId ? ` for todo ${todoId}` : ''}`);
                return {
                    content: [
                        {
                            type: 'text',
                            text: todoId
                                ? `No messages found for todo ${todoId}`
                                : 'No messages found',
                        },
                    ],
                };
            }

            const messageList = messages
                .map(
                    (message) =>
                        `- [${message.id}] (todo: ${message.todo_id}) ${message.content}`,
                )
                .join('\n');

            console.log(`[messageService.getAll] Retrieved ${messages.length} message(s)${todoId ? ` for todo ${todoId}` : ''}`);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Found ${messages.length} message(s):\n${messageList}`,
                    },
                ],
            };
        } catch (error) {
            console.error('[messageService.getAll] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error retrieving messages: ${error.message}`,
                    },
                ],
            };
        }
    },

    update: async ({ messageId, content }) => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[messageService.update] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: `Database not connected. Cannot update message ${messageId}`,
                    },
                ],
            };
        }

        try {
            const message = await Message.findByPk(messageId);
            if (!message) {
                console.error(`[messageService.update] Message with id ${messageId} not found`);
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Message with id ${messageId} not found`,
                        },
                    ],
                };
            }

            await message.update({ content });
            console.log(`[messageService.update] Updated message ${messageId}`);

            return {
                content: [
                    {
                        type: 'text',
                        text: `Updated message ${messageId}: ${message.content}`,
                    },
                ],
            };
        } catch (error) {
            console.error('[messageService.update] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error updating message: ${error.message}`,
                    },
                ],
            };
        }
    },

    delete: async ({ messageId }) => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[messageService.delete] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: `Database not connected. Cannot delete message ${messageId}`,
                    },
                ],
            };
        }

        try {
            const message = await Message.findByPk(messageId);
            if (!message) {
                console.error(`[messageService.delete] Message with id ${messageId} not found`);
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Message with id ${messageId} not found`,
                        },
                    ],
                };
            }

            const content = message.content;
            await message.destroy();
            console.log(`[messageService.delete] Deleted message ${messageId}: ${content}`);

            return {
                content: [
                    {
                        type: 'text',
                        text: `Deleted message ${messageId}: ${content}`,
                    },
                ],
            };
        } catch (error) {
            console.error('[messageService.delete] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error deleting message: ${error.message}`,
                    },
                ],
            };
        }
    },
};

export default messageService;
