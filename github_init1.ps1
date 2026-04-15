# 保存为 github_init_fixed.ps1
# 右键选择"使用PowerShell运行"

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "     GitHub仓库一键初始化工具 (增强版)    " -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

# 1. 检查Git安装
Write-Host "[1/4] 检查Git安装..." -ForegroundColor Yellow
try {
    $gitVersion = git --version
    Write-Host "✅ Git已安装: $gitVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ 错误：未找到Git，请先安装Git" -ForegroundColor Red
    Write-Host "下载地址：https://git-scm.com/downloads" -ForegroundColor Yellow
    pause
    exit
}
Write-Host ""

# 2. 获取远程仓库地址
Write-Host "[2/4] 输入远程仓库信息" -ForegroundColor Yellow
Write-Host "请按照以下格式输入：" -ForegroundColor Gray
Write-Host "示例：zhangbinhu/MidSchoolLearningSys" -ForegroundColor Gray
Write-Host ""

# 自动获取用户名和仓库名
$inputStr = Read-Host "请输入 [用户名/仓库名] 或 [完整HTTPS地址]"

# 解析输入
if ($inputStr -match "^(https?://)?github\.com/") {
    # 如果输入的是完整URL
    $repo_url = $inputStr
    if (-not $repo_url.EndsWith(".git")) {
        $repo_url = "$repo_url.git"
    }
} elseif ($inputStr -match "^([^/]+)/([^/]+)$") {
    # 如果输入的是 用户名/仓库名
    $username = $matches[1]
    $repo_name = $matches[2]
    $repo_url = "https://github.com/$username/$repo_name.git"
} else {
    Write-Host "❌ 格式错误！请输入 用户名/仓库名 或 完整HTTPS地址" -ForegroundColor Red
    pause
    exit
}

Write-Host "✅ 远程仓库地址: $repo_url" -ForegroundColor Green
Write-Host ""

# 3. 自动配置
Write-Host "[3/4] 自动配置Git仓库..." -ForegroundColor Yellow

# 3.1 检查并初始化本地仓库
if (Test-Path ".git") {
    Write-Host "📁 检测到已有.git文件夹，复用现有仓库" -ForegroundColor Yellow
} else {
    git init
    Write-Host "✅ 已初始化本地Git仓库" -ForegroundColor Green
}

# 3.2 设置远程地址（强制覆盖）
git remote remove origin 2>$null
git remote add origin $repo_url
Write-Host "✅ 已设置远程仓库地址" -ForegroundColor Green

# 3.3 创建/更新README文件
$repoName = if ($repo_url -match "/([^/]+)\.git$") { $matches[1] } else { "项目" }
$readmeContent = @"
# $repoName

## 项目描述
这是一个自动初始化的GitHub项目。

## 基本信息
- 创建时间: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
- 仓库地址: $repo_url
- 本地路径: $(Get-Location)

## 使用说明
1. 克隆此仓库: `git clone $repo_url`
2. 添加你的项目文件
3. 提交更改: `git add . && git commit -m "更新说明"`
4. 推送到远程: `git push`

## 文件结构
\`\`\`
$(Get-Location)/
├── README.md
└── ...
\`\`\`
"@

$readmeContent | Out-File -FilePath "README.md" -Encoding UTF8
Write-Host "✅ 已创建/更新README.md文件" -ForegroundColor Green
Write-Host ""

# 4. 一键推送（使用强制推送）
Write-Host "[4/4] 一键推送到GitHub..." -ForegroundColor Yellow
Write-Host "将使用强制推送覆盖远程仓库..." -ForegroundColor Yellow
Write-Host "（适用于：1. 首次推送 2. 远程仓库已有初始文件）" -ForegroundColor Yellow
Write-Host "="*50 -ForegroundColor Gray
Write-Host ""

# 添加所有文件
git add .

# 提交更改
$commitMessage = "初始化: 自动创建项目结构 - $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
git commit -m $commitMessage --quiet
if ($LASTEXITCODE -ne 0) {
    # 如果提交失败（可能没有更改），添加默认提交
    git add README.md
    git commit -m "更新README文档" --quiet
}
Write-Host "✅ 本地提交完成" -ForegroundColor Green
Write-Host ""

# 强制推送到远程
Write-Host "执行: git push -u origin main --force" -ForegroundColor Cyan
Write-Host "正在强制推送..." -ForegroundColor Yellow
$progressPreference = 'SilentlyContinue'
git push -u origin main --force 2>&1 | ForEach-Object {
    if ($_ -match "Writing objects:|Compressing objects:|Enumerating objects:") {
        Write-Host "➤ $_" -ForegroundColor Gray
    } elseif ($_ -match "To http") {
        Write-Host "➤ $_" -ForegroundColor Gray
    } elseif ($_ -match "forced update") {
        Write-Host "✅ $_" -ForegroundColor Green
    } else {
        Write-Host $_ -ForegroundColor White
    }
}

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "🎉 恭喜！项目已成功推送到GitHub！" -ForegroundColor Green
    Write-Host "="*50 -ForegroundColor Cyan
    Write-Host "🔗 仓库地址: $repo_url" -ForegroundColor Cyan
    Write-Host "📁 本地路径: $(Get-Location)" -ForegroundColor Cyan
    Write-Host "📄 README: $(Join-Path (Get-Location) "README.md")" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "接下来您可以：" -ForegroundColor Yellow
    Write-Host "1. 在浏览器中访问: $repo_url" -ForegroundColor Gray
    Write-Host "2. 添加更多项目文件到此文件夹" -ForegroundColor Gray
    Write-Host "3. 使用以下命令提交新更改：" -ForegroundColor Gray
    Write-Host "   git add ." -ForegroundColor White
    Write-Host "   git commit -m '更新说明'" -ForegroundColor White
    Write-Host "   git push" -ForegroundColor White
} else {
    Write-Host ""
    Write-Host "⚠️ 推送过程中出现错误" -ForegroundColor Red
    Write-Host "尝试备用方案..." -ForegroundColor Yellow
    
    # 尝试使用SSH方式
    if ($repo_url -match "https://github.com/([^/]+)/([^/]+)\.git") {
        $ssh_url = "git@github.com:$($matches[1])/$($matches[2]).git"
        Write-Host "尝试SSH地址: $ssh_url" -ForegroundColor Yellow
        git remote set-url origin $ssh_url
        git push -u origin main --force
    }
}
Write-Host ""
Write-Host "✨ 脚本执行完成 ✨" -ForegroundColor Cyan
Write-Host "窗口将在10秒后自动关闭..." -ForegroundColor Gray
timeout /t 10