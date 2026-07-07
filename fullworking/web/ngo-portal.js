// NGO Portal JavaScript
const API_BASE_URL = window.CONFIG?.API_BASE_URL || 'http://localhost:5001';

// Global state
let currentVolunteer = null;
let currentLocation = null;
let nearbyIssues = [];
let assignedIssues = [];
let resolvedIssues = [];
let currentIssue = null;
let allIssues = [];

// Initialize the portal
document.addEventListener('DOMContentLoaded', () => {
    console.log('NGO Portal initialized');
    initializeVolunteer();
    loadVolunteerLocation();
    loadAllIssues();
    loadNotifications();
    updateStats();
});

// Initialize volunteer (create or load profile)
async function initializeVolunteer() {
    try {
        // Check if volunteer exists in localStorage
        const volunteerId = localStorage.getItem('volunteerId');
        if (volunteerId) {
            currentVolunteer = {
                id: volunteerId,
                name: localStorage.getItem('volunteerName') || 'Volunteer',
                phone: localStorage.getItem('volunteerPhone') || '',
                email: localStorage.getItem('volunteerEmail') || '',
                skills: localStorage.getItem('volunteerSkills') || '',
                location: localStorage.getItem('volunteerLocation') || ''
            };
                console.log('Volunteer loaded:', currentVolunteer);
                return;
        }
        
        // Create new volunteer profile
        const newVolunteerId = 'volunteer_' + Date.now();
        currentVolunteer = {
            id: newVolunteerId,
            name: 'Volunteer ' + Math.floor(Math.random() * 1000),
            phone: '',
            email: '',
            skills: '',
            location: ''
        };
        
        // Save to localStorage
        localStorage.setItem('volunteerId', newVolunteerId);
        localStorage.setItem('volunteerName', currentVolunteer.name);
        
            console.log('New volunteer created:', currentVolunteer);
    } catch (error) {
        console.error('Error initializing volunteer:', error);
    }
}

// Load volunteer location
async function loadVolunteerLocation() {
    try {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    currentLocation = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };
                    document.getElementById('volunteer-location').textContent = 
                        `${currentLocation.lat.toFixed(4)}, ${currentLocation.lng.toFixed(4)}`;
                    console.log('Location loaded:', currentLocation);
                    filterNearbyIssues();
                },
                (error) => {
                    console.error('Geolocation error:', error);
                    document.getElementById('volunteer-location').textContent = 'Location not available';
                    loadAllIssues(); // Load all issues if location unavailable
                }
            );
        } else {
            console.log('Geolocation not supported');
            document.getElementById('volunteer-location').textContent = 'Location not supported';
            loadAllIssues(); // Load all issues if geolocation not supported
        }
    } catch (error) {
        console.error('Error loading location:', error);
        loadAllIssues();
    }
}

// Refresh location
function refreshLocation() {
    loadVolunteerLocation();
}

// Load all issues from the API
async function loadAllIssues() {
    try {
        console.log('Loading all issues...');
        const response = await fetch(`${API_BASE_URL}/ngo/reports`);
        if (response.ok) {
            allIssues = await response.json();
            console.log('Loaded issues:', allIssues.length);
            filterNearbyIssues();
        } else {
            console.error('Failed to load issues:', response.status);
            showError('Failed to load issues');
        }
    } catch (error) {
        console.error('Error loading issues:', error);
        showError('Error loading issues');
    }
}

// Filter issues based on location and other criteria
function filterNearbyIssues() {
    const distanceFilter = document.getElementById('filter-distance').value;
    const priorityFilter = document.getElementById('filter-priority').value;
    
    let filteredIssues = [...allIssues];
    
    // Filter by location if available
    if (currentLocation) {
        const radiusKm = parseFloat(distanceFilter);
        filteredIssues = filteredIssues.filter(issue => {
            if (!issue.lat || !issue.lng) return false;
            
            const distance = calculateDistance(
                currentLocation.lat, currentLocation.lng,
                issue.lat, issue.lng
            );
            
            return distance <= radiusKm;
        });
    }
    
    // Filter by priority
    if (priorityFilter) {
        filteredIssues = filteredIssues.filter(issue => issue.priority === priorityFilter);
    }
    
    // Sort by priority and date
    filteredIssues.sort((a, b) => {
        const priorityOrder = { 'urgent': 4, 'high': 3, 'medium': 2, 'low': 1 };
        const aPriority = priorityOrder[a.priority] || 0;
        const bPriority = priorityOrder[b.priority] || 0;
        
        if (aPriority !== bPriority) {
            return bPriority - aPriority;
        }
        
        return new Date(b.created_at) - new Date(a.created_at);
    });
    
    nearbyIssues = filteredIssues;
            renderNearbyIssues();
            updateStats();
}

