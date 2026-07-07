/**
 * Capacitor Native Integration for R-CIZ Android App
 * This file provides native Android functionality integration
 */

import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Toast } from '@capacitor/toast';

class CapacitorNativeIntegration {
    constructor() {
        this.isNative = Capacitor.isNativePlatform();
        this.platform = Capacitor.getPlatform();
        this.initializePermissions();
    }

    async initializePermissions() {
        if (this.isNative) {
            // Request permissions on app start
            await this.requestCameraPermission();
            await this.requestLocationPermission();
            await this.requestNotificationPermission();
        }
    }

    // Camera Integration
    async capturePhoto() {
        if (!this.isNative) {
            // Fallback to web camera
            return this.capturePhotoWeb();
        }

        try {
            const image = await Camera.getPhoto({
                quality: 90,
                allowEditing: false,
                resultType: CameraResultType.Uri,
                source: CameraSource.Camera
            });

            // Convert to base64 for backend
            const response = await fetch(image.webPath);
            const blob = await response.blob();
            const base64 = await this.blobToBase64(blob);
            
            return {
                base64: base64,
                webPath: image.webPath,
                path: image.path
            };
        } catch (error) {
            console.error('Camera error:', error);
            throw new Error('Failed to capture photo');
        }
    }

    async selectFromGallery() {
        if (!this.isNative) {
            return this.selectFromGalleryWeb();
        }

        try {
            const image = await Camera.getPhoto({
                quality: 90,
                allowEditing: false,
                resultType: CameraResultType.Uri,
                source: CameraSource.Photos
            });

            const response = await fetch(image.webPath);
            const blob = await response.blob();
            const base64 = await this.blobToBase64(blob);
            
            return {
                base64: base64,
                webPath: image.webPath,
                path: image.path
            };
        } catch (error) {
            console.error('Gallery error:', error);
            throw new Error('Failed to select image from gallery');
        }
    }

    // Geolocation Integration
    async getCurrentLocation() {
        if (!this.isNative) {
            return this.getCurrentLocationWeb();
        }

        try {
            const coordinates = await Geolocation.getCurrentPosition({
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 60000
            });

            return {
                lat: coordinates.coords.latitude,
                lng: coordinates.coords.longitude,
                accuracy: coordinates.coords.accuracy,
                timestamp: coordinates.timestamp
            };
        } catch (error) {
            console.error('Location error:', error);
            throw new Error('Failed to get location');
        }
    }

