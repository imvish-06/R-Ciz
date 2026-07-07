# R-CIZ Web Application - Complete Package

This folder contains all the necessary files to run the R-CIZ web application locally on your PC.

## Folder Structure

```
fullworking/
├── web/                    # Frontend files
│   ├── index.html         # Main citizen portal
│   ├── app.js            # Core JavaScript functionality
│   ├── config.js         # API configuration
│   ├── chatbot.js        # Chatbot functionality
│   ├── chatbot_icon.jpg  # Chatbot icon
│   ├── municipal-portal.html    # Municipal portal
│   ├── municipal-portal.js      # Municipal portal logic
│   ├── ngo-portal.html          # NGO portal
│   ├── ngo-portal.js            # NGO portal logic
│   ├── government-portal.html   # Government portal
│   ├── government-portal.js     # Government portal logic
│   └── ml-classifier.js        # Local ML classification
├── backend/               # Backend Flask server
│   ├── app.py            # Main Flask application
│   ├── local_classifier.py # ML classification logic
│   ├── requirements.txt  # Python dependencies
│   ├── rciz_web.db       # SQLite database
│   └── uploads/          # Directory for uploaded files
├── run_website.bat       # Easy setup and run script
└── README.md            # This file
```

## Quick Start

### Method 1: Using the Batch Script (Recommended)
1. Double-click `run_website.bat`
2. The script will automatically install dependencies and start the server
3. Open your browser and go to `http://localhost:5001`

### Method 2: Manual Setup
1. Open Command Prompt or PowerShell
2. Navigate to the `backend` folder
3. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the Flask server:
   ```bash
   python app.py
   ```
5. Open your browser and go to `http://localhost:5001`

## Features

- **Citizen Portal**: Report civic issues with AI classification
- **Municipal Portal**: Manage and categorize issues by department
- **Government Portal**: View performance metrics with pie charts
- **NGO Portal**: Volunteer for nearby issues
- **Chatbot**: Get assistance and answers to questions
- **Real-time Updates**: Status updates sync across all portals
- **Local ML Classification**: AI-powered issue categorization

## Requirements

- Python 3.7 or higher
- pip (Python package installer)
- Modern web browser (Chrome, Firefox, Safari, Edge)

## Troubleshooting

If you encounter any issues:

1. **Port already in use**: Make sure no other application is using port 5001
2. **Python not found**: Install Python from https://python.org
3. **Dependencies error**: Run `pip install --upgrade pip` first
4. **Database errors**: The SQLite database will be created automatically

## Support

The application includes:
- Local SQLite database (no external database required)
- Local ML classification (no external ML service required)
- All static files served by Flask
- Complete cross-portal synchronization

Enjoy using the R-CIZ web application!
