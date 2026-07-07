// Basic app wiring for Capacitor: splash, screen routing, camera, geolocation, and local storage

// Prefer Capacitor if available
const Capacitor = window.Capacitor || {};

function getCapacitorPlugin(name) {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[name]) {
        return window.Capacitor.Plugins[name];
    }
    return null;
}

async function getCurrentPositionSafe() {
	try {
		console.log('Getting current position...');
		
		if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
			console.log('Using Capacitor geolocation');
			const Geolocation = getCapacitorPlugin('Geolocation');
			if (!Geolocation) {
				console.error('Geolocation plugin not found');
				throw new Error('Geolocation plugin not found');
			}
			
			// Request permissions first
			const perm = await Geolocation.requestPermissions();
			console.log('Geolocation permissions:', perm);
			
			const coords = await Geolocation.getCurrentPosition({ 
				enableHighAccuracy: true, 
				timeout: 15000,
				maximumAge: 30000
			});
			console.log('Got coordinates:', coords);
			return coords.coords;
		}
		
		// Fallback browser geolocation
		console.log('Using browser geolocation');
		return await new Promise((resolve, reject) => {
			if (!navigator.geolocation) {
				console.error('Geolocation not supported');
				return reject(new Error('Geolocation not supported'));
			}
			
			navigator.geolocation.getCurrentPosition(
				p => {
					console.log('Browser geolocation success:', p.coords);
					resolve(p.coords);
				},
				e => {
					console.error('Browser geolocation error:', e);
					reject(e);
				},
				{ 
					enableHighAccuracy: true, 
					timeout: 15000,
					maximumAge: 30000
				}
			);
		});
	} catch (err) {
		console.warn('Geolocation failed:', err);
		return null;
	}
}

async function ensureGeoPermission() {
    try {
        console.log('Checking geolocation permissions...');
        
        if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
            console.log('Using Capacitor permission check');
            const Geolocation = getCapacitorPlugin('Geolocation');
            if (!Geolocation) {
                console.error('Geolocation plugin not found');
                return false;
            }
            
            const perm = await Geolocation.requestPermissions();
            console.log('Permission result:', perm);
            
            // Capacitor returns { location: 'granted' | 'grantedForeground' | 'denied' }
            const status = perm && (perm.location || perm.coarseLocation || perm.fineLocation);
            const granted = status === 'granted' || status === 'grantedForeground';
            console.log('Permission granted:', granted);
            return granted;
        }
        
        // Browser will prompt on first call over HTTPS/localhost
        console.log('Using browser geolocation (will prompt on first use)');
        return true;
    } catch (e) {
        console.warn('Permission request failed:', e);
        return false;
    }
}

async function capturePhotoOrVideo() {
	try {
		if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
			const Camera = getCapacitorPlugin('Camera');
			if (!Camera) throw new Error('Camera plugin not found');
			try { await Camera.requestPermissions(); } catch {}
			const CameraResultType = { DataUrl: 'dataUrl' };
			const CameraSource = { Prompt: 'PROMPT', Camera: 'CAMERA', Photos: 'PHOTOS' };
			const photo = await Camera.getPhoto({
				quality: 70,
				allowEditing: false,
				resultType: CameraResultType.DataUrl,
				source: CameraSource.Prompt
			});
			return photo.dataUrl;
		}
		// Fallback: open a file chooser for image/video
		return await new Promise((resolve) => {
			const input = document.createElement('input');
			input.type = 'file';
			input.accept = 'image/*,video/*';
			input.onchange = () => {
				const file = input.files && input.files[0];
				if (!file) return resolve(null);
				const reader = new FileReader();
				reader.onload = () => resolve(reader.result);
				reader.readAsDataURL(file);
			};
			input.click();
		});
	} catch (err) {
		console.warn('Capture failed:', err);
		return null;
	}
}

function loadReports() {
	try {
		const raw = localStorage.getItem('rciz_reports');
        return raw ? JSON.parse(raw) : [];
	} catch {
		return [];
	}
}

function saveReports(reports) {
	localStorage.setItem('rciz_reports', JSON.stringify(reports));
}

function addReport(report) {
	const all = loadReports();
	all.unshift(report);
	saveReports(all);
}

