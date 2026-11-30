export function formatDepartureDateTime(isoString: string) {
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(isoString) ? `${isoString}T00:00:00` : isoString;
  const date = new Date(normalized);

  const weekday = date.toLocaleDateString("pt-BR", { weekday: "long" });

  const formattedDate = date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  });

  const fullDate = date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const departureTime = date.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);

  return {
    weekday: capitalizedWeekday,
    date: formattedDate,
    fullDate,
    time: departureTime,
  };
}
