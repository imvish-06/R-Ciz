# 🤖 Nova Citizen Chatbot - Integration Package

A fully functional, multilingual citizen chatbot designed for municipal services and civic issue reporting. This chatbot can be easily integrated into any website or web application.

## ✨ Features

- **Multilingual Support**: English and Hindi with voice input/output
- **Smart FAQ System**: 50+ pre-configured responses for common civic queries
- **Voice Integration**: Speech-to-text and text-to-speech capabilities
- **Mobile Responsive**: Optimized for all device sizes
- **Easy Integration**: Multiple integration options available
- **No Dependencies**: Pure HTML, CSS, and JavaScript - no external libraries required
- **Customizable**: Easy to modify colors, fonts, and behavior

## 🚀 Quick Start

### Method 1: iframe Integration (Recommended - 2 minutes)

This is the easiest way to integrate the chatbot into your existing website.

1. **Copy the chatbot files** to your project directory:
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

2. **Add the iframe** to your HTML page:
   ```html
   <iframe src="chatbot/frontend/chatbot.html" 
           width="100%" 
           height="600px" 
           frameborder="0"
           title="Citizen Chatbot">
   </iframe>
   ```

3. **That's it!** The chatbot is now live on your website.

### Method 2: Direct Integration

For more control over styling and behavior, integrate the chatbot directly into your page.

1. **Copy the files** to your project (same structure as Method 1)

2. **Include the CSS and JavaScript** in your HTML:
   ```html
   <head>
       <link rel="stylesheet" href="chatbot/frontend/chatbot.css">
       <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
   </head>
   <body>
       <!-- Your existing content -->
       
       <!-- Chatbot HTML structure -->
       <div class="chatbot-container">
           <div class="chatbot-bubble" id="chatbotBubble">
               <img src="chatbot/assets/chatbot_icon.jpg" alt="Chatbot" class="chatbot-logo">
           </div>
           <div class="chatbot-window" id="chatbotWindow">
               <!-- Chatbot content will be loaded here -->
           </div>
       </div>
       
       <script src="chatbot/frontend/chatbot.js"></script>
   </body>
   ```

3. **Initialize the chatbot** in your JavaScript:
   ```javascript
   // The chatbot will auto-initialize when the page loads
   // Or you can manually initialize it:
   const chatbot = new CitizenChatbot();
   ```

## 🎨 Customization

### Changing Colors and Theme

Edit the `chatbot/frontend/chatbot.css` file to match your website's design:

```css
/* Primary chatbot colors */
.chatbot-bubble {
    background: linear-gradient(135deg, #your-primary-color, #your-secondary-color);
}

.chatbot-header {
    background: linear-gradient(135deg, #your-primary-color, #your-secondary-color);
}

/* Button colors */
.send-message {
    background: #your-button-color;
}

/* Quick question buttons */
.quick-question:hover {
    background: #your-accent-color;
    border-color: #your-accent-color;
}
```

### Modifying Responses

Edit the `chatbot/frontend/chatbot.js` file to customize the FAQ responses:

```javascript
// Find the FAQ responses section and modify as needed
const faqResponses = {
    "pothole": "Your custom pothole response here...",
    "garbage": "Your custom garbage collection response here...",
    // Add more responses...
};
```

### Adding New Languages

To add support for additional languages:

1. Add language options to the language toggle
2. Create translation objects in the JavaScript file
3. Update the UI text elements

## 📱 Mobile Optimization

The chatbot is fully responsive and includes:
- Touch-friendly interface elements
- Optimized input fields for mobile keyboards
- Compact design for small screens
- Swipe gestures for better mobile experience

## 🔧 Advanced Configuration

### Custom Positioning

For iframe integration, you can control the chatbot size and position:

```html
<iframe src="chatbot/frontend/chatbot.html" 
        width="400px" 
        height="500px" 
        frameborder="0"
        style="position: fixed; bottom: 20px; right: 20px; z-index: 1000;">
</iframe>
```

### API Integration

The chatbot can be extended to connect with your backend API:

```javascript
// Example: Send user data to your server
function sendToBackend(userMessage, response) {
    fetch('/api/chatbot-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            message: userMessage,
            response: response,
            timestamp: new Date().toISOString()
        })
    });
}
```

## 🌐 Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+
- Mobile browsers (iOS Safari, Chrome Mobile)

## 📋 Requirements

- Modern web browser with JavaScript enabled
- Internet connection (for Font Awesome icons)
- Web server (for local testing, use Live Server or similar)

## 🚀 Deployment

1. **Local Testing**: Use a local web server (Live Server, XAMPP, etc.)
2. **Production**: Upload all files to your web server
3. **CDN**: Consider using a CDN for better performance

## 🛠️ Troubleshooting

### Common Issues

**Chatbot not loading:**
- Check file paths are correct
- Ensure all files are uploaded to the server
- Check browser console for JavaScript errors

**Styling issues:**
- Verify CSS file is linked correctly
- Check for CSS conflicts with your existing styles
- Ensure Font Awesome is loaded

**Voice features not working:**
- Check if microphone permissions are granted
- Ensure you're using HTTPS (required for voice features)
- Test in a modern browser

### Getting Help

1. Check the browser console for error messages
2. Verify all file paths are correct
3. Test in different browsers
4. Ensure your server supports the file types

## 📄 File Structure

```
chatbot/
├── frontend/
│   ├── chatbot.html      # Main chatbot page
│   ├── chatbot.css       # Complete styling
│   └── chatbot.js        # Chatbot functionality
├── assets/
│   └── chatbot_icon.jpg  # Chatbot avatar image
└── README.md             # This file
```

## 🔄 Updates and Maintenance

To update the chatbot:
1. Replace the files with newer versions
2. Test the integration
3. Clear browser cache if needed

## 📞 Support

For technical support or customization requests:
- Check this README first
- Review the code comments in the JavaScript file
- Test with the provided examples

## 📝 License

This chatbot is provided as-is for integration into your projects. Feel free to modify and customize according to your needs.

---

**Ready to integrate?** Choose Method 1 (iframe) for the quickest setup, or Method 2 (direct) for more customization options! 🎉
