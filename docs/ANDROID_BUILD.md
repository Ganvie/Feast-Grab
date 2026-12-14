# 《抓大餐》Android 构建与验收

## 环境与当前状态

仓库已包含 Capacitor Android 工程、Gradle Wrapper、竖屏声明、启动主题与图标。包名为 `com.feastgrab.app`，最低 API 26，编译及目标 API 36。运行资源来自 `dist/`，配置中没有开发服务器地址。请保留 `android/` 下的原生修改，后续直接同步即可。

本轮在 Windows 上已执行 `npx.cmd cap add android` 和 `npx.cmd cap sync android`。本机的 `gradlew.bat --version` 报告 JAVA_HOME 未设置，PATH 找不到 java。也未找到 javac、adb、sdkmanager 或默认位置的 Android SDK。因此没有编译或签名 APK/AAB，原生能力与真机性能待验证。

- 安装 Node.js 22.12+ 和 npm。此仓库实测 Node 26.15.0、npm 11.21.3。
- 安装 JDK 21，令 `JAVA_HOME` 指向 JDK 根目录并把其 bin 加入 PATH。项目的 Java 编译级别为 21，Gradle Wrapper 为 8.14.3，Android Gradle Plugin 为 8.13.0。
- 用 Android Studio SDK Manager 安装 Android SDK Platform 36、Build-Tools、Platform-Tools 和 Command-line Tools。设置 `ANDROID_HOME`，把 platform-tools 加入 PATH。也可让 Android Studio 打开 `android/` 生成本机的 local.properties。首次编译需联网下载 Gradle 和 Maven 依赖。
- 在 PowerShell 执行 `java -version`、`adb version` 和 `.\android\gradlew.bat --version` 核对实际环境。

## 从仓库根目录构建

```powershell
npm.cmd ci
npm.cmd run typecheck
npm.cmd run test
npm.cmd run android
if ($LASTEXITCODE -ne 0) { throw "Web 构建或同步失败" }
.\android\gradlew.bat -p android :app:assembleDebug
```

`npm.cmd run android` 依次执行 Vite 生产构建和 Capacitor Android 同步。同步后应看到 App、Haptics、Preferences、Status Bar 四个插件。修改 Web 代码或插件版本后先重跑该命令。

调试包位于 `android/app/build/outputs/apk/debug/app-debug.apk`。连接已开启 USB 调试的设备后执行以下命令。

```powershell
adb devices
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.feastgrab.app/.MainActivity
```

## 发行 APK 与 AAB

```powershell
npm.cmd run android
if ($LASTEXITCODE -ne 0) { throw "Web 构建或同步失败" }
.\android\gradlew.bat -p android :app:assembleRelease :app:bundleRelease
```

分别检查 `android/app/build/outputs/apk/release/` 和 `android/app/build/outputs/bundle/release/`。仓库没有配置发行签名，默认 Release 输出未签名。发布前更新 `android/app/build.gradle` 中的 versionCode 和 versionName，在 Android Studio 打开 android 工程，使用 Build → Generate Signed Bundle / APK，选择 app 模块、APK 或 Android App Bundle、发行密钥和 release 变体。将密钥库、密码和备份保存在仓库外。签名 APK 可用 adb 安装，AAB 通过发行渠道的内部测试轨道验收。若调试版与发行版签名不同，请用独立测试设备，避免卸载导致进度丢失。

## 真机验收清单

1. 记录机型、Android 版本、WebView 版本与刷新率。在 API 26 和较新全面屏设备上使用已更新的系统 WebView。断网冷启动，确认中文应用名、包子图标、竖屏、状态栏与底部手势安全区。平板和多窗口另查居中与触点映射。
2. 第一关前三个叉烧包、三个虾饺教学时停表，跳过后正常计时。第七关验证斜向烤串和镂空，末关第三波在 84 件美食中寻找脆皮烧鹅。确认移出和点回、凑齐、颠勺、撤回、满槽、超时、单次复活及星级。
3. 实体返回键应先关闭弹窗、暂停或继续游戏、从地图返回首页，首页再交给系统退出。在落盘、颠勺、正常游玩时分别切后台和锁屏，返回后等待手动继续。检查计时、音频、重复触摸及震动。
4. 在主题、设置和局内暂停面板切换美食画风，核对盘面、备菜盘、暂存槽和重启后的设置。单独切换音效和震动。摇一摇默认关闭，打开后快速左右摇动，确认与颠勺按钮共用次数。无传感器或 WebView 无数据时使用按钮。
5. 预览选关不改普通星级或图鉴。地狱模式检查底层油烟、长按约 250 ms 显色且松手不拾取、每组加 2.5 秒和 85 秒上限、不可复活、独立纪录与徽章。进程结束后重启核对已结算进度，本版不恢复局中状态。
6. 在满波及连续三局地狱模式记录帧间隔、触摸延迟、内存和发热。检查切后台、快速重开和重复颠勺后没有丢件或重复结算。桌面浏览器测试不能确定这些真机表现。
