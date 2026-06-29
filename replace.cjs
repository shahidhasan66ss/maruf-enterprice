const fs = require('fs');
const path = require('path');

function replaceInFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    let original = content;
    // Replace 'adiba' with 'adiba' (case sensitive)
    content = content.replace(/adiba/g, 'adiba');
    content = content.replace(/Adiba/g, 'Adiba');
    content = content.replace(/ADIBA/g, 'ADIBA');

    if (original !== content) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Updated: ${filePath}`);
    }
}

function walkDir(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        if (file === 'node_modules' || file === '.git' || file === 'dist' || file.endsWith('.zip') || file.endsWith('.jpg')) {
            continue;
        }
        
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory()) {
            walkDir(fullPath);
        } else if (stat.isFile()) {
            replaceInFile(fullPath);
        }
    }
}

walkDir(__dirname);
console.log('Done replacing strings.');