// Calculate distance between two coordinates (Haversine formula)
function calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

// Render nearby issues
function renderNearbyIssues() {
    const container = document.getElementById('nearby-issues');
    if (!container) return;
    
    if (nearbyIssues.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 text-gray-500">
                <i class="fas fa-map-marker-alt text-4xl mb-4"></i>
                <p class="text-lg font-medium">No issues found</p>
                <p class="text-sm">Try adjusting your location or filter settings</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = nearbyIssues.map(issue => {
        const distance = currentLocation ? 
            calculateDistance(currentLocation.lat, currentLocation.lng, issue.lat, issue.lng) : 
            null;
        
        const priorityColors = {
            'urgent': 'priority-high',
            'high': 'priority-high',
            'medium': 'priority-medium',
            'low': 'priority-low'
        };
        
        const statusColors = {
            'pending': 'status-available',
            'in_progress': 'status-assigned',
            'resolved': 'status-resolved',
            'closed': 'status-resolved'
        };
        
        const priorityClass = priorityColors[issue.priority] || 'priority-low';
        const statusClass = statusColors[issue.status] || 'status-available';
        
        return `
            <div class="issue-card bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${priorityClass}">
                <div class="flex justify-between items-start mb-4">
                <div class="flex-1">
                        <h4 class="text-lg font-semibold text-gray-900 mb-2">${issue.title || 'Untitled Issue'}</h4>
                        <p class="text-sm text-gray-600 mb-2">${issue.description || 'No description available'}</p>
                        <div class="flex items-center space-x-4 text-sm text-gray-500">
                            <span class="flex items-center">
                                <i class="fas fa-building mr-1"></i>
                                ${issue.department || 'Uncategorized'}
                            </span>
                            <span class="flex items-center">
                                <i class="fas fa-calendar mr-1"></i>
                                ${new Date(issue.created_at).toLocaleDateString()}
                            </span>
                            ${distance ? `
                                <span class="flex items-center">
                                    <i class="fas fa-map-marker-alt mr-1"></i>
                                    ${distance.toFixed(1)} km away
                                </span>
                            ` : ''}
                        </div>
                    </div>
                    <div class="flex flex-col items-end space-y-2">
                        <span class="px-2 py-1 text-xs font-medium rounded-full ${statusClass}">
                            ${issue.status || 'pending'}
                        </span>
                        <span class="px-2 py-1 text-xs font-medium rounded-full bg-purple-100 text-purple-800">
                            ${issue.priority || 'low'} priority
                        </span>
                    </div>
                        </div>
                
                ${issue.image_path ? `
                    <div class="mb-4">
                        <img src="${API_BASE_URL}/uploads/${issue.id}.${issue.image_path.split('.').pop()}" 
                             alt="Issue image" class="w-full h-48 object-cover rounded-lg">
                        </div>
                    ` : ''}
                
                <div class="flex justify-between items-center">
                    <div class="text-sm text-gray-500">
                        <span class="font-medium">Report ID:</span> ${issue.id}
                </div>
                    <div class="flex space-x-2">
                        <button onclick="viewIssueDetails('${issue.id}')" 
                                class="px-3 py-1 text-sm text-blue-600 hover:text-blue-800 border border-blue-300 rounded-lg hover:bg-blue-50">
                            <i class="fas fa-eye mr-1"></i>View Details
                        </button>
                        ${issue.status === 'pending' ? `
                            <button onclick="takeOnIssue('${issue.id}')" 
                                    class="px-3 py-1 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700">
                                <i class="fas fa-handshake mr-1"></i>Take on Issue
                            </button>
                        ` : ''}
                        ${issue.status === 'in_progress' ? `
                            <button onclick="markAsResolved('${issue.id}')" 
                                    class="px-3 py-1 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700">
                                <i class="fas fa-check-circle mr-1"></i>Mark Resolved
                    </button>
                        ` : ''}
                </div>
            </div>
        </div>
        `;
    }).join('');
}

// Take on an issue
async function takeOnIssue(issueId) {
    try {
        const issue = allIssues.find(i => i.id === issueId);
        if (!issue) {
            showError('Issue not found');
            return;
        }
        
        currentIssue = issue;
        document.getElementById('assignment-issue-details').innerHTML = `
            <div class="bg-gray-50 p-4 rounded-lg">
                <h4 class="font-semibold text-gray-900 mb-2">${issue.title || 'Untitled Issue'}</h4>
                <p class="text-sm text-gray-600 mb-2">${issue.description || 'No description available'}</p>
                <div class="text-sm text-gray-500">
                    <p><strong>Department:</strong> ${issue.department || 'Uncategorized'}</p>
                    <p><strong>Priority:</strong> ${issue.priority || 'low'}</p>
                    <p><strong>Location:</strong> ${issue.lat ? `${issue.lat.toFixed(4)}, ${issue.lng.toFixed(4)}` : 'Not available'}</p>
                </div>
            </div>
        `;
        
        document.getElementById('assignment-modal').classList.remove('hidden');
    } catch (error) {
        console.error('Error taking on issue:', error);
        showError('Error taking on issue');
    }
}

// Confirm assignment
async function confirmAssignment() {
    try {
        if (!currentIssue) return;
        
        const response = await fetch(`${API_BASE_URL}/ngo/reports/${currentIssue.id}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status: 'in_progress',
                notes: `Assigned to volunteer: ${currentVolunteer.name}`,
                assigned_to: currentVolunteer.name
            })
        });
        
        if (response.ok) {
            showSuccess('Issue assigned successfully!');
            closeAssignmentModal();
            loadAllIssues(); // Refresh the issues list
            updateStats();
        } else {
            showError('Failed to assign issue');
        }
    } catch (error) {
        console.error('Error confirming assignment:', error);
        showError('Error confirming assignment');
    }
}

// Mark issue as resolved
async function markAsResolved(issueId) {
    try {
        const issue = allIssues.find(i => i.id === issueId);
        if (!issue) {
            showError('Issue not found');
            return;
        }
        
        currentIssue = issue;
        document.getElementById('resolution-issue-details').innerHTML = `
            <div class="bg-gray-50 p-4 rounded-lg">
                <h4 class="font-semibold text-gray-900 mb-2">${issue.title || 'Untitled Issue'}</h4>
                <p class="text-sm text-gray-600 mb-2">${issue.description || 'No description available'}</p>
                <div class="text-sm text-gray-500">
                    <p><strong>Department:</strong> ${issue.department || 'Uncategorized'}</p>
                    <p><strong>Priority:</strong> ${issue.priority || 'low'}</p>
                </div>
            </div>
        `;
        
        document.getElementById('resolution-modal').classList.remove('hidden');
    } catch (error) {
        console.error('Error marking as resolved:', error);
        showError('Error marking as resolved');
    }
}

// Submit resolution
async function submitResolution() {
    try {
        if (!currentIssue) return;
        
        const notes = document.getElementById('resolution-notes').value;
        const photoFile = document.getElementById('resolution-photo').files[0];
        
        if (!notes.trim()) {
            showError('Please provide resolution notes');
            return;
        }
        
        const response = await fetch(`${API_BASE_URL}/ngo/reports/${currentIssue.id}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status: 'resolved',
                notes: `Resolved by volunteer: ${currentVolunteer.name}. ${notes}`,
                assigned_to: currentVolunteer.name
            })
        });
        
        if (response.ok) {
            showSuccess('Issue marked as resolved!');
            closeResolutionModal();
            loadAllIssues(); // Refresh the issues list
            updateStats();
        } else {
            showError('Failed to mark issue as resolved');
        }
    } catch (error) {
        console.error('Error submitting resolution:', error);
        showError('Error submitting resolution');
    }
}

