// Importation directe des modèles depuis todo-ln (backend Todo)
// Cette approche utilise le loader de modèles CommonJS de todo-ln
// et expose les modèles en tant qu'ES modules pour le serveur MCP

import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Charger directement l'index des modèles de todo-ln
// Ceci charge automatiquement tous les modèles et leurs associations
const db = require('../todo-ln/models/index.js');

// Extraire les modèles et utilitaires
const { sequelize, Sequelize, Todo, Category, Status, Message } = db;

// Fonction pour tester la connexion à la base de données
export const testConnection = async () => {
    try {
        await sequelize.authenticate();
        console.log('✅ Connexion à la base de données établie avec succès.');
        return true;
    } catch (error) {
        console.error('❌ Impossible de se connecter à la base de données:', error);
        return false;
    }
};

// Fonction pour synchroniser les modèles
export const syncDatabase = async () => {
    try {
        await sequelize.sync();
        console.log('✅ Modèles synchronisés avec la base de données.');
        return true;
    } catch (error) {
        console.error('❌ Erreur lors de la synchronisation:', error);
        return false;
    }
};

// Export des modèles et utilitaires en ES modules
export { sequelize, Sequelize, Todo, Category, Status, Message };

export default sequelize;
