@echo off
echo Testing R-CIZ Android App Setup...
echo.

echo Checking prerequisites...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    goto :end
) else (
    echo ✅ Node.js is installed
    node --version
)

REM Check if npm is available
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not available
    goto :end
) else (
    echo ✅ npm is available
    npm --version
)

REM Check if Capacitor CLI is available
npx cap --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  Capacitor CLI not found globally, will use local version
) else (
    echo ✅ Capacitor CLI is available
    npx cap --version
)

echo.
echo Checking project structure...
echo.

REM Check if web directory exists
if not exist "web" (
    echo ❌ Web directory not found
    goto :end
) else (
    echo ✅ Web directory found
)

REM Check if package.json exists
if not exist "web\package.json" (
    echo ❌ package.json not found in web directory
    goto :end
) else (
    echo ✅ package.json found
)

REM Check if android directory exists
if not exist "web\android" (
    echo ❌ Android directory not found
    goto :end
) else (
    echo ✅ Android directory found
)

echo.
echo Checking Android setup...
echo.

REM Check if Android manifest exists
if not exist "web\android\app\src\main\AndroidManifest.xml" (
    echo ❌ AndroidManifest.xml not found
    goto :end
) else (
    echo ✅ AndroidManifest.xml found
)

REM Check if MainActivity exists
if not exist "web\android\app\src\main\java\com\rciz\app\MainActivity.java" (
    echo ❌ MainActivity.java not found
    goto :end
) else (
    echo ✅ MainActivity.java found
)

echo.
echo Installing dependencies...
cd web
npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install npm dependencies
    cd ..
    goto :end
) else (
    echo ✅ Dependencies installed successfully
)

echo.
echo Syncing with Capacitor...
npx cap sync android
if %errorlevel% neq 0 (
    echo ❌ Failed to sync with Capacitor
    cd ..
    goto :end
) else (
    echo ✅ Capacitor sync completed
)

cd ..

echo.
echo 🎉 Setup verification completed successfully!
echo.
echo Next steps:
echo 1. Make sure Android Studio is installed
echo 2. Run: build-android.bat
echo 3. Test the app on an emulator or device
echo.
echo Your R-CIZ Android app is ready to build! 🚀
echo.

:end
pause
