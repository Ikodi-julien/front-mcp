# Projet Interface - MCP Client REST API

## Présentation et objectifs

Pour mon projet d'interface de saisie vers un client MCP en lien avec le LLM Claude et un serveur MCP.
Actuellement, j'ai :

- un serveur express sur mon réseau local accessible à http://192.168.1.100:3210, exposant les endpoints :
  - POST: '/mcp' => Gère les requêtes du client MCP aux ressources, tools etc.
  - POST: 'reset' => Réinitialise la session et le transport MCP.
  - ufw est paramétré pour ne pas permettre une connexion à ce serveur depuis internet.
- un client MCP sur un autre PC de mon réseau local, accessible à http://192.168.1.11:3000, avec deux interfaces :
  - Interface CLI (ligne de commande)
  - Interface REST API pour intégration web, exposant les endpoints décris dans **Architecture REST :**
  - Le firewall windows et l'API REST sont paramétrés pour n'être accessible que depuis le réseau local.
- une app react pour l'interface utilisateur accessible sur internet à GET:https://chat.pellin.eu et sur le réseau local 192.168.1.100:3200
  - L'app react est servie au navigateur de l'utilisateur,
  - L'utilisateur saisi et soumet sa requête au backend qui transmet au client MCP et attend la réponse qui sera envoyée à l'utilisateur.

## Architecture REST API

Le client MCP expose une API REST sécurisée via `rest-server.ts` qui encapsule la classe `MCPClient` pour permettre l'accès web.

### Structure des fichiers

```
mcp-client/
├── MCPClient.ts        # Classe client MCP réutilisable
├── rest-server.ts      # Serveur Express.js REST API
├── index.ts           # Interface CLI (optionnelle)
├── .env               # Configuration sécurisée
└── package.json       # Scripts et dépendances
```

### MCPClient.ts - Classe client MCP

```typescript
export class MCPClient {
	private mcp: Client;
	private anthropic: Anthropic;
	private transport: StreamableHTTPClientTransport | null;
	private tools: Tool[];
	private isConnected: boolean;

	// Méthodes principales
	async connectToServer(serverUrl: string); // Connexion au serveur MCP
	async processQuery(query: string); // Traitement via Claude
	async cleanup(); // Nettoyage des ressources
	getTools(): Tool[]; // Récupération des outils
	getConnectionStatus(): boolean; // État de connexion
	async handleServerAlreadyInitialized(serverUrl); // Gestion reconnexions
}
```

**Fonctionnalités :**

- **Gestion robuste des erreurs** avec reconnexion automatique
- **Support "Server already initialized"** avec reset automatique
- **Identification unique** des clients (`mcp-client-rest-${timestamp}`)
- **Cleanup automatique** des ressources

### rest-server.ts - API REST Express.js

Serveur Express.js qui expose `MCPClient` via des endpoints HTTP sécurisés.

#### Configuration sécurisée

```typescript
// Variables d'environnement (.env)
const PORT = parseInt(process.env.REST_PORT || "3000");
const HOST = process.env.REST_HOST || "192.168.1.11";
const ALLOWED_IPS = process.env.ALLOWED_IPS?.split(",") || [];

// Sécurité IP whitelist
const ALLOWED_IPS = [
	"192.168.1.100", // PC serveur MCP
	"192.168.1.11", // PC client (ce PC)
	"127.0.0.1", // Localhost
	"::1", // IPv6 localhost
	"::ffff:127.0.0.1", // IPv4-mapped IPv6
];
```

#### Endpoints REST

```typescript
POST / api / connect; // Connexion au serveur MCP
POST / api / query; // Envoi requête à Claude via MCP
GET / api / tools; // Liste des outils disponibles
POST / api / disconnect; // Déconnexion du serveur MCP
GET / api / status; // État de la connexion
GET / health; // Santé du serveur REST
```

#### Middleware de sécurité

