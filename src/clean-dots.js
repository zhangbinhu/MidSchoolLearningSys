const fs = require('fs');
const path = require('path');

const MD_FILE = path.join(__dirname, '..', 'doc', 'wordlist.md');

function cleanDots() {
    let content = fs.readFileSync(MD_FILE, 'utf-8');
    const lines = content.split('\n');
    let cleanedCount = 0;
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.trim() && line.startsWith('|') && i > 1) { // Skip header
            const columns = line.split('|');
            // Remove first and last empty elements to correctly target indices, just like in parser
            if (columns.length > 5) {
                // columns[3] is the word, columns[8] is the mnemonic (if length allows)
                const originalWord = columns[3];
                if (originalWord && originalWord.includes('.')) {
                    // Only remove dots if the word is meant to be a single English word (e.g. not "a.m.")
                    // but since all these dots are mistakes from PDF extraction (like dan.ce, cen.ter, weekend.),
                    // we remove dots for anything that's not clearly an abbreviation.
                    // Let's indiscriminately remove dots from the word column, since words shouldn't have them
                    // except maybe "a.m." or "p.m.". Wait, let's look at "a.m." in the file.
                    // A.M. / P.M. might exist.
                    
                    if (!originalWord.toLowerCase().match(/(a\.m\.|p\.m\.|p\.e\.)/i)) {
                        const newWord = originalWord.replace(/\./g, '');
                        columns[3] = newWord;
                        
                        // Also update mnemonic if it contains the word with a dot
                        if (columns[8] && columns[8].includes(originalWord.trim())) {
                            columns[8] = columns[8].replace(newWord.trim() + '.', newWord.trim());
                            columns[8] = columns[8].replace(originalWord.trim(), newWord.trim());
                        }
                        
                        // Reassemble the line
                        lines[i] = columns.join('|');
                        console.log(`Cleaned: ${originalWord.trim()} -> ${newWord.trim()}`);
                        cleanedCount++;
                    }
                }
            }
        }
    }
    
    if (cleanedCount > 0) {
        fs.writeFileSync(MD_FILE, lines.join('\n'));
        console.log(`✅ Successfully cleaned ${cleanedCount} abnormal words in wordlist.md.`);
    } else {
        console.log(`No abnormal words found to clean.`);
    }
}

cleanDots();
