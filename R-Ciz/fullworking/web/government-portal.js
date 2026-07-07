// Government Portal JavaScript

const API_BASE_URL = window.CONFIG?.API_BASE_URL || 'http://localhost:5001';
let currentReport = null;
let performanceData = null;

// Initialize the portal
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Government Portal initialized');
    
    // Check if user is logged in as government
    const selectedPortal = localStorage.getItem('selectedPortal');
    if (selectedPortal !== 'government') {
        // Redirect to main app if not government user
        alert('Please login as government user to access this portal');
        window.location.href = 'index.html';
        return;
    }
    
    await loadPerformanceData();
    await loadReports();
    await loadNotifications();
    
    // Auto-refresh every 60 seconds
    setInterval(async () => {
        await loadPerformanceData();
        await loadReports();
        await loadNotifications();
    }, 60000);
});

// Load performance data
async function loadPerformanceData() {
    try {
        const response = await fetch(`${API_BASE_URL}/government/performance`);
        const data = await response.json();
        performanceData = data;
        
        // Update overview stats
        document.getElementById('total-reports').textContent = data.overall.total_reports || 0;
        document.getElementById('resolved-reports').textContent = data.overall.resolved || 0;
        document.getElementById('overdue-reports').textContent = data.overall.overdue || 0;
        document.getElementById('avg-resolution').textContent = 
            data.overall.avg_resolution_days ? 
            Math.round(data.overall.avg_resolution_days * 10) / 10 + ' days' : 
            'N/A';
        
        // Update performance table
        updatePerformanceTable(data.departments);
        
        // Update performance charts
        updatePerformanceCharts(data.departments);
        
        // Check for major issues
        await checkMajorIssues();
        
    } catch (error) {
        console.error('Error loading performance data:', error);
    }
}

