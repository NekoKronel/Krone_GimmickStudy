@echo off
chcp 65001 >nul
rem VRChat Gimmick Encyclopedia を起動する（ダブルクリックで実行可）
rem .node フォルダにポータブル版 Node.js があればそれを使い、無ければシステムの Node.js を使う
setlocal
cd /d "%~dp0"
for /d %%D in (".node\node-*-win-x64") do set "PATH=%~dp0%%D;%PATH%"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js が見つかりません。https://nodejs.org/ から LTS 版をインストールしてください。
  pause
  exit /b 1
)
if not exist node_modules (
  echo 初回セットアップ中（npm install）...
  call npm install --no-fund --no-audit || (pause & exit /b 1)
)
echo ブラウザで http://localhost:5173 を開いてください（終了は Ctrl+C）
call npm run dev -- --open
