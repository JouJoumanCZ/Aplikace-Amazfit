import { STOPS_DB } from "./stops";

// Globální proměnné
let state_searchText = "";
let state_searchResults = [];
let state_isSearching = false;

const styles = {
  container: { padding: '15px', backgroundColor: '#f2f4f8', minHeight: '100vh' },
  card: { backgroundColor: '#ffffff', borderRadius: '12px', padding: '20px', marginBottom: '20px', border: '1px solid #e1e4e8' },
  title: { color: '#1a1a1a', fontSize: '18px', fontWeight: 'bold', marginBottom: '15px' },
  label: { color: '#333333', fontSize: '14px', fontWeight: '600', marginBottom: '8px', marginTop: '15px' },
  // Klasický styl pole (šedý rámeček)
  input: { backgroundColor: '#ffffff', border: '1px solid #ced4da', borderRadius: '8px', padding: '12px 15px', fontSize: '16px', color: '#000000' },
  helper: { color: '#6c757d', fontSize: '13px', marginTop: '10px', lineHeight: '1.4' },
  searchBtn: { marginTop: '15px', backgroundColor: '#007bff', color: '#ffffff', borderRadius: '8px', fontSize: '16px' }
};

const removeDiacritics = (str) => {
  if (!str) return "";
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
};

AppSettingsPage({
  build(props) {
    const { settingsStorage } = props;

    // Funkce pro rychlé překreslení (aby bylo vidět psaní)
    const forceUpdate = () => {
      settingsStorage.setItem('__ui_refresh', Math.random().toString());
    };

    // --- HLEDÁNÍ (Spustí se až tlačítkem) ---
    const searchStops = () => {
      const text = state_searchText;
      if (!text || text.trim().length < 2) {
        state_searchResults = [];
        forceUpdate();
        return;
      }

      state_isSearching = true;
      state_searchResults = [];
      forceUpdate(); // Zobrazí "Hledám..."

      // Samotné hledání s malým odkladem, aby UI nezamrzlo
      setTimeout(() => {
        const normalizedSearch = removeDiacritics(text);
        
        const results = STOPS_DB.filter(row => {
          if (!row || !row[0]) return false;
          const normalizedName = removeDiacritics(row[0].toString());
          return normalizedName.includes(normalizedSearch);
        }).slice(0, 30);

        const mappedResults = results.map(row => {
          const name = row[0];
          const platform = row[1];
          const id = row[2];
          const label = platform ? `${name} (${platform})` : name;
          return { name: label, value: id };
        });

        state_searchResults = mappedResults;
        state_isSearching = false;
        forceUpdate(); // Zobrazí výsledky
      }, 50);
    };

    // --- PŘIDÁNÍ ZASTÁVKY ---
    const addSelectedStop = (selectedId) => {
      if (!selectedId) return;

      const foundRow = STOPS_DB.find(r => r[2] === selectedId);
      if (!foundRow) return;

      const nameBase = foundRow[0];
      const platform = foundRow[1];
      const rawId = foundRow[2]; 

      let currentNames = settingsStorage.getItem("stopNames") || "";
      let currentIds = settingsStorage.getItem("stopIds") || "";

      const appendItem = (name, id) => {
        if (currentNames.length > 0) currentNames += ";";
        if (currentIds.length > 0) currentIds += ";";
        currentNames += name;
        currentIds += id;
      };

      if (rawId.includes(',')) {
        const ids = rawId.split(',');
        ids.forEach((singleId, index) => {
          let newName = `${nameBase} ${index + 1}`;
          if (platform) newName += ` (${platform})`;
          appendItem(newName, singleId.trim());
        });
      } else {
        let newName = nameBase;
        if (platform) newName += ` (${platform})`;
        appendItem(newName, rawId);
      }

      settingsStorage.setItem("stopNames", currentNames);
      settingsStorage.setItem("stopIds", currentIds);
      
      state_searchText = "";
      state_searchResults = [];
      forceUpdate();
    };

    return View({ style: styles.container }, [
      
      // --- SEKCE 1: VYHLEDÁVÁNÍ ---
      Section({ style: styles.card }, [
        Text({ text: "🔍 Hledat v Excel databázi", style: styles.title }),
        Text({ paragraph: true, style: styles.helper, text: "Zadejte název a klikněte na Vyhledat." }),

        TextInput({
          label: "Zadejte název zastávky:",
          style: styles.input,
          placeholder: "Např. Motol",
          value: state_searchText, 
          onChange: (val) => {
            state_searchText = val; 
            forceUpdate(); // DŮLEŽITÉ: Překreslí text, aby byl vidět, ale NEHLEDÁ (neseká se)
          }
        }),

        Button({
          label: state_isSearching ? "Hledám..." : "🔍 Vyhledat",
          style: styles.searchBtn,
          disabled: state_isSearching,
          onClick: () => { searchStops(); }
        }),

        state_searchResults.length > 0 && Select({
          label: "Výsledky (klikněte pro přidání):",
          options: [{ name: "-- Vyberte ze seznamu --", value: "" }, ...state_searchResults],
          value: "", 
          onChange: (val) => { addSelectedStop(val); }
        }),

        !state_isSearching && state_searchResults.length === 0 && state_searchText.length > 2 && Text({
           paragraph: true, style: { ...styles.helper, marginTop: '15px' }, text: "Zatím žádné výsledky."
        })
      ]),

      // --- SEKCE 2: MOJE ZASTÁVKY (API Klíč je nyní první) ---
      Section({ style: styles.card }, [
        Text({ text: "Moje Zastávky", style: styles.title }),

        // 1. API Klíč (Přesunuto nahoru)
        TextInput({
          label: "API Klíč",
          style: styles.input,
          labelStyle: styles.label,
          value: settingsStorage.getItem("apiKey") || "",
          onChange: (val) => settingsStorage.setItem("apiKey", val),
        }),

        // 2. Názvy
        TextInput({
          label: "Názvy (oddělujte středníkem ';')",
          style: styles.input,
          labelStyle: styles.label,
          value: settingsStorage.getItem("stopNames") || "",
          onChange: (val) => settingsStorage.setItem("stopNames", val),
        }),

        // 3. ID
        TextInput({
          label: "ID (oddělujte středníkem ';')",
          style: styles.input,
          labelStyle: styles.label,
          value: settingsStorage.getItem("stopIds") || "",
          onChange: (val) => settingsStorage.setItem("stopIds", val),
        }),
      ])
    ]);
  }
});