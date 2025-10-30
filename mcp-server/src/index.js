import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import MCPServerManager from './MCPServerManager.js';

// Charger les variables d'environnement
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Create MCP server manager instance
const mcpManager = new MCPServerManager();
let transport = mcpManager.create();

// Servir les fichiers statiques React depuis le dossier dist
app.use(express.static(path.join(__dirname, '../dist')));
// Route pour l'API MCP
app.post('/mcp', async (req, res) => {
    transport.handleRequest(req, res, req.body);
});

// Endpoint de reset pour réinitialiser l'état du serveur MCP
app.post('/reset', async (req, res) => {
    try {
        // Reset complet avec nouvelle instance
        console.log('Resetting MCP server with new instance...');
        transport = await mcpManager.reset();

        res.json({
            success: true,
            message:
                'Server reset successfully. New MCP instance created with fresh state.',
        });
    } catch (error) {
        console.error('Error during server reset:', error);
        res.status(500).json({
            success: false,
            error: error.message,
            message: 'Failed to reset server state',
        });
    }
});

// API REST optionnelle pour les todos (fallback)
app.get('/api/todos', async (req, res) => {
    try {
        // Simuler un appel MCP pour récupérer les todos
        const result = await transport.handleMCPCall('tools/call', {
            name: 'get_todos',
            arguments: {},
        });
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const port = 3210;
const host = '0.0.0.0'; // Écouter sur toutes les interfaces réseau
app.listen(port, host, () => {
    console.error(`MCP server running on ${host}:${port}`);
    console.error(`MCP endpoint available at: http://localhost:${port}/mcp`);
    console.error(`External access at: http://192.168.1.100:${port}/mcp`);
});
