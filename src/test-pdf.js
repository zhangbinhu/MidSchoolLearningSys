const fs = require('fs');
const pdf = require('pdf-parse');
const path = require('path');

async function extractText() {
    const pdfPath = path.join(__dirname, '../doc/义务教育教科书·英语八年级下册.pdf');
    let dataBuffer = fs.readFileSync(pdfPath);
    
    try {
        const data = await pdf(dataBuffer);
        console.log("PDF Pages:", data.numpages);
        console.log("Sample Text:", data.text.substring(0, 500));
        fs.writeFileSync('pdf_sample.txt', data.text);
    } catch (e) {
        console.error("Error reading PDF", e);
    }
}
extractText();