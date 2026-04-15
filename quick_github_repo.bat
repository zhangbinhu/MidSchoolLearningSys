@echo off
chcp 65001 >nul
title GitHub快速初始化工具
echo ========================================
echo      GitHub本地仓库一键初始化工具
echo ========================================
echo.

REM 第一步：检查Git安装
echo [1/5] 检查Git安装...
where git >nul 2>&1
if errorlevel 1 (
    echo 错误：未找到Git，请先安装Git
    echo 下载地址：https://git-scm.com/downloads
    pause
    exit /b 1
)
echo ✓ Git已安装
echo.

REM 第二步：获取远程仓库地址
echo [2/5] 获取远程仓库地址
echo 请先手动在GitHub创建仓库，然后复制HTTPS地址
echo 地址格式：https://github.com/用户名/仓库名.git
echo.
set /p "repo_url=请输入仓库HTTPS地址: "
if "%repo_url%"=="" (
    echo 错误：地址不能为空
    pause
    exit /b 1
)
echo ✓ 地址已接收: %repo_url%
echo.

REM 第三步：配置用户信息
echo [3/5] 配置Git用户信息
git config --global user.name >nul 2>&1
if errorlevel 1 (
    set /p "git_name=请输入Git用户名: "
    git config --global user.name "%git_name%"
)

git config --global user.email >nul 2>&1
if errorlevel 1 (
    set /p "git_email=请输入Git邮箱: "
    git config --global user.email "%git_email%"
)
echo ✓ 用户信息配置完成
echo.

REM 第四步：初始化仓库
echo [4/5] 初始化本地仓库
if exist ".git" (
    echo 检测到已有.git文件夹
    set /p "replace_remote=是否更新远程地址？(y/N): "
    if /i "%replace_remote%"=="y" (
        git remote remove origin
        echo ✓ 已移除原有远程地址
    )
) else (
    git init
    echo ✓ 已初始化Git仓库
)

REM 添加远程仓库
git remote add origin "%repo_url%" 2>nul
if errorlevel 1 (
    git remote set-url origin "%repo_url%"
)
echo ✓ 远程仓库已设置: %repo_url%
echo.

REM 第五步：创建文件并推送
echo [5/5] 创建文件并推送
(
echo # 项目仓库
echo.
echo 创建时间: %date% %time%
echo 这是一个由快速初始化脚本创建的项目。
) > README.md
echo ✓ README.md已创建

git add .
git commit -m "初始化项目" --quiet
echo ✓ 本地提交完成

echo 正在推送到远程仓库...
echo （如提示认证，请按提示输入GitHub账号密码）
echo ========================================
git push -u origin main

if errorlevel 1 (
    echo.
    echo 注意：推送失败，可能原因：
    echo 1. 网络问题
    echo 2. 认证失败
    echo 3. 远程仓库非空（创建时勾选了README）
    echo.
    set /p "force_push=是否强制推送？（会覆盖远程仓库）(y/N): "
    if /i "%force_push%"=="y" (
        git push -u origin main --force
        if errorlevel 0 (
            echo ✓ 强制推送成功
        )
    )
) else (
    echo ✓ 推送成功
    echo.
    echo 远程仓库: %repo_url%
    echo 本地目录: %cd%
)

echo.
echo 脚本执行完成
pause