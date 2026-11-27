@echo off
chcp 65001 >nul
echo Bu bilgisayardaki etkin ses cikislari (evoX ayarina adin bir kismini yaz):
echo.
"%~dp0bin\ses-cihazi.exe" list
echo.
pause
