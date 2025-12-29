const XLSX = require('xlsx');
const fs = require('fs');

// 1. Načtení Excelu (Změňte název souboru, pokud se jmenuje jinak)
const workbook = XLSX.readFile('data.xlsx'); 
const sheetName = workbook.SheetNames[0];
const sheet = workbook.Sheets[sheetName];

// 2. Převod na JSON data
// Předpokládáme, že Excel nemá hlavičku, nebo ji přeskočíme.
// A = Název, B = Platforma, C = ID
const rawData = XLSX.utils.sheet_to_json(sheet, { header: "A" });

console.log(`Načteno ${rawData.length} řádků. Zpracovávám...`);

const outputData = [];

rawData.forEach(row => {
  // Přečteme sloupce (A, B, C)
  const name = row['A'];     // Název
  const platform = row['B']; // Platforma
  const id = row['C'];       // ID

  // Kontrola, zda máme ID i Název
  if (name && id) {
    // Pokud je platforma prázdná nebo nedefinovaná, dáme prázdný řetězec
    const cleanPlatform = (platform && platform.toString().trim() !== "") ? platform.toString().trim() : "";
    
    // Uložíme jen to podstatné, abychom šetřili místo
    // Formát pole: [Název, Platforma, ID]
    outputData.push([
      name.toString().trim(), 
      cleanPlatform, 
      id.toString().trim()
    ]);
  }
});

// 3. Uložení do souboru settings/stops.js
const fileContent = `// AUTOMATICKY GENEROVANÝ SOUBOR (nepřepisovat ručně)
// Počet zastávek: ${outputData.length}
export const STOPS_DB = ${JSON.stringify(outputData)};
`;

fs.writeFileSync('settings/stops.js', fileContent);

console.log(`HOTOVO! Soubor settings/stops.js byl vytvořen.`);
console.log(`Uloženo ${outputData.length} zastávek.`);