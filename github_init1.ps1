# 保存为 github_init.ps1
# 右键选择"使用PowerShell运行"

Write-Host "=== GitHub仓库快速初始化工具 ===" -ForegroundColor Cyan
Write-Host ""

# 检查Git
$git = Get-Command git -ErrorAction SilentlyContinue
if (-not $git) {
    Write-Host "错误：未找到Git，请先安装Git" -ForegroundColor Red
    Write-Host "下载地址：https://git-scm.com/downloads"
    pause
    exit
}
Write-Host "✓ Git已安装" -ForegroundColor Green
Write-Host ""

# 获取远程仓库地址
$repo_url = Read-Host "请输入GitHub仓库HTTPS地址（格式：https://github.com/用户名/仓库名.git）"
if (-not $repo_url) {
    Write-Host "错误：地址不能为空" -ForegroundColor Red
    pause
    exit
}
Write-Host "✓ 地址已接收: $repo_url" -ForegroundColor Green
Write-Host ""

# 配置用户信息
try {
    git config --global user.name 2>$null
} catch {
    $git_name = Read-Host "请输入Git用户名"
    git config --global user.name $git_name
}

try {
    git config --global user.email 2>$null
} catch {
    $git_email = Read-Host "请输入Git邮箱"
    git config --global user.email $git_email
}
Write-Host "✓ 用户信息配置完成" -ForegroundColor Green
Write-Host ""

# 初始化仓库
if (Test-Path ".git") {
    Write-Host "检测到已有.git文件夹" -ForegroundColor Yellow
    $replace = Read-Host "是否更新远程地址？(y/N)"
    if ($replace -eq "y") {
        git remote remove origin
        Write-Host "✓ 已移除原有远程地址" -ForegroundColor Green
    }
} else {
    git init
    Write-Host "✓ 已初始化Git仓库" -ForegroundColor Green
}

git remote add origin $repo_url 2>$null
if ($LASTEXITCODE -ne 0) {
    git remote set-url origin $repo_url
}
Write-Host "✓ 远程仓库已设置" -ForegroundColor Green
Write-Host ""

# 创建文件并推送
Write-Host "创建文件并推送..." -ForegroundColor Cyan
"# 项目仓库`n`n创建时间: $(Get-Date)`n这是一个由快速初始化脚本创建的项目。" | Out-File README.md -Encoding UTF8
Write-Host "✓ README.md已创建" -ForegroundColor Green

git add .
git commit -m "初始化项目" --quiet
Write-Host "✓ 本地提交完成" -ForegroundColor Green
Write-Host ""

Write-Host "正在推送到远程仓库..." -ForegroundColor Yellow
Write-Host "（如提示认证，请按提示输入GitHub账号密码）" -ForegroundColor Yellow
Write-Host "=" * 40
git push -u origin main

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "注意：推送失败，可能原因：" -ForegroundColor Red
    Write-Host "1. 网络问题" -ForegroundColor Yellow
    Write-Host "2. 认证失败" -ForegroundColor Yellow
    Write-Host "3. 远程仓库非空（创建时勾选了README）" -ForegroundColor Yellow
    Write-Host ""
    $force = Read-Host "是否强制推送？（会覆盖远程仓库）(y/N)"
    if ($force -eq "y") {
        git push -u origin main --force
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✓ 强制推送成功" -ForegroundColor Green
        }
    }
} else {
    Write-Host "✓ 推送成功" -ForegroundColor Green
    Write-Host ""
    Write-Host "远程仓库: $repo_url" -ForegroundColor Cyan
    Write-Host "本地目录: $(Get-Location)" -ForegroundColor Cyan
}

Write-Host ""
Write-Host "脚本执行完成" -ForegroundColor Green
pause