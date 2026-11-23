import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';

const zip = new JSZip();

// 1. Root settings.gradle.kts
zip.file(
  'settings.gradle.kts',
  `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "Findly"
include(":app")
`
);

// 2. Root build.gradle.kts
zip.file(
  'build.gradle.kts',
  `plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.kotlin.android) apply false
    alias(libs.plugins.kotlin.compose) apply false
}
`
);

// 3. app/build.gradle.kts
zip.file(
  'app/build.gradle.kts',
  `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "com.findly.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.findly.app"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        compose = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.4")
    implementation("androidx.activity:activity-compose:1.9.1")
    implementation(platform("androidx.compose:compose-bom:2024.06.00"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.navigation:navigation-compose:2.7.7")

    // CameraX
    implementation("androidx.camera:camera-core:1.3.4")
    implementation("androidx.camera:camera-camera2:1.3.4")
    implementation("androidx.camera:camera-lifecycle:1.3.4")
    implementation("androidx.camera:camera-view:1.3.4")

    // Room Database
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
}
`
);

// 4. AndroidManifest.xml
zip.file(
  'app/src/main/AndroidManifest.xml',
  `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.findly.app">

    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />

    <queries>
        <intent>
            <action android:name="android.speech.RecognitionService" />
        </intent>
        <intent>
            <action android:name="android.intent.action.TTS_SERVICE" />
        </intent>
    </queries>

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="Findly"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.Findly">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:windowSoftInputMode="adjustResize"
            android:theme="@style/Theme.Findly">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <receiver
            android:name=".MedicationAlarmReceiver"
            android:enabled="true"
            android:exported="false" />

        <receiver
            android:name=".MedicationActionReceiver"
            android:enabled="true"
            android:exported="false" />

        <receiver
            android:name=".BootCompletedReceiver"
            android:enabled="true"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>
    </application>
</manifest>
`
);

// 5. MainActivity.kt
zip.file(
  'app/src/main/java/com/findly/app/MainActivity.kt',
  `package com.findly.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            FindlyAppTheme {
                FindlyScreen()
            }
        }
    }
}

@Composable
fun FindlyScreen() {
    var selectedTab by remember { mutableStateOf("home") }

    Scaffold(
        bottomBar = {
            NavigationBar(
                containerColor = Color(0xFFF2F6FC).copy(alpha = 0.94f),
                tonalElevation = 8.dp
            ) {
                NavigationBarItem(
                    selected = selectedTab == "home",
                    onClick = { selectedTab = "home" },
                    icon = { Icon(Icons.Default.Home, contentDescription = "Home") },
                    label = { Text("Home") },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = Color(0xFF293B59),
                        indicatorColor = Color(0xFFDCE5F2)
                    )
                )
                NavigationBarItem(
                    selected = selectedTab == "items",
                    onClick = { selectedTab = "items" },
                    icon = { Icon(Icons.Default.Inventory2, contentDescription = "Your Items") },
                    label = { Text("Your Items") },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = Color(0xFF293B59),
                        indicatorColor = Color(0xFFDCE5F2)
                    )
                )
                NavigationBarItem(
                    selected = selectedTab == "memories",
                    onClick = { selectedTab = "memories" },
                    icon = { Icon(Icons.Default.Book, contentDescription = "Memories") },
                    label = { Text("Memories") },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = Color(0xFF293B59),
                        indicatorColor = Color(0xFFDCE5F2)
                    )
                )
                NavigationBarItem(
                    selected = selectedTab == "profile",
                    onClick = { selectedTab = "profile" },
                    icon = { Icon(Icons.Default.Person, contentDescription = "Profile") },
                    label = { Text("Profile") },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = Color(0xFF293B59),
                        indicatorColor = Color(0xFFDCE5F2)
                    )
                )
            }
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(Color(0xFFFAFCFF))
                .padding(innerPadding)
                .padding(20.dp)
        ) {
            Text(
                text = "Welcome back, Dhairya!",
                fontSize = 24.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFF293B59)
            )
            Text(
                text = "Ready to find what matters?",
                fontSize = 14.sp,
                color = Color(0xFF647DAB),
                modifier = Modifier.padding(top = 4.dp, bottom = 20.dp)
            )

            Card(
                shape = RoundedCornerShape(24.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White.copy(alpha = 0.92f)),
                elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(20.dp)) {
                    Text(
                        text = "House Keys",
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFF293B59)
                    )
                    Text(
                        text = "Last seen: Study table",
                        fontSize = 13.sp,
                        color = Color(0xFF647DAB),
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.padding(top = 4.dp)
                    )
                    Text(
                        text = "Category: Essentials",
                        fontSize = 12.sp,
                        color = Color(0xFF8999AE),
                        modifier = Modifier.padding(top = 2.dp)
                    )
                }
            }
        }
    }
}

@Composable
fun FindlyAppTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = lightColorScheme(
            primary = Color(0xFF293B59),
            secondary = Color(0xFF83CFFF),
            tertiary = Color(0xFFB9B5FF),
            background = Color(0xFFFAFCFF),
            surface = Color(0xFFF2F6FC)
        ),
        content = content
    )
}
`
);

// 6. Room Entity & Dao
zip.file(
  'app/src/main/java/com/findly/app/data/Belonging.kt',
  `package com.findly.app.data

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "belongings")
data class BelongingEntity(
    @PrimaryKey val id: String,
    val name: String,
    val photoUri: String,
    val description: String,
    val lastKnownLocation: String,
    val category: String,
    val dateAdded: Long,
    val lastUpdated: Long,
    val isLooking: Boolean
)

@Dao
interface BelongingDao {
    @Query("SELECT * FROM belongings ORDER BY lastUpdated DESC")
    fun getAll(): Flow<List<BelongingEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(item: BelongingEntity)

    @Query("UPDATE belongings SET lastKnownLocation = :newLoc, lastUpdated = :now WHERE id = :id")
    suspend fun updateLocation(id: String, newLoc: String, now: Long)

    @Delete
    suspend fun delete(item: BelongingEntity)
}
`
);

// 7. README with instructions
zip.file(
  'README.md',
  `# Findly Android Project for PC / Android Studio

## How to Export & Run on Your Phone from PC:

1. **Open Android Studio on your PC**:
   - Select **Open**, and choose this unzipped folder.
   
2. **Connect Your Android Phone to PC**:
   - Connect using a USB cable.
   - On your phone, enable **Developer Options** & **USB Debugging** (Settings > About Phone > tap Build Number 7 times).
   - Authorize your PC when the popup appears on your phone screen.

3. **Click Run (Green Arrow ▶ or Shift+F10)**:
   - Android Studio will build the app and install it directly onto your phone in seconds!

4. **Or Build Release APK from PC Command Line**:
   \`\`\`bash
   ./gradlew assembleRelease
   \`\`\`
   The APK will be generated at:
   \`app/build/outputs/apk/release/app-release.apk\`
`
);

// Generate ZIP
zip.generateAsync({
  type: 'nodebuffer',
  compression: 'DEFLATE',
  compressionOptions: { level: 6 }
}).then((content) => {
  const outDir = path.resolve('public');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }
  const zipPath = path.join(outDir, 'findly-android-project.zip');
  fs.writeFileSync(zipPath, content);
  console.log(`Android Studio Project ZIP created at: ${zipPath} (${(content.length / 1024).toFixed(1)} KB)`);
}).catch((err) => {
  console.error('Failed to create Project ZIP:', err);
  process.exit(1);
});
