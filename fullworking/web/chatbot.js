// Citizen Chatbot JavaScript
class CitizenChatbot {
    constructor() {
        this.isOpen = false;
        this.isVoiceEnabled = false;
        this.isRecording = false;
        this.currentLanguage = 'en';
        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.faqData = [];
        
        this.init();
    }

    init() {
        this.setupElements();
        this.setupEventListeners();
        this.loadFAQData();
        this.initializeSpeechRecognition();
        this.initializeSpeechSynthesis();
        this.updateInitialMessage();
    }

    updateInitialMessage() {
        const initialMessage = this.currentLanguage === 'hi' ? 
            'नमस्ते! मैं नोवा हूं, आपका नागरिक सहायक। मैं आपकी मदद कर सकता हूं:\n• नागरिक मुद्दों की रिपोर्टिंग\n• शिकायत की स्थिति ट्रैक करना\n• नगरपालिका सेवाओं के बारे में जानकारी\n\nआज मैं आपकी कैसे मदद कर सकता हूं?' :
            'Hi! I\'m Nova, your civic assistant. I can help you with:\n• Reporting civic issues\n• Tracking complaint status\n• Getting information about municipal services\n\nHow can I assist you today?';
        
        // Update the initial message in the chat
        const initialMessageElement = this.chatbotMessages.querySelector('.bot-message .message-content');
        if (initialMessageElement) {
            initialMessageElement.innerHTML = initialMessage.replace(/\n/g, '<br>');
        }
    }

    updateQuickQuestionButtons() {
        this.quickQuestions.forEach(button => {
            if (this.currentLanguage === 'hi') {
                const hindiText = button.getAttribute('data-text-hi');
                if (hindiText) {
                    button.textContent = hindiText;
                }
            } else {
                // Reset to original English text
                const originalTexts = {
                    'गड्ढा रिपोर्ट करें': 'Report Pothole',
                    'कचरा समस्या': 'Garbage Problem',
                    'पानी रिसाव': 'Water Leak',
                    'स्थिति जांचें': 'Track Status',
                    'फोटो अपलोड': 'Photo Upload'
                };
                const currentText = button.textContent;
                if (originalTexts[currentText]) {
                    button.textContent = originalTexts[currentText];
                }
            }
        });
    }

    updateInputPlaceholder() {
        if (this.currentLanguage === 'hi') {
            this.chatbotInput.placeholder = 'अपना प्रश्न यहाँ टाइप करें... / Type your question here...';
        } else {
            this.chatbotInput.placeholder = 'Type your question here... / अपना प्रश्न यहाँ टाइप करें...';
        }
    }

    setupElements() {
        this.chatbotBubble = document.getElementById('chatbotBubble');
        this.chatbotWindow = document.getElementById('chatbotWindow');
        this.chatbotMessages = document.getElementById('chatbotMessages');
        this.chatbotInput = document.getElementById('chatbotInput');
        this.sendMessageBtn = document.getElementById('sendMessage');
        this.voiceInputBtn = document.getElementById('voiceInput');
        this.voiceToggleBtn = document.getElementById('voiceToggle');
        this.languageToggleBtn = document.getElementById('languageToggle');
        this.closeChatbotBtn = document.getElementById('closeChatbot');
        this.loadingIndicator = document.getElementById('loadingIndicator');
        this.quickQuestions = document.querySelectorAll('.quick-question');
    }

