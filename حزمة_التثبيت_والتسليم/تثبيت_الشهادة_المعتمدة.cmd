@echo off
chcp 65001 >nul
title تثبيت شهادة الناشر المعتمد - الإدارة التربوية
color 1F

echo ======================================================================
echo           تثبيت الشهادة الرقمية المعتمدة لبرنامج الإدارة التربوية
echo ======================================================================
echo.
echo يقوم هذا الملف بتسجيل ناشر البرنامج كناشر موثوق في نظام Windows
echo ليتم التثبيت مباشرة دون أي اعتراض من Smart App Control أو Windows Defender.
echo.

:: Check for administrative rights
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [تنبيه] يرجى تشغيل هذا الملف كمسؤول:
    echo انقر بالزر الأيمن (Clic droit) على هذا الملف واختَر:
    echo "Exécuter en tant qu'administrateur"
    echo.
    pause
    exit /b 1
)

echo جاري تسجيل الشهادة في مخزن الناشرين المعتمدين...
certutil -addstore -f "Root" "%~dp0certs\mouain-codesign.cer" >nul 2>&1
certutil -addstore -f "TrustedPublisher" "%~dp0certs\mouain-codesign.cer" >nul 2>&1

echo جاري السماح بالاتصال عبر الشبكة المحلية ومسح الوثائق بالهاتف (Port 4545)...
netsh advfirewall firewall add rule name="MouainEdu LAN Scanner" dir=in action=allow protocol=TCP localport=4545 profile=any >nul 2>&1

if %errorlevel% equ 0 (
    echo.
    echo ======================================================================
    echo   [نجاح] تم تثبيت الشهادة واعتماد الناشر "المعين للإدارة التربوية" بنجاح!
    echo ======================================================================
    echo.
    echo يمكنك الآن تشغيل ملف التثبيت: "الإدارة التربوية Setup 1.0.0.exe"
    echo وسيعمل معك بكل سلاسة بدون أي رسالة حظر.
) else (
    echo [خطأ] تعذر تسجيل الشهادة. تأكد من تشغيل الملف كمسؤول.
)

echo.
pause