async function fetchCommunityReports() {
    try {
        const base = getApiBaseUrl();
        const res = await fetch(`${base}/reports`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    } catch (e) {
        console.warn('Failed to fetch community reports:', e);
        return [];
    }
}

async function renderCommunityReports() {
    const holder = document.getElementById('community-reports');
    if (!holder) return;
    holder.innerHTML = '<div class="text-gray-500">Loading...</div>';
    const items = await fetchCommunityReports();
    holder.innerHTML = '';
    if (!items.length) {
        holder.innerHTML = '<div class="bg-white rounded-lg shadow p-4 text-gray-500">No community reports yet.</div>';
        return;
    }
    for (const r of items) {
        const card = document.createElement('div');
        card.className = 'bg-white rounded-lg shadow p-4 flex items-center';
        const thumbnail = r.imageUrl ? `<img src="${r.imageUrl}" class="w-16 h-16 object-cover rounded-lg mr-4" />` : `<div class="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center mr-4"><i class="fas fa-image text-gray-500"></i></div>`;
        card.innerHTML = `${thumbnail}
            <div class="flex-1">
                <p class="font-semibold text-gray-800">${r.title || 'Reported Issue'}</p>
                <p class="text-sm text-gray-500">${r.description ? r.description.slice(0, 80) : r.id}</p>
                <div class="text-xs text-gray-400 mt-1">${new Date(r.created_at || r.createdAt || Date.now()).toLocaleDateString()}</div>
            </div>`;
        holder.appendChild(card);
    }
}

function getApiBaseUrl() {
	// Allow manual override via localStorage
	const overridden = localStorage.getItem('rciz_api_base');
	if (overridden) return overridden;
	
	// Use config if available
	if (window.CONFIG && window.CONFIG.API_BASE_URL) {
		return window.CONFIG.API_BASE_URL;
	}
	
	// Default choices
	const isNative = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
	if (isNative) {
		// Android emulator loopback to host
		return 'http://10.0.2.2:3000';
	}
	return 'http://localhost:3000';
}

async function postReportToApi(report) {
	const base = getApiBaseUrl();
	console.log('Using API base URL:', base);
	console.log('Sending report to API:', report);
	try {
        const res = await fetch(`${base}/reports`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				id: report.id,
				title: report.title,
				description: report.description,
				coords: report.coords || null,
                imageBase64: report.imageDataUrl || null,
                audioBase64: report.audioDataUrl || null
			})
		});
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const result = await res.json();
        
        // Show classification result if available
        if (result.category && result.department) {
            showClassificationResult(
                result.category, 
                Math.round((result.confidence || 0) * 100),
                result.top_predictions || []
            );
            
            // Show department assignment
            showDepartmentAssignment(result.department, result.priority);
        }
        
        return result;
	} catch (err) {
		console.warn('Failed to POST to API, keeping local only:', err);
		return false;
	}
}

// Offline sync queue
function queueUnsyncedReport(reportId) {
    const q = JSON.parse(localStorage.getItem('rciz_unsynced') || '[]');
    if (!q.includes(reportId)) {
        q.push(reportId);
        localStorage.setItem('rciz_unsynced', JSON.stringify(q));
    }
}

async function trySyncQueue() {
    const reports = loadReports();
    const q = JSON.parse(localStorage.getItem('rciz_unsynced') || '[]');
    if (!q.length) return;
    const remaining = [];
    for (const id of q) {
        const r = reports.find(x => x.id === id);
        if (!r) continue;
        const ok = await postReportToApi(r);
        if (!ok) remaining.push(id);
    }
    localStorage.setItem('rciz_unsynced', JSON.stringify(remaining));
}

// Notifications
async function registerNotifications() {
    try {
        if (!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) return;
        const LocalNotifications = getCapacitorPlugin('LocalNotifications');
        
        // Only register local notifications for now (push notifications require Firebase)
        if (LocalNotifications) {
            await LocalNotifications.requestPermissions();
        }
        
        // Push notifications with Firebase configuration
        const PushNotifications = getCapacitorPlugin('PushNotifications');
        if (PushNotifications) {
            await PushNotifications.requestPermissions();
            await PushNotifications.register();
        }
        
        return { PushNotifications: null, LocalNotifications };
    } catch (e) {
        console.warn('Notification registration failed:', e);
        return null;
    }
}

async function sendLocalNotification(title, body) {
    try {
        if (!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) return;
        const LocalNotifications = getCapacitorPlugin('LocalNotifications');
        if (!LocalNotifications) return;
        await LocalNotifications.schedule({
            notifications: [{ id: Date.now() % 2147483647, title, body }]
        });
    } catch (e) {
        console.warn('Local notification failed:', e);
    }
}

