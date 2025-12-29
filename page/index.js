import { BasePage } from "@zeppos/zml/base-page";
import { createWidget, widget, prop, align, text_style, deleteWidget } from "@zos/ui";
import { px } from "@zos/utils";

let activeWidgets = [];

Page(
  BasePage({
    state: {
      currentStopId: null,
      timer: null,
    },

    build() {
      // 1. Zobrazíme načítání menu
      this.clearScreen();
      this.showLoadingText("Načítám menu...");

      // 2. Zeptáme se mobilu na konfiguraci (seznam zastávek)
      this.request({ method: "GET_MENU_CONFIG" })
        .then((data) => {
          const stops = data.result || [];
          if (stops.length === 0) {
            this.showError("Seznam prázdný.\nNastavte zastávky v mobilu.");
          } else {
            this.drawDynamicMenu(stops);
          }
        })
        .catch(() => {
          this.showError("Chyba spojení s mobilem.");
        });
    },

    // --- Vykreslení Menu (Dynamické) ---
    drawDynamicMenu(stops) {
      this.clearScreen();

      // Nadpis
      const title = createWidget(widget.TEXT, {
        x: 0, y: px(40), w: px(466), h: px(50),
        text_size: px(30), color: 0xffffff, align_h: align.CENTER_H,
        text: "Moje Zastávky"
      });
      activeWidgets.push(title);

      // Smyčka pro tlačítka
      stops.forEach((stop, index) => {
        // Vypočítáme pozici Y, aby byla tlačítka pod sebou
        const btnY = px(110 + index * 90); 

        const btn = createWidget(widget.BUTTON, {
          x: px(83),
          y: btnY,
          w: px(300),
          h: px(80),
          text: stop.name,
          radius: px(40),
          normal_color: 0x333333,
          press_color: 0x0055ff,
          text_size: px(26),
          click_func: () => {
            this.showDepartures(stop.id);
          }
        });
        activeWidgets.push(btn);
      });
    },

    // --- Vykreslení Odjezdů (Detail) ---
    showDepartures(stopId) {
      this.clearScreen();
      this.state.currentStopId = stopId;

      // UI Prvky pro detail (Nadpis, Status, Seznam)
      const titleWidget = createWidget(widget.TEXT, {
        x: 0, y: px(40), w: px(466), h: px(50),
        text_size: px(28), color: 0xffffff, align_h: align.CENTER_H, text: "Načítám..."
      });
      activeWidgets.push(titleWidget);

      const statusWidget = createWidget(widget.TEXT, {
        x: 0, y: px(90), w: px(466), h: px(40),
        text_size: px(20), color: 0xaaaaaa, align_h: align.CENTER_H, text: "Čekám na data..."
      });
      activeWidgets.push(statusWidget);

      let rows = [];
      for (let i = 0; i < 4; i++) {
        const rowY = px(140 + i * 60);
        const line = createWidget(widget.TEXT, { x: px(20), y: rowY, w: px(80), h: px(50), text_size: px(36), color: 0xffff00, align_h: align.LEFT, text: "" });
        const dest = createWidget(widget.TEXT, { x: px(110), y: rowY + px(5), w: px(240), h: px(50), text_size: px(24), color: 0xffffff, text_style: text_style.ELLIPSIS, text: "" });
        const time = createWidget(widget.TEXT, { x: px(360), y: rowY, w: px(90), h: px(50), text_size: px(30), color: 0x00ff00, align_h: align.RIGHT, text: "" });
        activeWidgets.push(line, dest, time);
        rows.push({ line, dest, time });
      }

      // Tlačítko Zpět
      const backBtn = createWidget(widget.BUTTON, {
        x: (466 - 200) / 2, y: px(400), w: px(200), h: px(60),
        text: "Zpět",
        radius: px(30),
        normal_color: 0x333333, press_color: 0x555555,
        click_func: () => {
          // Při návratu znovu načteme menu (kdyby se změnilo nastavení)
          this.build(); 
        }
      });
      activeWidgets.push(backBtn);

      // Funkce pro stahování dat
      const fetchData = () => {
        statusWidget.setProperty(prop.TEXT, "Aktualizuji...");
        this.request({
          method: "GET_DATA",
          params: { stopId: this.state.currentStopId }
        }).then((data) => {
          if (data.error) {
            statusWidget.setProperty(prop.TEXT, data.error);
            return;
          }
          const res = data.result;
          titleWidget.setProperty(prop.TEXT, res.stopName);
          statusWidget.setProperty(prop.TEXT, new Date().toLocaleTimeString());

          const list = res.list || [];
          for (let i = 0; i < 4; i++) {
            const row = rows[i];
            const item = list[i];
            if (item) {
              row.line.setProperty(prop.TEXT, item.line);
              row.dest.setProperty(prop.TEXT, item.headsign);
              row.time.setProperty(prop.TEXT, item.minutes + " min");
              // Zviditelnit
              row.line.setProperty(prop.VISIBLE, true);
              row.dest.setProperty(prop.VISIBLE, true);
              row.time.setProperty(prop.VISIBLE, true);
            } else {
              // Skrýt
              row.line.setProperty(prop.VISIBLE, false);
              row.dest.setProperty(prop.VISIBLE, false);
              row.time.setProperty(prop.VISIBLE, false);
            }
          }
        }).catch(() => statusWidget.setProperty(prop.TEXT, "Chyba spojení"));
      };

      fetchData();
      this.state.timer = setInterval(fetchData, 30000);
    },

    // --- Pomocné ---
    clearScreen() {
      if (this.state.timer) { clearInterval(this.state.timer); this.state.timer = null; }
      activeWidgets.forEach(w => { try { deleteWidget(w); } catch (e) {} });
      activeWidgets = [];
    },
    showLoadingText(txt) {
      const t = createWidget(widget.TEXT, { x: 0, y: px(200), w: px(466), h: px(100), text_size: px(30), color: 0xffffff, align_h: align.CENTER_H, text: txt });
      activeWidgets.push(t);
    },
    showError(txt) {
      this.clearScreen();
      const t = createWidget(widget.TEXT, { x: px(20), y: px(100), w: px(426), h: px(300), text_size: px(26), color: 0xff5555, align_h: align.CENTER_H, text_style: text_style.WRAP, text: txt });
      activeWidgets.push(t);
    }
  })
);