// Municipal Portal JavaScript

const API_BASE_URL = window.CONFIG?.API_BASE_URL || 'http://localhost:5001';
let currentDepartment = null;
let currentReport = null;

// Initialize the portal
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Municipal Portal initialized');
    
    // Check if user is logged in as municipal
    const selectedPortal = localStorage.getItem('selectedPortal');
    if (selectedPortal !== 'municipal') {
        // Redirect to main app if not municipal user
        alert('Please login as municipal user to access this portal');
        window.location.href = 'index.html';
        return;
    }
    
    await loadDashboardData();
    await loadDepartments();
    await loadPriorityQueue();
    await loadNotifications();
    
    // Auto-refresh every 30 seconds
    setInterval(async () => {
        await loadDashboardData();
        await loadPriorityQueue();
        await loadNotifications();
    }, 30000);
});

// Load dashboard statistics
async function loadDashboardData() {
    try {
        const response = await fetch(`${API_BASE_URL}/municipal/stats/departments`);
        const stats = await response.json();
        
        let totalHigh = 0;
        let totalInProgress = 0;
        let totalResolved = 0;
        let totalReports = 0;
        
        Object.values(stats).forEach(dept => {
            totalHigh += parseInt(dept.pending) || 0;
            totalInProgress += parseInt(dept.in_progress) || 0;
            totalResolved += parseInt(dept.resolved) || 0;
            totalReports += parseInt(dept.total) || 0;
        });
        
        document.getElementById('high-priority-count').textContent = totalHigh;
        document.getElementById('in-progress-count').textContent = totalInProgress;
        document.getElementById('resolved-count').textContent = totalResolved;
        document.getElementById('total-count').textContent = totalReports;
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

// Load departments
async function loadDepartments() {
    try {
        const response = await fetch(`${API_BASE_URL}/municipal/stats/departments`);
        const stats = await response.json();
        
        const departmentsGrid = document.getElementById('departments-grid');
        departmentsGrid.innerHTML = '';
        
        const departmentColors = {
            'Cleanliness': 'bg-green-100 text-green-800',
            'Water & Sewerage': 'bg-blue-100 text-blue-800',
            'Electricity & Streetlights': 'bg-yellow-100 text-yellow-800',
            'Roads & Transport': 'bg-red-100 text-red-800',
            'Public Safety': 'bg-purple-100 text-purple-800',
            'Parks & Environment': 'bg-emerald-100 text-emerald-800'
        };
        
        const departmentIcons = {
            'Cleanliness': 'fas fa-trash',
            'Water & Sewerage': 'fas fa-tint',
            'Electricity & Streetlights': 'fas fa-lightbulb',
            'Roads & Transport': 'fas fa-road',
            'Public Safety': 'fas fa-shield-alt',
            'Parks & Environment': 'fas fa-tree'
        };
        
        Object.entries(stats).forEach(([deptName, deptStats]) => {
            const colorClass = departmentColors[deptName] || 'bg-gray-100 text-gray-800';
            const iconClass = departmentIcons[deptName] || 'fas fa-building';
            
            const card = document.createElement('div');
            card.className = 'department-card bg-white rounded-lg shadow p-6 cursor-pointer';
            card.onclick = () => openDepartmentModal(deptName);
            
            card.innerHTML = `
                <div class="flex items-center justify-between mb-4">
                    <div class="p-3 ${colorClass} rounded-lg">
                        <i class="${iconClass} text-xl"></i>
                    </div>
                    <span class="text-sm ${colorClass} px-2 py-1 rounded-full">
                        ${deptStats.pending} pending
                    </span>
                </div>
                <h3 class="text-lg font-semibold text-gray-900 mb-2">${deptName}</h3>
                <div class="grid grid-cols-2 gap-4 text-sm">
                    <div>
                        <p class="text-gray-500">In Progress</p>
                        <p class="font-semibold text-blue-600">${deptStats.in_progress}</p>
                    </div>
                    <div>
                        <p class="text-gray-500">Resolved</p>
                        <p class="font-semibold text-green-600">${deptStats.resolved}</p>
                    </div>
                </div>
            `;
            
            departmentsGrid.appendChild(card);
        });
        
    } catch (error) {
        console.error('Error loading departments:', error);
    }
}

// Load priority queue
async function loadPriorityQueue(filter = 'all') {
    try {
        const response = await fetch(`${API_BASE_URL}/municipal/reports/priority-queue`);
        const reports = await response.json();
        
        const filteredReports = filter === 'all' ? reports : reports.filter(r => r.priority === filter);
        
        const priorityQueue = document.getElementById('priority-queue');
        priorityQueue.innerHTML = '';
        
        if (filteredReports.length === 0) {
            priorityQueue.innerHTML = '<p class="text-gray-500 text-center py-8">No reports found</p>';
            return;
        }
        
        filteredReports.forEach(report => {
            const item = createReportItem(report);
            priorityQueue.appendChild(item);
        });
        
    } catch (error) {
        console.error('Error loading priority queue:', error);
    }
}

// Create report item for priority queue
function createReportItem(report) {
    const priorityColors = {
        'high': 'priority-high bg-red-50',
        'medium': 'priority-medium bg-yellow-50',
        'low': 'priority-low bg-green-50'
    };
    
    const statusColors = {
        'pending': 'status-pending',
        'in_progress': 'status-in_progress',
        'resolved': 'status-resolved',
        'closed': 'status-closed'
    };
    
    const item = document.createElement('div');
    item.className = `p-4 rounded-lg border ${priorityColors[report.priority]} cursor-pointer hover:shadow-md transition-shadow`;
    item.onclick = () => openReportModal(report);
    
    item.innerHTML = `
        <div class="flex justify-between items-start mb-2">
            <div class="flex-1">
                <h4 class="font-semibold text-gray-900">${report.title || 'Untitled Report'}</h4>
                <p class="text-sm text-gray-600 mt-1">${report.description || 'No description'}</p>
            </div>
            <div class="flex flex-col items-end space-y-1">
                <span class="px-2 py-1 text-xs rounded-full ${statusColors[report.status]}">
                    ${report.status.replace('_', ' ').toUpperCase()}
                </span>
                <span class="text-xs text-gray-500">${formatDate(report.created_at)}</span>
            </div>
        </div>
        <div class="flex justify-between items-center text-sm text-gray-600">
            <div class="flex items-center space-x-4">
                <span><i class="fas fa-building mr-1"></i>${report.department}</span>
                <span><i class="fas fa-map-marker-alt mr-1"></i>${report.lat ? report.lat.toFixed(4) : 'N/A'}, ${report.lng ? report.lng.toFixed(4) : 'N/A'}</span>
            </div>
            <div class="flex items-center space-x-2">
                <span class="px-2 py-1 text-xs rounded-full ${priorityColors[report.priority]}">
                    ${report.priority.toUpperCase()} PRIORITY
                </span>
                ${report.imageUrl ? '<i class="fas fa-image text-gray-400"></i>' : ''}
            </div>
        </div>
    `;
    
    return item;
}

// Open department modal
async function openDepartmentModal(departmentName) {
    currentDepartment = departmentName;
    
    try {
        const response = await fetch(`${API_BASE_URL}/municipal/reports/department/${encodeURIComponent(departmentName)}`);
        const reports = await response.json();
        
        document.getElementById('department-modal-title').textContent = `${departmentName} Reports`;
        const departmentReports = document.getElementById('department-reports');
        departmentReports.innerHTML = '';
        
        if (reports.length === 0) {
            departmentReports.innerHTML = '<p class="text-gray-500 text-center py-8">No reports found for this department</p>';
        } else {
            reports.forEach(report => {
                const item = createReportItem(report);
                departmentReports.appendChild(item);
            });
        }
        
        document.getElementById('department-modal').classList.remove('hidden');
        
    } catch (error) {
        console.error('Error loading department reports:', error);
        alert('Error loading department reports');
    }
}

// Close department modal
function closeDepartmentModal() {
    document.getElementById('department-modal').classList.add('hidden');
    currentDepartment = null;
}

// Open report modal
function openReportModal(report) {
    currentReport = report;
    
    const reportDetails = document.getElementById('report-details');
    reportDetails.innerHTML = `
        <div class="space-y-4">
            <div>
                <h4 class="font-semibold text-gray-900">${report.title || 'Untitled Report'}</h4>
                <p class="text-gray-600 mt-1">${report.description || 'No description'}</p>
            </div>
            
            <div class="grid grid-cols-2 gap-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700">Status</label>
                    <select id="status-select" class="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-orange-500 focus:border-orange-500">
                        <option value="pending" ${report.status === 'pending' ? 'selected' : ''}>Pending</option>
                        <option value="in_progress" ${report.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                        <option value="resolved" ${report.status === 'resolved' ? 'selected' : ''}>Resolved</option>
                        <option value="closed" ${report.status === 'closed' ? 'selected' : ''}>Closed</option>
                    </select>
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700">Priority</label>
                    <span class="mt-1 inline-block px-2 py-1 text-xs rounded-full ${getPriorityColorClass(report.priority)}">
                        ${report.priority.toUpperCase()}
                    </span>
                </div>
            </div>
            
            <div>
                <label class="block text-sm font-medium text-gray-700">Department</label>
                <span class="mt-1 text-sm text-gray-900">${report.department}</span>
            </div>
            
            <div>
                <label class="block text-sm font-medium text-gray-700">Location</label>
                <span class="mt-1 text-sm text-gray-900">
                    ${report.lat ? report.lat.toFixed(6) : 'N/A'}, ${report.lng ? report.lng.toFixed(6) : 'N/A'}
                </span>
            </div>
            
            <div>
                <label class="block text-sm font-medium text-gray-700">Notes</label>
                <textarea id="notes-textarea" class="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-orange-500 focus:border-orange-500" rows="3" placeholder="Add notes...">${report.notes || ''}</textarea>
            </div>
            
            <div>
                <label class="block text-sm font-medium text-gray-700">Assigned To</label>
                <input type="text" id="assigned-to-input" class="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-orange-500 focus:border-orange-500" placeholder="Enter assignee name..." value="${report.assigned_to || ''}">
            </div>
            
            ${report.imageUrl ? `
                <div>
                    <label class="block text-sm font-medium text-gray-700">Image</label>
                    <img src="${report.imageUrl}" alt="Report image" class="mt-1 w-full h-48 object-cover rounded-lg">
                </div>
            ` : ''}
            
            <div class="text-sm text-gray-500">
                <p>Report ID: ${report.id}</p>
                <p>Created: ${formatDate(report.created_at)}</p>
                <p>Updated: ${formatDate(report.updated_at)}</p>
            </div>
        </div>
    `;
    
    document.getElementById('report-modal').classList.remove('hidden');
}

// Close report modal
function closeReportModal() {
    document.getElementById('report-modal').classList.add('hidden');
    currentReport = null;
}

// Update report status
async function updateReportStatus() {
    if (!currentReport) return;
    
    const status = document.getElementById('status-select').value;
    const notes = document.getElementById('notes-textarea').value;
    const assignedTo = document.getElementById('assigned-to-input').value;
    
    try {
        const response = await fetch(`${API_BASE_URL}/municipal/reports/${currentReport.id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status, notes, assigned_to: assignedTo })
        });
        
        if (response.ok) {
            alert('Report status updated successfully');
            closeReportModal();
            await loadDashboardData();
            await loadPriorityQueue();
            
            // Send notification if status changed to resolved
            if (status === 'resolved') {
                await sendNotificationToUser(currentReport.id, 'Your report has been resolved!');
            }
        } else {
            alert('Error updating report status');
        }
        
    } catch (error) {
        console.error('Error updating report status:', error);
        alert('Error updating report status');
    }
}

// Load notifications
async function loadNotifications() {
    try {
        const response = await fetch(`${API_BASE_URL}/municipal/notifications?unread_only=true`);
        const notifications = await response.json();
        
        const badge = document.getElementById('notification-badge');
        if (notifications.length > 0) {
            badge.textContent = notifications.length;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
        
        // Store notifications for display
        window.municipalNotifications = notifications;
        
        // Show new reports indicator if there are unread notifications
        const newReportsIndicator = document.getElementById('new-reports-indicator');
        if (notifications.length > 0) {
            newReportsIndicator.classList.remove('hidden');
        } else {
            newReportsIndicator.classList.add('hidden');
        }
        
    } catch (error) {
        console.error('Error loading notifications:', error);
        // Fallback to local storage if API fails
        const notifications = JSON.parse(localStorage.getItem('municipal_notifications') || '[]');
        const badge = document.getElementById('notification-badge');
        if (notifications.length > 0) {
            badge.textContent = notifications.length;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
    }
}

// Show notifications modal
function showNotifications() {
    const notifications = window.municipalNotifications || [];
    const notificationsList = document.getElementById('notifications-list');
    
    if (notifications.length === 0) {
        notificationsList.innerHTML = '<p class="text-gray-500 text-center py-8">No notifications</p>';
    } else {
        notificationsList.innerHTML = notifications.map(notif => `
            <div class="p-4 bg-gray-50 rounded-lg border-l-4 ${getPriorityColorClass(notif.priority)}">
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <p class="font-medium text-gray-900">${notif.title || 'New Report'}</p>
                        <p class="text-sm text-gray-600 mt-1">${notif.message}</p>
                        <div class="mt-2 flex items-center space-x-4 text-xs text-gray-500">
                            <span><i class="fas fa-building mr-1"></i>${notif.department}</span>
                            <span><i class="fas fa-tag mr-1"></i>${notif.category || 'Unknown'}</span>
                            <span><i class="fas fa-flag mr-1"></i>${notif.priority || 'medium'}</span>
                        </div>
                    </div>
                    <div class="flex flex-col items-end space-y-2">
                        <span class="text-xs text-gray-500">${formatDate(notif.created_at)}</span>
                        <button onclick="markNotificationAsRead(${notif.id})" class="text-xs text-blue-600 hover:text-blue-800">
                            Mark as read
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    document.getElementById('notifications-modal').classList.remove('hidden');
}

// Mark notification as read
async function markNotificationAsRead(notificationId) {
    try {
        const response = await fetch(`${API_BASE_URL}/municipal/notifications/${notificationId}/read`, {
            method: 'PUT'
        });
        
        if (response.ok) {
            // Reload notifications
            await loadNotifications();
            // Refresh the notifications modal
            showNotifications();
        }
    } catch (error) {
        console.error('Error marking notification as read:', error);
    }
}

// Close notifications modal
function closeNotificationsModal() {
    document.getElementById('notifications-modal').classList.add('hidden');
}

// Filter priority queue
function filterPriorityQueue(priority) {
    // Update button states
    document.querySelectorAll('#priority-queue').parentElement.querySelectorAll('button').forEach(btn => {
        btn.className = 'px-3 py-1 text-sm bg-gray-100 text-gray-800 rounded-full';
    });
    event.target.className = 'px-3 py-1 text-sm bg-orange-100 text-orange-800 rounded-full';
    
    loadPriorityQueue(priority);
}

// Send notification to user
async function sendNotificationToUser(reportId, message) {
    try {
        const response = await fetch(`${API_BASE_URL}/municipal/notifications/user`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reportId, userId: 'user', message })
        });
        
        if (response.ok) {
            console.log('User notification sent');
        }
    } catch (error) {
        console.error('Error sending user notification:', error);
    }
}

// Send notification to department
async function sendNotificationToDepartment(department, reportId, message, priority = 'medium') {
    try {
        const response = await fetch(`${API_BASE_URL}/municipal/notifications/department`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ department, reportId, message, priority })
        });
        
        if (response.ok) {
            console.log('Department notification sent');
        }
    } catch (error) {
        console.error('Error sending department notification:', error);
    }
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
}

function getPriorityColorClass(priority) {
    const colors = {
        'high': 'bg-red-100 text-red-800',
        'medium': 'bg-yellow-100 text-yellow-800',
        'low': 'bg-green-100 text-green-800'
    };
    return colors[priority] || 'bg-gray-100 text-gray-800';
}

// Go back to main app
function goBackToMainApp() {
    // Check if we came from the main app
    if (document.referrer && document.referrer.includes('index.html')) {
        window.history.back();
    } else {
        // If not, go to the main app
        window.location.href = 'index.html';
    }
}

// Logout function
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('selectedPortal');
        localStorage.removeItem('userContact');
        window.location.href = 'index.html';
    }
}

// Make functions globally available
window.openDepartmentModal = openDepartmentModal;
window.closeDepartmentModal = closeDepartmentModal;
window.openReportModal = openReportModal;
window.closeReportModal = closeReportModal;
window.updateReportStatus = updateReportStatus;
window.showNotifications = showNotifications;
window.closeNotificationsModal = closeNotificationsModal;
window.markNotificationAsRead = markNotificationAsRead;
window.filterPriorityQueue = filterPriorityQueue;
window.goBackToMainApp = goBackToMainApp;
window.logout = logout;
