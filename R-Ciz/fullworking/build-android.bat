@echo off
echo Building R-CIZ Android App...
echo.

echo Step 1: Installing Capacitor dependencies...
cd web
npm install

echo.
echo Step 2: Building web assets...
echo Web assets are ready (using existing files)

echo.
echo Step 3: Syncing with Capacitor...
npx cap sync android

echo.
echo Step 4: Opening Android Studio...
echo Android Studio will open with your project.
echo From there, you can:
echo - Build and run the app on an emulator or device
echo - Generate APK for distribution
echo - Test the native features
echo.
npx cap open android

echo.
echo Build process completed!
echo.
echo Next steps:
echo 1. In Android Studio, click "Run" to build and install the app
echo 2. Test camera, location, and notification features
echo 3. Make sure your backend server is running on http://localhost:5001
echo.
pause
