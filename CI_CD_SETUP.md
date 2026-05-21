# CI/CD Setup with GitHub Actions

This project is configured with GitHub Actions to automatically build both Android and iOS native apps.

## Workflows

### 1. Android Build (`build-android.yml`)
- **Trigger**: Push to `main` or `develop` branches, PRs, or manual dispatch
- **Runner**: Ubuntu latest
- **Output**: Android APK (debug build)
- **Steps**:
  1. Checks out code
  2. Sets up Node.js 18
  3. Sets up Java 21
  4. Accepts Android SDK licenses
  5. Installs npm dependencies
  6. Builds web app with Vite
  7. Syncs Capacitor to Android
  8. Builds APK with Gradle
  9. Uploads APK as artifact
  10. Creates release on main branch

### 2. iOS Build (`build-ios.yml`)
- **Trigger**: Push to `main` or `develop` branches, PRs, or manual dispatch
- **Runner**: macOS latest
- **Output**: iOS IPA (release build)
- **Steps**:
  1. Checks out code
  2. Sets up Node.js 18
  3. Sets up Xcode
  4. Installs CocoaPods
  5. Installs npm dependencies
  6. Builds web app with Vite
  7. Syncs Capacitor to iOS
  8. Installs CocoaPods dependencies
  9. Builds iOS archive
  10. Exports IPA with release configuration
  11. Uploads IPA as artifact
  12. Creates release on main branch

## How to Use

### Automatic Builds
Builds run automatically when you:
- Push to `main` or `develop` branch
- Create a pull request to `main` or `develop`
- Manually trigger via GitHub Actions UI (Actions → Workflow → Run workflow)

### Manual Trigger
1. Go to your repository on GitHub
2. Click the "Actions" tab
3. Select either "Build Android APK" or "Build iOS IPA"
4. Click "Run workflow"

### Download Artifacts
**After each successful build:**

1. Go to "Actions" tab on GitHub
2. Click on the workflow run
3. Scroll down to "Artifacts"
4. Download `android-apk` or `ios-ipa` as needed

**Or via Releases:**
- Releases are created automatically on pushes to `main`
- Navigate to "Releases" in your repo
- Download APK or IPA from the release assets

## Configuration

### Android Build Configuration
- **Java Version**: 21
- **Build Type**: Debug APK
- **Gradle**: Wrapper (auto-downloads correct version)

### iOS Build Configuration
- **Xcode Version**: Latest available on macOS
- **Build Method**: Development (automatic code signing)
- **Export Method**: `development` (suitable for testing and Ad Hoc distribution)
- **File**: `ios/App/exportOptions.plist`

### Environment Setup
The workflows automatically:
- Accept all Android SDK licenses
- Install CocoaPods for iOS dependencies
- Cache npm dependencies for faster builds
- Use the correct Node.js and Java versions

## Customization

### Change Build Triggers
Edit the `on:` section in either workflow file:
```yaml
on:
  push:
    branches:
      - main
      - develop
  pull_request:
  workflow_dispatch:
```

### Build Release APK/IPA Instead
To build release versions:

**For Android**, add to `build-android.yml`:
```bash
./gradlew assembleRelease
```

**For iOS**, modify `exportOptions.plist` method to `app-store` or `ad-hoc`

### Customize Release Creation
Modify the "Create Release" step to change tag naming, release notes, etc.

### Code Signing for iOS (Production)
For App Store builds, add provisioning profiles and signing certificates:
1. Add certificate/profile files to repo (with `.gitignore` entries)
2. Update `exportOptions.plist` with signing details
3. Use GitHub Secrets for sensitive data

## Troubleshooting

### Build Fails - Android
- Check Java version matches `build.gradle`
- Verify `local.properties` points to correct Android SDK
- Ensure all npm dependencies are installed

### Build Fails - iOS
- Verify Xcode is available on runner (use `actions/setup-xcode-versions`)
- Check `podfile.lock` is committed to repo
- Ensure `exportOptions.plist` is properly configured
- Check CocoaPods dependencies are compatible

### Artifact Download Issues
- Artifacts are kept for 30 days by default (configurable)
- Check "Actions" → workflow run for download links
- Verify workflow completed successfully (green checkmark)

## Next Steps

1. **Push code to GitHub** to trigger first builds
2. **Monitor workflow runs** in Actions tab
3. **Download and test** the generated APK/IPA
4. **Set up code signing** if deploying to app stores
5. **Create develop branch** if following git flow

## Local Testing

You can test builds locally:

### Android
```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

### iOS
```bash
npm run build
npx cap sync ios
cd ios/App && pod install
xcodebuild -workspace App.xcworkspace -scheme App -configuration Release archive -archivePath build/App.xcarchive
```

## Additional Resources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Android Gradle Build Documentation](https://developer.android.com/build)
- [Xcode Build Documentation](https://developer.apple.com/documentation/xcode)
- [Capacitor Deploy Documentation](https://capacitorjs.com/docs/guides/deploying-updates)
