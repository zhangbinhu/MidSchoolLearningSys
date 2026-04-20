/**
 * Wordlist Parser for English Learning System
 * Parses the structured wordlist markdown into JSON format
 */

function parseWordlist(content) {
    const lines = content.split('\n');
    const words = [];
    
    // Skip the header line and table separator
    for (let i = 2; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line || !line.startsWith('|')) continue;
        
        const rawColumns = line.split('|');
        // Remove first and last empty strings from split due to leading/trailing '|'
        rawColumns.shift();
        rawColumns.pop();
        
        const columns = rawColumns.map(col => col.trim());
        
        if (columns.length >= 6) {
            let wordObj = {};
            
            // Check depending on length
            if (columns.length === 6) {
                // Formatting: | 年级 | unit | 单词 | 读音 | 词组类型 | 含义 |
                wordObj = {
                    grade: columns[0],
                    unit: columns[1],
                    word: columns[2],
                    pronunciation: columns[3],
                    partOfSpeech: columns[4],
                    meaning: columns[5],
                    phonics: '',
                    mnemonic: '',
                    collocation: '',
                    example: '',
                    translation: ''
                };
            } else if (columns.length === 7) {
                // Grading | unit | word | pron | pos | meaning | phonics
                wordObj = {
                    grade: columns[0],
                    unit: columns[1],
                    word: columns[2],
                    pronunciation: columns[3],
                    partOfSpeech: columns[4],
                    meaning: columns[5],
                    phonics: columns[6],
                    mnemonic: '',
                    collocation: '',
                    example: '',
                    translation: ''
                };
            } else if (columns.length === 10) {
                // Legacy 10 columns
                wordObj = {
                    grade: columns[0],
                    unit: columns[1],
                    word: columns[2],
                    pronunciation: columns[3],
                    partOfSpeech: columns[4],
                    meaning: columns[5],
                    phonics: columns[6],
                    mnemonic: columns[7] || '',
                    collocation: '',
                    example: columns[8] || '',
                    translation: columns[9] || ''
                };
            } else {
                // New 11 columns
                wordObj = {
                    grade: columns[0],
                    unit: columns[1],
                    word: columns[2],
                    pronunciation: columns[3],
                    partOfSpeech: columns[4],
                    meaning: columns[5],
                    phonics: columns[6],
                    mnemonic: columns[7] || '',
                    collocation: columns[8] || '',
                    example: columns[9] || '',
                    translation: columns[10] || ''
                };
            }
            words.push(wordObj);
        }
    }
    
    return words;
}

function groupByGradeAndUnit(words) {
    const grouped = {};
    
    words.forEach(word => {
        if (!grouped[word.grade]) {
            grouped[word.grade] = {};
        }
        
        if (!grouped[word.grade][word.unit]) {
            grouped[word.grade][word.unit] = [];
        }
        
        grouped[word.grade][word.unit].push(word);
    });
    
    return grouped;
}

function createLearningSession(words, grade, unit) {
    return {
        id: `${grade}-${unit}`.replace(/\s+/g, '-').toLowerCase(),
        title: `${grade} ${unit}`,
        words: words,
        stats: {
            total: words.length,
            mastered: 0,
            learning: 0,
            new: words.length
        },
        createdAt: new Date().toISOString()
    };
}

module.exports = {
    parseWordlist,
    groupByGradeAndUnit,
    createLearningSession
};