# Kotonoha 言の葉 v0.1

打开 `www/index.html` 即可使用 Web 版。顶部可切换搜索、翻译、收藏和背词，右上角可切换明暗主题或进入个人资料。翻译支持本地词条的日中互查，内置 30 个教学示例词。日语发音使用设备语音合成。

词库支持增删改、等级筛选和 JSON／CSV 导入。设置可导出完整备份，随后用导入入口恢复。学习记录、收藏、翻译记录和个人资料存于当前浏览器或 App 内。本地 CSV 使用 UTF-8，表头为 `word,kana,meaning,type,example,level`。

## Android 调试构建

使用 Node.js 22、JDK 21 和 Android SDK API 35。在项目目录运行：

```sh
npm install
npx cap add android
npm run android:sync
```

`cap add` 仅在首次创建原生目录时运行。同步命令复制 Web 资源，并将 `package.json` 的版本同步到 Android `versionName`。应用 ID 见 `capacitor.config.json`。

可用 `npx cap open android` 打开 Android Studio，或在 `android/` 下执行 `./gradlew assembleDebug`，Windows 使用 `./gradlew.bat assembleDebug`。仓库中的 GitHub Actions 工作流使用相同的同步命令，配置为上传调试 APK。调试版用于开发验证。
