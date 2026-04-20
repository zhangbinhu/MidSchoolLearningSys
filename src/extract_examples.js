const fs = require('fs');
const path = require('path');
const pdf = require('pdf-parse');

const DOC_DIR = path.join(__dirname, '..', 'doc');
const DESKTOP_LIST = 'C:\\Users\\Administrator\\Desktop\\英语学习\\midSchoolTestSys\\完整的英语单词表.md';
const OLD_LIST = path.join(DOC_DIR, 'wordlist.md');
const NEW_LIST = path.join(DOC_DIR, 'wordlist_new.md');

// Load old word list to preserve phonics, mnemonics, examples
const oldWords = new Map();
try {
    const oldContent = fs.readFileSync(OLD_LIST, 'utf-8');
    const lines = oldContent.split('\n');
    for (let i = 2; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line || !line.startsWith('|')) continue;
        const rawCols = line.split('|');
        rawCols.shift();
        rawCols.pop();
        const cols = rawCols.map(c => c.trim());
        if (cols.length >= 8) {
            oldWords.set(cols[2], {
                phonics: cols[6] || '',
                mnemonic: cols[7] || '',
                example: cols[8] || '',
                translation: cols[9] || ''
            });
        }
    }
} catch (e) {
    console.log("Could not load old wordlist for fallbacks.");
}

// Extract from PDFs
async function extractPDFs() {
    const pdfs = fs.readdirSync(DOC_DIR).filter(f => f.endsWith('.pdf'));
    let allText = '';
    
    for (const f of pdfs) {
        console.log(`Parsing ${f}...`);
        try {
            const dataBuffer = fs.readFileSync(path.join(DOC_DIR, f));
            const data = await pdf(dataBuffer);
            allText += data.text + '\n';
        } catch (e) {
            console.error(`Error parsing ${f}:`, e.message);
        }
    }
    
    return allText.replace(/\n+/g, ' '); // linearize text for regex
}

async function run() {
    console.log("Starting extraction...");
    const pdfText = await extractPDFs();
    
    const newContent = fs.readFileSync(DESKTOP_LIST, 'utf-8');
    const newLines = newContent.split('\n');
    
    let outMd = '# 完整的英语单词表\n\n';
    outMd += '| 年级 | unit | 单词 | 读音 | 词组类型 | 含义 | 自然拼读拆分(Phonics) | 符号/图像化联想 | 例句 | 例句翻译 |\n';
    outMd += '|------|------|------|------|----------|------|-----------------------|-----------------|------|----------|\n';
    
    let wordsProcessed = 0;
    
    for (let i = 0; i < newLines.length; i++) {
        const line = newLines[i].trim();
        if (i < 4 || !line || !line.startsWith('|')) continue;
        
        const rawCols = line.split('|');
        rawCols.shift();
        rawCols.pop();
        const cols = rawCols.map(c => c.trim());
        
        if (cols.length >= 6) {
            const grade = cols[0];
            const unit = cols[1];
            const word = cols[2];
            const pron = cols[3];
            const pos = cols[4];
            const meaning = cols[5];
            
            const oldData = oldWords.get(word) || {};
            let example = oldData.example || '';
            let translation = oldData.translation || '';
            
            // Try to find a sentence in PDFs if we don't have one
            if (!example) {
                // escape word for regex
                const escapedWord = word.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                const regex = new RegExp(`[^.?!]*\\b${escapedWord}\\b[^.?!]*[.?!]`, 'i');
                const match = pdfText.match(regex);
                if (match && match[0]) {
                    let cleanedSent = match[0].trim().replace(/\s+/g, ' ');
                    if (cleanedSent.length > 5 && cleanedSent.length < 150) {
                        example = cleanedSent;
                    }
                }
            }
            
            // Re-construct the line
            outMd += `| ${grade} | ${unit} | ${word} | ${pron} | ${pos} | ${meaning} | ${oldData.phonics || ''} | ${oldData.mnemonic || ''} | ${example} | ${translation} |\n`;
            wordsProcessed++;
        }
    }
    
    fs.writeFileSync(NEW_LIST, outMd);
    console.log(`Processed ${wordsProcessed} words. Saved to ${NEW_LIST}`);
}

run();
