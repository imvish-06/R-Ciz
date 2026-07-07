// Local ML Classifier for Android App
// Simplified version of the Python ML model for client-side classification

class LocalMLClassifier {
    constructor() {
        this.categories = [
            'pothole', 'road_damage', 'streetlight_broken', 'traffic_signal',
            'garbage_overflow', 'water_leak', 'drainage_issue', 'street_sign_damage',
            'sidewalk_damage', 'other'
        ];
        
        // Pre-trained keyword weights (simplified version)
        this.keywordWeights = {
            'pothole': {
                'pothole': 0.9, 'hole': 0.8, 'road': 0.7, 'damage': 0.6, 'crack': 0.5,
                'bump': 0.4, 'uneven': 0.3, 'surface': 0.2
            },
            'road_damage': {
                'road': 0.9, 'damage': 0.8, 'crack': 0.7, 'broken': 0.6, 'surface': 0.5,
                'asphalt': 0.4, 'concrete': 0.3, 'repair': 0.2
            },
            'streetlight_broken': {
                'light': 0.9, 'streetlight': 0.8, 'lamp': 0.7, 'broken': 0.6, 'dark': 0.5,
                'night': 0.4, 'electricity': 0.3, 'power': 0.2
            },
            'traffic_signal': {
                'traffic': 0.9, 'signal': 0.8, 'light': 0.7, 'stop': 0.6, 'crossing': 0.5,
                'intersection': 0.4, 'red': 0.3, 'green': 0.2
            },
            'garbage_overflow': {
                'garbage': 0.9, 'trash': 0.8, 'waste': 0.7, 'overflow': 0.6, 'bin': 0.5,
                'dumpster': 0.4, 'smell': 0.3, 'clean': 0.2
            },
            'water_leak': {
                'water': 0.9, 'leak': 0.8, 'pipe': 0.7, 'flood': 0.6, 'drain': 0.5,
                'overflow': 0.4, 'wet': 0.3, 'sewer': 0.2
            },
            'drainage_issue': {
                'drain': 0.9, 'drainage': 0.8, 'water': 0.7, 'flood': 0.6, 'blocked': 0.5,
                'clog': 0.4, 'overflow': 0.3, 'sewer': 0.2
            },
            'street_sign_damage': {
                'sign': 0.9, 'street': 0.8, 'damage': 0.7, 'broken': 0.6, 'missing': 0.5,
                'bent': 0.4, 'fallen': 0.3, 'direction': 0.2
            },
            'sidewalk_damage': {
                'sidewalk': 0.9, 'walkway': 0.8, 'pedestrian': 0.7, 'damage': 0.6, 'crack': 0.5,
                'broken': 0.4, 'uneven': 0.3, 'path': 0.2
            },
            'other': {
                'issue': 0.3, 'problem': 0.2, 'concern': 0.1
            }
        };
    }

    // Extract features from text description
    extractTextFeatures(text) {
        if (!text) return {};
        
        const words = text.toLowerCase()
            .replace(/[^\w\s]/g, '')
            .split(/\s+/)
            .filter(word => word.length > 2);
        
        const features = {};
        words.forEach(word => {
            features[word] = (features[word] || 0) + 1;
        });
        
        return features;
    }

    // Extract basic image features (simplified)
    extractImageFeatures(imageData) {
        if (!imageData) return {};
        
        // Basic image analysis (simplified)
        const features = {
            hasImage: 1,
            imageSize: imageData.length || 0,
            // Add more image features as needed
        };
        
        return features;
    }

    // Calculate TF-IDF score for a word in a category
    calculateTFIDF(word, category, textFeatures) {
        const wordCount = textFeatures[word] || 0;
        const totalWords = Object.values(textFeatures).reduce((sum, count) => sum + count, 0);
        
        if (totalWords === 0) return 0;
        
        const tf = wordCount / totalWords;
        const idf = this.keywordWeights[category][word] || 0;
        
        return tf * idf;
    }

    // Classify issue based on text and image
    classify(description, imageData = null) {
        try {
            const textFeatures = this.extractTextFeatures(description);
            const imageFeatures = this.extractImageFeatures(imageData);
            
            const scores = {};
            
            // Calculate scores for each category
            this.categories.forEach(category => {
                let score = 0;
                
                // Text-based scoring
                Object.keys(textFeatures).forEach(word => {
                    score += this.calculateTFIDF(word, category, textFeatures);
                });
                
                // Image-based scoring (simplified)
                if (imageFeatures.hasImage) {
                    score += 0.1; // Small boost for having an image
                }
                
                scores[category] = score;
            });
            
            // Find the best category
            const bestCategory = Object.keys(scores).reduce((a, b) => 
                scores[a] > scores[b] ? a : b
            );
            
            const confidence = Math.min(scores[bestCategory] * 100, 95); // Cap at 95%
            
            // Get top 3 predictions
            const topPredictions = Object.keys(scores)
                .map(category => ({
                    category,
                    confidence: Math.min(scores[category] * 100, 95)
                }))
                .sort((a, b) => b.confidence - a.confidence)
                .slice(0, 3);
            
            return {
                category: bestCategory,
                confidence: Math.round(confidence),
                top_predictions: topPredictions,
                scores: scores
            };
            
        } catch (error) {
            console.error('Local ML classification error:', error);
            return {
                category: 'other',
                confidence: 50,
                top_predictions: [
                    { category: 'other', confidence: 50 }
                ],
                error: error.message
            };
        }
    }

    // Get category display name
    getCategoryDisplayName(category) {
        const displayNames = {
            'pothole': 'Pothole',
            'road_damage': 'Road Damage',
            'streetlight_broken': 'Broken Streetlight',
            'traffic_signal': 'Traffic Signal Issue',
            'garbage_overflow': 'Garbage Overflow',
            'water_leak': 'Water Leak',
            'drainage_issue': 'Drainage Problem',
            'street_sign_damage': 'Damaged Street Sign',
            'sidewalk_damage': 'Sidewalk Damage',
            'other': 'Other Issue'
        };
        return displayNames[category] || 'Unknown Issue';
    }

    // Get priority level based on category
    getPriorityLevel(category) {
        const highPriority = ['pothole', 'water_leak', 'drainage_issue'];
        const mediumPriority = ['streetlight_broken', 'garbage_overflow', 'traffic_signal', 'road_damage'];
        
        if (highPriority.includes(category)) return 'high';
        if (mediumPriority.includes(category)) return 'medium';
        return 'low';
    }

    // Get department based on category
    getDepartment(category) {
        const departmentMapping = {
            'pothole': 'Roads & Transport',
            'road_damage': 'Roads & Transport',
            'streetlight_broken': 'Electricity & Streetlights',
            'traffic_signal': 'Roads & Transport',
            'garbage_overflow': 'Cleanliness',
            'water_leak': 'Water & Sewerage',
            'drainage_issue': 'Water & Sewerage',
            'street_sign_damage': 'Roads & Transport',
            'sidewalk_damage': 'Roads & Transport',
            'other': 'Public Safety'
        };
        return departmentMapping[category] || 'Public Safety';
    }
}

// Create global instance
window.LocalMLClassifier = LocalMLClassifier;

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = LocalMLClassifier;
}