```typescript
// 1. Filtrage IP - bloque les IPs non autorisées
app.use((req, res, next) => {
	const clientIP = req.ip || req.connection.remoteAddress;
	const isAllowed = ALLOWED_IPS.some((ip) => clientIP?.includes(ip));
	if (!isAllowed) {
		return res.status(403).json({
			success: false,
			error: "Access forbidden - IP not in whitelist",
		});
	}
	next();
});

// 2. CORS pour origines spécifiques
app.use(
	cors({
		origin: [
			"http://192.168.1.100:3210", // App React locale
		],
		credentials: true,
	})
);
```

#### Gestion d'état singleton

```typescript
// Instance unique partagée
let mcpClient: MCPClient | null = null;

// Connexion - crée ou réutilise l'instance
app.post("/api/connect", async (req, res) => {
	if (mcpClient) {
		await mcpClient.cleanup(); // Nettoyage propre
	}
	mcpClient = new MCPClient();
	await mcpClient.connectToServer(serverUrl);
});
```

## Configuration et démarrage

### 1. Fichier .env

```bash
# Clé API Anthropic
ANTHROPIC_CONSOLE_API_KEY=sk-ant-...

# Configuration serveur REST
REST_PORT=3000
REST_HOST=192.168.1.11

# IPs autorisées (séparées par virgules)
ALLOWED_IPS=192.168.1.100,192.168.1.11,127.0.0.1
```

### 2. Scripts NPM

```json
{
	"scripts": {
		"build": "tsc && chmod 755 build/index.js",
		"cli": "npm run build && node build/index.js",
		"rest": "npm run build && node build/rest-server.js",
		"dev:rest": "npx tsx rest-server.ts"
	}
}
```

### 3. Démarrage sécurisé

```bash
# Développement
npm run dev:rest

# Production
npm run rest
```

Le serveur démarre sur `http://192.168.1.11:3000` et affiche :

```
🔒 MCP REST API server running securely on http://192.168.1.11:3000
🌐 Accessible from local network only
✅ Allowed IPs: 192.168.1.100, 192.168.1.11, 127.0.0.1
```

## Utilisation depuis l'app React

### Exemples de requêtes

```javascript
const API_BASE = "http://192.168.1.11:3000/api";

// 1. Connexion au serveur MCP
const connect = async () => {
	const response = await fetch(`${API_BASE}/connect`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			serverUrl: "http://192.168.1.100:3210/mcp",
		}),
	});
	return response.json();
};

// 2. Envoi d'une requête utilisateur
const query = async (userQuery) => {
	const response = await fetch(`${API_BASE}/query`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ query: userQuery }),
	});
	return response.json();
};

// 3. Vérification du statut
const getStatus = async () => {
	const response = await fetch(`${API_BASE}/status`);
	return response.json();
};
```

### Réponses JSON structurées

```typescript
// Succès
{
    "success": true,
    "response": "Réponse de Claude avec outils MCP",
    "tools": [...] // Optionnel
}

// Erreur
{
    "success": false,
    "error": "Message d'erreur explicite",
    "details": "Détails techniques"
}
```

## Flux de fonctionnement complet

1. **App React** → Saisie utilisateur
2. **Fetch API** → `POST /api/connect` (si pas connecté)
3. **Fetch API** → `POST /api/query` avec la question
4. **MCPClient** → Connexion au serveur MCP `192.168.1.100:3210/mcp`
5. **MCPClient** → Appel Claude avec outils MCP
6. **Réponse** → JSON structuré vers le backend de l'app React
7. **Affichage** → Réponse à l'utilisateur

## Sécurité mise en place

- ✅ **Liaison IP spécifique** : `192.168.1.11:3000` uniquement
- ✅ **Whitelist IP** : Seules les IPs autorisées
- ✅ **CORS sécurisé** : Origines spécifiques uniquement
- ✅ **Logging des accès** : Toutes les tentatives d'accès sont loggées
- ✅ **Gestion d'erreurs** : Réponses d'erreur contrôlées
- ✅ **Variables d'environnement** : Configuration externalisée

**Recommandation firewall Windows :**
Fait :

```cmd
netsh advfirewall firewall add rule name="MCP Client REST API" dir=in action=allow protocol=TCP localport=3000 remoteip=192.168.1.0/24
```
