# Kotonoha 项目指南

在 `D:\ktnh` 工作。当前接手基线为 v0.2.0。`www/index.html` 是可直接运行的 Web 入口，包含界面、样式、示例词和 JavaScript。`DESIGN.md` 记录视觉设计。Capacitor 从 `www` 同步 Web 资源，打包配置以 `package.json`、`capacitor.config.json` 和 `.github/workflows/android.yml` 为准。README 中的 v0.1 Android 初始化步骤早于现有配置。

## 本地数据

- `localStorage` 键为 `kotonoha-v1`，包含 `words`、`logs`、`goal` 和 `theme`。词条的 `id` 连接学习记录，`stage`、`due` 和 `wrong` 决定复习状态。改动数据结构、调度或存储方式时，用旧数据和旧备份验证迁移，保留词条与学习记录的关联。
- 词库 JSON/CSV 导入用于追加词条。完整 JSON 备份用于恢复词条、进度和设置，覆盖前需确认。CSV 字段为 `word,kana,meaning,type,example,level`。验证导入失败时现有数据仍可用，并用导出文件测试恢复。
- 学习队列包含到期复习和限额内的新词。当前复习时间由用户自评和固定间隔决定。修改调度或统计时，分别验证新词限额、到期判断、错词状态及跨日行为。

## 运行与验证

- Web 调试可在浏览器中打开 `www/index.html`。按改动范围验证搜索、词库编辑、导入与备份恢复、学习评分和刷新后的数据。用独立测试数据验证覆盖恢复和删除。
- Android 使用 Node.js 22、JDK 21 和 Android SDK 35，对应当前 CI 配置。先运行 `npm install`，首次生成原生目录时运行 `npx cap add android`，随后运行 `npx cap sync android`。应用 ID 为 `app.kotonoha.vocabulary`，如果已有安装或用户数据，变更前先考虑升级兼容性。
- 可用 `npx cap open android` 在 Android Studio 中调试。在 `android` 目录运行 `./gradlew assembleDebug`，Windows 用 `.\gradlew.bat assembleDebug`。预期产物为 `android/app/build/outputs/apk/debug/app-debug.apk`。当前 Actions 在每次构建时生成 `android/`，并上传 `Kotonoha-debug-apk`。如果将原生工程纳入版本管理，同步更新 CI 的生成步骤。
- 当前项目没有随附自动化测试。记录实际执行的 Web 检查和构建结果。Android 改动还需按范围在模拟器或真机验证安装启动、日语发音、文件导入导出及学习数据重启保留。
