import { BaseSideService } from "@zeppos/zml/base-side";

// --- Pomocná funkce pro získání konfigurace ---
function getConfig() {
  const namesStr = settings.settingsStorage.getItem("stopNames") || "";
  const idsStr = settings.settingsStorage.getItem("stopIds") || "";

  // Rozdělíme text podle středníků a odstraníme mezery okolo
  const names = namesStr.split(";").map(s => s.trim()).filter(s => s);
  const ids = idsStr.split(";").map(s => s.trim()).filter(s => s);

  // Spojíme do dvojic (Název + ID)
  // Použijeme jen tolik položek, kolik máme IDček
  const stops = [];
  for (let i = 0; i < ids.length; i++) {
    stops.push({
      name: names[i] || `Zastávka ${ids[i]}`, // Pokud chybí název, použijeme ID
      id: ids[i]
    });
  }
  return stops;
}

// --- Funkce pro stahování dat (Golemio) ---
async function fetchGolemioData(res, stopId) {
  try {
    const apiKey = settings.settingsStorage.getItem("apiKey");
    if (!apiKey) {
      res(null, { error: "Chybí API klíč v mobilu!" });
      return;
    }

    const url = `https://api.golemio.cz/v2/public/departureboards?stopIds=%7B%220%22%3A%20%5B%22${stopId}%22%5D%7D&limit=4&minutesAfter=360&minutesBefore=0`;
    
    console.log(`Stahuji data: ${stopId}`);
    const response = await fetch(url, {
      method: "GET",
      headers: { 
        "Content-Type": "application/json",
        "X-Access-Token": apiKey.trim() 
      },
    });

    if (!response.ok) throw new Error(`API ${response.status}`);
    const data = await response.json();

    // Parsování (univerzální pro pole i objekt)
    let rawList = [];
    if (Array.isArray(data) && data[0]) rawList = data[0];
    else if (data.departures) rawList = data.departures;
    else if (Array.isArray(data)) rawList = data;

    const list = rawList.map(dep => ({
      line: dep.route?.short_name || "?",
      headsign: dep.trip?.headsign || "",
      minutes: dep.departure?.minutes ?? 0
    }));

    // Zkusíme najít hezký název v konfiguraci, jinak použijeme ID
    const config = getConfig();
    const foundStop = config.find(s => s.id === stopId);
    const stopName = foundStop ? foundStop.name : `Zastávka ${stopId}`;

    res(null, { result: { stopName, list } });

  } catch (error) {
    console.error(error);
    res(null, { error: "Chyba stahování" });
  }
}

AppSideService(
  BaseSideService({
    onInit() { console.log("Service Start"); },
    
    onRequest(req, res) {
      // 1. Požadavek na menu (seznam zastávek)
      if (req.method === "GET_MENU_CONFIG") {
        const stops = getConfig();
        res(null, { result: stops });
      }
      
      // 2. Požadavek na data (konkrétní odjezdy)
      if (req.method === "GET_DATA") {
        fetchGolemioData(res, req.params.stopId);
      }
    },
  })
);