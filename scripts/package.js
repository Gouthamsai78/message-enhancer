const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function createPackage() {
  console.log('🚀 Starting Prompt Enhancer packaging process...');

  const distDir = path.join(__dirname, '..', 'dist');
  const packageDir = path.join(__dirname, '..', 'package');

  try {
    // Ensure dist directory exists
    if (!fs.existsSync(distDir)) {
      console.log('❌ Dist directory not found. Please run "npm run build" first.');
      process.exit(1);
    }

    // Create package directory
    if (!fs.existsSync(packageDir)) {
      fs.mkdirSync(packageDir, { recursive: true });
    }

    // Copy all files from dist to package
    console.log('📦 Copying files to package directory...');
    copyDirectory(distDir, packageDir);

    // Create ZIP file
    const zipFileName = `prompt-enhancer-v1.0.0.zip`;
    const zipPath = path.join(__dirname, '..', zipFileName);

    console.log('📦 Creating ZIP file...');
    createZip(packageDir, zipPath);

    console.log('✅ Packaging completed successfully!');
    console.log(`📁 Package created: ${packageDir}`);
    console.log(`📦 ZIP file created: ${zipPath}`);

    // Display file sizes
    const stats = fs.statSync(zipPath);
    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`📊 Package size: ${sizeMB} MB`);

    // Clean up package directory
    console.log('🧹 Cleaning up temporary files...');
    fs.rmSync(packageDir, { recursive: true, force: true });

    console.log('\n🎉 Ready for Chrome Web Store submission!');
    console.log('📋 Next steps:');
    console.log('1. Upload the ZIP file to Chrome Web Store Developer Dashboard');
    console.log('2. Fill out the store listing information');
    console.log('3. Submit for review');

  } catch (error) {
    console.error('❌ Packaging failed:', error.message);
    process.exit(1);
  }
}

function copyDirectory(source, destination) {
  const entries = fs.readdirSync(source, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(source, entry.name);
    const destPath = path.join(destination, entry.name);

    if (entry.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true });
      copyDirectory(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function createZip(sourceDir, outputPath) {
  try {
    // Use 7zip if available, otherwise use built-in zip
    try {
      execSync(`7z a "${outputPath}" "${sourceDir}\\*"`, { stdio: 'inherit' });
    } catch (e) {
      // Fallback to PowerShell Compress-Archive
      execSync(`powershell "Compress-Archive -Path '${sourceDir}\\*' -DestinationPath '${outputPath}' -Force"`, { stdio: 'inherit' });
    }
  } catch (error) {
    console.warn('⚠️  Could not create ZIP file automatically. Please manually ZIP the "dist" folder.');
    console.log(`Source: ${sourceDir}`);
    console.log(`Output: ${outputPath}`);
  }
}

// Run the packaging process
createPackage();