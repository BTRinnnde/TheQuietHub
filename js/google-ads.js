/**
 * Google Ads tag config + conversion helper.
 * Conversion ID: AW-18418541646
 * Event: Outbound click (Spotify / Apple Music)
 */
(function () {
  var AW_ID = "AW-18418541646";
  var SEND_TO = "AW-18418541646/Sf5BCIP50-ocEM7I0s5E";

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;

  gtag("js", new Date());
  gtag("config", AW_ID);

  /**
   * Fire the Ads conversion without navigating away.
   * Platform links use target="_blank", so Google's redirect callback is not used.
   */
  window.tqhReportAdsConversion = function () {
    if (typeof window.gtag !== "function") return;
    gtag("event", "conversion", {
      send_to: SEND_TO,
      value: 1.0,
      currency: "NOK"
    });
  };
})();
