import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Charger les variables d'environnement
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuration du client MCP (seul point de communication)
const MCP_CLIENT_API_URL = 'http://192.168.1.11:3000/api';

// État de connexion au client MCP
let isConnectedToMCPClient = false;

// Routes API pour communiquer avec le client MCP

// POST /api/connect - Connexion au client MCP
app.post('/api/connect', async (req, res) => {
    try {
        console.log('Tentative modifiée de connexion au client MCP...');
        const response = await fetch(`${MCP_CLIENT_API_URL}/connect`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                serverUrl: 'http://192.168.1.100:3210/mcp',
            }),
        });

        const data = await response.json();

        // console.log({data});
        if (data.success) {
            isConnectedToMCPClient = true;
            res.json({
                success: true,
                message: 'Connexion au client MCP réussie',
            });
        } else {
            res.status(500).json({
                success: false,
                error: 'Échec de la connexion au client MCP',
                details: data.error,
            });
        }
    } catch (error) {
        console.error('Erreur lors de la connexion au client MCP:', error);
        res.status(500).json({
            success: false,
            error: 'Erreur de communication avec le client MCP',
            details: error.message,
        });
    }
});

// POST /api/query - Envoi de requête utilisateur via le client MCP
app.post('/api/query', async (req, res) => {
    const { query } = req.body;

    if (!query) {
        return res.status(400).json({
            success: false,
            error: 'La requête est obligatoire',
        });
    }

    try {
        // Vérifier la connexion et se connecter si nécessaire
        if (!isConnectedToMCPClient) {
            const connectResponse = await fetch(
                `${MCP_CLIENT_API_URL}/connect`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        serverUrl: 'http://192.168.1.100:3210/mcp',
                    }),
                },
            );

            const connectData = await connectResponse.json();
            if (!connectData.success) {
                return res.status(500).json({
                    success: false,
                    error: 'Impossible de se connecter au client MCP',
                    details: connectData.error,
                });
            }
            isConnectedToMCPClient = true;
        }

        // Envoyer la requête au client MCP
        const response = await fetch(`${MCP_CLIENT_API_URL}/query`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query }),
        });

        const data = await response.json();

        if (data.success) {
            res.json({
                success: true,
                response: data.response,
                tools: data.tools || null,
            });
        } else {
            // Si erreur de connexion, marquer comme déconnecté
            if (data.error && data.error.includes('connection')) {
                isConnectedToMCPClient = false;
            }
            res.status(500).json({
                success: false,
                error: 'Erreur lors du traitement de la requête',
                details: data.error,
            });
        }
    } catch (error) {
        console.error("Erreur lors de l'envoi de la requête:", error);
        isConnectedToMCPClient = false;
        res.status(500).json({
            success: false,
            error: 'Erreur de communication avec le client MCP',
            details: error.message,
        });
    }
});

// GET /api/status - État de la connexion
app.get('/api/status', async (req, res) => {
    try {
        const response = await fetch(`${MCP_CLIENT_API_URL}/status`);
        const data = await response.json();

        isConnectedToMCPClient = data.success && data.connected;

        res.json({ ...data, connected: isConnectedToMCPClient} );
    } catch (error) {
        isConnectedToMCPClient = false;
        res.json({
            success: false,
            connected: false,
            error: 'Impossible de contacter le client MCP',
        });
    }
});

// POST /api/disconnect - Déconnexion du client MCP
app.post('/api/disconnect', async (req, res) => {
    try {
        const response = await fetch(`${MCP_CLIENT_API_URL}/disconnect`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
        });

        const data = await response.json();
        isConnectedToMCPClient = false;

        res.json({
            success: true,
            message: 'Déconnexion réussie',
            details: data,
        });
    } catch (error) {
        isConnectedToMCPClient = false;
        res.json({
            success: true,
            message:
                'Déconnexion locale réussie (client MCP peut-être déjà déconnecté)',
            details: error.message,
        });
    }
});

// Servir les fichiers statiques React depuis le dossier dist
app.use(express.static(path.join(__dirname, './dist')));

app.get('/health', (req, res) => {
    res.json({ success: true, status: 'ok', timestamp: Date.now() });
});
// Route catch-all pour servir l'app React (SPA)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, './dist/index.html'));
});

const port = 3200;
const host = '0.0.0.0'; // Écouter sur toutes les interfaces réseau
app.listen(port, host, () => {
    console.log(`Accessible from network on: http://192.168.1.100:${port}`);
});
