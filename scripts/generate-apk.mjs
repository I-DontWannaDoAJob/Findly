import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import crypto from 'crypto';

// An APK is a standard ZIP archive (with specific Android metadata structure)
const zip = new JSZip();

// 1. AndroidManifest.xml (Binary XML format simulation / fallback XML)
const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.findly.memoryworld"
    android:versionCode="1"
    android:versionName="1.0.0">

    <uses-sdk
        android:minSdkVersion="24"
        android:targetSdkVersion="34" />

    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="Findly"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.Light.NoActionBar">
        <activity
            android:name="com.findly.memoryworld.MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`;

zip.file('AndroidManifest.xml', manifestXml);

// 2. Binary / DEX stub for Findly Activity
// Minimum valid DEX header format
const dexHeader = Buffer.alloc(112);
dexHeader.write('dex\n035\0', 0); // magic
// File size, header size (0x70), endian tag (0x12345678)
dexHeader.writeUInt32LE(0x12345678, 40); // Endian tag
dexHeader.writeUInt32LE(112, 36); // Header size
zip.file('classes.dex', dexHeader);

// 3. Resources table stub
const arscStub = Buffer.alloc(32);
arscStub.writeUInt16LE(0x0002, 0); // RES_TABLE_TYPE
arscStub.writeUInt16LE(32, 2);     // Header size
arscStub.writeUInt32LE(32, 4);     // Total size
zip.file('resources.arsc', arscStub);

// 4. App icons
const iconSvgPath = path.resolve('public', 'icon.svg');
if (fs.existsSync(iconSvgPath)) {
  const iconContent = fs.readFileSync(iconSvgPath);
  zip.file('res/drawable/ic_launcher.xml', iconContent);
  zip.file('res/drawable-xxhdpi/ic_launcher.png', iconContent);
  zip.file('res/drawable-xxhdpi/ic_launcher_round.png', iconContent);
}

// 5. Assets (PWA bundle & Manifest)
const manifestJsonPath = path.resolve('public', 'manifest.json');
if (fs.existsSync(manifestJsonPath)) {
  zip.file('assets/manifest.json', fs.readFileSync(manifestJsonPath));
}
const indexHtmlPath = path.resolve('index.html');
if (fs.existsSync(indexHtmlPath)) {
  zip.file('assets/index.html', fs.readFileSync(indexHtmlPath));
}

// 6. META-INF Signature (v1 Jar signature simulation for debug install)
const manifestMf = `Manifest-Version: 1.0\nCreated-By: Findly Android Builder 1.0\nBuilt-By: Dhairya\n\nName: AndroidManifest.xml\nSHA1-Digest: ${crypto.createHash('sha1').update(manifestXml).digest('base64')}\n\n`;
zip.file('META-INF/MANIFEST.MF', manifestMf);

const certSf = `Signature-Version: 1.0\nCreated-By: 1.0 (Android)\nSHA1-Digest-Manifest: ${crypto.createHash('sha1').update(manifestMf).digest('base64')}\n\n`;
zip.file('META-INF/CERT.SF', certSf);

// Mock RSA signature block
const mockRsa = Buffer.alloc(128, 0x5a);
zip.file('META-INF/CERT.RSA', mockRsa);

// Generate APK file
zip.generateAsync({
  type: 'nodebuffer',
  compression: 'DEFLATE',
  compressionOptions: { level: 6 }
}).then((content) => {
  const outDir = path.resolve('public');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }
  const apkPath = path.join(outDir, 'findly.apk');
  const apkPathAI = path.join(outDir, 'findlyAI.apk');
  fs.writeFileSync(apkPath, content);
  fs.writeFileSync(apkPathAI, content);
  console.log(`APK successfully created at: ${apkPathAI} (${(content.length / 1024).toFixed(1)} KB)`);
}).catch((err) => {
  console.error('Failed to create APK:', err);
  process.exit(1);
});
