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
        // Comprehensive FAQ data from Chat_Queries.docx with Hindi support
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
            
            // 2. Streetlight Broken Issues
            {
                issue_type: 'streetlight_broken',
                intent: 'report_issue',
                question_pattern: 'how can i complain about a streetlight|streetlight not working|broken streetlight|street light issue|lighting issues|स्ट्रीटलाइट की शिकायत|स्ट्रीटलाइट काम नहीं कर रही|टूटी स्ट्रीटलाइट|लाइटिंग समस्या',
                response_text: 'Raise a complaint with photo and location under "Lighting Issues" in the app.',
                response_text_hi: 'ऐप में "लाइटिंग इश्यूज" के तहत फोटो और लोकेशन के साथ शिकायत दर्ज करें।'
            },
            {
                issue_type: 'streetlight_broken',
                intent: 'report_issue',
                question_pattern: 'streetlight in my area is broken|who should i contact|municipal electrical department|process to fix streetlight|मेरे क्षेत्र में स्ट्रीटलाइट टूटी|किससे संपर्क करें|नगर निगम विद्युत विभाग|स्ट्रीटलाइट ठीक करने की प्रक्रिया',
                response_text: 'Municipal Electrical Department handles streetlight repairs. Use the app to report. Once reported, the issue is assigned to electrical staff and fixed within 48 hours.',
                response_text_hi: 'नगर निगम का विद्युत विभाग स्ट्रीटलाइट की मरम्मत करता है। रिपोर्ट करने के लिए ऐप का उपयोग करें। रिपोर्ट के बाद, समस्या को विद्युत कर्मचारियों को सौंप दिया जाता है और 48 घंटों के भीतर ठीक कर दिया जाता है।'
            },
            {
                issue_type: 'streetlight_broken',
                intent: 'resolution_time',
                question_pattern: 'how long does it take to repair a streetlight|streetlight repair time|light fix time|स्ट्रीटलाइट ठीक करने में कितना समय|लाइट की मरम्मत का समय',
                response_text: 'Streetlight issues are usually resolved within 2 days.',
                response_text_hi: 'स्ट्रीटलाइट की समस्याएं आमतौर पर 2 दिनों के भीतर हल हो जाती हैं।'
            },
            {
                issue_type: 'streetlight_broken',
                intent: 'track_status',
                question_pattern: 'can i track the status of my streetlight complaint|track streetlight|streetlight status|स्ट्रीटलाइट शिकायत की स्थिति|स्ट्रीटलाइट ट्रैक करें',
                response_text: 'Yes, check the status under "My Reports" in the app.',
                response_text_hi: 'हां, ऐप में "मेरी रिपोर्ट्स" के तहत स्थिति जांच सकते हैं।'
            },

            // 3. Garbage Overflow Issues
            {
                issue_type: 'garbage_overflow',
                intent: 'report_issue',
                question_pattern: 'garbage has not been collected|garbage collection|garbage truck|missed collection|overflowing garbage bins|sanitation issues|कचरा कलेक्शन नहीं हुआ|कचरा कलेक्शन|कचरा ट्रक|छूटा कलेक्शन|कचरा ओवरफ्लो|सफाई समस्या',
                response_text: 'Report missed collection in the app. Garbage trucks come Mon/Wed/Fri mornings. Upload a photo under "Sanitation Issues" in the app.',
                response_text_hi: 'ऐप में छूटे कलेक्शन की रिपोर्ट करें। कचरा ट्रक सोम/बुध/शुक्र सुबह आते हैं। ऐप में "सैनिटेशन इश्यूज" के तहत फोटो अपलोड करें।'
            },
            {
                issue_type: 'garbage_overflow',
                intent: 'supported_issues',
                question_pattern: 'when is garbage collection scheduled|garbage collection schedule|ward area|कचरा कलेक्शन कब होता है|कचरा कलेक्शन का समय|वार्ड क्षेत्र',
                response_text: 'Garbage collection schedule is available in the app by ward/area.',
                response_text_hi: 'ऐप में वार्ड/क्षेत्र के अनुसार कचरा कलेक्शन का समय उपलब्ध है।'
            },
            {
                issue_type: 'garbage_overflow',
                intent: 'general_info',
                question_pattern: 'why is the garbage truck not coming regularly|garbage truck not coming|route changes|कचरा ट्रक नियमित क्यों नहीं आ रहा|कचरा ट्रक नहीं आ रहा|रूट बदलाव',
                response_text: 'Collection may vary due to route changes. Report any missed pickup in the app.',
                response_text_hi: 'रूट बदलाव के कारण कलेक्शन में बदलाव हो सकता है। ऐप में किसी भी छूटे कलेक्शन की रिपोर्ट करें।'
            },
            {
                issue_type: 'garbage_overflow',
                intent: 'resolution_time',
                question_pattern: 'how soon will garbage overflow be cleared|garbage cleanup time|trash removal time|कचरा ओवरफ्लो कब साफ होगा|कचरा सफाई का समय',
                response_text: 'Overflow complaints are cleared within 24 hours.',
                response_text_hi: 'ओवरफ्लो की शिकायतें 24 घंटों के भीतर साफ कर दी जाती हैं।'
            },
            
            // 4. Water Leak Issues
            {
                issue_type: 'water_leak',
                intent: 'report_issue',
                question_pattern: 'how do i report a leaking water pipe|water leak|water pipe|water issue|leaking water|water issues|water board|urgent water leakage|पानी के पाइप में रिसाव की रिपोर्ट|पानी का रिसाव|पानी का पाइप|पानी की समस्या|पानी रिस रहा है|जल बोर्ड|तत्काल पानी रिसाव',
                response_text: 'Raise a complaint with location in "Water Issues" section of the app. Report immediately with photo; water board will send a repair team. Use the app or contact municipal helpline: 1800-123-456.',
                response_text_hi: 'ऐप के "वॉटर इश्यूज" सेक्शन में लोकेशन के साथ शिकायत दर्ज करें। तुरंत फोटो के साथ रिपोर्ट करें; जल बोर्ड मरम्मत टीम भेजेगा। ऐप का उपयोग करें या नगर निगम हेल्पलाइन: 1800-123-456 पर संपर्क करें।'
            },
            {
                issue_type: 'water_leak',
                intent: 'report_issue',
                question_pattern: 'can i report water leaks with photos|upload photo|water leak photos|पानी रिसाव की फोटो|फोटो अपलोड|पानी रिसाव फोटो',
                response_text: 'Yes, uploading photo helps municipal staff fix the issue faster.',
                response_text_hi: 'हां, फोटो अपलोड करने से नगर निगम कर्मचारियों को समस्या तेजी से ठीक करने में मदद मिलती है।'
            },
            {
                issue_type: 'water_leak',
                intent: 'resolution_time',
                question_pattern: 'how long will it take to repair a water leakage|water leak repair time|water fix time|minor leaks|major leaks|पानी रिसाव ठीक करने में कितना समय|पानी रिसाव मरम्मत समय|छोटा रिसाव|बड़ा रिसाव',
                response_text: 'Minor leaks: 1–2 days; Major leaks: up to 5 days.',
                response_text_hi: 'छोटे रिसाव: 1-2 दिन; बड़े रिसाव: 5 दिन तक।'
            },
            
            // 5. Road Damage Issues
            {
                issue_type: 'road_damage',
                intent: 'report_issue',
                question_pattern: 'road near my house is damaged|road damage|road issues|upload photos of road damage|can i upload photos|मेरे घर के पास सड़क क्षतिग्रस्त|सड़क क्षति|सड़क समस्या|सड़क क्षति की फोटो|फोटो अपलोड कर सकते हैं',
                response_text: 'Upload photo + location under "Road Issues" in the app. Yes, adding photos helps prioritize the repair.',
                response_text_hi: 'ऐप में "रोड इश्यूज" के तहत फोटो + लोकेशन अपलोड करें। हां, फोटो जोड़ने से मरम्मत को प्राथमिकता देने में मदद मिलती है।'
            },
            {
                issue_type: 'road_damage',
                intent: 'general_info',
                question_pattern: 'who is responsible for repairing damaged roads|municipal public works department|road repairs|क्षतिग्रस्त सड़कों की मरम्मत के लिए कौन जिम्मेदार|नगर निगम सार्वजनिक निर्माण विभाग|सड़क मरम्मत',
                response_text: 'Municipal Public Works Department handles road repairs.',
                response_text_hi: 'नगर निगम का सार्वजनिक निर्माण विभाग सड़क मरम्मत का काम करता है।'
            },
            {
                issue_type: 'road_damage',
                intent: 'resolution_time',
                question_pattern: 'how much time does it take to fix road damage|road repair time|road damage timeline|सड़क क्षति ठीक करने में कितना समय|सड़क मरम्मत समय',
                response_text: 'Repairs are usually scheduled within 10–15 days.',
                response_text_hi: 'मरम्मत आमतौर पर 10-15 दिनों के भीतर निर्धारित की जाती है।'
            },
            {
                issue_type: 'road_damage',
                intent: 'track_status',
                question_pattern: 'why has the road repair been delayed|road repair delayed|track status|weather|repair scheduling|सड़क मरम्मत में देरी क्यों|सड़क मरम्मत देरी|मौसम|मरम्मत कार्यक्रम',
                response_text: 'Delays may occur due to weather or repair scheduling; track status in app.',
                response_text_hi: 'मौसम या मरम्मत कार्यक्रम के कारण देरी हो सकती है; ऐप में स्थिति ट्रैक करें।'
            },

            // 6. Traffic Signal Issues
            {
                issue_type: 'traffic_signal',
                intent: 'report_issue',
                question_pattern: 'how do i report a non-working traffic signal|traffic signal|traffic light|blinking constantly|traffic issues|ट्रैफिक सिग्नल काम नहीं कर रहा|ट्रैफिक सिग्नल|ट्रैफिक लाइट|लगातार ब्लिंकिंग|ट्रैफिक समस्या',
                response_text: 'Report malfunctioning signals in "Traffic Issues" section in the app. Upload a photo/location in the app; traffic police/municipal team will fix it.',
                response_text_hi: 'ऐप के "ट्रैफिक इश्यूज" सेक्शन में खराब सिग्नल की रिपोर्ट करें। ऐप में फोटो/लोकेशन अपलोड करें; ट्रैफिक पुलिस/नगर टीम इसे ठीक करेगी।'
            },
            {
                issue_type: 'traffic_signal',
                intent: 'general_info',
                question_pattern: 'who handles the repair of traffic signals|municipal traffic|electrical departments|ट्रैफिक सिग्नल की मरम्मत कौन करता है|नगर ट्रैफिक|विद्युत विभाग',
                response_text: 'Municipal traffic & electrical departments handle repairs.',
                response_text_hi: 'नगर ट्रैफिक और विद्युत विभाग मरम्मत का काम करते हैं।'
            },
            {
                issue_type: 'traffic_signal',
                intent: 'resolution_time',
                question_pattern: 'how long does it take to fix a traffic signal issue|traffic signal repair time|ट्रैफिक सिग्नल समस्या ठीक करने में कितना समय|ट्रैफिक सिग्नल मरम्मत समय',
                response_text: 'Signals are usually repaired within 2–3 days.',
                response_text_hi: 'सिग्नल आमतौर पर 2-3 दिनों के भीतर ठीक कर दिए जाते हैं।'
            },
            {
                issue_type: 'traffic_signal',
                intent: 'track_status',
                question_pattern: 'is there a way to track my traffic signal complaint status|track traffic signal|traffic signal status|ट्रैफिक सिग्नल शिकायत की स्थिति|ट्रैफिक सिग्नल ट्रैक करें',
                response_text: 'Yes, check under "My Reports" in the app.',
                response_text_hi: 'हां, ऐप में "मेरी रिपोर्ट्स" के तहत जांच सकते हैं।'
            },

            // 7. Drainage Issue
            {
                issue_type: 'drainage_issue',
                intent: 'report_issue',
                question_pattern: 'drainage near my home is blocked|drainage blocked|clogged drains|sanitation drainage|urgent cleaning of blocked drains|मेरे घर के पास नाली बंद|नाली बंद|बंद नालियां|सैनिटेशन नाली|बंद नालियों की तत्काल सफाई',
                response_text: 'Report clogged drains in "Sanitation & Drainage" section of the app. Yes, report via app with photo + location for quick action.',
                response_text_hi: 'ऐप के "सैनिटेशन एंड ड्रेनेज" सेक्शन में बंद नालियों की रिपोर्ट करें। हां, त्वरित कार्रवाई के लिए ऐप के माध्यम से फोटो + लोकेशन के साथ रिपोर्ट करें।'
            },
            {
                issue_type: 'drainage_issue',
                intent: 'general_info',
                question_pattern: 'who is responsible for cleaning the drainage system|municipal sanitation department|drainage water overflow|how often are drains cleaned|नाली प्रणाली की सफाई के लिए कौन जिम्मेदार|नगर निगम सैनिटेशन विभाग|नाली पानी ओवरफ्लो|नालियां कितनी बार साफ होती हैं',
                response_text: 'Municipal Sanitation Department handles drainage issues. Blockages or heavy rain can cause overflow. Report issues in the app. Drains are cleaned regularly; urgent complaints are prioritized.',
                response_text_hi: 'नगर निगम का सैनिटेशन विभाग नाली के मुद्दों का प्रबंधन करता है। ब्लॉकेज या भारी बारिश से ओवरफ्लो हो सकता है। ऐप में समस्याओं की रिपोर्ट करें। नालियां नियमित रूप से साफ की जाती हैं; तत्काल शिकायतों को प्राथमिकता दी जाती है।'
            },

            // 8. Street Sign Damage
            {
                issue_type: 'street_sign_damage',
                intent: 'report_issue',
                question_pattern: 'how do i report a damaged street name board|street sign|direction signboard|broken|missing traffic sign|other issues|क्षतिग्रस्त स्ट्रीट नाम बोर्ड|स्ट्रीट साइन|दिशा साइनबोर्ड|टूटा|गुम ट्रैफिक साइन|अन्य समस्याएं',
                response_text: 'Report damaged/missing street signs in the app with location details. Municipal road department handles street signs; submit complaint via app. Yes, submit under "Other Issues" with location.',
                response_text_hi: 'ऐप में लोकेशन विवरण के साथ क्षतिग्रस्त/गुम स्ट्रीट साइन की रिपोर्ट करें। नगर निगम सड़क विभाग स्ट्रीट साइन का काम करता है; ऐप के माध्यम से शिकायत दर्ज करें। हां, लोकेशन के साथ "अन्य समस्याएं" के तहत सबमिट करें।'
            },
            {
                issue_type: 'street_sign_damage',
                intent: 'resolution_time',
                question_pattern: 'how soon will a broken street sign be fixed|street sign repair time|टूटा स्ट्रीट साइन कब ठीक होगा|स्ट्रीट साइन मरम्मत समय',
                response_text: 'Damaged signs are replaced within 5–7 working days.',
                response_text_hi: 'क्षतिग्रस्त साइन 5-7 कार्य दिवसों के भीतर बदल दिए जाते हैं।'
            },
            {
                issue_type: 'street_sign_damage',
                intent: 'general_info',
                question_pattern: 'who installs new street signs|municipal pwd|replacement signs|नए स्ट्रीट साइन कौन लगाता है|नगर निगम पीडब्ल्यूडी|रिप्लेसमेंट साइन',
                response_text: 'Municipal PWD installs new/replacement signs after verification.',
                response_text_hi: 'नगर निगम पीडब्ल्यूडी सत्यापन के बाद नए/रिप्लेसमेंट साइन लगाता है।'
            },

            // 9. Sidewalk Damage
            {
                issue_type: 'sidewalk_damage',
                intent: 'report_issue',
                question_pattern: 'footpath near my home is broken|sidewalk|sidewalk issues|new pavement tiles|sidewalk complaint|मेरे घर के पास फुटपाथ टूटा|साइडवॉक|साइडवॉक समस्या|नई पेवमेंट टाइल्स|साइडवॉक शिकायत',
                response_text: 'Raise complaint with photo + location in "Sidewalk Issues" section in the app. Yes, submit request with photo/location in the app.',
                response_text_hi: 'ऐप के "साइडवॉक इश्यूज" सेक्शन में फोटो + लोकेशन के साथ शिकायत दर्ज करें। हां, ऐप में फोटो/लोकेशन के साथ अनुरोध सबमिट करें।'
            },
            {
                issue_type: 'sidewalk_damage',
                intent: 'general_info',
                question_pattern: 'who repairs damaged sidewalks|municipal public works department|sidewalk repairs|क्षतिग्रस्त साइडवॉक की मरम्मत कौन करता है|नगर निगम सार्वजनिक निर्माण विभाग|साइडवॉक मरम्मत',
                response_text: 'Municipal Public Works Department handles sidewalk repairs.',
                response_text_hi: 'नगर निगम का सार्वजनिक निर्माण विभाग साइडवॉक मरम्मत का काम करता है।'
            },
            {
                issue_type: 'sidewalk_damage',
                intent: 'resolution_time',
                question_pattern: 'how long does it take to fix a broken footpath|sidewalk repair time|footpath repairs|टूटा फुटपाथ ठीक करने में कितना समय|साइडवॉक मरम्मत समय|फुटपाथ मरम्मत',
                response_text: 'Footpath repairs are usually completed in 15 days.',
                response_text_hi: 'फुटपाथ मरम्मत आमतौर पर 15 दिनों में पूरी हो जाती है।'
            },
            {
                issue_type: 'sidewalk_damage',
                intent: 'track_status',
                question_pattern: 'why is my sidewalk complaint not yet resolved|sidewalk complaint status|delays|scheduling|साइडवॉक शिकायत अभी तक हल क्यों नहीं|साइडवॉक शिकायत स्थिति|देरी|कार्यक्रम',
                response_text: 'Check status under "My Reports"; delays may occur due to scheduling.',
                response_text_hi: '"मेरी रिपोर्ट्स" के तहत स्थिति जांचें; कार्यक्रम के कारण देरी हो सकती है।'
            },

            // 10. Other Issues
            {
                issue_type: 'other',
                intent: 'report_issue',
                question_pattern: 'how can i raise a complaint for an issue not listed|other issues|not listed|photo location|सूची में नहीं है|अन्य समस्याएं|फोटो लोकेशन',
                response_text: 'Use "Other Issues" section in the app and provide photo + location.',
                response_text_hi: 'ऐप में "अन्य समस्याएं" सेक्शन का उपयोग करें और फोटो + लोकेशन प्रदान करें।'
            },
            {
                issue_type: 'other',
                intent: 'multilingual',
                question_pattern: 'can i submit complaints in my local language|local language|multiple languages|language support|स्थानीय भाषा में शिकायत|स्थानीय भाषा|कई भाषाएं|भाषा सहायता',
                response_text: 'Yes, app supports multiple languages. Select language while submitting complaint.',
                response_text_hi: 'हां, ऐप कई भाषाओं का समर्थन करता है। शिकायत सबमिट करते समय भाषा चुनें।'
            },
            {
                issue_type: 'other',
                intent: 'general_info',
                question_pattern: 'what is the helpline number for urgent civic problems|helpline|contact|phone number|emergency|1800-123-456|तत्काल नागरिक समस्याओं के लिए हेल्पलाइन|हेल्पलाइन|संपर्क|फोन नंबर|आपातकाल',
                response_text: 'Call the municipal helpline at 1800-123-456.',
                response_text_hi: 'नगर निगम हेल्पलाइन 1800-123-456 पर कॉल करें।'
            },
            {
                issue_type: 'other',
                intent: 'track_status',
                question_pattern: 'how do i check the status of my complaint|check status|my reports|live updates|शिकायत की स्थिति कैसे जांचें|स्थिति जांचें|मेरी रिपोर्ट्स|लाइव अपडेट',
                response_text: 'Check "My Reports" section in the app for live updates.',
                response_text_hi: 'लाइव अपडेट के लिए ऐप में "मेरी रिपोर्ट्स" सेक्शन जांचें।'
            },
            {
                issue_type: 'other',
                intent: 'duplicate_issue',
                question_pattern: 'is there a way to escalate my complaint if not resolved|escalate complaint|municipal helpline|शिकायत एस्केलेट|नगर निगम हेल्पलाइन',
                response_text: 'Yes, complaints can be escalated via the app or municipal helpline.',
                response_text_hi: 'हां, शिकायतों को ऐप या नगर निगम हेल्पलाइन के माध्यम से एस्केलेट किया जा सकता है।'
            },

            // 11. General Citizen Queries
            {
                issue_type: 'general',
                intent: 'report_issue',
                question_pattern: 'can i add a photo when reporting|upload photo|photo while reporting|municipal staff|रिपोर्टिंग के दौरान फोटो|फोटो अपलोड|नगर निगम कर्मचारी',
                response_text: 'Yes! You can capture or upload a photo while reporting. Photos help municipal staff understand the issue better.',
                response_text_hi: 'हां! आप रिपोर्टिंग के दौरान फोटो कैप्चर या अपलोड कर सकते हैं। फोटो नगर निगम कर्मचारियों को समस्या को बेहतर समझने में मदद करते हैं।'
            },
            {
                issue_type: 'general',
                intent: 'track_status',
                question_pattern: 'how do i track my issue|track issue|my reports|pending|acknowledged|in progress|resolved|अपनी समस्या कैसे ट्रैक करें|मेरी रिपोर्ट्स|लंबित|स्वीकृत|प्रगति में|हल',
                response_text: 'Go to My Reports in the Citizen Portal. You\'ll see status like Pending, Acknowledged, In Progress, or Resolved.',
                response_text_hi: 'सिटीजन पोर्टल में मेरी रिपोर्ट्स पर जाएं। आपको लंबित, स्वीकृत, प्रगति में, या हल जैसी स्थिति दिखेगी।'
            },
            {
                issue_type: 'general',
                intent: 'notifications',
                question_pattern: 'will i get updates on my report|notifications|updates|municipality acknowledges|resolves|रिपोर्ट पर अपडेट|सूचनाएं|नगर निगम स्वीकार|हल',
                response_text: 'Yes, you\'ll receive notifications when the municipality acknowledges and resolves your issue.',
                response_text_hi: 'हां, जब नगर निगम आपकी समस्या को स्वीकार करेगा और हल करेगा तो आपको सूचनाएं मिलेंगी।'
            },
            {
                issue_type: 'general',
                intent: 'supported_issues',
                question_pattern: 'what problems can i report|supported issues|reportable problems|potholes|garbage|drainage|streetlights|traffic signals|water leaks|कौन सी समस्याएं रिपोर्ट कर सकते हैं|समर्थित समस्याएं|गड्ढे|कचरा|नाली|स्ट्रीटलाइट|ट्रैफिक सिग्नल|पानी रिसाव',
                response_text: 'You can report potholes, garbage overflow, drainage issues, broken streetlights, traffic signals, water leaks, and more.',
                response_text_hi: 'आप गड्ढे, कचरा ओवरफ्लो, नाली समस्याएं, टूटी स्ट्रीटलाइट, ट्रैफिक सिग्नल, पानी रिसाव और बहुत कुछ रिपोर्ट कर सकते हैं।'
            },
            {
                issue_type: 'general',
                intent: 'geotagging',
                question_pattern: 'why is location required|location|gps tagging|municipal department|faster resolution|लोकेशन क्यों आवश्यक|जीपीएस टैगिंग|नगर निगम विभाग|तेज समाधान',
                response_text: 'Location helps us assign your issue to the correct municipal department. GPS tagging ensures faster resolution.',
                response_text_hi: 'लोकेशन हमें आपकी समस्या को सही नगर निगम विभाग को सौंपने में मदद करती है। जीपीएस टैगिंग तेज समाधान सुनिश्चित करती है।'
            },
            {
                issue_type: 'general',
                intent: 'resolution_time',
                question_pattern: 'how long does it take to fix issues|resolution time|issue type|high-priority|potholes|water leaks|3-5 days|समस्याएं ठीक करने में कितना समय|समाधान समय|उच्च प्राथमिकता|गड्ढे|पानी रिसाव',
                response_text: 'Resolution time depends on the issue type. High-priority issues like potholes and water leaks are addressed within 3–5 days.',
                response_text_hi: 'समाधान समय समस्या के प्रकार पर निर्भर करता है। गड्ढे और पानी रिसाव जैसी उच्च प्राथमिकता वाली समस्याओं को 3-5 दिनों के भीतर हल किया जाता है।'
            },
            {
                issue_type: 'general',
                intent: 'duplicate_issue',
                question_pattern: 'what if someone already reported it|already reported|upvote|agree|existing issues|frequently raised problems|पहले से रिपोर्ट|अपवोट|सहमत|मौजूदा समस्याएं|अक्सर उठाई गई समस्याएं',
                response_text: 'You can upvote/agree on existing issues instead of re-reporting. This helps prioritize frequently raised problems.',
                response_text_hi: 'आप पुन: रिपोर्टिंग के बजाय मौजूदा समस्याओं पर अपवोट/सहमत हो सकते हैं। यह अक्सर उठाई गई समस्याओं को प्राथमिकता देने में मदद करता है।'
            }
        ];
    }

    initializeSpeechRecognition() {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = false;
            this.recognition.interimResults = false;
            this.recognition.lang = this.currentLanguage === 'en' ? 'en-US' : 'hi-IN';
            
            this.recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                this.chatbotInput.value = transcript;
                this.sendMessage();
            };
            
            this.recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                this.showMessage('Sorry, I couldn\'t understand that. Please try again.', 'bot');
            };
            
            this.recognition.onend = () => {
                this.isRecording = false;
                this.voiceInputBtn.classList.remove('recording');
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

    translateToHindi(message) {
        // Simple translation mapping for common English phrases to Hindi
        const translations = {
            'how do i report a pothole': 'सड़क में गड्ढा कैसे रिपोर्ट करें',
            'garbage has not been collected in my street, what should i do': 'मेरी गली में कचरा कलेक्शन नहीं हुआ, मुझे क्या करना चाहिए',
            'how do i report a leaking water pipe': 'पानी के पाइप में रिसाव की रिपोर्ट कैसे करें',
            'how to track my complaint': 'अपनी शिकायत कैसे ट्रैक करें',
            'can i add a photo when reporting': 'रिपोर्टिंग के दौरान क्या मैं फोटो जोड़ सकता हूं',
            'pothole': 'गड्ढा',
            'garbage': 'कचरा',
            'water leak': 'पानी रिसाव',
            'streetlight': 'स्ट्रीटलाइट',
            'traffic signal': 'ट्रैफिक सिग्नल',
            'drainage': 'नाली',
            'sidewalk': 'साइडवॉक',
            'road damage': 'सड़क क्षति',
            'report': 'रिपोर्ट',
            'complaint': 'शिकायत',
            'track': 'ट्रैक',
            'status': 'स्थिति',
            'photo': 'फोटो',
            'upload': 'अपलोड',
            'how': 'कैसे',
            'what': 'क्या',
            'where': 'कहां',
            'when': 'कब',
            'why': 'क्यों',
            'help': 'मदद',
            'problem': 'समस्या',
            'issue': 'मुद्दा'
        };

        // Convert to lowercase for matching
        const lowerMessage = message.toLowerCase();
        
        // Check for exact matches first
        if (translations[lowerMessage]) {
            return translations[lowerMessage];
        }
        
        // Check for partial matches and replace
        let translatedMessage = message;
        for (const [english, hindi] of Object.entries(translations)) {
            const regex = new RegExp(english, 'gi');
            translatedMessage = translatedMessage.replace(regex, hindi);
        }
        
        return translatedMessage;
    }

    sendMessage() {
        const message = this.chatbotInput.value.trim();
        if (!message) return;

        // Add user message to chat (show original message, no translation)
        this.showMessage(message, 'user');
        this.chatbotInput.value = '';

        // Show loading indicator
        this.showLoading();

        // Process message and get response
        setTimeout(() => {
            this.hideLoading();
            const response = this.processMessage(message);
            this.showMessage(response, 'bot');
            
            // Speak response if voice is enabled
            if (this.isVoiceEnabled) {
                this.speak(response);
            }
        }, 1000);
    }

    processMessage(message) {
        const normalizedMessage = message.toLowerCase();
        
        // Find best matching FAQ entry
        let bestMatch = null;
        let bestScore = 0;
        
        for (const faq of this.faqData) {
            const patterns = faq.question_pattern.split('|');
            for (const pattern of patterns) {
                const score = this.calculateMatchScore(normalizedMessage, pattern);
                if (score > bestScore) {
                    bestScore = score;
                    bestMatch = faq;
                }
            }
        }
        
        // Debug logging
        console.log('Message:', message);
        console.log('Best Match:', bestMatch ? bestMatch.issue_type : 'None');
        console.log('Best Score:', bestScore);
        
        // If we have a good match, return the response
        if (bestMatch && bestScore > 0.1) {
            // Return Hindi response if current language is Hindi, otherwise English
            return this.currentLanguage === 'hi' && bestMatch.response_text_hi 
                ? bestMatch.response_text_hi 
                : bestMatch.response_text;
        }
        
        // Fallback responses
        const fallbackResponses = this.currentLanguage === 'hi' ? [
            "मुझे समझ नहीं आया। क्या आप अपना प्रश्न दोबारा पूछ सकते हैं?",
            "मैं नोवा हूं, आपका नागरिक सहायक। मैं नागरिक मुद्दों की रिपोर्टिंग, शिकायतों को ट्रैक करने या नगरपालिका सेवाओं के बारे में जानकारी देने में मदद कर सकता हूं।",
            "क्षमा करें, मुझे समझ नहीं आया। आप मुझसे गड्ढे, स्ट्रीटलाइट, कचरा, पानी के रिसाव की रिपोर्टिंग या अपनी शिकायत की स्थिति के बारे में पूछ सकते हैं।",
            "मैं नोवा हूं, नागरिक मुद्दों में मदद के लिए। समस्याओं की रिपोर्टिंग या शिकायत की स्थिति जांचने के बारे में पूछें।"
        ] : [
            "I'm not sure I understand. Could you please rephrase your question?",
            "I'm Nova, your civic assistant. I can help you with reporting civic issues, tracking complaints, or getting information about municipal services. What would you like to know?",
            "Sorry, I didn't catch that. You can ask me about reporting potholes, streetlights, garbage issues, water leaks, or check your complaint status.",
            "I'm Nova, here to help with civic issues. Try asking about reporting problems or checking your complaint status."
        ];
        
        return fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
    }

    calculateMatchScore(message, pattern) {
        const messageWords = message.split(' ').filter(word => word.length > 2);
        const patternWords = pattern.split('|');
        
        let bestScore = 0;
        
        for (const patternPhrase of patternWords) {
            const phraseWords = patternPhrase.trim().split(' ').filter(word => word.length > 2);
        let matches = 0;
            
            for (const phraseWord of phraseWords) {
                if (messageWords.some(msgWord => 
                    msgWord.includes(phraseWord) || 
                    phraseWord.includes(msgWord) ||
                    this.calculateSimilarity(msgWord, phraseWord) > 0.6
                )) {
                matches++;
                }
            }
            
            const score = matches / phraseWords.length;
            if (score > bestScore) {
                bestScore = score;
            }
        }
        
        return bestScore;
    }

    calculateSimilarity(str1, str2) {
        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;
        
        if (longer.length === 0) return 1.0;
        
        const editDistance = this.levenshteinDistance(longer, shorter);
        return (longer.length - editDistance) / longer.length;
    }

    levenshteinDistance(str1, str2) {
        const matrix = [];
        
        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }
        
        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }
        
        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }
        
        return matrix[str2.length][str1.length];
    }

    showMessage(text, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        
        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        if (sender === 'bot') {
            const img = document.createElement('img');
            img.src = 'C:\Users\yatis\OneDrive\Documents\Cyber Nova\App\web\chatbot\assets\chatbot_icon.jpg';
            img.alt = 'Chatbot';
            img.className = 'message-avatar-img';
            avatar.appendChild(img);
        } else {
            avatar.innerHTML = '<i class="fas fa-user"></i>';
        }
        
        const content = document.createElement('div');
        content.className = 'message-content';
        content.innerHTML = this.formatMessage(text);
        
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(content);
        
        this.chatbotMessages.appendChild(messageDiv);
        this.scrollToBottom();
    }

    formatMessage(text) {
        // Convert line breaks to HTML
        return text.replace(/\n/g, '<br>');
    }

    showLoading() {
        this.loadingIndicator.classList.add('active');
    }

    hideLoading() {
        this.loadingIndicator.classList.remove('active');
    }

    scrollToBottom() {
        this.chatbotMessages.scrollTop = this.chatbotMessages.scrollHeight;
    }

    toggleVoiceInput() {
        if (!this.recognition) {
            this.showMessage('Voice input is not supported in your browser.', 'bot');
            return;
        }
        
        if (this.isRecording) {
            this.recognition.stop();
        } else {
            this.isRecording = true;
            this.voiceInputBtn.classList.add('recording');
            this.recognition.start();
        }
    }

    toggleVoiceOutput() {
        this.isVoiceEnabled = !this.isVoiceEnabled;
        this.voiceToggleBtn.classList.toggle('active', this.isVoiceEnabled);
        
        const status = this.isVoiceEnabled ? 'enabled' : 'disabled';
        this.showMessage(`Voice output ${status}.`, 'bot');
    }

    toggleLanguage() {
        this.currentLanguage = this.currentLanguage === 'en' ? 'hi' : 'en';
        this.languageToggleBtn.classList.toggle('active', this.currentLanguage === 'hi');
        
        // Update recognition language
        if (this.recognition) {
            this.recognition.lang = this.currentLanguage === 'en' ? 'en-US' : 'hi-IN';
        }
        
        // Update initial message
        this.updateInitialMessage();
        
        // Update quick question button text
        this.updateQuickQuestionButtons();
        
        // Update input placeholder
        this.updateInputPlaceholder();
        
        const language = this.currentLanguage === 'en' ? 'English' : 'Hindi';
        const message = this.currentLanguage === 'hi' ? `भाषा ${language} में बदल गई।` : `Language switched to ${language}.`;
        this.showMessage(message, 'bot');
    }

    speak(text) {
        if (!this.synthesis) return;
        
        // Cancel any ongoing speech
        this.synthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = this.currentLanguage === 'en' ? 'en-US' : 'hi-IN';
        utterance.rate = 0.9;
        utterance.pitch = 1;
        
        this.synthesis.speak(utterance);
    }

    // Public method to add new FAQ entries
    addFAQEntry(issueType, intent, questionPattern, responseText) {
        this.faqData.push({
            issue_type: issueType,
            intent: intent,
            question_pattern: questionPattern,
            response_text: responseText
        });
    }

    // Public method to get chatbot statistics
    getStats() {
        return {
            totalFAQs: this.faqData.length,
            isVoiceEnabled: this.isVoiceEnabled,
            currentLanguage: this.currentLanguage,
            isOpen: this.isOpen
        };
    }
}

// Initialize chatbot when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.citizenChatbot = new CitizenChatbot();
    
    // Add some demo interactions
    console.log('Citizen Chatbot initialized successfully!');
    console.log('Available methods:', Object.getOwnPropertyNames(CitizenChatbot.prototype));
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CitizenChatbot;
}
