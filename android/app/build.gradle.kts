import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "com.jrrahman.passtocsv"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.jrrahman.passtocsv"
        minSdk = 29
        targetSdk = 36
        versionCode = 50
        versionName = "2.0.32"
    }

    // English-only UI: drop library translations.
    androidResources {
        localeFilters += listOf("en")
    }

    signingConfigs {
        create("release") {
            if (keystoreProps.isNotEmpty()) {
                storeFile = file(keystoreProps.getProperty("storeFile"))
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
                enableV1Signing = false
                enableV2Signing = true
                enableV3Signing = true
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            isDebuggable = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            if (keystoreProps.isNotEmpty()) signingConfig = signingConfigs.getByName("release")
        }
    }

    packaging {
        resources {
            excludes += listOf("kotlin/**", "META-INF/*.version", "META-INF/*.kotlin_module", "META-INF/**/*.properties", "DebugProbesKt.bin", "kotlin-tooling-metadata.json")
        }
    }

    // Dependency metadata is for Play only; keep it out of sideloaded APKs.
    dependenciesInfo {
        includeInApk = false
        includeInBundle = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    testOptions { unitTests.isReturnDefaultValues = true }
}

dependencies {
    implementation("androidx.activity:activity:1.13.0")
    implementation("androidx.webkit:webkit:1.18.0")
    // Play app-update pulls androidx.fragment 1.0.0 transitively; pin a current fragment so the bundle ships it.
    implementation("androidx.fragment:fragment:1.9.1")
    implementation("com.google.android.play:app-update:2.1.0")
    // Rate (2.0.27): Play In-App Review; MainActivity falls back to the Play listing.
    implementation("com.google.android.play:review:2.0.2")
    // Age group where the law asks for it (AgeCheck.kt): Play Age Signals.
    implementation("com.google.android.play:age-signals:0.0.6")
}

// AgeCheckTest.kt is plain Kotlin with a main(), run on the unit-test classpath: no test library needed.
androidComponents {
    onVariants(selector().withName("debug")) {
        tasks.register<JavaExec>("ageCheckTest") {
            group = "verification"
            description = "Runs the age check tests against Google's FakeAgeSignalsManager."
            val unitTests = tasks.named<Test>("testDebugUnitTest")
            classpath = files(unitTests.map { it.testClassesDirs }, unitTests.map { it.classpath })
            mainClass = "com.jrrahman.passtocsv.AgeCheckTestKt"
        }
    }
}
