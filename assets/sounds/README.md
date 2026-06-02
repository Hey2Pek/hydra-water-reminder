# Custom Notification Sounds Directory

Place your premium `water_droplet.wav` or `water_droplet.mp3` sound effect files in this folder.

## Integration Guide

### Android Standalone Builds
When compiling a standalone `.apk` or `.aab` bundle, place the clean `.wav` or `.mp3` file inside your native project resources:
`android/app/src/main/res/raw/water_droplet.wav`

### iOS Standalone Builds
Add the sound file to your iOS project resources in Xcode so it is bundled directly within the main app package.

### Expo Go Fallback
Inside the standard **Expo Go** environment, custom notifications fallback gracefully to the user's default system notification sounds to prevent JSI or asset bundle missing errors at runtime.