function showClassificationResult(category, confidence, topPredictions = null) {
    console.log('showClassificationResult called with:', category, confidence, topPredictions);

    // Create a detailed toast notification for classification result
    const toast = document.createElement('div');
    toast.className = 'fixed top-4 right-4 bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded shadow-lg z-50 max-w-sm';
    
    let predictionsHtml = '';
    if (topPredictions && topPredictions.length > 1) {
        predictionsHtml = `
            <div class="mt-2 text-xs">
                <p class="font-medium">Other possibilities:</p>
                ${topPredictions.slice(1).map(pred => 
                    `<span class="inline-block bg-gray-200 text-gray-700 px-2 py-1 rounded mr-1 mb-1">
                        ${pred.category.replace('_', ' ')} (${Math.round(pred.confidence)}%)
                    </span>`
                ).join('')}
            </div>
        `;
    }
    
    toast.innerHTML = `
        <div class="flex items-start">
            <i class="fas fa-robot mr-2 mt-1"></i>
            <div class="flex-1">
                <p class="font-semibold">🤖 AI Classification</p>
                <p class="text-sm font-medium">${category.replace('_', ' ').toUpperCase()}</p>
                <p class="text-sm">Confidence: ${confidence}%</p>
                ${predictionsHtml}
                <div class="mt-2 text-xs text-blue-600">
                    <i class="fas fa-info-circle mr-1"></i>
                    This issue will be shared with Municipal and NGO portals
                </div>
            </div>
            <button onclick="this.parentElement.parentElement.remove()" class="ml-2 text-blue-500 hover:text-blue-700">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;

    console.log('Toast element created:', toast);
    document.body.appendChild(toast);
    console.log('Toast added to DOM');

    // Auto-remove after 8 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
            console.log('Toast removed from DOM');
        }
    }, 8000);
}

function showDepartmentAssignment(department, priority) {
    console.log('showDepartmentAssignment called with:', department, priority);

    // Create a toast notification for department assignment
    const toast = document.createElement('div');
    toast.className = 'fixed top-20 right-4 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded shadow-lg z-50 max-w-sm';
    
    const priorityColors = {
        'urgent': 'bg-red-500 text-white',
        'high': 'bg-orange-500 text-white',
        'medium': 'bg-yellow-500 text-white',
        'low': 'bg-blue-500 text-white'
    };
    
    const priorityClass = priorityColors[priority] || 'bg-gray-500 text-white';
    
    toast.innerHTML = `
        <div class="flex items-start">
            <i class="fas fa-building mr-2 mt-1"></i>
            <div class="flex-1">
                <p class="font-semibold">🏛️ Department Assignment</p>
                <p class="text-sm font-medium">${department}</p>
                <p class="text-sm">Priority: <span class="px-2 py-1 rounded text-xs ${priorityClass}">${priority.toUpperCase()}</span></p>
            </div>
        </div>
    `;
    
    document.body.appendChild(toast);
    
    // Auto-remove after 6 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 6000);
}

function showServerClassificationResult(category, confidence) {
    console.log('showServerClassificationResult called with:', category, confidence);

    // Create a server classification toast
    const toast = document.createElement('div');
    toast.className = 'fixed top-20 right-4 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded shadow-lg z-50 max-w-sm';
    toast.innerHTML = `
        <div class="flex items-start">
            <i class="fas fa-server mr-2 mt-1"></i>
            <div class="flex-1">
                <p class="font-semibold">🌐 Server Classification</p>
                <p class="text-sm font-medium">${category.replace('_', ' ').toUpperCase()}</p>
                <p class="text-sm">Confidence: ${confidence}%</p>
                <div class="mt-2 text-xs text-green-600">
                    <i class="fas fa-check-circle mr-1"></i>
                    Verified by server ML model
                </div>
            </div>
            <button onclick="this.parentElement.parentElement.remove()" class="ml-2 text-green-500 hover:text-green-700">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;

    document.body.appendChild(toast);

    // Auto-remove after 6 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 6000);
}

function renderMyReports() {
	const container = document.querySelector('#my-reports-screen main');
	if (!container) return;
	const reports = loadReports();
	// Keep the heading/footer, re-render list portion
	// Find or create a holder div
	let listHolder = container.querySelector('#my-reports-dynamic');
	if (!listHolder) {
		listHolder = document.createElement('div');
		listHolder.id = 'my-reports-dynamic';
		listHolder.className = 'space-y-4';
		container.appendChild(listHolder);
	}
	listHolder.innerHTML = '';
    reports.forEach((r) => {
		const card = document.createElement('div');
		card.className = 'bg-white rounded-lg shadow p-4';
		// Status styling
		const statusColors = {
			'pending': 'text-yellow-600 bg-yellow-100',
			'in_progress': 'text-blue-600 bg-blue-100',
			'resolved': 'text-green-600 bg-green-100',
			'closed': 'text-gray-600 bg-gray-100'
		};
		const statusIcons = {
			'pending': 'fas fa-clock',
			'in_progress': 'fas fa-tools',
			'resolved': 'fas fa-check-circle',
			'closed': 'fas fa-times-circle'
		};
		const statusText = {
			'pending': 'Pending',
			'in_progress': 'In Progress',
			'resolved': 'Resolved',
			'closed': 'Closed'
		};
		
		const currentStatus = r.status || 'pending';
		const statusClass = statusColors[currentStatus] || statusColors.pending;
		const statusIcon = statusIcons[currentStatus] || statusIcons.pending;
		const statusLabel = statusText[currentStatus] || 'Pending';
		
		card.innerHTML = `
			<div class="flex justify-between items-start">
				<div>
					<p class="font-semibold text-gray-800">${r.title || 'Reported Issue'}</p>
					<p class="text-sm text-gray-500">${r.id}</p>
				</div>
				<div class="flex items-center text-xs ${statusClass} px-2 py-1 rounded-full w-fit">
					<i class="${statusIcon} mr-1"></i> ${statusLabel}
				</div>
			</div>
			<p class="text-xs text-gray-400 mt-2">Reported on: ${new Date(r.createdAt).toLocaleDateString()}</p>
			${r.updated_at ? `<p class="text-xs text-gray-400">Last updated: ${new Date(r.updated_at).toLocaleDateString()}</p>` : ''}
			${r.notes ? `<p class="text-sm text-blue-700 mt-2 bg-blue-50 p-2 rounded"><strong>Notes:</strong> ${r.notes}</p>` : ''}
			${r.assigned_to ? `<p class="text-xs text-gray-500 mt-1">Assigned to: ${r.assigned_to}</p>` : ''}
			${r.imageDataUrl ? `<img src="${r.imageDataUrl}" class="mt-3 rounded" />` : ''}
            ${r.description ? `<p class="text-sm text-gray-700 mt-3">${r.description}</p>` : ''}
            ${r.audioDataUrl ? `<audio class="w-full mt-2" controls src="${r.audioDataUrl}"></audio>` : ''}
		`;
		listHolder.appendChild(card);
	});
}

