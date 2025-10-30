import {
    McpServer,
    ResourceTemplate,
} from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import todoService from './services/todoService.js';
import statusService from './services/statusService.js';
import categoryService from './services/categoryService.js';
import messageService from './services/messageService.js';

class MCPServerManager {
    constructor() {
        this.server = null;
        this.transport = null;
        this.activeSessions = new Map();
        this.cleanupInterval = null;
    }

    create() {
        console.log('Creating new MCP server instance...');

        // Create new MCP server
        this.server = new McpServer({
            name: 'mcp-server',
            version: '1.0.0',
            capabilities: {
                tools: {},
                resources: {},
            },
        });

        // Register tools
        this.registerTools();

        // Create new transport with session management
        this.transport = new StreamableHTTPServerTransport({
            sessionIdGenerator: () => {
                const sessionId = randomUUID();
                const timestamp = Date.now();

                // Register active session
                this.activeSessions.set(sessionId, {
                    id: sessionId,
                    createdAt: timestamp,
                    lastActivity: timestamp,
                    clientInfo: null
                });

                console.log(`New session created: ${sessionId}`);
                return sessionId;
            },
        });

        // Add session management methods
        this.addSessionMethods();

        // Connect server to transport
        this.server.connect(this.transport);

        // Start cleanup interval
        this.startCleanupInterval();

        console.log('MCP server instance created successfully');
        return this.transport;
    }

