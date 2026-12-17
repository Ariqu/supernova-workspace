export const profiles = {
  company: {
    name: "Firma",
    blurb: "Obsługa zgłoszeń, działy i wspólne projekty.",
    project: "Pierwszy projekt",
    widgets: [0, 1, 7, 5, 6, 11, 12, 14],
    pins: ["Service Desk", "Mapa struktur"],
  },
  freelance: {
    name: "Freelance",
    blurb: "Zlecenia klientów, terminy i czas pracy.",
    project: "Zlecenia klientów",
    widgets: [0, 2, 5, 10, 11, 12],
    pins: ["Moja praca", "Skrzynka"],
  },
  private: {
    name: "Projekt prywatny",
    blurb: "Osobiste zadania, pomysły i plan dnia.",
    project: "Mój projekt",
    widgets: [0, 5, 12, 11],
    pins: ["To Do", "Pulpit"],
  },
};
export const profileName = (type) =>
  type === "friends" ? "Grupa znajomych" : profiles[type]?.name || "Firma";
