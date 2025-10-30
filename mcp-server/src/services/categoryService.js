import {Category,  syncDatabase } from '../models/index.js';

const categoryService = {
    getAll: async () => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[categoryService.getAll] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: 'Database not connected. Cannot retrieve categories',
                    },
                ],
            };
        }

        try {
            const categories = await Category.findAll();

            if (categories.length === 0) {
                console.log('[categoryService.getAll] No categories found');
                return {
                    content: [
                        {
                            type: 'text',
                            text: 'No categories found',
                        },
                    ],
                };
            }

            const categoryList = categories
                .map(
                    (category) =>
                        `- [${category.id}] ${category.name} (value: ${category.value})`,
                )
                .join('\n');

            console.log(`[categoryService.getAll] Retrieved ${categories.length} categor(y/ies)`);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Found ${categories.length} categor(y/ies):\n${categoryList}`,
                    },
                ],
            };
        } catch (error) {
            console.error('[categoryService.getAll] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error retrieving categories: ${error.message}`,
                    },
                ],
            };
        }
    },

    create: async ({ name, value }) => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[categoryService.create] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: `Database not connected. Cannot create category: ${name}`,
                    },
                ],
            };
        }

        try {
            const category = await Category.create({
                name,
                value,
            });

            console.log(`[categoryService.create] Created category: ${category.name} (id: ${category.id})`);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Created category: ${category.name} (id: ${category.id}, value: ${category.value})`,
                    },
                ],
            };
        } catch (error) {
            console.error('[categoryService.create] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error creating category: ${error.message}`,
                    },
                ],
            };
        }
    },

    update: async ({ categoryId, name, value }) => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[categoryService.update] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: `Database not connected. Cannot update category ${categoryId}`,
                    },
                ],
            };
        }

        try {
            const category = await Category.findByPk(categoryId);
            if (!category) {
                console.error(`[categoryService.update] Category with id ${categoryId} not found`);
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Category with id ${categoryId} not found`,
                        },
                    ],
                };
            }

            const updateData = {};
            if (name !== undefined) updateData.name = name;
            if (value !== undefined) updateData.value = value;

            await category.update(updateData);
            console.log(`[categoryService.update] Updated category ${categoryId}: ${category.name}`);

            return {
                content: [
                    {
                        type: 'text',
                        text: `Updated category ${categoryId}: ${category.name} (value: ${category.value})`,
                    },
                ],
            };
        } catch (error) {
            console.error('[categoryService.update] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error updating category: ${error.message}`,
                    },
                ],
            };
        }
    },

    delete: async ({ categoryId }) => {
        const dbConnected = await syncDatabase();
        if (!dbConnected) {
            console.error('[categoryService.delete] Database not connected');
            return {
                content: [
                    {
                        type: 'text',
                        text: `Database not connected. Cannot delete category ${categoryId}`,
                    },
                ],
            };
        }

        try {
            const category = await Category.findByPk(categoryId);
            if (!category) {
                console.error(`[categoryService.delete] Category with id ${categoryId} not found`);
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Category with id ${categoryId} not found`,
                        },
                    ],
                };
            }

            const name = category.name;
            await category.destroy();
            console.log(`[categoryService.delete] Deleted category ${categoryId}: ${name}`);

            return {
                content: [
                    {
                        type: 'text',
                        text: `Deleted category ${categoryId}: ${name}`,
                    },
                ],
            };
        } catch (error) {
            console.error('[categoryService.delete] Error:', error.message, error.stack);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error deleting category: ${error.message}`,
                    },
                ],
            };
        }
    },
};

export default categoryService;
