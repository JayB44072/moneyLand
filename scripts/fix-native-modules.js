const fs = require('fs');
const path = require('path');

const callDetectionDir = path.join(
  __dirname, '..', 'node_modules', 'react-native-call-detection', 'android'
);

// 1. Patch build.gradle — supprime jcenter(), ajoute namespace
const gradleContent = `apply plugin: 'com.android.library'

def safeExtGet(prop, fallback) {
    rootProject.ext.has(prop) ? rootProject.ext.get(prop) : fallback
}

android {
    compileSdkVersion safeExtGet('compileSdkVersion', 36)
    namespace "com.pritesh.calldetection"

    defaultConfig {
        minSdkVersion safeExtGet('minSdkVersion', 24)
        targetSdkVersion safeExtGet('targetSdkVersion', 36)
        versionCode 1
        versionName "1.0"
    }
}

repositories {
    mavenCentral()
    google()
    maven { url './libs' }
}

dependencies {
    api fileTree(dir: 'libs', include: ['*.jar'])
    api 'androidx.appcompat:appcompat:1.6.1'
    api 'com.facebook.react:react-native:+'
}
`;

const gradlePath = path.join(callDetectionDir, 'build.gradle');
if (fs.existsSync(gradlePath)) {
  fs.writeFileSync(gradlePath, gradleContent, 'utf8');
  console.log('✅ react-native-call-detection/android/build.gradle patched');
} else {
  console.warn('⚠️  react-native-call-detection/android/build.gradle not found');
}

// 2. Patch AndroidManifest.xml — supprime package= (incompatible Gradle 9+)
const manifestPath = path.join(callDetectionDir, 'src', 'main', 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let content = fs.readFileSync(manifestPath, 'utf8');
  // Supprime l'attribut package= du tag manifest
  const patched = content.replace(/\s+package="[^"]*"/, '');
  if (patched !== content) {
    fs.writeFileSync(manifestPath, patched, 'utf8');
    console.log('✅ react-native-call-detection AndroidManifest.xml patched (package= supprimé)');
  } else {
    console.log('ℹ️  AndroidManifest.xml déjà correct');
  }
} else {
  console.warn('⚠️  react-native-call-detection AndroidManifest.xml not found');
}
