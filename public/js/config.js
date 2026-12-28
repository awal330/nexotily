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
      "home-top": "",
      "home-bottom": { url: "https://uplcm.com/4/12586018" },
      "tool-top": "",
      "tool-bottom": "",
      footer: ""
    }
  },

  /* Adsterra. A slot listed in "slots" shows that ad instead of a Monetag link.
     The native banner can appear only once per page, so on tool pages it sits
     below the tool and the pre-footer slot stays hidden. */
  adsterra: {
    enabled: true,
    slots: {
      "home-top": "banner",
      "tool-top": "banner",
      "tool-bottom": "native",
      footer: "native"
    },
    native: {
      src: "https://bauval.org/21/946b1cf4160b42cbfed388e7514ff3be",
      containerId: "container-946b1cf4160b42cbfed388e7514ff3be"
    },
    banner: {
      key: "237d096dbde36c8005279ef8e2d6a8e1",
      src: "https://bauval.org/22/237d096dbde36c8005279ef8e2d6a8e1",
      width: 728,
      height: 90
    },
    /* Optional: a 320x50 unit for phones, same four fields as "banner".
       Without it the 728x90 banner is scaled down to fit the screen. */
    mobileBanner: null
  }
};
