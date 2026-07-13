const fs = require('fs');
const path = require('path');

// Fix react-native-call-detection: supprime jcenter() et met à jour les SDK versions
const callDetectionGradle = path.join(
  __dirname,
  '..',
  'node_modules',
  'react-native-call-detection',
  'android',
  'build.gradle'
);

const gradleContent = `apply plugin: 'com.android.library'

def safeExtGet(prop, fallback) {
    rootProject.ext.has(prop) ? rootProject.ext.get(prop) : fallback
}

android {
    compileSdkVersion safeExtGet('compileSdkVersion', 35)
    namespace "com.priteshrnandgaonkar.calldetection"

    defaultConfig {
        minSdkVersion safeExtGet('minSdkVersion', 26)
        targetSdkVersion safeExtGet('targetSdkVersion', 35)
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

if (fs.existsSync(callDetectionGradle)) {
  fs.writeFileSync(callDetectionGradle, gradleContent, 'utf8');
  console.log('✅ react-native-call-detection/android/build.gradle patched');
} else {
  console.warn('⚠️  react-native-call-detection not found, skipping patch');
}
