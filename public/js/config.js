/* Central site configuration: every ad on the site is controlled from here.
   Add only values copied from your own Monetag account.
   Never paste private API keys into this public file.

   HOW TO TURN A SLOT ON (Monetag Direct Link):
     "tool-top": { url: "https://...your Direct Link...", text: "View offer →" },
   A slot set to "" is hidden completely.

   HOW TO ADD A VIGNETTE BANNER (optional), using the src and zone from its tag:
     autoZones: [ { src: "https://...", zone: "1234567" } ]
*/
window.NEXOTILY_CONFIG = {
  monetag: {
    enabled: true,
    autoZones: [],
    slots: {
      header: "",
      "home-top": { url: "https://uplcm.com/4/7087415" },
      "home-bottom": { url: "https://uplcm.com/4/12586018" },
      "tool-top": { url: "https://uplcm.com/4/7087415" },
      "tool-bottom": { url: "https://uplcm.com/4/12586018" },
      footer: ""
    }
  }
};
