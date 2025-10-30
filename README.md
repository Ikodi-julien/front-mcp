# MCP Todo Application avec React

Une application de gestion de todos utilisant le Model Context Protocol (MCP) avec une interface React.

## 🚀 Configuration rapide

### Prérequis

-   Node.js 22+ (géré automatiquement avec nvm)
-   nvm installé

### Installation et démarrage

1. **Configurer l'environnement Node.js automatiquement :**

    ```bash
    source ~/.nvm/nvm.sh  # Charger nvm si nécessaire
    ./setup-env.sh        # Configure Node 22 et installe les dépendances
    ```

2. **Ou manuellement :**
    ```bash
    nvm use              # Utilise Node 22 (défini dans .nvmrc)
    npm install          # Installe les dépendances
    npm run build        # Build l'application React
    npm start            # Démarre le serveur
    ```

## 📋 Scripts disponibles

-   `npm run setup-node` - Configure la version Node correcte
-   `npm start` - Démarre le serveur Express (port 3210)
-   `npm run dev` - Mode développement avec nodemon
-   `npm run build` - Build l'application React pour la production
-   `npm run build:watch` - Build en mode watch
-   `npm run inspect` - Lance l'inspecteur MCP

## 🏗️ Architecture

```
/var/www/html/mcp/
├── client/src/          # Code source React
│   ├── App.jsx         # Composant principal
│   ├── main.jsx        # Point d'entrée React
│   ├── App.css         # Styles de l'application
│   └── index.css       # Styles globaux
├── src/                # Code source serveur
│   ├── index.js        # Serveur Express principal
│   ├── mcp-server.js   # Configuration MCP
│   └── services/       # Services métier
├── dist/               # Fichiers React buildés
├── .nvmrc              # Version Node requise (22.19.0)
└── vite.config.js      # Configuration Vite
```

## 🌐 Utilisation

1. **Interface Web :** `http://localhost:3210`
2. **API MCP :** `http://localhost:3210/mcp`
3. **API REST (fallback) :** `http://localhost:3210/api/todos`

## 🔧 Configuration nvm automatique

Le projet est configuré pour utiliser automatiquement Node.js 22 :

-   **Fichier `.nvmrc`** : Spécifie la version Node (22.19.0)
-   **Script `setup-env.sh`** : Configuration automatique de l'environnement
-   **Scripts npm** : Incluent `nvm use` pour garantir la bonne version

### Pour les nouveaux terminaux

Dans chaque nouveau terminal, exécutez :

```bash
cd /var/www/html/mcp
nvm use    # Active Node 22 pour ce projet
```

Ou utilisez le script automatique :

```bash
./setup-env.sh
```

## 🎯 Fonctionnalités

-   ✅ Interface React moderne et responsive
-   ✅ API MCP pour la gestion des todos
-   ✅ Serveur Express intégré
-   ✅ Build automatique avec Vite
-   ✅ Configuration nvm automatique
-   ✅ Styles avec dégradés et animations CSS

## 🐛 Dépannage

### Erreur "randomUUID not found"

Assurez-vous d'utiliser Node.js 22+ :

```bash
nvm use
node -v  # Doit afficher v22.19.0
```

### Erreur de port

Vérifiez qu'aucun autre service n'utilise le port 3210 :

```bash
lsof -i :3210
```
