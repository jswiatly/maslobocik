function formatTime(seconds) {
  if (!Number.isInteger(seconds) || seconds < 0) {
    throw new Error("Podana wartość musi być dodatnią liczbą całkowitą.");
  }

  const hours = Math.floor(seconds / 3600);
  seconds %= 3600;

  const minutes = Math.floor(seconds / 60);
  seconds %= 60;

  const parts = [];

  if (hours > 0) {
    parts.push(
      `${hours} godz${hours === 1 ? "ina" : hours < 5 ? "iny" : "in"}`,
    );
  }
  if (minutes > 0) {
    parts.push(
      `${minutes} minut${minutes === 1 ? "a" : minutes < 5 ? "y" : ""}`,
    );
  }
  if (seconds > 0 || parts.length === 0) {
    parts.push(
      `${seconds} sekund${seconds === 0 ? "" : seconds === 1 ? "a" : seconds < 5 ? "y" : ""}`,
    );
  }

  return parts.join(" i ");
}

module.exports = { formatTime };
