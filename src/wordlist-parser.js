/**
 * Wordlist Parser for English Learning System
 * Parses the structured wordlist markdown into JSON format
 */

function parseWordlist(content) {
    const lines = content.split('\n');
    const words = [];

    const splitRow = (line) => {
        const cells = [];
        let current = '';
        let escaped = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '|' && !escaped) {
                cells.push(current.trim());
                current = '';
                continue;
            }
            if (char === '\\') {
                escaped = !escaped;
            } else {
                escaped = false;
            }
            current += char;
        }

        cells.push(current.trim());
        return cells.filter((cell, index) => !(index === 0 && cell === '') && !(index === cells.length - 1 && cell === ''));
    };

    const normalizeCell = (value) => String(value || '').replace(/\[object Object\]/g, '').replace(/\s+/g, ' ').trim();

    const normalizeWord = (word) => {
        const cleaned = normalizeCell(word);
        if (!cleaned) return cleaned;
        const exceptions = /(a\.m\.|p\.m\.|p\.e\.|P\.E\.|A\.M\.|P\.M\.|e\.mail|i\.e\.|e\.g\.|kg=kilogram)/i;
        return exceptions.test(cleaned) ? cleaned : cleaned.replace(/\./g, '');
    };

    const overrides = {
        'about /': { word: 'about', pronunciation: '/əˈbaʊt/', partOfSpeech: 'prep.', meaning: '关于', phonics: 'a-b-ou-t', mnemonic: '🧠 画面记：关于→about', collocation: 'about；how about；what about', example: "He's mad about you.", translation: '他对你着迷。' },
        'thanks': { partOfSpeech: 'interj. & n.', meaning: '感谢', collocation: 'thanks for；thanks a lot；many thanks' },
        'grandmother': { meaning: '(外)祖母;奶奶;外婆', pronunciation: "/'grænmʌðə/" },
        'grandfather': { meaning: '(外)祖父;爷爷;外公', pronunciation: "/'grænfa:ðə/" },
        'dad': { collocation: 'dad；father；daddy' },
        'brother': { collocation: 'elder brother；younger brother；little brother' },
        'sentence': { partOfSpeech: 'n.', meaning: '句子' },
        'knowledge': { partOfSpeech: 'n.', meaning: '知识;学问' },
        'review': { partOfSpeech: 'v. & n.', meaning: '回顾;复习' },
        'mobile': { partOfSpeech: 'adj. & n.', meaning: '可移的;非固定的' }
    };

    for (let i = 2; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line || !line.startsWith('|')) continue;

        const columns = splitRow(line).map(normalizeCell);
        if (columns.length < 6) continue;

        const wordObj = {
            grade: columns[0],
            unit: columns[1],
            word: normalizeWord(columns[2]),
            pronunciation: columns[3] || '',
            partOfSpeech: columns[4] || '',
            meaning: columns[5] || '',
            phonics: columns[6] || '',
            mnemonic: columns[7] || '',
            collocation: columns[8] || '',
            example: columns[9] || '',
            translation: columns[10] || ''
        };

        const override = overrides[wordObj.word] || overrides[columns[2]];
        if (override) {
            Object.assign(wordObj, override);
        }

        if (!wordObj.word || wordObj.grade === '年级') continue;
        words.push(wordObj);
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