// Navigation helpers matching existing inline functions
function showScreen(screenId) {
	const screens = ['login-screen', 'dashboard-screen', 'report-issue-screen', 'my-reports-screen'];
	screens.forEach(id => document.getElementById(id).classList.add('hidden'));
	document.getElementById(screenId).classList.remove('hidden');
}
window.showScreen = showScreen;
window.showDashboard = () => { showScreen('dashboard-screen'); renderCommunityReports(); };
window.showReportIssueScreen = () => showScreen('report-issue-screen');
window.showMyReportsScreen = () => { showScreen('my-reports-screen'); renderMyReports(); };

// Portal selection functions
let selectedPortal = null;

function selectPortal(portalType) {
    selectedPortal = portalType;
    console.log('Selected portal:', portalType);
    
    // Update UI to show selected portal
    const portalButtons = document.querySelectorAll('.portal-btn');
    portalButtons.forEach(btn => {
        btn.classList.remove('ring-2', 'ring-green-500', 'ring-blue-500', 'ring-orange-500', 'ring-purple-500');
        btn.classList.remove('bg-green-50', 'bg-blue-50', 'bg-orange-50', 'bg-purple-50');
    });
    
    const selectedBtn = document.getElementById(`${portalType}-portal`);
    if (selectedBtn) {
        const colors = {
            citizen: 'green',
            government: 'blue', 
            municipal: 'orange',
            ngo: 'purple'
        };
        const color = colors[portalType];
        selectedBtn.classList.add(`ring-2`, `ring-${color}-500`, `bg-${color}-50`);
    }
    
    // Show login form
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.classList.remove('hidden');
    }
    
    // Update form based on portal type
    updateLoginFormForPortal(portalType);
}

function updateLoginFormForPortal(portalType) {
    const phoneInput = document.getElementById('phone');
    const enterBtn = document.querySelector('#login-form button[onclick="loginToPortal()"]');
    
    if (!phoneInput || !enterBtn) return;
    
    const portalConfigs = {
        citizen: {
            placeholder: 'Enter your 10-digit mobile number',
            buttonText: 'Enter Citizen Portal',
            buttonColor: 'bg-green-600 hover:bg-green-700'
        },
        government: {
            placeholder: 'Enter your official contact number',
            buttonText: 'Enter Government Portal',
            buttonColor: 'bg-blue-600 hover:bg-blue-700'
        },
        municipal: {
            placeholder: 'Enter your municipal ID number',
            buttonText: 'Enter Municipal Portal', 
            buttonColor: 'bg-orange-600 hover:bg-orange-700'
        },
        ngo: {
            placeholder: 'Enter your organization contact',
            buttonText: 'Enter NGO Portal',
            buttonColor: 'bg-purple-600 hover:bg-purple-700'
        }
    };
    
    const config = portalConfigs[portalType];
    if (config) {
        phoneInput.placeholder = config.placeholder;
        enterBtn.textContent = config.buttonText;
        enterBtn.className = `w-full ${config.buttonColor} text-white font-bold py-3 px-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 transition duration-300 shadow-lg`;
    }
}

function loginToPortal() {
    if (!selectedPortal) {
        alert('Please select a portal first');
        return;
    }
    
    const phoneInput = document.getElementById('phone');
    const phoneNumber = phoneInput ? phoneInput.value.trim() : '';
    
    if (!phoneNumber) {
        alert('Please enter your contact information');
        return;
    }
    
    console.log(`Logging into ${selectedPortal} portal with contact: ${phoneNumber}`);
    
    // Store portal selection in localStorage
    localStorage.setItem('selectedPortal', selectedPortal);
    localStorage.setItem('userContact', phoneNumber);
    
    // Navigate to appropriate dashboard based on portal
    navigateToPortalDashboard(selectedPortal);
}

