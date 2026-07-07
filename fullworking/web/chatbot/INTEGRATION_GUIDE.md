# 🤖 Quick Integration Guide

> **For detailed instructions, see [README.md](README.md)**

## ⚡ 2-Minute Setup (Recommended)

### Step 1: Copy Files
Copy the entire `chatbot` folder to your project:
```
your-project/
├── chatbot/
│   ├── frontend/
│   │   ├── chatbot.html
│   │   ├── chatbot.css
│   │   └── chatbot.js
│   ├── assets/
│   │   └── chatbot_icon.jpg
│   └── README.md
```

### Step 2: Add iframe
Add this single line to your HTML:
```html
<iframe src="chatbot/frontend/chatbot.html" width="100%" height="600px" frameborder="0"></iframe>
```

**Done!** 🎉 Your chatbot is now live.

## 🎨 Quick Customization

### Change Colors
Edit `chatbot/frontend/chatbot.css`:
```css
.chatbot-bubble {
    background: linear-gradient(135deg, #your-color-1, #your-color-2);
}
```

### Modify Responses
Edit `chatbot/frontend/chatbot.js` and update the FAQ responses section.

## 🔧 Advanced Options

- **Direct Integration**: See README.md for embedding without iframe
- **API Integration**: Connect to your backend systems
- **Custom Styling**: Full CSS customization guide in README.md
- **Multi-language**: Add more languages easily

## 📚 Full Documentation

For complete setup instructions, troubleshooting, and advanced features, see [README.md](README.md).

---
**Need help?** Check the README.md file for detailed instructions and troubleshooting tips.
