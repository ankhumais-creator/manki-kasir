import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val versi = (groovy.json.JsonSlurper().parse(rootProject.file("../package.json")) as Map<*, *>)["version"] as String
val (mayor, minor, tambalan) = versi.substringBefore('-').split('.').map(String::toInt)
val berkasKunci = rootProject.file("../rahasia/android.properties")
val kunci = Properties().apply { if (berkasKunci.exists()) berkasKunci.inputStream().use(::load) }

android {
    namespace = "id.manki.kasir"
    compileSdk = 36
    defaultConfig {
        applicationId = "id.manki.kasir"
        minSdk = 26
        targetSdk = 36
        versionName = versi
        versionCode = mayor * 10000 + minor * 100 + tambalan
        resValue("string", "nama_aplikasi", "Manki")
    }
    signingConfigs {
        if (berkasKunci.exists()) create("rilis") {
            storeFile = rootProject.file("../rahasia").resolve(kunci.getProperty("storeFile"))
            storePassword = kunci.getProperty("storePassword")
            keyAlias = kunci.getProperty("keyAlias")
            keyPassword = kunci.getProperty("keyPassword")
        }
    }
    buildTypes {
        debug {
            applicationIdSuffix = ".uji"
            resValue("string", "nama_aplikasi", "Manki Uji")
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("rilis")
        }
    }
    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    dependenciesInfo {
        includeInApk = false
        includeInBundle = false
    }
}

dependencies {
    implementation("androidx.webkit:webkit:1.13.0")
    // Versi yang diminta webkit (1.1.0) belum punya WindowInsetsCompat.Type.
    implementation("androidx.core:core:1.15.0")
}

if (!berkasKunci.exists()) tasks.matching { it.name == "preReleaseBuild" }.configureEach {
    doFirst { throw GradleException("Kunci tanda tangan tidak ada: isi rahasia/android.properties dulu, baru bangun rilis.") }
}