    registerTools() {
        // Create todo tool
        this.server.tool(
            'create-todo',
            'Créer une nouvelle tâche (todo). Utilisez cet outil pour ajouter une tâche à la liste de tâches d\'un utilisateur avec sa description, priorité, statut, catégorie et éventuellement une date limite.',
            {
                userId: z.number().describe('Identifiant de l\'utilisateur qui crée la tâche'),
                description: z.string().describe('Description détaillée de la tâche à accomplir'),
                priority: z.number().min(1).max(5).describe('Niveau de priorité de la tâche (1 = très haute, 5 = faible)'),
                statusId: z.number().describe('Identifiant du statut de la tâche (par exemple : à faire, en cours, terminé)'),
                categoryId: z.number().describe('Identifiant de la catégorie de la tâche (par exemple : travail, personnel, urgent)'),
                rank: z.number().optional().describe('Position de la tâche dans la liste pour l\'ordre d\'affichage (optionnel)'),
                deadline: z.string().optional().describe('Date limite pour accomplir la tâche au format AAAA-MM-JJ (optionnel)'),
            },
            async (props) => todoService.create(props),
        );

        // Update todo tool
        this.server.tool(
            'update-todo',
            'Modifier une tâche existante. Utilisez cet outil pour mettre à jour les informations d\'une tâche (description, priorité, statut, catégorie, ordre ou date limite). Tous les paramètres sont optionnels sauf l\'ID de la tâche.',
            {
                todoId: z.number().describe('Identifiant unique de la tâche à modifier'),
                description: z.string().optional().describe('Nouvelle description de la tâche (optionnel)'),
                priority: z.number().min(1).max(5).optional().describe('Nouveau niveau de priorité entre 1 et 5 (optionnel)'),
                statusId: z.number().optional().describe('Nouvel identifiant du statut (optionnel)'),
                categoryId: z.number().optional().describe('Nouvel identifiant de la catégorie (optionnel)'),
                rank: z.number().optional().describe('Nouvelle position dans la liste (optionnel)'),
                deadline: z.string().optional().describe('Nouvelle date limite au format AAAA-MM-JJ (optionnel)'),
            },
            async (props) => todoService.update(props),
        );

        // Delete todo tool
        this.server.tool(
            'delete-todo',
            'Supprimer définitivement une tâche. Utilisez cet outil pour effacer une tâche de la base de données. Cette action est irréversible.',
            {
                todoId: z.number().describe('Identifiant unique de la tâche à supprimer'),
            },
            async (props) => todoService.delete(props),
        );

        // Get todos tool
        this.server.tool(
            'get-todos',
            'Récupérer la liste des tâches. Utilisez cet outil pour obtenir toutes les tâches d\'un utilisateur spécifique. Retourne un tableau contenant toutes les informations des tâches (description, priorité, statut, catégorie, etc.).',
            {
                userId: z.number().optional().describe('Identifiant de l\'utilisateur pour filtrer uniquement ses tâches (obligatoire, si omis retourne toutes les tâches)'),
            },
            async (props) => todoService.getAll(props),
        );

        // Status tools
        this.server.tool(
            'get-statuses',
            'Récupérer la liste de tous les statuts disponibles avec leurs ids. Utilisez cet outil pour obtenir les différents statuts possibles pour les tâches (par exemple : à faire, en cours, terminé, etc.) avec leurs propriétés de style et ordre d\'affichage.',
            {},
            async (props) => statusService.getAll(props),
        );

        this.server.tool(
            'create-status',
            'Créer un nouveau statut. Utilisez cet outil pour ajouter un nouveau type de statut qui pourra être assigné aux tâches (par exemple : "en attente", "validé", "annulé", etc.) avec son style d\'affichage personnalisé.',
            {
                name: z.string().describe('Nom d\'affichage du statut (exemple : "En cours")'),
                value: z.string().describe('Valeur technique du statut (exemple : "in_progress")'),
                style: z.record(z.any()).optional().describe('Objet JSON définissant le style CSS du statut (couleur, icône, etc.) (optionnel)'),
                rank: z.number().optional().describe('Position du statut dans l\'ordre d\'affichage (optionnel)'),
            },
            async (props) => statusService.create(props),
        );

        this.server.tool(
            'update-status',
            'Modifier un statut existant. Utilisez cet outil pour mettre à jour les propriétés d\'un statut (nom, valeur technique, style d\'affichage ou ordre). Tous les paramètres sont optionnels sauf l\'ID du statut.',
            {
                statusId: z.number().describe('Identifiant unique du statut à modifier'),
                name: z.string().optional().describe('Nouveau nom d\'affichage du statut (optionnel)'),
                value: z.string().optional().describe('Nouvelle valeur technique du statut (optionnel)'),
                style: z.record(z.any()).optional().describe('Nouvel objet JSON de style CSS (optionnel)'),
                rank: z.number().optional().describe('Nouvelle position dans l\'ordre d\'affichage (optionnel)'),
            },
            async (props) => statusService.update(props),
        );

        this.server.tool(
            'delete-status',
            'Supprimer définitivement un statut. Utilisez cet outil pour effacer un statut de la base de données. Attention : cette action est irréversible et peut affecter les tâches utilisant ce statut.',
            {
                statusId: z.number().describe('Identifiant unique du statut à supprimer'),
            },
            async (props) => statusService.delete(props),
        );

        // Category tools
        this.server.tool(
            'get-categories',
            'Récupérer la liste de toutes les catégories disponibles. Utilisez cet outil pour obtenir les différentes catégories possibles pour organiser les tâches (par exemple : travail, personnel, urgent, loisirs, etc.).',
            {},
            async (props) => categoryService.getAll(props),
        );

        this.server.tool(
            'create-category',
            'Créer une nouvelle catégorie. Utilisez cet outil pour ajouter un nouveau type de catégorie qui permettra de classer et organiser les tâches (par exemple : "Projet X", "Formation", "Maintenance", etc.).',
            {
                name: z.string().describe('Nom d\'affichage de la catégorie (exemple : "Travail")'),
                value: z.string().describe('Valeur technique de la catégorie (exemple : "work")'),
            },
            async (props) => categoryService.create(props),
        );

        this.server.tool(
            'update-category',
            'Modifier une catégorie existante. Utilisez cet outil pour mettre à jour le nom d\'affichage ou la valeur technique d\'une catégorie. Tous les paramètres sont optionnels sauf l\'ID de la catégorie.',
            {
                categoryId: z.number().describe('Identifiant unique de la catégorie à modifier'),
                name: z.string().optional().describe('Nouveau nom d\'affichage de la catégorie (optionnel)'),
                value: z.string().optional().describe('Nouvelle valeur technique de la catégorie (optionnel)'),
            },
            async (props) => categoryService.update(props),
        );

        this.server.tool(
            'delete-category',
            'Supprimer définitivement une catégorie. Utilisez cet outil pour effacer une catégorie de la base de données. Attention : cette action est irréversible et peut affecter les tâches utilisant cette catégorie.',
            {
                categoryId: z.number().describe('Identifiant unique de la catégorie à supprimer'),
            },
            async (props) => categoryService.delete(props),
        );

        // Message tools
        this.server.tool(
            'create-message',
            'Créer un nouveau message attaché à une tâche. Utilisez cet outil pour ajouter un commentaire, une note ou une information complémentaire à une tâche existante. Utile pour le suivi et la communication.',
            {
                todoId: z.number().describe('Identifiant de la tâche à laquelle attacher le message'),
                content: z.string().describe('Contenu textuel du message ou commentaire'),
            },
            async (props) => messageService.create(props),
        );

        this.server.tool(
            'get-messages',
            'Récupérer la liste des messages. Utilisez cet outil pour obtenir tous les messages ou filtrer les messages d\'une tâche spécifique. Retourne les commentaires et notes avec leur contenu et date de création.',
            {
                todoId: z.number().optional().describe('Identifiant de la tâche pour filtrer uniquement ses messages (optionnel, si omis retourne tous les messages)'),
            },
            async (props) => messageService.getAll(props),
        );

        this.server.tool(
            'update-message',
            'Modifier un message existant. Utilisez cet outil pour corriger ou mettre à jour le contenu d\'un commentaire ou d\'une note attachée à une tâche.',
            {
                messageId: z.number().describe('Identifiant unique du message à modifier'),
                content: z.string().describe('Nouveau contenu textuel du message'),
            },
            async (props) => messageService.update(props),
        );

        this.server.tool(
            'delete-message',
            'Supprimer définitivement un message. Utilisez cet outil pour effacer un commentaire ou une note d\'une tâche. Cette action est irréversible.',
            {
                messageId: z.number().describe('Identifiant unique du message à supprimer'),
            },
            async (props) => messageService.delete(props),
        );
    }

