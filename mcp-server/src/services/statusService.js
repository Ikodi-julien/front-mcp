import {Status, syncDatabase } from '../models/index.js';

const statusService = {
    getAll: async () => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[statusService.getAll] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: 'Database not connected. Cannot retrieve statuses',
                    },
                ],
            };
        }

        try {
            const statuses = await Status.findAll({
                order: [['rank', 'ASC']],
            });

            if (statuses.length === 0) {
                console.log('[statusService.getAll] No statuses found');
                return {
                    content: [
                        {
                            type: 'text',
                            text: 'No statuses found',
                        },
                    ],
                };
            }

            const statusList = statuses
                .map(
                    (status) =>
                        `- [${status.id}] ${status.name} (value: ${status.value}, rank: ${status.rank})`,
                )
                .join('\n');

            console.log(`[statusService.getAll] Retrieved ${statuses.length} status(es)`);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Found ${statuses.length} status(es):\n${statusList}`,
                    },
                ],
            };
        } catch (error) {
            console.error('[statusService.getAll] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error retrieving statuses: ${error.message}`,
                    },
                ],
            };
        }
    },

    create: async ({ name, value, style, rank }) => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[statusService.create] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: `Database not connected. Cannot create status: ${name}`,
                    },
                ],
            };
        }

        try {
            const status = await Status.create({
                name,
                value,
                style: style || {},
                rank: rank || 0,
            });

            console.log(`[statusService.create] Created status: ${status.name} (id: ${status.id})`);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Created status: ${status.name} (id: ${status.id}, value: ${status.value}, rank: ${status.rank})`,
                    },
                ],
            };
        } catch (error) {
            console.error('[statusService.create] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error creating status: ${error.message}`,
                    },
                ],
            };
        }
    },

    update: async ({ statusId, name, value, style, rank }) => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[statusService.update] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: `Database not connected. Cannot update status ${statusId}`,
                    },
                ],
            };
        }

        try {
            const status = await Status.findByPk(statusId);
            if (!status) {
                console.error(`[statusService.update] Status with id ${statusId} not found`);
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Status with id ${statusId} not found`,
                        },
                    ],
                };
            }

            const updateData = {};
            if (name !== undefined) updateData.name = name;
            if (value !== undefined) updateData.value = value;
            if (style !== undefined) updateData.style = style;
            if (rank !== undefined) updateData.rank = rank;

            await status.update(updateData);
            console.log(`[statusService.update] Updated status ${statusId}: ${status.name}`);

            return {
                content: [
                    {
                        type: 'text',
                        text: `Updated status ${statusId}: ${status.name} (value: ${status.value}, rank: ${status.rank})`,
                    },
                ],
            };
        } catch (error) {
            console.error('[statusService.update] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error updating status: ${error.message}`,
                    },
                ],
            };
        }
    },

    delete: async ({ statusId }) => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[statusService.delete] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: `Database not connected. Cannot delete status ${statusId}`,
                    },
                ],
            };
        }

        try {
            const status = await Status.findByPk(statusId);
            if (!status) {
                console.error(`[statusService.delete] Status with id ${statusId} not found`);
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Status with id ${statusId} not found`,
                        },
                    ],
                };
            }

            const name = status.name;
            await status.destroy();
            console.log(`[statusService.delete] Deleted status ${statusId}: ${name}`);

            return {
                content: [
                    {
                        type: 'text',
                        text: `Deleted status ${statusId}: ${name}`,
                    },
                ],
            };
        } catch (error) {
            console.error('[statusService.delete] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error deleting status: ${error.message}`,
                    },
                ],
            };
        }
    },
};

export default statusService;
