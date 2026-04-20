const fs = require('fs');
const path = require('path');
const https = require('https');

const MD_FILE = path.join(__dirname, '..', 'doc', 'wordlist.md');
const OUT_FILE = path.join(__dirname, '..', 'doc', 'wordlist_new.md');

const wordsToFetch = [];

try {
    const mdContent = fs.readFileSync(MD_FILE, 'utf-8');
    const lines = mdContent.split('\n');
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line || !line.startsWith('|')) continue;
        
        const rawCols = line.split('|');
        rawCols.shift();
        rawCols.pop();
        const cols = rawCols.map(c => c.trim());
        
        // Skip header/separator rows
        if (cols[2] === '单词' || cols[2].startsWith('---') || cols[2] === 'word') continue;
        if (cols[0].startsWith('---')) continue;
        
        wordsToFetch.push({
            grade: cols[0],
            unit: cols[1],
            word: cols[2],
            pronunciation: cols[3],
            pos: cols[4],
            meaning: cols[5],
            phonics: cols[6] || '',
            mnemonic: cols[7] || '',
            collocation: cols.length >= 11 ? cols[8] : '',
            example: cols.length >= 11 ? cols[9] : cols[8] || '',
            translation: cols.length >= 11 ? cols[10] : cols[9] || '',
            originalLineIndex: i
        });
    }
} catch (e) {
    console.error("Failed parsing", e);
    process.exit(1);
}

console.log(`Loaded ${wordsToFetch.length} words to fetch data for.`);

function fetchYoudao(word) {
    return new Promise((resolve, reject) => {
        // encode URL cautiously
        const url = `https://dict.youdao.com/jsonapi?q=${encodeURIComponent(word)}`;
        
        https.get(url, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    if (data.includes('502 Bad Gateway') || data.trim() === '') {
                        resolve(null);
                        return;
                    }
                    const j = JSON.parse(data);
                    resolve(j);
                } catch (e) {
                    // Soft fail for parse errors
                    resolve(null);
                }
            });
        }).on('error', (e) => {
            resolve(null);
        });
    });
}

function decodeHtmlEntities(text) {
    return text.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

async function run() {
    let outMd = '# 词汇表\n\n';
    outMd += '| 年级 | unit | 单词 | 读音 | 词组类型 | 含义 | 自然拼读拆分(Phonics) | 符号/图像化联想 | 短语搭配 | 例句 | 例句翻译 |\n';
    outMd += '|------|------|------|------|----------|------|-----------------------|-----------------|----------|------|----------|\n';
    
    // Process in batches
    for (let i = 0; i < wordsToFetch.length; i++) {
        const item = wordsToFetch[i];
        
        try {
            // Give 50ms interval normally, every 10 items give 200ms
            if (i % 10 === 0) await new Promise(r => setTimeout(r, 200));
            else await new Promise(r => setTimeout(r, 50));
            
            process.stdout.write(`Fetching [${i}/${wordsToFetch.length}] ${item.word}... `);
            const data = await fetchYoudao(item.word);
            
            let ex = item.example;
            let trans = item.translation;
            let colloc = item.collocation;
            
            if (data) {
                // Get collocation — headword is nested: { l: { i: 'phrase text' } }
                if (data.phrs && data.phrs.phrs && data.phrs.phrs.length > 0) {
                    const phrases = data.phrs.phrs.slice(0, 3).map(p => {
                        const hw = p.phr.headword;
                        if (typeof hw === 'string') return hw;
                        if (hw && hw.l && hw.l.i) return hw.l.i;
                        return '';
                    }).filter(Boolean);
                    if (phrases.length > 0) colloc = phrases.join('；');
                }
                
                // Get simple example
                if (data.blng_sents_part && data.blng_sents_part['sentence-pair']) {
                    const pairs = data.blng_sents_part['sentence-pair'];
                    // find the shortest sentence under 80 characters
                    let bestPair = null;
                    for (const p of pairs) {
                        const len = p.sentence.length;
                        if (len > 10 && len < 80 && !p.sentence.includes('<b>')) {
                            if (!bestPair || len < bestPair.sentence.length) {
                                bestPair = p;
                            }
                        }
                    }
                    if (!bestPair && pairs.length > 0) bestPair = pairs[0];
                    
                    if (bestPair) {
                        ex = decodeHtmlEntities(bestPair.sentence).replace(/<\/?b>/gi, '').trim();
                        trans = decodeHtmlEntities(bestPair['sentence-translation']).trim();
                    }
                }
            }
            
            console.log(`[OK] colloc=${colloc ? 1 : 0}, ex=${ex ? 1 : 0}`);
            outMd += `| ${item.grade} | ${item.unit} | ${item.word} | ${item.pronunciation} | ${item.pos} | ${item.meaning} | ${item.phonics} | ${item.mnemonic} | ${colloc} | ${ex} | ${trans} |\n`;
            
        } catch (err) {
            console.log(`[ERR] ${err.message}`);
            outMd += `| ${item.grade} | ${item.unit} | ${item.word} | ${item.pronunciation} | ${item.pos} | ${item.meaning} | ${item.phonics} | ${item.mnemonic} | ${item.collocation} | ${item.example} | ${item.translation} |\n`;
        }
    }

    fs.writeFileSync(OUT_FILE, outMd, 'utf8');
    fs.renameSync(OUT_FILE, MD_FILE);
    console.log(`Finished processing. Updated ${MD_FILE}`);
}

run();