function navigateToPortalDashboard(portalType) {
    console.log(`Navigating to ${portalType} dashboard`);
    
    if (portalType === 'municipal') {
        // Redirect municipal users to the municipal portal
        window.location.href = 'municipal-portal.html';
        return;
    }
    
    if (portalType === 'government') {
        // Redirect government users to the government portal
        window.location.href = 'government-portal.html';
        return;
    }
    
    if (portalType === 'ngo') {
        // Redirect NGO users to the NGO portal
        window.location.href = 'ngo-portal.html';
        return;
    }
    
    // For other portals, go to the regular dashboard
    showScreen('dashboard-screen');
    renderCommunityReports();
    
    // Update dashboard title based on portal
    updateDashboardForPortal(portalType);
}

function updateDashboardForPortal(portalType) {
    const dashboardTitle = document.getElementById('dashboard-title');
    const portalBadge = document.getElementById('portal-badge');
    
    if (dashboardTitle) {
        const titles = {
            citizen: 'Hello, Citizen!',
            government: 'Government Portal',
            municipal: 'Municipal Dashboard', 
            ngo: 'NGO Portal'
        };
        dashboardTitle.textContent = titles[portalType] || 'Dashboard';
    }
    
    if (portalBadge) {
        const badges = {
            citizen: { text: 'Citizen', color: 'bg-green-100 text-green-600' },
            government: { text: 'Government', color: 'bg-blue-100 text-blue-600' },
            municipal: { text: 'Municipal', color: 'bg-orange-100 text-orange-600' },
            ngo: { text: 'NGO', color: 'bg-purple-100 text-purple-600' }
        };
        
        const badge = badges[portalType];
        if (badge) {
            portalBadge.textContent = badge.text;
            portalBadge.className = `ml-2 px-2 py-1 text-xs rounded-full ${badge.color}`;
        }
    }
    
    // Update navigation based on portal type
    updateNavigationForPortal(portalType);
}

function updateNavigationForPortal(portalType) {
    // Hide/show navigation items based on portal type
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
        const text = item.textContent.toLowerCase();
        
        // Show/hide items based on portal permissions
        if (portalType === 'citizen') {
            // Citizens can report issues and view their reports
            item.style.display = text.includes('report') || text.includes('my reports') ? 'block' : 'none';
        } else if (portalType === 'government') {
            // Government can view all reports and analytics
            item.style.display = 'block';
        } else if (portalType === 'municipal') {
            // Municipal can manage reports and view analytics
            item.style.display = 'block';
            // Add municipal portal link
            addMunicipalPortalLink();
        } else if (portalType === 'ngo') {
            // NGOs can view reports and contribute
            item.style.display = 'block';
        }
    });
}

function addMunicipalPortalLink() {
    // Check if municipal portal link already exists
    if (document.getElementById('municipal-portal-link')) return;
    
    // Find the navigation area
    const navArea = document.querySelector('.nav-item[onclick*="showDashboard"]')?.parentElement;
    if (!navArea) return;
    
    // Create municipal portal link
    const municipalLink = document.createElement('div');
    municipalLink.id = 'municipal-portal-link';
    municipalLink.className = 'nav-item p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50';
    municipalLink.onclick = () => window.open('municipal-portal.html', '_blank');
    municipalLink.innerHTML = `
        <div class="flex items-center">
            <i class="fas fa-city text-orange-600 mr-3"></i>
            <div>
                <p class="font-medium text-gray-800">Municipal Portal</p>
                <p class="text-sm text-gray-500">Department Management</p>
            </div>
        </div>
    `;
    
    // Insert after dashboard link
    const dashboardLink = navArea.querySelector('.nav-item[onclick*="showDashboard"]');
    if (dashboardLink) {
        navArea.insertBefore(municipalLink, dashboardLink.nextSibling);
    } else {
        navArea.appendChild(municipalLink);
    }
}

function goBackToPortalSelection() {
    selectedPortal = null;
    
    // Hide login form
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.classList.add('hidden');
    }
    
    // Reset portal button selections
    const portalButtons = document.querySelectorAll('.portal-btn');
    portalButtons.forEach(btn => {
        btn.classList.remove('ring-2', 'ring-green-500', 'ring-blue-500', 'ring-orange-500', 'ring-purple-500');
        btn.classList.remove('bg-green-50', 'bg-blue-50', 'bg-orange-50', 'bg-purple-50');
    });
    
    // Clear phone input
    const phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.value = '';
    }
}

function logout() {
    // Clear stored portal data
    localStorage.removeItem('selectedPortal');
    localStorage.removeItem('userContact');
    
    // Reset selected portal
    selectedPortal = null;
    
    // Go back to login screen
    showScreen('login-screen');
    
    // Reset login form
    goBackToPortalSelection();
    
    console.log('Logged out successfully');
}

// Make functions globally available
window.selectPortal = selectPortal;
window.loginToPortal = loginToPortal;
window.goBackToPortalSelection = goBackToPortalSelection;
window.logout = logout;

// Splash behavior remains in HTML inline script; keep it simple

