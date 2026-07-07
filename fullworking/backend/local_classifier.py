
"""
Local ML Classifier for Civic Issues
Simple text-based classification using keyword matching and TF-IDF
"""

import re
import json
from typing import Dict, List, Tuple

class LocalCivicClassifier:
    def __init__(self):
        # Define keyword patterns for each category
        self.category_patterns = {
            'garbage_overflow': [
                'garbage', 'trash', 'waste', 'litter', 'dump', 'overflow', 'bin', 'dustbin',
                'rubbish', 'refuse', 'disposal', 'collection', 'stinky', 'smell', 'filth',
                'overflowing', 'full', 'spilled', 'scattered'
            ],
            'water_leak': [
                'water', 'leak', 'leaking', 'pipe', 'burst', 'flood', 'dripping', 'tap',
                'faucet', 'supply', 'shortage', 'pressure', 'mains', 'valve', 'hydrant',
                'leaked', 'broken pipe', 'water main', 'plumbing'
            ],
            'drainage_issue': [
                'drain', 'drainage', 'sewer', 'sewage', 'blocked', 'clogged', 'overflow',
                'backup', 'flooding', 'waterlogged', 'stagnant', 'manhole', 'culvert',
                'drain blocked', 'sewer blocked', 'flooded', 'standing water', 'drain is blocked',
                'sewer is blocked', 'water flooding', 'drainage blocked'
            ],
            'streetlight_broken': [
                'streetlight', 'street light', 'lamp', 'light', 'broken', 'flickering',
                'out', 'dark', 'illumination', 'bulb', 'pole', 'electricity', 'power',
                'not working', 'off', 'dim', 'flicker', 'street lamp'
            ],
            'pothole': [
                'pothole', 'hole', 'crack', 'cracked', 'damage', 'rough', 'bumpy',
                'uneven', 'surface', 'asphalt', 'concrete', 'road', 'street',
                'deep hole', 'road hole', 'car damage', 'tire damage', 'huge pothole',
                'big hole', 'road damage', 'pavement hole'
            ],
            'road_damage': [
                'road', 'damage', 'broken', 'crack', 'cracked', 'surface', 'asphalt',
                'concrete', 'pavement', 'rough', 'bumpy', 'uneven', 'repair',
                'road surface', 'pavement damage', 'road repair'
            ],
            'traffic_signal': [
                'traffic', 'signal', 'light', 'broken', 'not working', 'malfunction',
                'stuck', 'red', 'green', 'yellow', 'intersection', 'crossing',
                'traffic light', 'stop light', 'signal broken', 'light stuck'
            ],
            'street_sign_damage': [
                'sign', 'signage', 'board', 'damaged', 'broken', 'missing', 'fallen',
                'direction', 'street name', 'speed limit', 'warning', 'information',
                'street sign', 'road sign', 'sign down', 'sign missing'
            ],
            'sidewalk_damage': [
                'sidewalk', 'footpath', 'pavement', 'walkway', 'pedestrian', 'crack',
                'broken', 'damage', 'uneven', 'bumpy', 'hole', 'missing',
                'sidewalk crack', 'footpath damage', 'walkway broken', 'sidewalk is cracked',
                'pedestrian walkway', 'sidewalk broken', 'footpath crack'
            ]
        }
        
        # Department mapping
        self.department_mapping = {
            'garbage_overflow': 'Cleanliness',
            'water_leak': 'Water & Sewerage',
            'drainage_issue': 'Water & Sewerage',
            'streetlight_broken': 'Electricity & Streetlights',
            'pothole': 'Roads & Transport',
            'road_damage': 'Roads & Transport',
            'traffic_signal': 'Roads & Transport',
            'street_sign_damage': 'Roads & Transport',
            'sidewalk_damage': 'Roads & Transport',
            'other': 'Uncategorized'
        }
        
        # Priority mapping
        self.priority_mapping = {
            'garbage_overflow': 'medium',
            'water_leak': 'high',
            'drainage_issue': 'high',
            'streetlight_broken': 'medium',
            'pothole': 'high',
            'road_damage': 'high',
            'traffic_signal': 'medium',
            'street_sign_damage': 'low',
            'sidewalk_damage': 'medium',
            'other': 'low'
        }

    def preprocess_text(self, text: str) -> str:
        """Clean and preprocess text for classification"""
        if not text:
            return ""
        
        # Convert to lowercase
        text = text.lower()
        
        # Remove special characters but keep spaces
        text = re.sub(r'[^\w\s]', ' ', text)
        
        # Remove extra whitespace
        text = re.sub(r'\s+', ' ', text).strip()
        
        return text

    def calculate_keyword_score(self, text: str, keywords: List[str]) -> float:
        """Calculate score based on keyword matches"""
        if not text or not keywords:
            return 0.0
        
        text = self.preprocess_text(text)
        
        if not text:
            return 0.0
        
        matches = 0
        total_keywords = len(keywords)
        
        for keyword in keywords:
            if keyword in text:
                matches += 1
        
        # Return score based on percentage of keywords matched
        if matches > 0:
            base_score = matches / total_keywords
            # Boost score if we have multiple matches
            if matches > 1:
                base_score *= 1.5
            # Ensure minimum score of 0.4 for any match
            return max(base_score, 0.4)
        
        return 0.0

    def classify(self, description: str, image_base64: str = None) -> Dict:
        """Classify civic issue based on description"""
        if not description:
            return {
                'category': 'other',
                'confidence': 0.0,
                'department': 'Uncategorized',
                'priority': 'low',
                'top_predictions': []
            }
        
        # Calculate scores for each category
        scores = {}
        for category, keywords in self.category_patterns.items():
            score = self.calculate_keyword_score(description, keywords)
            scores[category] = score
        
        # Add 'other' category with low score
        scores['other'] = 0.1
        
        # Find best match
        best_category = max(scores, key=scores.get)
        best_score = scores[best_category]
        
        # Create top predictions
        top_predictions = []
        sorted_scores = sorted(scores.items(), key=lambda x: x[1], reverse=True)
        for category, score in sorted_scores[:3]:
            if score > 0:
                top_predictions.append({
                    'category': category,
                    'confidence': score,
                    'department': self.department_mapping.get(category, 'Uncategorized'),
                    'priority': self.priority_mapping.get(category, 'low')
                })
        
        # Determine final category and confidence
        if best_score < 0.3:  # Low confidence threshold
            final_category = 'other'
            final_confidence = 0.2
        else:
            final_category = best_category
            final_confidence = min(best_score, 0.95)  # Cap at 95%
        
        return {
            'category': final_category,
            'confidence': final_confidence,
            'department': self.department_mapping.get(final_category, 'Uncategorized'),
            'priority': self.priority_mapping.get(final_category, 'low'),
            'top_predictions': top_predictions
        }

    def get_all_categories(self) -> List[Dict]:
        """Get all available categories with their departments"""
        categories = []
        for category, department in self.department_mapping.items():
            categories.append({
                'category': category,
                'department': department,
                'priority': self.priority_mapping.get(category, 'low')
            })
        return categories

# Global classifier instance
classifier = LocalCivicClassifier()

def classify_issue_local(description: str, image_base64: str = None) -> Dict:
    """Main function to classify civic issues"""
    return classifier.classify(description, image_base64)

if __name__ == "__main__":
    # Test the classifier
    test_cases = [
        "There's a huge pothole on Main Street causing traffic issues",
        "Garbage is overflowing from the bin near the park",
        "Water is leaking from the pipe outside my house",
        "The streetlight is not working and it's very dark",
        "Traffic signal is stuck on red light",
        "Sidewalk is cracked and dangerous for pedestrians",
        "Drain is blocked and water is flooding the street"
    ]
    
    print("Testing Local Civic Classifier:")
    print("=" * 50)
    
    for test in test_cases:
        result = classify_issue_local(test)
        print(f"Description: {test}")
        print(f"Category: {result['category']}")
        print(f"Department: {result['department']}")
        print(f"Priority: {result['priority']}")
        print(f"Confidence: {result['confidence']:.2f}")
        print("-" * 30)
