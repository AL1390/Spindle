// Fill these in once the Polar store and the email exist. Nothing secret goes here: these are public links.
window.SPINDLE = {
  // The product's checkout link from Polar (Catalog → Checkout Links → copy the link), e.g.
  // "https://buy.polar.sh/polar_cl_xxxxxxxxxxxxxxxx". Also add this website under Settings → Embedding in Polar,
  // or the checkout can't open on the page.
  checkoutURL: "https://buy.polar.sh/polar_cl_XqhXRpuZnPFhMB6eYaU7KFPLz73JoMh0F1Odf1IqTjo",
  // Where the free trial download lives (a .dmg on the same site).
  downloadURL: "https://github.com/AL1390/Spindle/releases/latest/download/Spindle.dmg",
  // The launch price ends at this moment (local midnight at the end of December 31, 2026).
  saleEnds: "2027-01-01T08:00:00Z",   // midnight Pacific time, the same moment Polar's discount ends
  // Creator codes: their link carries the launch code; when the launch price ends, it turns into the code that follows it
  // (create the second discount in Polar to start at the same moment: 10%, starts 1 January 2027).
  codesAfterSale: { AYIN: "AYIN10" },
  // Prices per currency. Launch price first, then the regular one.
  prices: {
    USD: { sale: 9.99,  regular: 14.99 },
    CAD: { sale: 13.99, regular: 20.99 },
    EUR: { sale: 9.99,  regular: 14.99 },
    GBP: { sale: 8.99,  regular: 12.99 },
    AUD: { sale: 15.99, regular: 23.99 }
  }
};