    // Audio Recording Integration
    async startAudioRecording() {
        if (!this.isNative) {
            return this.startAudioRecordingWeb();
        }

        try {
            // For native, we'll use the Web Audio API with enhanced permissions
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                } 
            });
            
            const mediaRecorder = new MediaRecorder(stream, {
                mimeType: 'audio/webm;codecs=opus'
            });

            return mediaRecorder;
        } catch (error) {
            console.error('Audio recording error:', error);
            throw new Error('Failed to start audio recording');
        }
    }

    // Notification Integration
    async showNotification(title, body, data = {}) {
        if (!this.isNative) {
            // Fallback to web notifications
            if (Notification.permission === 'granted') {
                new Notification(title, { body, icon: '/chatbot_icon.jpg' });
            }
            return;
        }

        try {
            await LocalNotifications.schedule({
                notifications: [
                    {
                        title: title,
                        body: body,
                        id: Date.now(),
                        schedule: { at: new Date(Date.now() + 1000) },
                        sound: 'default',
                        attachments: undefined,
                        actionTypeId: '',
                        extra: data
                    }
                ]
            });
        } catch (error) {
            console.error('Notification error:', error);
        }
    }

    // Toast Integration
    async showToast(message, duration = 'short') {
        if (!this.isNative) {
            // Fallback to alert
            alert(message);
            return;
        }

        try {
            await Toast.show({
                text: message,
                duration: duration
            });
        } catch (error) {
            console.error('Toast error:', error);
            alert(message);
        }
    }

    // File System Integration
    async saveFile(filename, data, directory = Directory.Data) {
        if (!this.isNative) {
            return this.saveFileWeb(filename, data);
        }

        try {
            const result = await Filesystem.writeFile({
                path: filename,
                data: data,
                directory: directory
            });
            return result.uri;
        } catch (error) {
            console.error('File save error:', error);
            throw new Error('Failed to save file');
        }
    }

    async readFile(filename, directory = Directory.Data) {
        if (!this.isNative) {
            return this.readFileWeb(filename);
        }

        try {
            const result = await Filesystem.readFile({
                path: filename,
                directory: directory
            });
            return result.data;
        } catch (error) {
            console.error('File read error:', error);
            throw new Error('Failed to read file');
        }
    }

    // Permission Management
    async requestCameraPermission() {
        if (!this.isNative) return true;
        
        try {
            // Capacitor handles permissions automatically
            return true;
        } catch (error) {
            console.error('Camera permission error:', error);
            return false;
        }
    }

    async requestLocationPermission() {
        if (!this.isNative) return true;
        
        try {
            // Capacitor handles permissions automatically
            return true;
        } catch (error) {
            console.error('Location permission error:', error);
            return false;
        }
    }

    async requestNotificationPermission() {
        if (!this.isNative) return true;
        
        try {
            await LocalNotifications.requestPermissions();
            return true;
        } catch (error) {
            console.error('Notification permission error:', error);
            return false;
        }
    }

    // Utility Methods
    async blobToBase64(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const base64 = reader.result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }

    // Web Fallbacks
    capturePhotoWeb() {
        return new Promise((resolve, reject) => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*';
            input.capture = 'environment';
            
            input.onchange = (e) => {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = () => resolve({
                        base64: reader.result.split(',')[1],
                        webPath: reader.result
                    });
                    reader.readAsDataURL(file);
                }
            };
            
            input.click();
        });
    }

    selectFromGalleryWeb() {
        return new Promise((resolve, reject) => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*';
            
            input.onchange = (e) => {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = () => resolve({
                        base64: reader.result.split(',')[1],
                        webPath: reader.result
                    });
                    reader.readAsDataURL(file);
                }
            };
            
            input.click();
        });
    }

    getCurrentLocationWeb() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation not supported'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position) => resolve({
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                    timestamp: position.timestamp
                }),
                (error) => reject(error),
                { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
            );
        });
    }

    startAudioRecordingWeb() {
        return new Promise(async (resolve, reject) => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                const mediaRecorder = new MediaRecorder(stream);
                resolve(mediaRecorder);
            } catch (error) {
                reject(error);
            }
        });
    }

    saveFileWeb(filename, data) {
        const blob = new Blob([data], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        return Promise.resolve(url);
    }

    readFileWeb(filename) {
        return new Promise((resolve, reject) => {
            const input = document.createElement('input');
            input.type = 'file';
            input.onchange = (e) => {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.readAsText(file);
                }
            };
            input.click();
        });
    }

    // Enhanced API Integration
    async submitReportWithNativeFeatures(reportData) {
        try {
            // Get location
            const location = await this.getCurrentLocation();
            reportData.coords = { lat: location.lat, lng: location.lng };

            // Show loading toast
            await this.showToast('Submitting report...', 'short');

            // Submit to backend
            const response = await fetch(`${window.API_BASE_URL}/reports`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(reportData)
            });

            const result = await response.json();

            if (result.ok) {
                await this.showToast('Report submitted successfully!', 'short');
                
                // Schedule local notification for status updates
                await this.showNotification(
                    'Report Submitted',
                    `Your ${result.category} report has been submitted successfully.`,
                    { reportId: result.id }
                );
            } else {
                throw new Error(result.error || 'Failed to submit report');
            }

            return result;
        } catch (error) {
            await this.showToast(`Error: ${error.message}`, 'long');
            throw error;
        }
    }
}

// Initialize and export
const capacitorNative = new CapacitorNativeIntegration();
window.capacitorNative = capacitorNative;

export default capacitorNative;