    setupEventListeners() {
        // Chatbot bubble click
        this.chatbotBubble.addEventListener('click', () => this.toggleChatbot());
        
        // Close chatbot
        this.closeChatbotBtn.addEventListener('click', () => this.closeChatbot());
        
        // Send message
        this.sendMessageBtn.addEventListener('click', () => this.sendMessage());
        
        // Enter key to send message
        this.chatbotInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendMessage();
            }
        });
        
        // Voice input
        this.voiceInputBtn.addEventListener('click', () => this.toggleVoiceInput());
        
        // Voice toggle
        this.voiceToggleBtn.addEventListener('click', () => this.toggleVoiceOutput());
        
        // Language toggle
        this.languageToggleBtn.addEventListener('click', () => this.toggleLanguage());
        
        // Quick questions
        this.quickQuestions.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const question = this.currentLanguage === 'hi' 
                    ? e.target.getAttribute('data-question-hi') 
                    : e.target.getAttribute('data-question');
                this.chatbotInput.value = question;
                this.sendMessage();
            });
        });
    }

    loadFAQData() {
        // Comprehensive FAQ data with Hindi support
        this.faqData = [
            // 1. Pothole Issues
            {
                issue_type: 'pothole',
                intent: 'report_issue',
                question_pattern: 'how do i report a pothole|report pothole|pothole complaint|road damage|broken road|pothole near my house|getting bigger|सड़क में गड्ढा कैसे रिपोर्ट करें|गड्ढा रिपोर्ट|सड़क क्षति|टूटी सड़क',
                response_text: 'Open the Citizen Portal → Click Report Issue → Upload photo + location → Submit. The system will notify you once it\'s acknowledged.',
                response_text_hi: 'सिटीजन पोर्टल खोलें → रिपोर्ट इश्यू पर क्लिक करें → फोटो + लोकेशन अपलोड करें → सबमिट करें। सिस्टम आपको स्वीकृति मिलने पर सूचित करेगा।'
            },
            {
                issue_type: 'pothole',
                intent: 'report_issue',
                question_pattern: 'who is responsible for fixing potholes|responsible for potholes|municipal public works|गड्ढे ठीक करने के लिए कौन जिम्मेदार|नगर निगम|सार्वजनिक निर्माण विभाग',
                response_text: 'Municipal Public Works Department is responsible for repairing potholes.',
                response_text_hi: 'नगर निगम का सार्वजनिक निर्माण विभाग गड्ढों की मरम्मत के लिए जिम्मेदार है।'
            },
            {
                issue_type: 'pothole',
                intent: 'track_status',
                question_pattern: 'pothole complaint still pending|pothole status|track pothole|complaint status|why pending|गड्ढे की शिकायत लंबित|गड्ढे की स्थिति|शिकायत की स्थिति|क्यों लंबित',
                response_text: 'You can check the status in "My Reports". Delays may occur due to repair schedules.',
                response_text_hi: 'आप "मेरी रिपोर्ट्स" में स्थिति जांच सकते हैं। मरम्मत के कार्यक्रम के कारण देरी हो सकती है।'
            },
            {
                issue_type: 'pothole',
                intent: 'resolution_time',
                question_pattern: 'how much time does it take to repair potholes|pothole repair time|how long fix pothole|pothole timeline|गड्ढे ठीक करने में कितना समय|गड्ढे की मरम्मत का समय|कितने दिन में ठीक होगा',
                response_text: 'Potholes are usually fixed within 7 working days after acknowledgment.',
                response_text_hi: 'गड्ढे आमतौर पर स्वीकृति के बाद 7 कार्य दिवसों के भीतर ठीक कर दिए जाते हैं।'
            },
            // 2. Garbage Issues
            {
                issue_type: 'garbage',
                intent: 'report_issue',
                question_pattern: 'garbage not collected|garbage collection|waste management|trash pickup|garbage problem|कचरा कलेक्शन नहीं|कचरा प्रबंधन|कचरा समस्या|कचरा उठाना',
                response_text: 'Report garbage collection issues through the Citizen Portal. Include photos and location details for faster resolution.',
                response_text_hi: 'सिटीजन पोर्टल के माध्यम से कचरा संग्रह की समस्याओं की रिपोर्ट करें। तेज समाधान के लिए फोटो और स्थान विवरण शामिल करें।'
            },
            {
                issue_type: 'garbage',
                intent: 'schedule',
                question_pattern: 'garbage collection schedule|when is garbage collected|garbage pickup days|waste collection timing|कचरा संग्रह कार्यक्रम|कचरा कब उठाया जाता है|कचरा उठाने के दिन',
                response_text: 'Garbage is collected twice a week in most areas. Check with your local municipal office for specific schedules.',
                response_text_hi: 'अधिकांश क्षेत्रों में कचरा सप्ताह में दो बार उठाया जाता है। विशिष्ट कार्यक्रम के लिए अपने स्थानीय नगर निगम कार्यालय से जांच करें।'
            },
            // 3. Water Issues
            {
                issue_type: 'water',
                intent: 'report_issue',
                question_pattern: 'water leak|leaking pipe|water problem|water supply issue|पानी रिसाव|पाइप लीक|पानी की समस्या|जल आपूर्ति समस्या',
                response_text: 'Report water leaks immediately through the Citizen Portal. Include photos and exact location for emergency response.',
                response_text_hi: 'सिटीजन पोर्टल के माध्यम से तुरंत पानी के रिसाव की रिपोर्ट करें। आपातकालीन प्रतिक्रिया के लिए फोटो और सटीक स्थान शामिल करें।'
            },
            {
                issue_type: 'water',
                intent: 'emergency',
                question_pattern: 'water emergency|urgent water issue|water main break|पानी आपातकाल|जल आपातकाल|पानी मुख्य टूटना',
                response_text: 'For water emergencies, call the municipal helpline immediately. Also report through the Citizen Portal for tracking.',
                response_text_hi: 'पानी के आपातकाल के लिए तुरंत नगर निगम हेल्पलाइन पर कॉल करें। ट्रैकिंग के लिए सिटीजन पोर्टल के माध्यम से भी रिपोर्ट करें।'
            },
            // 4. Streetlight Issues
            {
                issue_type: 'streetlight',
                intent: 'report_issue',
                question_pattern: 'streetlight not working|broken streetlight|dark street|light out|street lamp|स्ट्रीटलाइट काम नहीं कर रही|टूटी स्ट्रीटलाइट|अंधेरी सड़क|लाइट बंद',
                response_text: 'Report broken streetlights through the Citizen Portal. Include the pole number if visible for faster repair.',
                response_text_hi: 'सिटीजन पोर्टल के माध्यम से टूटी स्ट्रीटलाइट की रिपोर्ट करें। तेज मरम्मत के लिए पोल नंबर शामिल करें यदि दिखाई दे।'
            },
            // 5. General Help
            {
                issue_type: 'general',
                intent: 'how_to_report',
                question_pattern: 'how to report|how do i report|reporting process|complaint process|कैसे रिपोर्ट करें|रिपोर्टिंग प्रक्रिया|शिकायत प्रक्रिया',
                response_text: 'To report an issue: 1) Open Citizen Portal 2) Click "Report Issue" 3) Fill details 4) Upload photo 5) Submit. You\'ll get a tracking ID.',
                response_text_hi: 'समस्या की रिपोर्ट करने के लिए: 1) सिटीजन पोर्टल खोलें 2) "रिपोर्ट इश्यू" पर क्लिक करें 3) विवरण भरें 4) फोटो अपलोड करें 5) सबमिट करें। आपको ट्रैकिंग आईडी मिलेगी।'
            },
            {
                issue_type: 'general',
                intent: 'track_status',
                question_pattern: 'track complaint|check status|complaint status|my reports|शिकायत ट्रैक करें|स्थिति जांचें|मेरी रिपोर्ट्स',
                response_text: 'Check your complaint status in "My Reports" section. You can also use the tracking ID to check status.',
                response_text_hi: '"मेरी रिपोर्ट्स" सेक्शन में अपनी शिकायत की स्थिति जांचें। आप ट्रैकिंग आईडी का उपयोग करके भी स्थिति जांच सकते हैं।'
            },
            {
                issue_type: 'general',
                intent: 'contact',
                question_pattern: 'contact|helpline|phone number|municipal office|संपर्क|हेल्पलाइन|फोन नंबर|नगर निगम कार्यालय',
                response_text: 'Contact Municipal Corporation: Phone: 1800-XXX-XXXX, Email: info@municipal.gov.in, Office: 9 AM - 5 PM (Mon-Fri)',
                response_text_hi: 'नगर निगम से संपर्क करें: फोन: 1800-XXX-XXXX, ईमेल: info@municipal.gov.in, कार्यालय: सुबह 9 बजे - शाम 5 बजे (सोम-शुक्र)'
            }
        ];
    }

    initializeSpeechRecognition() {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = false;
            this.recognition.interimResults = false;
            this.recognition.lang = this.currentLanguage === 'hi' ? 'hi-IN' : 'en-US';
            
            this.recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                this.chatbotInput.value = transcript;
                this.sendMessage();
            };
            
            this.recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                this.stopVoiceInput();
            };
        }
    }

    initializeSpeechSynthesis() {
        if ('speechSynthesis' in window) {
            this.synthesis = window.speechSynthesis;
        }
    }

    toggleChatbot() {
        this.isOpen = !this.isOpen;
        if (this.isOpen) {
            this.chatbotWindow.classList.add('active');
            this.chatbotInput.focus();
        } else {
            this.chatbotWindow.classList.remove('active');
        }
    }

    closeChatbot() {
        this.isOpen = false;
        this.chatbotWindow.classList.remove('active');
    }

    sendMessage() {
        const message = this.chatbotInput.value.trim();
        if (!message) return;

        // Add user message to chat
        this.addMessage(message, 'user');
        this.chatbotInput.value = '';

        // Show loading
        this.showLoading();

        // Process message and get response
        setTimeout(() => {
            const response = this.processMessage(message);
            this.hideLoading();
            this.addMessage(response, 'bot');
        }, 1000);
    }

    addMessage(message, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        
        if (sender === 'user') {
            messageDiv.innerHTML = `
                <div class="message-content">
                    <p>${message}</p>
                </div>
            `;
        } else {
            messageDiv.innerHTML = `
                <div class="message-avatar">
                    <img src="chatbot_icon.jpg" alt="Chatbot" class="message-avatar-img">
                </div>
                <div class="message-content">
                    <p>${message.replace(/\n/g, '<br>')}</p>
                </div>
            `;
        }

        this.chatbotMessages.appendChild(messageDiv);
        this.chatbotMessages.scrollTop = this.chatbotMessages.scrollHeight;

        // Speak response if voice is enabled
        if (sender === 'bot' && this.isVoiceEnabled) {
            this.speak(message);
        }
    }

    processMessage(message) {
        const lowerMessage = message.toLowerCase();
        
        // Find matching FAQ
        for (const faq of this.faqData) {
            const patterns = faq.question_pattern.split('|');
            for (const pattern of patterns) {
                if (lowerMessage.includes(pattern.toLowerCase())) {
                    return this.currentLanguage === 'hi' ? faq.response_text_hi : faq.response_text;
                }
            }
        }

        // Default responses
        const defaultResponses = this.currentLanguage === 'hi' ? {
            greeting: 'नमस्ते! मैं आपकी कैसे मदद कर सकता हूं?',
            help: 'मैं आपकी नागरिक समस्याओं में मदद कर सकता हूं। कृपया अपनी समस्या बताएं।',
            fallback: 'मुझे खेद है, मैं आपकी समस्या को समझ नहीं पाया। कृपया सिटीजन पोर्टल के माध्यम से रिपोर्ट करें या नगर निगम से संपर्क करें।'
        } : {
            greeting: 'Hello! How can I help you today?',
            help: 'I can help you with civic issues. Please describe your problem.',
            fallback: 'I\'m sorry, I didn\'t understand your issue. Please report through the Citizen Portal or contact the municipal office.'
        };

        if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('नमस्ते')) {
            return defaultResponses.greeting;
        }

        if (lowerMessage.includes('help') || lowerMessage.includes('मदद')) {
            return defaultResponses.help;
        }

        return defaultResponses.fallback;
    }

    toggleVoiceInput() {
        if (!this.recognition) {
            alert('Speech recognition not supported in your browser');
            return;
        }

        if (this.isRecording) {
            this.stopVoiceInput();
        } else {
            this.startVoiceInput();
        }
    }

    startVoiceInput() {
        this.isRecording = true;
        this.voiceInputBtn.classList.add('recording');
        this.recognition.start();
    }

    stopVoiceInput() {
        this.isRecording = false;
        this.voiceInputBtn.classList.remove('recording');
        if (this.recognition) {
            this.recognition.stop();
        }
    }

    toggleVoiceOutput() {
        this.isVoiceEnabled = !this.isVoiceEnabled;
        this.voiceToggleBtn.style.background = this.isVoiceEnabled 
            ? 'rgba(255, 255, 255, 0.4)' 
            : 'rgba(255, 255, 255, 0.2)';
    }

    toggleLanguage() {
        this.currentLanguage = this.currentLanguage === 'en' ? 'hi' : 'en';
        this.updateInitialMessage();
        this.updateQuickQuestionButtons();
        this.updateInputPlaceholder();
        
        // Update recognition language
        if (this.recognition) {
            this.recognition.lang = this.currentLanguage === 'hi' ? 'hi-IN' : 'en-US';
        }
    }

    speak(text) {
        if (this.synthesis) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = this.currentLanguage === 'hi' ? 'hi-IN' : 'en-US';
            this.synthesis.speak(utterance);
        }
    }

    showLoading() {
        this.loadingIndicator.classList.add('show');
    }

    hideLoading() {
        this.loadingIndicator.classList.remove('show');
    }
}