    addSessionMethods() {
        const self = this;

        this.transport.closeAllSessions = async function() {
            console.log(`Closing ${self.activeSessions.size} active sessions`);
            for (const [sessionId, session] of self.activeSessions) {
                try {
                    console.log(`Closing session: ${sessionId}`);
                } catch (error) {
                    console.error(`Error closing session ${sessionId}:`, error);
                }
            }
            self.activeSessions.clear();
        };
    }

    startCleanupInterval() {
        // Clear existing interval if any
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
        }

        // Auto cleanup inactive sessions
        this.cleanupInterval = setInterval(() => {
            const now = Date.now();
            const timeout = 30 * 60 * 1000; // 30 minutes

            for (const [sessionId, session] of this.activeSessions) {
                if (now - session.lastActivity > timeout) {
                    console.log(`Removing inactive session: ${sessionId}`);
                    this.activeSessions.delete(sessionId);
                }
            }
        }, 5 * 60 * 1000); // Check every 5 minutes
    }

    async reset() {
        console.log('Starting complete MCP server reset...');

        try {
            // 1. Close all active sessions
            if (this.transport && this.transport.closeAllSessions) {
                await this.transport.closeAllSessions();
            }

            // 2. Stop cleanup interval
            if (this.cleanupInterval) {
                clearInterval(this.cleanupInterval);
                this.cleanupInterval = null;
            }

            // 3. Close current server and transport
            if (this.server) {
                console.log('Closing MCP server...');
                await this.server.close();
            }

            if (this.transport) {
                console.log('Closing transport...');
                await this.transport.close();
            }

            // 4. Clear references
            this.server = null;
            this.transport = null;
            this.activeSessions.clear();

            // 5. Create completely new instance
            console.log('Creating new MCP server instance after reset...');
            const newTransport = this.create();

            console.log('MCP server reset completed successfully');
            return newTransport;

        } catch (error) {
            console.error('Error during MCP server reset:', error);
            throw error;
        }
    }

    getTransport() {
        return this.transport;
    }

    getServer() {
        return this.server;
    }

    getActiveSessions() {
        return this.activeSessions;
    }
}

export default MCPServerManager;