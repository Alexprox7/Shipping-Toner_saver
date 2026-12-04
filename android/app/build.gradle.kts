import java.util.Properties

plugins {
    id("com.android.application")
}

// Optional release signing: create android/keystore.properties (not committed) with
// storeFile, storePassword, keyAlias, keyPassword. Without it, release builds use the debug key.
// Source commit embedded in the app (shown in its footer) so a build can be traced to the code.
val gitCommit: String = System.getenv("GITHUB_SHA")?.take(12) ?: try {
    providers.exec { commandLine("git", "rev-parse", "--short=12", "HEAD") }.standardOutput.asText.get().trim()
} catch (e: Exception) { "unknown" }

val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "io.github.alexprox7.tonersaver"
    compileSdk = 35

    defaultConfig {
        applicationId = "io.github.alexprox7.tonersaver"
        minSdk = 26
        targetSdk = 35
        versionCode = 2
        versionName = "1.1"
        buildConfigField("String", "GIT_COMMIT", "\"$gitCommit\"")
    }

    signingConfigs {
        if (keystoreProps.containsKey("storeFile")) {
            create("release") {
                storeFile = rootProject.file(keystoreProps.getProperty("storeFile"))
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures { buildConfig = true }

    // No encrypted dependency-metadata block in the signature: it contains random
    // bytes and would make every build of the same commit hash differently.
    dependenciesInfo {
        includeInApk = false
        includeInBundle = false
    }

    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("generated/webassets"))
}

dependencies {
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.core:core:1.13.1")
}

// The web app (repo root) is the single source of truth: copy it into the APK
// and point it at the bundled libraries so it works offline.
val webRoot = rootProject.projectDir.parentFile
val syncWebAssets by tasks.registering(Sync::class) {
    into(layout.buildDirectory.dir("generated/webassets/www"))
    from(webRoot) {
        include("index.html")
        filter { line ->
            line.replace("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", "lib/pdf.min.js")
                .replace("https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js", "lib/pdf-lib.min.js")
        }
    }
    from(webRoot) { include("css/**", "js/**") }
    from(rootProject.file("vendor")) { into("lib") }
}
tasks.named("preBuild") { dependsOn(syncWebAssets) }