document.addEventListener('DOMContentLoaded', async () => {
    // Force both citizen and municipal portals to use the same API base (Flask)
    try {
        if (window.CONFIG && window.CONFIG.API_BASE_URL) {
            localStorage.setItem('rciz_api_base', window.CONFIG.API_BASE_URL);
            console.log('API base forced to:', window.CONFIG.API_BASE_URL);
        }
    } catch {}

    // Check if user is already logged in
    const savedPortal = localStorage.getItem('selectedPortal');
    const savedContact = localStorage.getItem('userContact');
    
    if (savedPortal && savedContact) {
        console.log('User already logged in:', savedPortal);
        selectedPortal = savedPortal;
        navigateToPortalDashboard(savedPortal);
        return;
    }
    
    // Try to hydrate community reports on load
    renderCommunityReports();
    
    // Load notifications for citizen portal
    await loadCitizenNotifications();
    
    // Set up periodic status sync
    setInterval(syncReportStatuses, 30000); // Every 30 seconds
	// Capture area behavior
	const captureArea = document.getElementById('capture-area');
	const previewImage = document.getElementById('preview-image');
	let capturedDataUrl = null;
let recordedAudioDataUrl = null;
	if (captureArea) {
		captureArea.addEventListener('click', async () => {
			const dataUrl = await capturePhotoOrVideo();
			if (dataUrl) {
				capturedDataUrl = dataUrl;
				if (previewImage) {
					previewImage.src = dataUrl;
					previewImage.classList.remove('hidden');
				}
				updateSubmitEnabled();
			}
		});
	}

	// Geolocation population
	const locationText = document.getElementById('location-text');
    if (locationText) {
        locationText.textContent = 'Getting location...';
    }
    
    const hasPerm = await ensureGeoPermission();
    let coords = null;
    
    if (hasPerm) {
        console.log('Permission granted, getting location...');
        coords = await getCurrentPositionSafe();
    } else {
        console.log('Permission denied or not available');
    }
    
    if (coords && locationText) {
        locationText.textContent = `Lat ${coords.latitude.toFixed(5)}, Lng ${coords.longitude.toFixed(5)}`;
        console.log('Location set:', coords);
    } else if (locationText) {
        if (hasPerm) {
            locationText.textContent = 'Location unavailable - please try again';
        } else {
            locationText.textContent = 'Location permission needed';
        }
        console.log('Location not available, hasPerm:', hasPerm);
    }

    // Permission banner display
    const banner = document.getElementById('location-permission-banner');
    const grantBtn = document.getElementById('grant-location-btn');
    const toggleBanner = (show) => {
        if (!banner) return;
        if (show) banner.classList.remove('hidden'); else banner.classList.add('hidden');
    };
    toggleBanner(!hasPerm);
    if (grantBtn) {
        grantBtn.addEventListener('click', async () => {
            console.log('Grant location button clicked');
            if (locationText) {
                locationText.textContent = 'Requesting permission...';
            }
            
            const ok = await ensureGeoPermission();
            console.log('Permission result:', ok);
            toggleBanner(!ok);
            
            if (ok) {
                if (locationText) {
                    locationText.textContent = 'Getting location...';
                }
                const p = await getCurrentPositionSafe();
                if (p) {
                    coords = p;
                    if (locationText) {
                        locationText.textContent = `Lat ${coords.latitude.toFixed(5)}, Lng ${coords.longitude.toFixed(5)}`;
                    }
                    console.log('Location updated:', coords);
                } else {
                    if (locationText) {
                        locationText.textContent = 'Location unavailable - please try again';
                    }
                }
            } else {
                if (locationText) {
                    locationText.textContent = 'Location permission denied';
                }
            }
        });
    }
    
    // Manual location refresh button
    const refreshLocationBtn = document.getElementById('refresh-location-btn');
    if (refreshLocationBtn) {
        refreshLocationBtn.addEventListener('click', async () => {
            console.log('Refresh location button clicked');
            if (locationText) {
                locationText.textContent = 'Refreshing location...';
            }
            
            const p = await getCurrentPositionSafe();
            if (p) {
                coords = p;
                if (locationText) {
                    locationText.textContent = `Lat ${coords.latitude.toFixed(5)}, Lng ${coords.longitude.toFixed(5)}`;
                }
                console.log('Location refreshed:', coords);
            } else {
                if (locationText) {
                    locationText.textContent = 'Location unavailable - please try again';
                }
                console.log('Location refresh failed');
            }
        });
    }
    
    // Live location watch
    try {
        if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
            const { Geolocation } = await import('@capacitor/geolocation');
            Geolocation.watchPosition({ enableHighAccuracy: true }, (pos, err) => {
                if (err) return;
                if (!pos || !pos.coords) return;
                coords = pos.coords;
                if (locationText) locationText.textContent = `Lat ${coords.latitude.toFixed(5)}, Lng ${coords.longitude.toFixed(5)}`;
            });
            // Periodic refresh guard
            setInterval(async () => {
                const p = await getCurrentPositionSafe();
                if (p) {
                    coords = p;
                    if (locationText) locationText.textContent = `Lat ${coords.latitude.toFixed(5)}, Lng ${coords.longitude.toFixed(5)}`;
                }
            }, 20000);
        } else if (navigator.geolocation) {
            navigator.geolocation.watchPosition(p => {
                coords = p.coords;
                if (locationText) locationText.textContent = `Lat ${coords.latitude.toFixed(5)}, Lng ${coords.longitude.toFixed(5)}`;
            });
            // Periodic refresh guard
            setInterval(async () => {
                const p = await getCurrentPositionSafe();
                if (p) {
                    coords = p;
                    if (locationText) locationText.textContent = `Lat ${coords.latitude.toFixed(5)}, Lng ${coords.longitude.toFixed(5)}`;
                }
            }, 20000);
        }
    } catch {}

    // Notifications registration (best-effort)
    registerNotifications();

    // Retry sync when online
    window.addEventListener('online', trySyncQueue);
    setInterval(trySyncQueue, 30000);

    // Voice recording (browser/native fallback)
    const recordBtn = document.getElementById('record-audio');
    const audioEl = document.getElementById('audio-preview');
    let mediaRecorder = null;
    let chunks = [];
    if (recordBtn) {
        recordBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                if (!mediaRecorder || mediaRecorder.state === 'inactive') {
                    chunks = [];
                    mediaRecorder = new MediaRecorder(stream);
                    mediaRecorder.ondataavailable = (ev) => chunks.push(ev.data);
                    mediaRecorder.onstop = async () => {
                        const blob = new Blob(chunks, { type: 'audio/webm' });
                        const reader = new FileReader();
                        reader.onload = () => {
                            recordedAudioDataUrl = reader.result;
                            if (audioEl) {
                                audioEl.src = recordedAudioDataUrl;
                                audioEl.classList.remove('hidden');
                            }
                            updateSubmitEnabled();
                        };
                        reader.readAsDataURL(blob);
                    };
                    mediaRecorder.start();
                    recordBtn.innerHTML = '<i class="fas fa-square mr-2"></i> Stop recording';
                } else if (mediaRecorder.state === 'recording') {
                    mediaRecorder.stop();
                    recordBtn.innerHTML = '<i class="fas fa-microphone mr-2"></i> Record a voice note';
                }
            } catch (err) {
                console.warn('Audio record failed:', err);
                alert('Microphone permission needed.');
            }
        });
    }

    function updateSubmitEnabled() {
        const btn = document.getElementById('submit-report');
        const desc = /** @type {HTMLTextAreaElement|null} */ (document.getElementById('issue-description'));
        const hasDesc = !!(desc && desc.value && desc.value.trim().length >= 10);
        const hasPhoto = !!capturedDataUrl;
        const hasLocation = !!coords;
        if (btn) btn.disabled = !(hasDesc && hasPhoto && hasLocation);
    }

    // Validate on description input
    const descEl = document.getElementById('issue-description');
    if (descEl) {
        descEl.addEventListener('input', updateSubmitEnabled);
    }

	// Submit report
	const submitBtn = document.getElementById('submit-report');
	if (submitBtn) {
			submitBtn.addEventListener('click', async () => {
			const desc = /** @type {HTMLTextAreaElement|null} */ (document.getElementById('issue-description'));
            const id = `RNC-${Math.floor(10000 + Math.random()*90000)}`;
				const newReport = {
				id,
				title: desc && desc.value ? desc.value.slice(0, 40) : 'New Report',
				description: desc ? desc.value : '',
				imageDataUrl: capturedDataUrl,
                audioDataUrl: recordedAudioDataUrl,
				createdAt: Date.now(),
					coords: coords ? { lat: coords.latitude, lng: coords.longitude } : null
				};

            // Validate required fields
            const errors = [];
            if (!newReport.imageDataUrl) errors.push('Add a photo/video.');
            if (!newReport.description || newReport.description.trim().length < 10) errors.push('Add a description (min 10 chars).');
            if (!newReport.coords) errors.push('Allow location access.');
            if (errors.length) {
                alert(errors.join('\n'));
                return;
            }
        // Perform local ML classification first
        if (window.LocalMLClassifier) {
            try {
                const localClassifier = new window.LocalMLClassifier();
                const localClassification = localClassifier.classify(
                    newReport.description, 
                    newReport.imageDataUrl
                );
                
                console.log('Local ML Classification:', localClassification);
                
                // Display local classification result
                showClassificationResult(
                    localClassification.category, 
                    localClassification.confidence,
                    localClassification.top_predictions
                );
                
                // Update the report with local classification
                newReport.localClassification = localClassification;
                
            } catch (error) {
                console.error('Local ML classification failed:', error);
            }
        }

        // Try send to API in background
        postReportToApi(newReport).then((result) => {
            console.log('API Response:', result);
            if (!result) {
                console.log('Saved offline. Will sync later when online.');
                queueUnsyncedReport(newReport.id);
            } else {
                // Show server classification result if available
                if (result.classification) {
                    console.log('Server Classification data received:', result.classification);
                    const category = result.classification.category;
                    const confidence = Math.round(result.classification.confidence * 100);
                    console.log('Server classification:', category, confidence + '%');

                    // Show server classification as additional info
                    showServerClassificationResult(category, confidence);
                } else {
                    console.log('No server classification data in response');
                }
                sendLocalNotification('Report submitted', `${newReport.title}`);
            }
        }).catch((error) => {
            console.error('Error in postReportToApi:', error);
        });
				// Always save locally for immediate UX
				addReport(newReport);
            // Reset
			if (desc) desc.value = '';
			capturedDataUrl = null;
            recordedAudioDataUrl = null;
			if (previewImage) {
				previewImage.src = '';
				previewImage.classList.add('hidden');
			}
            const audioEl = document.getElementById('audio-preview');
            if (audioEl) {
                audioEl.classList.add('hidden');
                audioEl.removeAttribute('src');
            }
			showMyReportsScreen();
		});
	}
});

