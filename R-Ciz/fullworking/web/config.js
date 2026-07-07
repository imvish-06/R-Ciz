// Configuration for Web App
const CONFIG = {
    // API Configuration
    API_BASE_URL: 'http://localhost:5001',
    
    // ML Service Configuration
    ML_SERVICE_URL: 'http://localhost:5000',
    
    // App Configuration
    APP_NAME: 'R-CIZ',
    VERSION: '1.0.0',
    
    // Portal Configuration
    PORTALS: {
        citizen: 'Citizen Portal',
        municipal: 'Municipal Portal',
        government: 'Government Portal',
        ngo: 'NGO Portal'
    },
    
    // Feature Flags
    FEATURES: {
        ML_CLASSIFICATION: true,
        CROSS_PORTAL_SYNC: true,
        OFFLINE_SUPPORT: true,
        LOCATION_SERVICES: true
    }
};

// Make config globally available
window.CONFIG = CONFIG;
