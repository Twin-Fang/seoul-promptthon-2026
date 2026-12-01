import java.util.Properties

plugins {
    id("com.android.application")
    id("kotlin-android")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

val signingPropertiesFile = rootProject.file(
    providers.environmentVariable("SHOTIGRAPHY_SIGNING_PROPERTIES").orElse("key.properties").get(),
)
val releaseSigning = signingPropertiesFile.takeIf { it.isFile }?.let { config ->
    Properties().apply { config.inputStream().use { load(it) } }
}

android {
    namespace = "kr.twinfang.shotigraphy"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = JavaVersion.VERSION_17.toString()
    }

    defaultConfig {
        applicationId = "kr.twinfang.shotigraphy"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    // 스토어 업로드용 서명은 개발용 디버그 서명과 분리한다.
    releaseSigning?.let { properties ->
        fun required(name: String): String = requireNotNull(
            properties.getProperty(name)?.takeIf { it.isNotBlank() },
        ) { "Android release signing property is missing: $name" }

        val uploadSigning = signingConfigs.create("upload") {
            storeFile = requireNotNull(signingPropertiesFile.parentFile).resolve(required("storeFile"))
            storePassword = required("storePassword")
            keyAlias = required("keyAlias")
            keyPassword = required("keyPassword")
        }
        buildTypes.getByName("release").signingConfig = uploadSigning
    }
}

flutter {
    source = "../.."
}
