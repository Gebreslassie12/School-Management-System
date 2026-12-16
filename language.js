
/*
 * English-only configuration.
 * Tigrinya translation and language switching are disabled.
 */

(() => {
  document.documentElement.lang = "en";

  try {
    localStorage.setItem("schoolLanguage", "en");
  } catch (error) {
    console.warn("Unable to save language preference:", error);
  }

  console.log("School Management System language: English");
})();
