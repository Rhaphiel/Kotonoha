# Kotonoha 言の葉 v0.1
直接打开 index.html，或将它上传到 GitHub Pages。无需依赖或服务器。

功能：双主题、30 个示例词、词库增删改查、JSON/CSV 导入、备份恢复、间隔复习、自评统计、拼写和听写。等级为教学示例，并非官方 JLPT 词表。语音依赖设备日语 TTS，离线可用性取决于设备。数据使用 localStorage，仅保存在当前浏览器和站点。备份恢复入口为词库的导入按钮。拼写检查接受原词或假名，自评按钮决定复习时间。

CSV UTF-8 表头：word,kana,meaning,type,example,level

Android 后续：安装 Node.js 和 Android Studio，在项目目录运行 npm init -y、npm install @capacitor/core @capacitor/cli @capacitor/android；将 index.html 放入 www/，运行 npx cap init Kotonoha com.kotonoha.app --web-dir=www、npx cap add android、npx cap sync、npx cap open android。尚未编译 APK。

## Android v0.2 preview
Upload the contents of this directory (including .github) to a GitHub repository. Open Actions > Build Android APK > Run workflow. Download the artifact and extract app-debug.apk. Build is not verified in this environment. The home lookup searches the existing local sample vocabulary only; full dictionary, FSRS and distractor generation are not yet integrated. Debug signing is not suitable for stable distribution across builds.