// -------------------- Notification and Status Sync Functions --------------------

async function loadCitizenNotifications() {
    try {
        const base = getApiBaseUrl();
        const response = await fetch(`${base}/citizen/notifications?unread_only=true`);
        if (response.ok) {
            const notifications = await response.json();
            displayNotifications(notifications);
        }
    } catch (error) {
        console.warn('Failed to load notifications:', error);
    }
}

function displayNotifications(notifications) {
    const notificationContainer = document.getElementById('notification-container');
    if (!notificationContainer) return;
    
    // Clear existing notifications
    notificationContainer.innerHTML = '';
    
    if (notifications.length === 0) {
        notificationContainer.innerHTML = '<p class="text-gray-500 text-center py-4">No new notifications</p>';
        return;
    }
    
    notifications.forEach(notification => {
        const notificationEl = document.createElement('div');
        notificationEl.className = 'bg-blue-50 border-l-4 border-blue-400 p-4 mb-2 rounded';
        notificationEl.innerHTML = `
            <div class="flex justify-between items-start">
                <div class="flex-1">
                    <p class="text-sm font-medium text-blue-800">${notification.message}</p>
                    <p class="text-xs text-blue-600 mt-1">${new Date(notification.created_at).toLocaleString()}</p>
                </div>
                <button onclick="markNotificationRead(${notification.id})" class="ml-2 text-blue-500 hover:text-blue-700">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        notificationContainer.appendChild(notificationEl);
    });
}

async function markNotificationRead(notificationId) {
    try {
        const base = getApiBaseUrl();
        const response = await fetch(`${base}/citizen/notifications/${notificationId}/read`, {
            method: 'PUT'
        });
        if (response.ok) {
            // Reload notifications
            await loadCitizenNotifications();
        }
    } catch (error) {
        console.warn('Failed to mark notification as read:', error);
    }
}

async function syncReportStatuses() {
    try {
        const reports = loadReports();
        const base = getApiBaseUrl();
        
        for (const report of reports) {
            const response = await fetch(`${base}/citizen/reports/${report.id}/status`);
            if (response.ok) {
                const statusData = await response.json();
                if (statusData.status !== report.status) {
                    // Status has changed, update local storage
                    report.status = statusData.status;
                    report.notes = statusData.notes;
                    report.assigned_to = statusData.assigned_to;
                    report.updated_at = statusData.updated_at;
                    
                    // Show notification about status change
                    showStatusUpdateNotification(report.id, statusData.status, statusData.notes);
                }
            }
        }
        
        // Save updated reports
        localStorage.setItem('rciz_reports', JSON.stringify(reports));
        
        // Refresh the reports display if we're on the reports screen
        if (document.getElementById('my-reports-screen') && !document.getElementById('my-reports-screen').classList.contains('hidden')) {
            renderMyReports();
        }
        
    } catch (error) {
        console.warn('Failed to sync report statuses:', error);
    }
}

function showStatusUpdateNotification(reportId, newStatus, notes) {
    const statusMessages = {
        'pending': 'Your report is pending review',
        'in_progress': 'Your report is being worked on',
        'resolved': 'Your report has been resolved!',
        'closed': 'Your report has been closed'
    };
    
    const message = statusMessages[newStatus] || `Your report status has been updated to ${newStatus}`;
    const fullMessage = notes ? `${message}. Notes: ${notes}` : message;
    
    // Create toast notification
    const toast = document.createElement('div');
    toast.className = 'fixed top-4 right-4 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded shadow-lg z-50 max-w-sm';
    toast.innerHTML = `
        <div class="flex items-start">
            <i class="fas fa-bell mr-2 mt-1"></i>
            <div class="flex-1">
                <p class="font-semibold">📢 Status Update</p>
                <p class="text-sm">${fullMessage}</p>
                <p class="text-xs text-green-600 mt-1">Report ID: ${reportId}</p>
            </div>
            <button onclick="this.parentElement.parentElement.remove()" class="ml-2 text-green-500 hover:text-green-700">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    document.body.appendChild(toast);
    
    // Auto-remove after 8 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 8000);
}