// Load assigned issues
async function loadAssignedIssues() {
    try {
        assignedIssues = allIssues.filter(issue => 
            issue.status === 'in_progress' && issue.assigned_to === currentVolunteer.name
        );
            renderAssignedIssues();
    } catch (error) {
        console.error('Error loading assigned issues:', error);
    }
}

// Render assigned issues
function renderAssignedIssues() {
    const container = document.getElementById('assigned-issues');
    if (!container) return;
    
    if (assignedIssues.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 text-gray-500">
                <i class="fas fa-tasks text-4xl mb-4"></i>
                <p class="text-lg font-medium">No active assignments</p>
                <p class="text-sm">Take on an issue from the nearby issues tab</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = assignedIssues.map(issue => {
        const priorityColors = {
            'urgent': 'priority-high',
            'high': 'priority-high',
            'medium': 'priority-medium',
            'low': 'priority-low'
        };
        
        const priorityClass = priorityColors[issue.priority] || 'priority-low';
        
        return `
            <div class="issue-card bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${priorityClass}">
                <div class="flex justify-between items-start mb-4">
                <div class="flex-1">
                        <h4 class="text-lg font-semibold text-gray-900 mb-2">${issue.title || 'Untitled Issue'}</h4>
                        <p class="text-sm text-gray-600 mb-2">${issue.description || 'No description available'}</p>
                        <div class="flex items-center space-x-4 text-sm text-gray-500">
                            <span class="flex items-center">
                                <i class="fas fa-building mr-1"></i>
                                ${issue.department || 'Uncategorized'}
                            </span>
                            <span class="flex items-center">
                                <i class="fas fa-calendar mr-1"></i>
                                ${new Date(issue.created_at).toLocaleDateString()}
                        </span>
                    </div>
                        </div>
                    <div class="flex flex-col items-end space-y-2">
                        <span class="px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">
                            in progress
                        </span>
                        <span class="px-2 py-1 text-xs font-medium rounded-full bg-purple-100 text-purple-800">
                            ${issue.priority || 'low'} priority
                        </span>
                        </div>
                    </div>
                
                ${issue.image_path ? `
                    <div class="mb-4">
                        <img src="${API_BASE_URL}/uploads/${issue.id}.${issue.image_path.split('.').pop()}" 
                             alt="Issue image" class="w-full h-48 object-cover rounded-lg">
                        </div>
                    ` : ''}
                
                <div class="flex justify-between items-center">
                    <div class="text-sm text-gray-500">
                        <span class="font-medium">Report ID:</span> ${issue.id}
                </div>
                    <div class="flex space-x-2">
                        <button onclick="viewIssueDetails('${issue.id}')" 
                                class="px-3 py-1 text-sm text-blue-600 hover:text-blue-800 border border-blue-300 rounded-lg hover:bg-blue-50">
                            <i class="fas fa-eye mr-1"></i>View Details
                        </button>
                        <button onclick="markAsResolved('${issue.id}')" 
                                class="px-3 py-1 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700">
                            <i class="fas fa-check-circle mr-1"></i>Mark Resolved
                    </button>
                </div>
            </div>
        </div>
        `;
    }).join('');
}

// Load resolved issues
async function loadResolvedIssues() {
    try {
        resolvedIssues = allIssues.filter(issue => 
            issue.status === 'resolved' && issue.assigned_to === currentVolunteer.name
        );
            renderResolvedIssues();
    } catch (error) {
        console.error('Error loading resolved issues:', error);
    }
}

// Render resolved issues
function renderResolvedIssues() {
    const container = document.getElementById('resolved-issues');
    if (!container) return;
    
    if (resolvedIssues.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 text-gray-500">
                <i class="fas fa-check-circle text-4xl mb-4"></i>
                <p class="text-lg font-medium">No resolved issues yet</p>
                <p class="text-sm">Complete some assignments to see them here</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = resolvedIssues.map(issue => {
        return `
            <div class="issue-card bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div class="flex justify-between items-start mb-4">
                <div class="flex-1">
                        <h4 class="text-lg font-semibold text-gray-900 mb-2">${issue.title || 'Untitled Issue'}</h4>
                        <p class="text-sm text-gray-600 mb-2">${issue.description || 'No description available'}</p>
                        <div class="flex items-center space-x-4 text-sm text-gray-500">
                            <span class="flex items-center">
                                <i class="fas fa-building mr-1"></i>
                                ${issue.department || 'Uncategorized'}
                            </span>
                            <span class="flex items-center">
                                <i class="fas fa-calendar mr-1"></i>
                                Resolved: ${new Date(issue.updated_at).toLocaleDateString()}
                        </span>
                    </div>
                        </div>
                    <div class="flex flex-col items-end space-y-2">
                        <span class="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                            resolved
                        </span>
                        </div>
                    </div>
                
                ${issue.image_path ? `
                    <div class="mb-4">
                        <img src="${API_BASE_URL}/uploads/${issue.id}.${issue.image_path.split('.').pop()}" 
                             alt="Issue image" class="w-full h-48 object-cover rounded-lg">
                        </div>
                    ` : ''}
                
                <div class="flex justify-between items-center">
                    <div class="text-sm text-gray-500">
                        <span class="font-medium">Report ID:</span> ${issue.id}
                    </div>
                    <div class="flex space-x-2">
                        <button onclick="viewIssueDetails('${issue.id}')" 
                                class="px-3 py-1 text-sm text-blue-600 hover:text-blue-800 border border-blue-300 rounded-lg hover:bg-blue-50">
                            <i class="fas fa-eye mr-1"></i>View Details
                        </button>
                </div>
            </div>
        </div>
        `;
    }).join('');
}

// Load notifications
async function loadNotifications() {
    try {
        const response = await fetch(`${API_BASE_URL}/ngo/notifications?unread_only=true`);
        if (response.ok) {
            const notifications = await response.json();
            updateNotificationBadge(notifications.length);
            renderNotifications(notifications);
        }
    } catch (error) {
        console.error('Error loading notifications:', error);
    }
}

// Update notification badge
function updateNotificationBadge(count) {
    const badge = document.getElementById('notification-badge');
    if (badge) {
        if (count > 0) {
            badge.textContent = count;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
    }
}

// Render notifications
function renderNotifications(notifications) {
    const container = document.getElementById('notifications-list');
    if (!container) return;
    
    if (notifications.length === 0) {
        container.innerHTML = `
            <div class="text-center py-4 text-gray-500">
                <i class="fas fa-bell-slash text-2xl mb-2"></i>
                <p>No new notifications</p>
        </div>
    `;
            return;
        }
        
    container.innerHTML = notifications.map(notification => `
        <div class="bg-blue-50 border-l-4 border-blue-400 p-4 rounded">
            <div class="flex justify-between items-start">
                <div class="flex-1">
                    <p class="text-sm font-medium text-blue-800">${notification.message}</p>
                    <p class="text-xs text-blue-600 mt-1">${new Date(notification.created_at).toLocaleString()}</p>
                </div>
                <button onclick="markNotificationRead(${notification.id})" class="ml-2 text-blue-500 hover:text-blue-700">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        </div>
    `).join('');
}

// Mark notification as read
async function markNotificationRead(notificationId) {
    try {
        const response = await fetch(`${API_BASE_URL}/ngo/notifications/${notificationId}/read`, {
            method: 'PUT'
        });
            if (response.ok) {
            loadNotifications();
            }
        } catch (error) {
        console.error('Error marking notification as read:', error);
    }
}

// Update statistics
async function updateStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/ngo/stats`);
        if (response.ok) {
            const stats = await response.json();
            
            // Update resolved count
            const resolvedCount = resolvedIssues.length;
            document.getElementById('resolved-count').textContent = resolvedCount;
            
            // Update active count
            const activeCount = assignedIssues.length;
            document.getElementById('active-count').textContent = activeCount;
            
            // Update nearby count
            const nearbyCount = nearbyIssues.length;
            document.getElementById('nearby-count').textContent = nearbyCount;
            
            // Update impact score (simple calculation)
            const impactScore = (resolvedCount * 10) + (activeCount * 5);
    document.getElementById('impact-score').textContent = impactScore;
        }
    } catch (error) {
        console.error('Error updating stats:', error);
    }
}

// Tab management
function showTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.add('hidden');
    });
    
    // Remove active class from all tabs
    document.querySelectorAll('[id^="tab-"]').forEach(tab => {
        tab.classList.remove('border-purple-500', 'text-purple-600');
        tab.classList.add('border-transparent', 'text-gray-500');
    });
    
    // Show selected tab content
    const content = document.getElementById(`content-${tabName}`);
    if (content) {
        content.classList.remove('hidden');
    }
    
    // Activate selected tab
    const tab = document.getElementById(`tab-${tabName}`);
    if (tab) {
        tab.classList.remove('border-transparent', 'text-gray-500');
        tab.classList.add('border-purple-500', 'text-purple-600');
    }
    
    // Load data for the selected tab
    if (tabName === 'nearby') {
        filterNearbyIssues();
    } else if (tabName === 'assigned') {
        loadAssignedIssues();
    } else if (tabName === 'resolved') {
        loadResolvedIssues();
    } else if (tabName === 'profile') {
        loadVolunteerProfile();
    }
}

// Load volunteer profile
function loadVolunteerProfile() {
    const container = document.getElementById('volunteer-profile');
    if (!container || !currentVolunteer) return;
    
    container.innerHTML = `
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div class="flex items-center mb-6">
                <div class="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center">
                    <i class="fas fa-user text-2xl text-purple-600"></i>
                </div>
                <div class="ml-4">
                    <h3 class="text-lg font-semibold text-gray-900">${currentVolunteer.name}</h3>
                    <p class="text-sm text-gray-500">Volunteer ID: ${currentVolunteer.id}</p>
                </div>
            </div>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Name</label>
                    <input type="text" id="profile-name" value="${currentVolunteer.name}" 
                           class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                    <input type="tel" id="profile-phone" value="${currentVolunteer.phone}" 
                           class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Email</label>
                    <input type="email" id="profile-email" value="${currentVolunteer.email}" 
                           class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Skills</label>
                    <input type="text" id="profile-skills" value="${currentVolunteer.skills}" 
                           class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                           placeholder="e.g., Construction, Electrical, Plumbing">
                </div>
            </div>
            
            <div class="mt-6 flex justify-end space-x-3">
                <button onclick="saveProfile()" class="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
                    <i class="fas fa-save mr-2"></i>Save Profile
                </button>
            </div>
        </div>
    `;
}

// Save profile
function saveProfile() {
    const name = document.getElementById('profile-name').value;
    const phone = document.getElementById('profile-phone').value;
    const email = document.getElementById('profile-email').value;
    const skills = document.getElementById('profile-skills').value;
    
    currentVolunteer.name = name;
    currentVolunteer.phone = phone;
    currentVolunteer.email = email;
    currentVolunteer.skills = skills;
    
    // Save to localStorage
    localStorage.setItem('volunteerName', name);
    localStorage.setItem('volunteerPhone', phone);
    localStorage.setItem('volunteerEmail', email);
    localStorage.setItem('volunteerSkills', skills);
    
    showSuccess('Profile saved successfully!');
}

// Modal management
function closeAssignmentModal() {
    document.getElementById('assignment-modal').classList.add('hidden');
    currentIssue = null;
}

function closeResolutionModal() {
    document.getElementById('resolution-modal').classList.add('hidden');
    document.getElementById('resolution-form').reset();
    currentIssue = null;
}

function closeNotificationsModal() {
    document.getElementById('notifications-modal').classList.add('hidden');
}

function showNotifications() {
    document.getElementById('notifications-modal').classList.remove('hidden');
}

function showVolunteerProfile() {
    showTab('profile');
}

// Utility functions
function showSuccess(message) {
    // Create a simple success notification
    const notification = document.createElement('div');
    notification.className = 'fixed top-4 right-4 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded shadow-lg z-50';
    notification.innerHTML = `
        <div class="flex items-center">
            <i class="fas fa-check-circle mr-2"></i>
            <span>${message}</span>
        </div>
    `;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 3000);
}

function showError(message) {
    // Create a simple error notification
    const notification = document.createElement('div');
    notification.className = 'fixed top-4 right-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded shadow-lg z-50';
    notification.innerHTML = `
        <div class="flex items-center">
            <i class="fas fa-exclamation-circle mr-2"></i>
            <span>${message}</span>
        </div>
    `;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 5000);
}

// Navigation functions
function goBackToMainApp() {
    window.location.href = '/';
}

function logout() {
    console.log('Logout function called');
    try {
        // Clear all portal-related localStorage data
        localStorage.removeItem('volunteerId');
        localStorage.removeItem('volunteerName');
        localStorage.removeItem('volunteerPhone');
        localStorage.removeItem('volunteerEmail');
        localStorage.removeItem('volunteerSkills');
        localStorage.removeItem('volunteerLocation');
        localStorage.removeItem('selectedPortal');
        localStorage.removeItem('userContact');
        localStorage.removeItem('rciz_api_base');
        console.log('LocalStorage cleared, redirecting to login page...');
        // Redirect to the main login page
        window.location.href = '/index.html';
    } catch (error) {
        console.error('Error during logout:', error);
        // Fallback: try to redirect anyway
        window.location.href = '/index.html';
    }
}

// Refresh issues
function refreshIssues() {
    loadAllIssues();
}

// View issue details
function viewIssueDetails(issueId) {
    const issue = allIssues.find(i => i.id === issueId);
    if (!issue) return;
    
    // Create a modal to show issue details
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-gray-600 bg-opacity-50 z-50';
    modal.innerHTML = `
        <div class="flex items-center justify-center min-h-screen p-4">
            <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full">
                <div class="p-6">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="text-lg font-semibold text-gray-900">Issue Details</h3>
                        <button onclick="this.closest('.fixed').remove()" class="text-gray-400 hover:text-gray-600">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div class="space-y-4">
                        <div>
                            <h4 class="font-semibold text-gray-900">${issue.title || 'Untitled Issue'}</h4>
                            <p class="text-gray-600 mt-1">${issue.description || 'No description available'}</p>
                        </div>
                        <div class="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <span class="font-medium text-gray-700">Department:</span>
                                <span class="ml-2 text-gray-600">${issue.department || 'Uncategorized'}</span>
                            </div>
                            <div>
                                <span class="font-medium text-gray-700">Priority:</span>
                                <span class="ml-2 text-gray-600">${issue.priority || 'low'}</span>
                            </div>
                            <div>
                                <span class="font-medium text-gray-700">Status:</span>
                                <span class="ml-2 text-gray-600">${issue.status || 'pending'}</span>
                            </div>
                            <div>
                                <span class="font-medium text-gray-700">Report ID:</span>
                                <span class="ml-2 text-gray-600">${issue.id}</span>
                            </div>
                        </div>
                        ${issue.lat && issue.lng ? `
                            <div>
                                <span class="font-medium text-gray-700">Location:</span>
                                <span class="ml-2 text-gray-600">${issue.lat.toFixed(4)}, ${issue.lng.toFixed(4)}</span>
                            </div>
                        ` : ''}
                        ${issue.image_path ? `
                            <div>
                                <img src="${API_BASE_URL}/uploads/${issue.id}.${issue.image_path.split('.').pop()}" 
                                     alt="Issue image" class="w-full h-64 object-cover rounded-lg">
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

// Set up form submission for resolution
document.addEventListener('DOMContentLoaded', () => {
    const resolutionForm = document.getElementById('resolution-form');
    if (resolutionForm) {
        resolutionForm.addEventListener('submit', (e) => {
            e.preventDefault();
            submitResolution();
        });
    }
    
    // Ensure logout function is globally accessible
window.logout = logout;
});