// Update performance table
function updatePerformanceTable(departments) {
    const tbody = document.getElementById('performance-table');
    tbody.innerHTML = '';
    
    departments.forEach(dept => {
        const resolutionRate = dept.total > 0 ? Math.round((dept.resolved / dept.total) * 100) : 0;
        const avgDays = dept.avg_resolution_days ? Math.round(dept.avg_resolution_days * 10) / 10 : 'N/A';
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${dept.department}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${dept.total}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${dept.resolved}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                <span class="px-2 py-1 text-xs rounded-full ${getResolutionRateColor(resolutionRate)}">
                    ${resolutionRate}%
                </span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${avgDays}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                <span class="px-2 py-1 text-xs rounded-full ${dept.overdue > 0 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}">
                    ${dept.overdue}
                </span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                <button onclick="escalateDepartment('${dept.department}')" class="text-red-600 hover:text-red-800">
                    <i class="fas fa-exclamation-triangle"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Department color palettes
const departmentColors = {
    'Cleanliness': {
        pending: '#fbbf24',    // amber-400
        in_progress: '#3b82f6', // blue-500
        resolved: '#10b981',   // emerald-500
        closed: '#6b7280'      // gray-500
    },
    'Water & Sewerage': {
        pending: '#f59e0b',    // amber-500
        in_progress: '#06b6d4', // cyan-500
        resolved: '#059669',   // emerald-600
        closed: '#4b5563'      // gray-600
    },
    'Electricity & Streetlights': {
        pending: '#eab308',    // yellow-500
        in_progress: '#8b5cf6', // violet-500
        resolved: '#22c55e',   // green-500
        closed: '#374151'      // gray-700
    },
    'Roads & Transport': {
        pending: '#f97316',    // orange-500
        in_progress: '#3b82f6', // blue-500
        resolved: '#16a34a',   // green-600
        closed: '#1f2937'      // gray-800
    },
    'Public Safety': {
        pending: '#dc2626',    // red-600
        in_progress: '#7c3aed', // violet-600
        resolved: '#059669',   // emerald-600
        closed: '#111827'      // gray-900
    },
    'Parks & Environment': {
        pending: '#65a30d',    // lime-600
        in_progress: '#0891b2', // cyan-600
        resolved: '#16a34a',   // green-600
        closed: '#365314'      // lime-800
    },
    'Uncategorized': {
        pending: '#6b7280',    // gray-500
        in_progress: '#9ca3af', // gray-400
        resolved: '#10b981',   // emerald-500
        closed: '#374151'      // gray-700
    }
};

// Update performance charts
function updatePerformanceCharts(departments) {
    const container = document.getElementById('performance-charts');
    container.innerHTML = '';
    
    // Sort departments by resolution rate (highest first)
    const sortedDepartments = [...departments].sort((a, b) => {
        const aRate = a.total > 0 ? (a.resolved / a.total) * 100 : 0;
        const bRate = b.total > 0 ? (b.resolved / b.total) * 100 : 0;
        return bRate - aRate;
    });
    
    sortedDepartments.forEach((dept, index) => {
        const chartContainer = document.createElement('div');
        chartContainer.className = 'bg-white rounded-lg shadow p-6';
        chartContainer.innerHTML = `
            <div class="flex items-center justify-between mb-4">
                <h3 class="text-lg font-semibold text-gray-900">${dept.department}</h3>
                <div class="text-right">
                    <p class="text-sm text-gray-500">Resolution Rate</p>
                    <p class="text-xl font-bold text-gray-900">${dept.total > 0 ? Math.round((dept.resolved / dept.total) * 100) : 0}%</p>
                </div>
            </div>
            <div class="relative">
                <canvas id="chart-${index}" width="300" height="300"></canvas>
            </div>
            <div class="mt-4 grid grid-cols-2 gap-2 text-xs">
                <div class="flex items-center">
                    <div class="w-3 h-3 rounded-full mr-2" style="background-color: ${getDepartmentColor(dept.department, 'pending')}"></div>
                    <span>Pending: ${dept.pending || 0}</span>
                </div>
                <div class="flex items-center">
                    <div class="w-3 h-3 rounded-full mr-2" style="background-color: ${getDepartmentColor(dept.department, 'in_progress')}"></div>
                    <span>In Progress: ${dept.in_progress || 0}</span>
                </div>
                <div class="flex items-center">
                    <div class="w-3 h-3 rounded-full mr-2" style="background-color: ${getDepartmentColor(dept.department, 'resolved')}"></div>
                    <span>Resolved: ${dept.resolved || 0}</span>
                </div>
                <div class="flex items-center">
                    <div class="w-3 h-3 rounded-full mr-2" style="background-color: ${getDepartmentColor(dept.department, 'closed')}"></div>
                    <span>Closed: ${dept.closed || 0}</span>
                </div>
            </div>
        `;
        container.appendChild(chartContainer);
        
        // Create pie chart
        createPieChart(`chart-${index}`, dept);
    });
}

// Get department color
function getDepartmentColor(department, status) {
    const colors = departmentColors[department] || departmentColors['Uncategorized'];
    return colors[status] || colors.pending;
}

// Create pie chart
function createPieChart(canvasId, department) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    
    const data = [
        department.pending || 0,
        department.in_progress || 0,
        department.resolved || 0,
        department.closed || 0
    ];
    
    const labels = ['Pending', 'In Progress', 'Resolved', 'Closed'];
    const colors = [
        getDepartmentColor(department.department, 'pending'),
        getDepartmentColor(department.department, 'in_progress'),
        getDepartmentColor(department.department, 'resolved'),
        getDepartmentColor(department.department, 'closed')
    ];
    
    // Filter out zero values
    const filteredData = [];
    const filteredLabels = [];
    const filteredColors = [];
    
    data.forEach((value, index) => {
        if (value > 0) {
            filteredData.push(value);
            filteredLabels.push(labels[index]);
            filteredColors.push(colors[index]);
        }
    });
    
    new Chart(ctx, {
        type: 'pie',
        data: {
            labels: filteredLabels,
            datasets: [{
                data: filteredData,
                backgroundColor: filteredColors,
                borderColor: '#ffffff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return `${context.label}: ${context.parsed} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

// Check for major issues
async function checkMajorIssues() {
    try {
        const response = await fetch(`${API_BASE_URL}/government/major-issues`);
        const majorIssues = await response.json();
        
        const alert = document.getElementById('major-issues-alert');
        if (majorIssues.length > 0) {
            alert.classList.remove('hidden');
        } else {
            alert.classList.add('hidden');
        }
        
    } catch (error) {
        console.error('Error checking major issues:', error);
    }
}

// Load reports
async function loadReports() {
    try {
        const response = await fetch(`${API_BASE_URL}/government/reports`);
        const reports = await response.json();
        
        const reportsList = document.getElementById('reports-list');
        reportsList.innerHTML = '';
        
        if (reports.length === 0) {
            reportsList.innerHTML = '<p class="text-gray-500 text-center py-8">No reports found</p>';
            return;
        }
        
        reports.forEach(report => {
            const item = createReportItem(report);
            reportsList.appendChild(item);
        });
        
    } catch (error) {
        console.error('Error loading reports:', error);
    }
}

// Create report item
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
    
    const isOverdue = report.days_old > 7 && report.status !== 'resolved';
    const isEscalated = report.days_old > 14 && report.status !== 'resolved';
    
    const item = document.createElement('div');
    item.className = `p-4 rounded-lg border ${priorityColors[report.priority]} ${isOverdue ? 'overdue' : ''} ${isEscalated ? 'escalated' : ''} cursor-pointer hover:shadow-md transition-shadow`;
    item.onclick = () => openReportDetails(report);
    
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
                <span><i class="fas fa-calendar mr-1"></i>${report.days_old} days old</span>
            </div>
            <div class="flex items-center space-x-2">
                <span class="px-2 py-1 text-xs rounded-full ${priorityColors[report.priority]}">
                    ${report.priority.toUpperCase()} PRIORITY
                </span>
                ${isOverdue ? '<span class="px-2 py-1 text-xs rounded-full bg-red-100 text-red-800">OVERDUE</span>' : ''}
                ${isEscalated ? '<span class="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-800">ESCALATED</span>' : ''}
                ${report.imageUrl ? '<i class="fas fa-image text-gray-400"></i>' : ''}
            </div>
        </div>
    `;
    
    return item;
}

// Open report details
function openReportDetails(report) {
    currentReport = report;
    
    // For now, just show an alert with report details
    // In a real implementation, this would open a detailed modal
    alert(`Report Details:\n\nID: ${report.id}\nTitle: ${report.title}\nDepartment: ${report.department}\nStatus: ${report.status}\nDays Old: ${report.days_old}\nPriority: ${report.priority}`);
}

// Show major issues
async function showMajorIssues() {
    try {
        const response = await fetch(`${API_BASE_URL}/government/major-issues`);
        const majorIssues = await response.json();
        
        const majorIssuesList = document.getElementById('major-issues-list');
        majorIssuesList.innerHTML = '';
        
        if (majorIssues.length === 0) {
            majorIssuesList.innerHTML = '<p class="text-gray-500 text-center py-8">No major issues found</p>';
        } else {
            majorIssues.forEach(issue => {
                const item = createReportItem(issue);
                majorIssuesList.appendChild(item);
            });
        }
        
        document.getElementById('major-issues-modal').classList.remove('hidden');
        
    } catch (error) {
        console.error('Error loading major issues:', error);
        alert('Error loading major issues');
    }
}

// Close major issues modal
function closeMajorIssuesModal() {
    document.getElementById('major-issues-modal').classList.add('hidden');
}

// Escalate department
function escalateDepartment(department) {
    const message = prompt(`Enter escalation message for ${department}:`);
    if (message) {
        // Send escalation notification
        sendEscalationNotification(department, message);
    }
}

// Send escalation notification
async function sendEscalationNotification(department, message) {
    try {
        const response = await fetch(`${API_BASE_URL}/government/notify-municipal`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                department,
                message: `Government Escalation: ${message}`,
                priority: 'high'
            })
        });
        
        if (response.ok) {
            alert('Escalation notification sent successfully');
        } else {
            alert('Error sending escalation notification');
        }
        
    } catch (error) {
        console.error('Error sending escalation:', error);
        alert('Error sending escalation notification');
    }
}

// Load notifications
async function loadNotifications() {
    try {
        const response = await fetch(`${API_BASE_URL}/government/notifications`);
        const notifications = await response.json();
        
        const badge = document.getElementById('notification-badge');
        if (notifications.length > 0) {
            badge.textContent = notifications.length;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
        
        // Store notifications for display
        window.governmentNotifications = notifications;
        
    } catch (error) {
        console.error('Error loading notifications:', error);
    }
}

// Show notifications modal
function showNotifications() {
    const notifications = window.governmentNotifications || [];
    const notificationsList = document.getElementById('notifications-list');
    
    if (notifications.length === 0) {
        notificationsList.innerHTML = '<p class="text-gray-500 text-center py-8">No notifications</p>';
    } else {
        notificationsList.innerHTML = notifications.map(notif => `
            <div class="p-4 bg-gray-50 rounded-lg border-l-4 ${getPriorityColorClass(notif.priority)}">
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <p class="font-medium text-gray-900">${notif.title || 'Government Notification'}</p>
                        <p class="text-sm text-gray-600 mt-1">${notif.message}</p>
                        <div class="mt-2 flex items-center space-x-4 text-xs text-gray-500">
                            <span><i class="fas fa-building mr-1"></i>${notif.department}</span>
                            <span><i class="fas fa-flag mr-1"></i>${notif.priority || 'medium'}</span>
                        </div>
                    </div>
                    <div class="flex flex-col items-end space-y-2">
                        <span class="text-xs text-gray-500">${formatDate(notif.created_at)}</span>
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    document.getElementById('notifications-modal').classList.remove('hidden');
}

// Close notifications modal
function closeNotificationsModal() {
    document.getElementById('notifications-modal').classList.add('hidden');
}

// Show audit log
async function showAuditLog() {
    try {
        const response = await fetch(`${API_BASE_URL}/government/audit-log`);
        const auditLog = await response.json();
        
        const auditLogList = document.getElementById('audit-log-list');
        auditLogList.innerHTML = '';
        
        if (auditLog.length === 0) {
            auditLogList.innerHTML = '<p class="text-gray-500 text-center py-8">No audit log entries found</p>';
        } else {
            auditLogList.innerHTML = auditLog.map(entry => `
                <div class="p-4 bg-gray-50 rounded-lg">
                    <div class="flex justify-between items-start">
                        <div class="flex-1">
                            <p class="font-medium text-gray-900">${entry.action}</p>
                            <p class="text-sm text-gray-600 mt-1">${entry.resource}</p>
                            <div class="mt-2 flex items-center space-x-4 text-xs text-gray-500">
                                <span><i class="fas fa-user mr-1"></i>${entry.user_id || 'System'}</span>
                                <span><i class="fas fa-globe mr-1"></i>${entry.ip_address || 'N/A'}</span>
                            </div>
                        </div>
                        <div class="flex flex-col items-end space-y-2">
                            <span class="text-xs text-gray-500">${formatDate(entry.created_at)}</span>
                        </div>
                    </div>
                </div>
            `).join('');
        }
        
        document.getElementById('audit-log-modal').classList.remove('hidden');
        
    } catch (error) {
        console.error('Error loading audit log:', error);
        alert('Error loading audit log');
    }
}

// Close audit log modal
function closeAuditLogModal() {
    document.getElementById('audit-log-modal').classList.add('hidden');
}

// Filter reports
function filterReports() {
    const department = document.getElementById('department-filter').value;
    const status = document.getElementById('status-filter').value;
    
    // Reload reports with filters
    loadReportsWithFilters(department, status);
}

// Load reports with filters
async function loadReportsWithFilters(department, status) {
    try {
        let url = `${API_BASE_URL}/government/reports?`;
        const params = [];
        
        if (department) {
            params.push(`department=${encodeURIComponent(department)}`);
        }
        if (status) {
            params.push(`status=${status}`);
        }
        
        url += params.join('&');
        
        const response = await fetch(url);
        const reports = await response.json();
        
        const reportsList = document.getElementById('reports-list');
        reportsList.innerHTML = '';
        
        if (reports.length === 0) {
            reportsList.innerHTML = '<p class="text-gray-500 text-center py-8">No reports found with current filters</p>';
            return;
        }
        
        reports.forEach(report => {
            const item = createReportItem(report);
            reportsList.appendChild(item);
        });
        
    } catch (error) {
        console.error('Error loading filtered reports:', error);
    }
}

// Refresh performance data
async function refreshPerformance() {
    await loadPerformanceData();
    await loadReports();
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

function getResolutionRateColor(rate) {
    if (rate >= 80) return 'bg-green-100 text-green-800';
    if (rate >= 60) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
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
window.showMajorIssues = showMajorIssues;
window.closeMajorIssuesModal = closeMajorIssuesModal;
window.escalateDepartment = escalateDepartment;
window.showNotifications = showNotifications;
window.closeNotificationsModal = closeNotificationsModal;
window.showAuditLog = showAuditLog;
window.closeAuditLogModal = closeAuditLogModal;
window.filterReports = filterReports;
window.refreshPerformance = refreshPerformance;
window.goBackToMainApp = goBackToMainApp;
window.logout = logout;
